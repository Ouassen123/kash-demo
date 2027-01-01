'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Brain, FileText, Video, Code, CheckCircle2, Circle, Loader2, Mic, Sparkles } from 'lucide-react';

import {
  analyzeHabitsInterview,
  uploadKnowledgeCv,
  generateIntelligenceAssessment,
  API_BASE_URL,
} from '@/lib/api';
import type {
  BrowserAttentionEvent,
  HabitsInterviewAnalysisResponse,
  HabitsInterviewAnswer,
} from '@/lib/types';
import { WebcamAudioRecorder } from './WebcamAudioRecorder';
import type { FaceTrackingStatus, WebcamAudioRecorderHandle } from './WebcamAudioRecorder';
import { HabitsResultsView } from './HabitsResultsView';
import { CameraMonitor } from './CameraMonitor';

const interviewQuestions = [
  { id: 'q1', question_text: 'Présente-toi en français : ton parcours, ta formation et un projet marquant.' },
  { id: 'q2', question_text: 'Quels sont tes objectifs pour les 5 prochaines années ?' },
  { id: 'q3', question_text: 'Quel poste vises-tu, et dans quel domaine ?' },
];

type InterviewQuestionState = HabitsInterviewAnswer & {
  audio_base64: string | null;
  video_frames_base64: string[];
};

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function encodeWavFromMonoSamples(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const bytesPerSample = 2;
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(buffer);

  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * bytesPerSample, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return window.btoa(binary);
}

async function mergeAudioBase64SegmentsToBase64(segments: string[]): Promise<string> {
  const usableSegments = segments.filter(Boolean);
  if (usableSegments.length === 0) return '';
  if (usableSegments.length === 1) return usableSegments[0];

  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) {
    return usableSegments[usableSegments.length - 1];
  }

  const audioContext = new AudioContextClass();
  try {
    const decodedBuffers = await Promise.all(
      usableSegments.map(async (segment) => {
        const buffer = base64ToArrayBuffer(segment);
        return audioContext.decodeAudioData(buffer.slice(0));
      })
    );

    const sampleRate = decodedBuffers[0].sampleRate;
    const mergedLength = decodedBuffers.reduce((total, buffer) => total + buffer.length, 0);
    const mergedSamples = new Float32Array(mergedLength);

    let offset = 0;
    decodedBuffers.forEach((buffer) => {
      mergedSamples.set(buffer.getChannelData(0), offset);
      offset += buffer.length;
    });

    const wavBuffer = encodeWavFromMonoSamples(mergedSamples, sampleRate);
    return arrayBufferToBase64(wavBuffer);
  } catch {
    return usableSegments[usableSegments.length - 1];
  } finally {
    if (typeof audioContext.close === 'function') {
      await audioContext.close().catch(() => undefined);
    }
  }
}

export function KashJourneyRunner() {
  // ── Step state ──────────────────────────────────────────────
  const [attitudeDone, setAttitudeDone] = useState(false);
  const [knowledgeDone, setKnowledgeDone] = useState(false);
  const [interviewDone, setInterviewDone] = useState(false);
  const [skillsDone, setSkillsDone] = useState(false);
  const [psyQuestions, setPsyQuestions] = useState<any[]>([]);
  const [psyAnswers, setPsyAnswers] = useState<Record<string, number>>({});
  const [psyLoading, setPsyLoading] = useState(true);
  const [psySubmitting, setPsySubmitting] = useState(false);
  const [psyResult, setPsyResult] = useState<any | null>(null);
  const [psyError, setPsyError] = useState<string | null>(null);

  const knowledgeSectionRef = useRef<HTMLElement | null>(null);
  const attitudeSectionRef = useRef<HTMLElement | null>(null);
  const skillsSectionRef = useRef<HTMLElement | null>(null);
  const habitsSectionRef = useRef<HTMLElement | null>(null);

  const loadPsychometricQuestions = useCallback(async () => {
    setPsyLoading(true);
    setPsyError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/habits/psychometric/questions`);
      if (!res.ok) {
        throw new Error(`Erreur chargement questionnaire Likert (${res.status})`);
      }
      const questions = await res.json();
      setPsyQuestions(Array.isArray(questions) ? questions : []);
    } catch (err) {
      setPsyError(err instanceof Error ? err.message : 'Erreur chargement questionnaire Likert');
    } finally {
      setPsyLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPsychometricQuestions();
  }, [loadPsychometricQuestions]);

  // Auto-scroll along K → A → S → H
  useEffect(() => {
    if (knowledgeDone && !attitudeDone && attitudeSectionRef.current) {
      setTimeout(() => attitudeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  }, [knowledgeDone, attitudeDone]);

  useEffect(() => {
    if (attitudeDone && !skillsDone && skillsSectionRef.current) {
      setTimeout(() => skillsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  }, [attitudeDone, skillsDone]);

  useEffect(() => {
    if (skillsDone && !interviewDone && habitsSectionRef.current) {
      setTimeout(() => habitsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  }, [skillsDone, interviewDone]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const pushAttentionEvent = (eventType: BrowserAttentionEvent['event_type']) => {
      setBrowserAttentionEvents((previous) => [
        ...previous,
        {
          event_type: eventType,
          occurred_at_ms: window.performance.now(),
          page: window.location.pathname,
        },
      ]);
    };

    const handleVisibilityChange = () => {
      pushAttentionEvent(document.hidden ? 'visibility_hidden' : 'visibility_visible');
    };

    const handleBlur = () => pushAttentionEvent('window_blur');
    const handleFocus = () => pushAttentionEvent('window_focus');

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  async function handleSubmitPsychometric(e: FormEvent) {
    e.preventDefault();
    const answered = Object.keys(psyAnswers).length;
    if (answered < psyQuestions.length) {
      setPsyError(`Il faut répondre aux ${psyQuestions.length} questions Likert (${answered}/${psyQuestions.length} répondues)`);
      return;
    }
    setPsySubmitting(true);
    setPsyError(null);
    try {
      const responses = Object.entries(psyAnswers).map(([qid, answer]) => ({ question_id: qid, answer }));
      const token = typeof window !== 'undefined' ? localStorage.getItem('kash_token') : null;
      const res = await fetch(`${API_BASE_URL}/habits/psychometric/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ responses }),
      });
      const data = await res.json();
      if (res.ok) {
        setPsyResult(data);
        setAttitudeDone(true);
      } else {
        setPsyError(data.detail ?? 'Erreur soumission psychometric');
      }
    } catch (err) {
      setPsyError(err instanceof Error ? err.message : 'Erreur soumission psychometric');
    } finally {
      setPsySubmitting(false);
    }
  }

  const [knowledgeAssessmentId, setKnowledgeAssessmentId] = useState<string | null>(null);
  const [knowledgeScore, setKnowledgeScore] = useState<number | null>(null);
  const [knowledgeSkills, setKnowledgeSkills] = useState<string[]>([]);
  const [knowledgeFiliere, setKnowledgeFiliere] = useState<string | null>(null);
  const [knowledgeTechDomains, setKnowledgeTechDomains] = useState<Record<string, number>>({});

  const [cvFile, setCvFile] = useState<File | null>(null);

  const [interviewResponses, setInterviewResponses] = useState<InterviewQuestionState[]>(() =>
    interviewQuestions.map((question) => ({
      question_id: question.id,
      question_text: question.question_text,
      answer_text: '',
      audio_base64: null,
      video_frames_base64: [],
    }))
  );
  const [currentInterviewIndex, setCurrentInterviewIndex] = useState(0);
  const [interviewAnalysis, setInterviewAnalysis] = useState<HabitsInterviewAnalysisResponse | null>(null);
  const [interviewAnalysisLoading, setInterviewAnalysisLoading] = useState(false);
  const [browserAttentionEvents, setBrowserAttentionEvents] = useState<BrowserAttentionEvent[]>([]);
  const [currentInterviewDraft, setCurrentInterviewDraft] = useState('');
  const interviewRecorderRef = useRef<WebcamAudioRecorderHandle | null>(null);
  const [pendingFinalAnalysis, setPendingFinalAnalysis] = useState(false);
  const pendingFinalResponsesRef = useRef<InterviewQuestionState[] | null>(null);
  const [voiceActivityStamp, setVoiceActivityStamp] = useState(0);
  const [interviewRecorderRunning, setInterviewRecorderRunning] = useState(false);
  const [micVoiceActive, setMicVoiceActive] = useState(false);
  const [speechSupported, setSpeechSupported] = useState<boolean | null>(null);
  const voiceIdleTimerRef = useRef<number | null>(null);
  const [faceTrackingStatus, setFaceTrackingStatus] = useState<FaceTrackingStatus>('searching');

  // Continuous recording: single recorder for all questions
  const [continuousAudioSegments, setContinuousAudioSegments] = useState<string[]>([]);
  const [continuousVideoFrames, setContinuousVideoFrames] = useState<string[]>([]);
  const [isRecordingActive, setIsRecordingActive] = useState(false);

  const [loadingStep, setLoadingStep] = useState<'knowledge' | 'skills' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ── Practical challenges state (Skills step — domain-adaptive) ────
  const [practicalChallenges, setPracticalChallenges] = useState<any[]>([]);
  const [selectedPracticalChallenge, setSelectedPracticalChallenge] = useState<any | null>(null);
  const [practicalAnswers, setPracticalAnswers] = useState<Record<string, string>>({});
  const [practicalResult, setPracticalResult] = useState<any | null>(null);
  const [practicalLoading, setPracticalLoading] = useState(false);

  const [generatingInsights, setGeneratingInsights] = useState(false);
  const [kashResult, setKashResult] = useState<any | null>(null);

  // Load a fresh domain-adapted practical challenge (random variant each run).
  const loadPracticalChallenges = useCallback(async (ks: any) => {
    const pick = (challenges: any[]) => {
      setPracticalChallenges(challenges);
      if (challenges.length > 0) {
        setSelectedPracticalChallenge(challenges[0]);
        const init: Record<string, string> = {};
        challenges[0].test_cases?.forEach((tc: any) => { init[tc.name] = ''; });
        setPracticalAnswers(init);
      }
    };
    const token = typeof window !== 'undefined' ? localStorage.getItem('kash_token') : null;
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    try {
      const domains = ks?.detected_tech_domains ?? {};
      const topDomain = Object.entries(domains)
        .sort(([, a]: any, [, b]: any) => b - a)[0];

      let challengeDomain = '';
      if (topDomain) {
        const domainMap: Record<string, string> = {
          electrical: 'electrical', mechanical: 'mechanical',
          quality: 'quality', logistics: 'logistics', management: 'management',
          software: 'management',
        };
        challengeDomain = domainMap[topDomain[0]] ?? topDomain[0];
      }
      // No domain detected → pick a random one so the exercise still varies.
      if (!challengeDomain) {
        const pool = ['electrical', 'mechanical', 'quality', 'logistics', 'management'];
        challengeDomain = pool[Math.floor(Math.random() * pool.length)];
      }

      const url = `${API_BASE_URL}/skills/practical/challenges?domain=${challengeDomain}&fresh=true`;
      const res = await fetch(url, { headers });
      if (res.ok) {
        pick(await res.json());
        return;
      }
    } catch {
      // fall through to the generic list
    }
    try {
      const res = await fetch(`${API_BASE_URL}/skills/practical/challenges`, { headers });
      if (res.ok) pick(await res.json());
    } catch {}
  }, []);

  // Restore the Knowledge result — first from localStorage (just uploaded),
  // then from the backend so a returning student continues where they left off.
  useEffect(() => {
    if (typeof window === 'undefined' || knowledgeDone) return;
    const applyResult = (response: any) => {
      const ks = response.knowledge_scores ?? {};
      setKnowledgeAssessmentId(response.assessment_id ?? null);
      const score = ks.normalized_score ?? response.normalized_score ?? response.confidence_score ?? null;
      setKnowledgeScore(typeof score === 'number' ? score : null);
      const extractedSkills = (response.skills ?? [])
        .map((s: { name?: string } | string) => (typeof s === 'string' ? s : s.name))
        .filter((skill: string | undefined): skill is string => Boolean(skill));
      setKnowledgeSkills(extractedSkills);
      setKnowledgeFiliere((ks.predicted_filiere as string) ?? null);
      setKnowledgeTechDomains((ks.detected_tech_domains as Record<string, number>) ?? {});
      setKnowledgeDone(true);
      void loadPracticalChallenges(ks);
    };

    const restore = async () => {
      try {
        const raw = localStorage.getItem('kash_knowledge_result');
        if (raw) {
          applyResult(JSON.parse(raw));
          return;
        }
      } catch {
        // corrupted cache — fall back to backend
      }
      try {
        const token = localStorage.getItem('kash_token');
        if (!token) {
          void loadPracticalChallenges(null);
          return;
        }
        const headers = { Authorization: `Bearer ${token}` };
        const listRes = await fetch(`${API_BASE_URL}/knowledge/assessments?limit=1`, { headers });
        if (!listRes.ok) {
          void loadPracticalChallenges(null);
          return;
        }
        const list = await listRes.json();
        const latest = Array.isArray(list) ? list[0] : null;
        if (!latest?.assessment_id) {
          void loadPracticalChallenges(null);
          return;
        }
        const detailRes = await fetch(`${API_BASE_URL}/knowledge/assessments/${latest.assessment_id}`, { headers });
        if (!detailRes.ok) {
          void loadPracticalChallenges(null);
          return;
        }
        const detail = await detailRes.json();
        applyResult(detail);
        localStorage.setItem('kash_knowledge_result', JSON.stringify(detail));
      } catch {
        // no previous CV — student can upload one in step 1
        void loadPracticalChallenges(null);
      }
    };
    void restore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadPracticalChallenges]);

  const currentInterviewQuestion = interviewQuestions[currentInterviewIndex] ?? null;
  const currentInterviewResponse = interviewResponses[currentInterviewIndex] ?? null;
  const completedCount = [attitudeDone, knowledgeDone, interviewDone, skillsDone].filter(Boolean).length;
  const allDone = completedCount === 4;
  const currentInterviewTranscript = currentInterviewDraft.trim();
  const currentInterviewWordCount = currentInterviewTranscript ? currentInterviewTranscript.split(/\s+/).filter(Boolean).length : 0;
  const voiceDetected = micVoiceActive || currentInterviewWordCount > 0;
  const voiceBadgeClass = voiceDetected
    ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-100'
    : 'border-rose-400/30 bg-rose-500/10 text-rose-100';
  const latestBrowserAttentionEvent = browserAttentionEvents[browserAttentionEvents.length - 1] ?? null;
  const latestBrowserAttentionElapsed = latestBrowserAttentionEvent
    ? Math.max(0, Math.round((Date.now() - latestBrowserAttentionEvent.occurred_at_ms) / 1000))
    : null;
  const attentionStatus = useMemo(() => {
    if (browserAttentionEvents.length > 0) return 'off_focus';
    if (faceTrackingStatus === 'missing') return 'face_missing';
    if (faceTrackingStatus === 'moving') return 'moving';
    if (faceTrackingStatus === 'detected' && interviewRecorderRunning) return 'ok';
    if (faceTrackingStatus === 'unsupported') return 'unsupported';
    return 'searching';
  }, [browserAttentionEvents.length, faceTrackingStatus, interviewRecorderRunning]);
  const attentionBadgeClass = attentionStatus === 'ok'
    ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-100'
    : attentionStatus === 'moving'
      ? 'border-cyan-400/30 bg-cyan-500/15 text-cyan-100'
      : attentionStatus === 'face_missing'
        ? 'border-rose-400/30 bg-rose-500/10 text-rose-100'
        : attentionStatus === 'off_focus'
          ? 'border-amber-400/30 bg-amber-500/15 text-amber-100'
          : 'border-white/10 bg-white/5 text-white/70';

  const handleInterviewVoiceActivity = useCallback((level: number) => {
    if (level < 0.015) return;
    setMicVoiceActive(true);
    setVoiceActivityStamp(Date.now());
    if (voiceIdleTimerRef.current !== null) {
      window.clearTimeout(voiceIdleTimerRef.current);
    }
    voiceIdleTimerRef.current = window.setTimeout(() => setMicVoiceActive(false), 1200);
  }, []);

  const handleSpeechSupportChange = useCallback((supported: boolean) => {
    setSpeechSupported(supported);
  }, []);

  const updateCurrentInterviewResponse = useCallback((patch: Partial<InterviewQuestionState>) => {
    setInterviewResponses((previous) =>
      previous.map((item, index) =>
        index === currentInterviewIndex
          ? {
              ...item,
              ...patch,
            }
          : item
      )
    );
  }, [currentInterviewIndex]);

  const handleInterviewTranscriptChange = useCallback((transcript: string) => {
    setCurrentInterviewDraft(transcript);
    setVoiceActivityStamp(Date.now());
  }, []);

  const handleInterviewRecordingStateChange = useCallback((isRecording: boolean) => {
    setInterviewRecorderRunning(isRecording);
  }, []);

  const handleFaceDetectionChange = useCallback((status: FaceTrackingStatus) => {
    setFaceTrackingStatus(status);
  }, []);

  const submitHabitsInterview = useCallback(async (
    responsesOverride?: InterviewQuestionState[],
    finalAudioBase64?: string,
    finalVideoFramesBase64: string[] = [],
  ) => {
    setInterviewAnalysisLoading(true);
    setError(null);
    try {
      const sourceResponses = responsesOverride ?? interviewResponses;
      const answers = sourceResponses.map((response) => ({
        question_id: response.question_id,
        question_text: response.question_text,
        answer_text: response.answer_text.trim() || 'Réponse vocale transcrite automatiquement',
      }));
      // Use accumulated audio segments from continuous recording
      const audioSegments = [...continuousAudioSegments.filter(Boolean), ...(finalAudioBase64 ? [finalAudioBase64] : [])];
      const videoFramesBase64 = [...continuousVideoFrames, ...finalVideoFramesBase64].slice(-30);
      const audio_base64 = audioSegments.length > 0
        ? await mergeAudioBase64SegmentsToBase64(audioSegments)
        : '';

      const analysis = await analyzeHabitsInterview({
        answers,
        audio_base64,
        video_frames_base64: videoFramesBase64,
        browser_attention_events: browserAttentionEvents,
        industry: 'technology',
      });

      setInterviewAnalysis(analysis);
      setInterviewDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec analyse multimodale');
    } finally {
      setInterviewAnalysisLoading(false);
    }
  }, [browserAttentionEvents, continuousAudioSegments, continuousVideoFrames, interviewResponses]);

  const handleInterviewCaptureComplete = useCallback((audioBase64: string, videoFramesBase64: string[]) => {
    // Accumulate segments for continuous recording
    setContinuousAudioSegments((prev) => audioBase64 ? [...prev, audioBase64] : prev);
    setContinuousVideoFrames((prev) => [...prev, ...videoFramesBase64]);
    setIsRecordingActive(false);
    if (pendingFinalAnalysis) {
      setPendingFinalAnalysis(false);
      void submitHabitsInterview(pendingFinalResponsesRef.current ?? undefined, audioBase64, videoFramesBase64);
      pendingFinalResponsesRef.current = null;
    }
  }, [pendingFinalAnalysis, submitHabitsInterview]);

  const handleNextInterviewQuestion = useCallback(async () => {
    if (!currentInterviewResponse || !currentInterviewQuestion) return;

    updateCurrentInterviewResponse({
      answer_text: currentInterviewDraft.trim(),
    });

    if (currentInterviewIndex < interviewQuestions.length - 1) {
      interviewRecorderRef.current?.resetTranscript();
      setCurrentInterviewDraft('');
      setCurrentInterviewIndex((value) => value + 1);
      return;
    }

    pendingFinalResponsesRef.current = interviewResponses.map((response, index) => (
      index === currentInterviewIndex
        ? { ...response, answer_text: currentInterviewDraft.trim() }
        : response
    ));
    setPendingFinalAnalysis(true);
    interviewRecorderRef.current?.stopRecording();
  }, [currentInterviewDraft, currentInterviewIndex, currentInterviewQuestion, currentInterviewResponse, interviewResponses, updateCurrentInterviewResponse]);

  async function handleUploadCv(e: FormEvent) {
    e.preventDefault();
    if (!cvFile) return;

    setLoadingStep('knowledge');
    setError(null);
    try {
      const response = await uploadKnowledgeCv(cvFile);
      setKnowledgeAssessmentId(response.assessment_id);
      const ks = response.knowledge_scores ?? {};
      const score = ks.normalized_score ?? ks.overall ?? response.normalized_score ?? response.confidence_score ?? null;
      setKnowledgeScore(typeof score === 'number' ? score : null);
      const extractedSkills = (response.skills ?? [])
        .map((s: { name?: string } | string) => (typeof s === 'string' ? s : s.name))
        .filter((skill): skill is string => Boolean(skill));
      setKnowledgeSkills(extractedSkills);
      // Extract filiere and tech domains from knowledge scores
      setKnowledgeFiliere((ks.predicted_filiere as string) ?? null);
      setKnowledgeTechDomains((ks.detected_tech_domains as Record<string, number>) ?? {});
      setKnowledgeDone(true);
      localStorage.setItem('kash_knowledge_result', JSON.stringify(response));

      // Auto-load practical challenges adapted to detected domain
      await loadPracticalChallenges(ks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec upload CV');
    } finally {
      setLoadingStep(null);
    }
  }

  async function handleSubmitPracticalChallenge(e: FormEvent) {
    e.preventDefault();
    if (!selectedPracticalChallenge) return;

    setPracticalLoading(true);
    setError(null);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('kash_token') : null;
      const res = await fetch(`${API_BASE_URL}/skills/practical/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          challenge_id: selectedPracticalChallenge.id,
          answers: practicalAnswers,
        }),
      });
      const data = await res.json();
      setPracticalResult(data);
      if (res.ok) {
        setSkillsDone(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec soumission challenge');
    } finally {
      setPracticalLoading(false);
    }
  }

  return (
    <section className="glass-panel p-6 space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-mist/70">KASH full journey</p>
          <h1 className="text-2xl font-bold text-white mt-2">Passer les 4 tests KASH avant le résultat final</h1>
          <p className="text-sm text-white/70 mt-2">
            Tu peux commencer par le test que tu veux — ordre recommandé : Knowledge (analyse CV) → Attitude (20 questions) → Skills (exercice de ton domaine) → Habits (entretien caméra) → Résultat KASH.
          </p>
        </div>
        <span className="rounded-full border border-white/20 bg-white/5 px-4 py-1 text-xs text-white/80">
          {completedCount}/4 complétés
        </span>
      </div>

      {/* Caméra unique pour toute la durée des tests écrits (K/A/S) — une seule demande d'autorisation */}
      {!(knowledgeDone && attitudeDone && skillsDone) && <CameraMonitor />}

      {/* Progress bar */}
      <div className="flex items-center gap-2">
        {[
          { label: 'K — Knowledge', done: knowledgeDone, icon: FileText, color: 'text-knowledge' },
          { label: 'A — Attitude', done: attitudeDone, icon: Brain, color: 'text-abilities' },
          { label: 'S — Skills', done: skillsDone, icon: Code, color: 'text-skills' },
          { label: 'H — Habits', done: interviewDone, icon: Video, color: 'text-habits' },
        ].map((step, i) => {
          const Icon = step.icon;
          return (
            <div key={step.label} className="flex items-center gap-2 flex-1">
              <div className={`flex items-center gap-2 rounded-xl px-3 py-2 border transition-all ${step.done ? 'border-emerald-400/30 bg-emerald-500/10' : 'border-white/10 bg-white/5'}`}>
                {step.done ? <CheckCircle2 size={18} className="text-emerald-400" /> : <Icon size={18} className={step.color} />}
                <span className={`text-xs font-medium ${step.done ? 'text-emerald-300' : 'text-white/70'}`}>{step.label}</span>
              </div>
              {i < 3 && <div className={`h-px flex-1 ${step.done ? 'bg-emerald-400/40' : 'bg-white/10'}`} />}
            </div>
          );
        })}
      </div>

      <article ref={knowledgeSectionRef} className={`rounded-2xl border p-5 space-y-3 transition-all ${knowledgeDone ? 'border-emerald-400/20 bg-emerald-500/5' : 'border-knowledge/20 bg-knowledge/5'}`}>
        <div className="flex items-center gap-3">
          <div className={`step-dot h-8 w-8 ${knowledgeDone ? 'step-dot-done' : 'step-dot-active'}`}>
            {knowledgeDone ? '✓' : '1'}
          </div>
          <div>
            <p className="text-sm font-bold text-white">Knowledge — Analyse du CV</p>
            <p className="text-xs text-white/50">Le CV déposé à l'inscription est analysé automatiquement. Tu peux en uploader un autre si besoin.</p>
          </div>
        </div>
        <form className="flex flex-wrap gap-3 items-center" onSubmit={handleUploadCv}>
          <input type="file" accept=".txt,.pdf,.docx" onChange={(e) => setCvFile(e.target.files?.[0] ?? null)} />
          <button
            type="submit"
            disabled={!cvFile || loadingStep === 'knowledge'}
            className="inline-flex rounded-full bg-white text-midnight px-4 py-2 text-xs font-semibold hover:bg-mist transition disabled:opacity-60"
          >
            {loadingStep === 'knowledge' ? 'Upload...' : 'Uploader CV'}
          </button>
          {knowledgeDone && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-300/30 p-3 space-y-2 w-full">
              <p className="text-sm text-emerald-200 font-medium">
                ✓ CV analysé — Score global : {knowledgeScore !== null ? `${Math.round(knowledgeScore)}/100` : 'N/A'}
              </p>
              {knowledgeFiliere && (
                <div className="space-y-1">
                  <p className="text-xs text-white/60">Filière détectée :</p>
                  <p className="text-sm text-white font-bold">{knowledgeFiliere}</p>
                </div>
              )}
              {Object.keys(knowledgeTechDomains).length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-white/60">Domaines techniques :</p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(knowledgeTechDomains).map(([domain, hits]) => (
                      <span key={domain} className="rounded-full bg-knowledge/15 px-2.5 py-0.5 text-xs text-knowledge">
                        {domain}: {hits}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-xs text-white/50">
                Pipeline : Data Cleaning → NLTK Tokenization → Stemming → TF-IDF → KNN Similarity
              </p>
              {knowledgeSkills.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-white/60">Skills extraites ({knowledgeSkills.length}) :</p>
                  <div className="flex flex-wrap gap-1.5">
                    {knowledgeSkills.map((s) => (
                      <span key={s} className="rounded-full bg-aurora/15 px-2.5 py-0.5 text-xs text-aurora">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      </article>

      <article ref={attitudeSectionRef} className={`rounded-2xl border p-5 space-y-3 transition-all ${attitudeDone ? 'border-emerald-400/20 bg-emerald-500/5' : 'border-abilities/20 bg-abilities/5'}`}>
        <div className="flex items-center gap-3">
          <div className={`step-dot h-8 w-8 ${attitudeDone ? 'step-dot-done' : 'step-dot-active'}`}>
            {attitudeDone ? '✓' : '2'}
          </div>
          <div>
            <p className="text-sm font-bold text-white">Attitude — Questionnaire psychométrique</p>
            <p className="text-xs text-white/50">20 questions Likert 1-5. La caméra reste ouverte pendant le test.</p>
          </div>
        </div>

        {attitudeDone && psyResult ? (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-300/30 p-3 space-y-2">
            <p className="text-sm text-emerald-200">
              ✓ Questionnaire Likert terminé — Score&nbsp;: {Math.round(psyResult.overall_habits_score)}/100 ({psyResult.discipline_level})
            </p>
            <p className="text-xs text-emerald-100/80">Tes réponses ont bien été enregistrées.</p>
          </div>
        ) : (
          <>
            {psyLoading ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/60">
                Chargement des 20 questions Likert...
              </div>
            ) : psyError ? (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 space-y-2">
                <p className="text-xs text-rose-200">{psyError}</p>
                <button
                  type="button"
                  onClick={() => void loadPsychometricQuestions()}
                  className="inline-flex rounded-full bg-white text-midnight px-4 py-2 text-xs font-semibold hover:bg-mist transition"
                >
                  Réessayer
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitPsychometric} className="space-y-4">
                <div className="rounded-xl bg-habits/10 border border-habits/30 p-3">
                  <p className="text-xs font-semibold text-habits">Habits</p>
                  <p className="text-xs text-white/50 mt-1">
                    Réponds honnêtement sur l'échelle 1-5.
                  </p>
                </div>
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                  {psyQuestions.map((q, idx) => (
                    <div key={q.id} className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-2">
                      <p className="text-xs text-white/80">
                        <span className="text-white/40">Q{idx + 1}.</span> {q.text}
                      </p>
                      <p className="text-[10px] text-white/30 uppercase tracking-wider">{q.dimension} · {q.subscale}</p>
                      <div className="flex gap-1.5 flex-wrap">
                        {q.scale.labels.map((label: string, i: number) => (
                          <label key={i} className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] cursor-pointer border transition ${psyAnswers[q.id] === i + 1 ? 'border-habits/50 bg-habits/20 text-habits' : 'border-white/10 bg-white/5 text-white/60 hover:bg-white/10'}`}>
                            <input
                              type="radio"
                              name={`psy-${q.id}`}
                              value={i + 1}
                              checked={psyAnswers[q.id] === i + 1}
                              onChange={() => setPsyAnswers((prev) => ({ ...prev, [q.id]: i + 1 }))}
                              className="hidden"
                            />
                            <span>{i + 1}</span>
                            <span className="hidden sm:inline">{label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={psySubmitting || psyQuestions.length === 0 || Object.keys(psyAnswers).length < psyQuestions.length}
                    className="inline-flex rounded-full bg-white text-midnight px-4 py-2 text-xs font-semibold hover:bg-mist transition disabled:opacity-60"
                  >
                    {psySubmitting ? 'Évaluation...' : `Soumettre (${Object.keys(psyAnswers).length}/${psyQuestions.length})`}
                  </button>
                  {psyError && <p className="text-xs text-rose-300">{psyError}</p>}
                </div>
              </form>
            )}
          </>
        )}
      </article>

      <article ref={skillsSectionRef} className={`rounded-2xl border p-5 space-y-3 transition-all ${skillsDone ? 'border-emerald-400/20 bg-emerald-500/5' : 'border-skills/20 bg-skills/5'}`}>
        <div className="flex items-center gap-3">
          <div className={`step-dot h-8 w-8 ${skillsDone ? 'step-dot-done' : 'step-dot-active'}`}>
            {skillsDone ? '✓' : '3'}
          </div>
          <div>
            <p className="text-sm font-bold text-white">Skills — Exercice pratique</p>
            <p className="text-xs text-white/50">5 questions techniques dans ton domaine. La caméra reste ouverte pendant le test.</p>
            {knowledgeFiliere && (
              <p className="text-xs text-skills/80">Adapté à ta filière : {knowledgeFiliere}</p>
            )}
          </div>
        </div>
        <p className="text-xs text-white/60 ml-11">
          Exercice pratique : réponds aux questions techniques liées à ton domaine. Le système évalue tes réponses avec scoring sémantique.
        </p>

        {!selectedPracticalChallenge && practicalChallenges.length === 0 && (
          <p className="text-xs text-white/50 ml-11">
            {knowledgeDone
              ? 'Chargement des challenges adaptés à ton domaine...'
              : 'Upload ton CV d\'abord (étape 1) pour recevoir un exercice adapté à ta filière.'}
          </p>
        )}

        {practicalChallenges.length > 0 && (
          <form className="space-y-3" onSubmit={handleSubmitPracticalChallenge}>
            {/* Challenge selector */}
            <label className="block text-xs text-white/70 ml-11">
              Challenge
              <select
                value={selectedPracticalChallenge?.id ?? ''}
                onChange={(e) => {
                  const ch = practicalChallenges.find((c: any) => c.id === e.target.value);
                  setSelectedPracticalChallenge(ch ?? null);
                  if (ch) {
                    const init: Record<string, string> = {};
                    ch.test_cases?.forEach((tc: any) => { init[tc.name] = ''; });
                    setPracticalAnswers(init);
                  }
                  setPracticalResult(null);
                }}
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm"
              >
                {practicalChallenges.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.title} ({c.domain})</option>
                ))}
              </select>
            </label>

            {/* Challenge statement */}
            {selectedPracticalChallenge && (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2 ml-11">
                <p className="text-xs uppercase tracking-widest text-white/40">Énoncé</p>
                <pre className="whitespace-pre-wrap text-xs text-white/70">{selectedPracticalChallenge.statement}</pre>
                <p className="text-[10px] text-white/40">{selectedPracticalChallenge.domain} · {selectedPracticalChallenge.difficulty} · {selectedPracticalChallenge.estimated_time_minutes}min</p>
              </div>
            )}

            {/* Questions */}
            {selectedPracticalChallenge?.test_cases?.map((tc: any, idx: number) => (
              <div key={tc.name} className="space-y-2 ml-11">
                <p className="text-xs text-white/50 uppercase tracking-wider">
                  Q{idx + 1}: {tc.question}
                </p>
                <textarea
                  value={practicalAnswers[tc.name] ?? ''}
                  onChange={(e) => setPracticalAnswers((prev) => ({ ...prev, [tc.name]: e.target.value }))}
                  className="w-full min-h-[80px] rounded-xl border border-white/15 bg-black/20 p-3 text-sm text-white/90"
                  rows={3}
                  placeholder="Votre réponse..."
                />
              </div>
            ))}

            <div className="ml-11">
              <button
                type="submit"
                disabled={practicalLoading || !selectedPracticalChallenge}
                className="inline-flex rounded-full bg-white text-midnight px-4 py-2 text-xs font-semibold hover:bg-mist transition disabled:opacity-60"
              >
                {practicalLoading ? 'Évaluation...' : 'Soumettre & Évaluer'}
              </button>
            </div>

            {/* Results */}
            {practicalResult && (
              <div className={`rounded-2xl border p-4 ml-11 ${practicalResult.passed === practicalResult.total ? 'border-emerald-300/40 bg-emerald-500/10' : 'border-amber-300/40 bg-amber-500/10'}`}>
                <p className="text-sm font-semibold text-white">
                  Score : {Math.round(practicalResult.overall_score)}% — Tests : {practicalResult.passed}/{practicalResult.total}
                </p>
                <p className="text-xs text-white/60 mt-1">{practicalResult.recommendation}</p>
                <div className="mt-3 space-y-2">
                  {Array.isArray(practicalResult.results) && practicalResult.results.map((r: any) => (
                    <div key={r.name} className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <p className="text-xs text-white/80 font-medium">
                        {r.passed ? '✓' : '✗'} {r.name} <span className="text-white/40">({Math.round(r.score * 100)}%)</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {skillsDone && <span className="text-emerald-300 text-xs ml-11">Terminé ✓</span>}
            {!skillsDone && practicalResult && practicalResult.passed < practicalResult.total && (
              <span className="text-amber-200 text-xs ml-11">Améliore tes réponses pour passer tous les tests.</span>
            )}
          </form>
        )}
      </article>

      <article ref={habitsSectionRef} className={`rounded-2xl border p-5 space-y-3 transition-all ${interviewDone ? 'border-emerald-400/20 bg-emerald-500/5' : 'border-habits/20 bg-habits/5'}`}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className={`step-dot h-8 w-8 ${interviewDone ? 'step-dot-done' : 'step-dot-active'}`}>
              {interviewDone ? '✓' : '4'}
            </div>
            <div>
              <p className="text-sm font-bold text-white">Habits — Entretien face caméra</p>
              <p className="text-xs text-white/60">Réponds uniquement à l’oral. La transcription s’affiche automatiquement et la caméra reste active pendant tout l’entretien.</p>
            </div>
          </div>
          <span className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-white/70">
            {currentInterviewIndex + 1}/{interviewQuestions.length}
          </span>
        </div>

        {interviewAnalysisLoading && (
          <div className="rounded-2xl border border-cyan-300/30 bg-cyan-500/10 p-4 text-sm text-cyan-100">
            Analyse multimodale Habits en cours...
          </div>
        )}

        {!interviewAnalysisLoading && currentInterviewQuestion && currentInterviewResponse && !interviewDone && (
          <div className="space-y-4">
            {/* Continuous recorder — no key change, stays mounted */}
            <WebcamAudioRecorder
              key="continuous-habits-recorder"
              title="Habits — Enregistrement continu"
              ref={interviewRecorderRef}
              onTranscriptChange={handleInterviewTranscriptChange}
              onRecordingStateChange={handleInterviewRecordingStateChange}
              onFaceDetectionChange={handleFaceDetectionChange}
              onVoiceActivity={handleInterviewVoiceActivity}
              onSpeechSupportChange={handleSpeechSupportChange}
              onCaptureComplete={handleInterviewCaptureComplete}
            />

            {browserAttentionEvents.length > 0 && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                Attention détectée : {browserAttentionEvents.length} événement(s) de focus/onglet hors entretien.
              </div>
            )}

            {continuousAudioSegments.length > 0 && (
              <div className="rounded-xl bg-habits/10 border border-habits/30 p-2 text-xs text-habits">
                ✓ {continuousAudioSegments.length} segment(s) audio capturé(s) · {continuousVideoFrames.length} frames vidéo
              </div>
            )}

            <div className="space-y-4 rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-widest text-habits/60">
                  Question {currentInterviewIndex + 1} / {interviewQuestions.length}
                </p>
                <p className="text-sm font-medium text-white">{currentInterviewQuestion.question_text}</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/70 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold ${voiceBadgeClass}`}>
                    <span className={`h-2.5 w-2.5 rounded-full ${voiceDetected ? 'bg-emerald-300 animate-pulse' : 'bg-rose-300'}`} />
                    {voiceDetected ? 'Voix détectée' : 'En attente de voix'}
                  </span>
                  <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                    faceTrackingStatus === 'detected' || faceTrackingStatus === 'moving'
                      ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-100'
                      : faceTrackingStatus === 'missing'
                        ? 'border-rose-400/30 bg-rose-500/10 text-rose-100'
                        : 'border-white/10 bg-white/5 text-white/70'
                  }`}>
                    <span className={`h-2.5 w-2.5 rounded-full ${faceTrackingStatus === 'detected' ? 'bg-emerald-300' : faceTrackingStatus === 'moving' ? 'bg-cyan-300 animate-pulse' : faceTrackingStatus === 'missing' ? 'bg-rose-300' : 'bg-slate-400'}`} />
                    {faceTrackingStatus === 'detected'
                      ? 'Visage détecté'
                      : faceTrackingStatus === 'moving'
                        ? 'Visage en mouvement'
                        : faceTrackingStatus === 'missing'
                          ? 'Visage absent'
                          : faceTrackingStatus === 'unsupported'
                            ? 'Visage non supporté'
                            : 'Recherche visage'}
                  </span>
                  <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold ${attentionBadgeClass}`}>
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      attentionStatus === 'ok'
                        ? 'bg-emerald-300 animate-pulse'
                        : attentionStatus === 'moving'
                          ? 'bg-cyan-300 animate-pulse'
                          : attentionStatus === 'face_missing'
                            ? 'bg-rose-300'
                            : attentionStatus === 'off_focus'
                              ? 'bg-amber-300 animate-pulse'
                              : 'bg-slate-400'
                    }`} />
                    {attentionStatus === 'ok'
                      ? 'Attention OK'
                      : attentionStatus === 'moving'
                        ? 'Attention en mouvement'
                        : attentionStatus === 'face_missing'
                          ? 'Attention réduite'
                          : attentionStatus === 'off_focus'
                            ? 'Hors focus'
                            : attentionStatus === 'unsupported'
                              ? 'Attention non supportée'
                              : 'Analyse attention'}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-[11px] text-white/70">
                    <Sparkles className={`h-3.5 w-3.5 text-cyan-300 ${voiceActivityStamp ? 'animate-pulse' : ''}`} />
                    {currentInterviewWordCount} mot{currentInterviewWordCount > 1 ? 's' : ''}
                  </span>
                </div>
                <p className="flex items-center gap-2 text-white/50 uppercase tracking-widest">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                  Ta réponse — voix transcrite ou texte saisi
                </p>
                <textarea
                  value={currentInterviewDraft}
                  onChange={(event) => setCurrentInterviewDraft(event.target.value)}
                  rows={3}
                  placeholder={speechSupported === false
                    ? 'Ton navigateur ne transcrit pas la voix : tape ta réponse ici (l’audio reste enregistré et analysé).'
                    : 'Parle : la transcription apparaît ici. Tu peux aussi modifier ou taper ta réponse.'}
                  className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white/90 placeholder-white/30 outline-none focus:border-cyan-400/50"
                />
                {speechSupported === false && (
                  <p className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
                    Firefox ne fournit pas la transcription vocale — l’audio est quand même enregistré pour l’analyse prosodique.
                    Tu peux taper ta réponse ci-dessus ou passer directement à la question suivante.
                  </p>
                )}
                <div className="flex items-center gap-1.5 pt-1">
                  <span className={`h-2 w-2 rounded-full ${voiceDetected ? 'bg-emerald-300 animate-pulse' : 'bg-rose-300'}`} />
                  <span className="h-1.5 w-10 rounded-full bg-white/10 overflow-hidden">
                    <span className={`block h-full rounded-full ${voiceDetected ? 'bg-emerald-300 w-full animate-pulse' : 'bg-rose-300 w-2/3'}`} />
                  </span>
                  <span className="text-[11px] text-white/45">test micro</span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2">
                  <div>
                    <p className={`text-[11px] font-semibold ${voiceDetected ? 'text-emerald-200' : 'text-rose-200'}`}>
                      {voiceDetected ? 'Micro en écoute' : 'Micro en attente'}
                    </p>
                    <p className="text-[10px] text-white/40">
                      {voiceDetected ? 'La transcription reçoit du texte en continu, avec une légère latence possible' : 'Parle pour voir le texte apparaître ici'}
                    </p>
                  </div>
                  <div className="flex items-end gap-1.5 h-6" aria-hidden="true">
                    {[0, 1, 2].map((bar) => (
                      <span
                        key={bar}
                        className={`w-1.5 rounded-full transition-all duration-300 ${
                          voiceDetected
                            ? 'bg-emerald-300 animate-pulse'
                            : 'bg-rose-300/40'
                        }`}
                        style={{
                          height: voiceDetected
                            ? `${50 + bar * 22}%`
                            : `${22 + bar * 10}%`,
                          animationDelay: voiceDetected ? `${bar * 120}ms` : '0ms',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[11px] text-white/70">
                  <p className="font-semibold text-white/80">Signal attention</p>
                  <p className="mt-1 text-white/50">
                    {latestBrowserAttentionEvent
                      ? `${latestBrowserAttentionEvent.event_type ?? 'focus'} · il y a ${latestBrowserAttentionElapsed ?? 0}s`
                      : attentionStatus === 'ok'
                        ? 'Caméra et onglet stables.'
                        : attentionStatus === 'moving'
                          ? 'Le visage bouge, mais le focus reste stable.'
                          : attentionStatus === 'face_missing'
                            ? 'Le visage n’est pas visible sur les dernières frames.'
                            : attentionStatus === 'unsupported'
                              ? 'Le navigateur ne fournit pas cette détection.'
                              : 'En attente d’un signal d’attention.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs text-white/60">
                  {currentInterviewTranscript.length > 0 && `Transcrit: ${currentInterviewTranscript.length} chars`}
                </div>
                <button
                  type="button"
                  onClick={handleNextInterviewQuestion}
                  disabled={interviewAnalysisLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-midnight shadow-lg shadow-cyan-950/20 transition hover:bg-mist disabled:cursor-not-allowed disabled:bg-white/30 disabled:text-white/70 sm:w-auto"
                >
                  <Mic className="h-3.5 w-3.5" />
                  {currentInterviewIndex < interviewQuestions.length - 1 ? 'Question suivante' : "Analyser l'entretien"}
                </button>
              </div>

              <p className="text-xs text-yellow-300/80">
                Parle à voix haute ou tape ta réponse, puis clique sur « Question suivante » — tu peux aussi passer sans répondre.
              </p>
            </div>
          </div>
        )}

        {interviewAnalysis && (
          <div className="space-y-4">
            <HabitsResultsView analysis={interviewAnalysis} />
            {interviewAnalysis.attention_summary && (
              <div className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-4 text-sm text-amber-50">
                <p className="font-semibold text-amber-100">Surveillance d’attention</p>
                <ul className="mt-2 space-y-1 text-xs text-amber-50/80">
                  {interviewAnalysis.attention_summary.alerts?.map((alert) => (
                    <li key={alert}>• {alert}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 flex-wrap rounded-2xl border border-white/10 bg-white/5 p-4">
              <div>
                <p className="text-sm font-medium text-white">Entretien Habits terminé</p>
                <p className="text-xs text-white/60">Dernière étape du parcours KASH — ton résultat global est prêt à être calculé.</p>
              </div>
            </div>
          </div>
        )}

        {interviewDone && <span className="text-emerald-300 text-xs">Terminé</span>}
      </article>

      {allDone && !kashResult && (
        <div className="rounded-2xl border border-emerald-300/40 bg-emerald-50 p-5 animate-fade-in">
          <p className="text-emerald-700 text-sm font-bold">✓ Les 4 tests KASH sont complétés.</p>
          <button
            type="button"
            onClick={async () => {
              setGeneratingInsights(true);
              setError(null);
              try {
                const data = await generateIntelligenceAssessment({ industry: 'technology', career_goals: ['software_engineer'] });
                setKashResult(data);
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Échec génération résultat');
              } finally {
                setGeneratingInsights(false);
              }
            }}
            disabled={generatingInsights}
            className="btn-gradient mt-3 disabled:opacity-60"
          >
            {generatingInsights ? 'Calcul du résultat...' : 'Voir mon résultat KASH'}
            <span aria-hidden>→</span>
          </button>
        </div>
      )}

      {kashResult && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-6 space-y-6 animate-fade-in">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Résultat KASH</p>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                Score global : {Math.round(kashResult.kash_score?.overall_score ?? 0)}/100
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Stage : {kashResult.kash_score?.career_stage ?? '—'} · Confiance : {Math.round((kashResult.kash_score?.confidence ?? 0) * 100)}%
              </p>
            </div>
          </div>

          {/* K-A-S-H tiles */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { key: 'K', label: 'Knowledge', score: kashResult.kash_score?.knowledge_score ?? knowledgeScore ?? 0, sub: 'Analyse du CV', color: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
              { key: 'A', label: 'Attitude', score: kashResult.kash_score?.attitude_score ?? 0, sub: 'Questionnaire psycho', color: 'border-violet-200 bg-violet-50 text-violet-800' },
              { key: 'S', label: 'Skills', score: kashResult.kash_score?.skills_score ?? 0, sub: 'Exercice pratique', color: 'border-amber-200 bg-amber-50 text-amber-800' },
              { key: 'H', label: 'Habits', score: kashResult.kash_score?.habits_score ?? 0, sub: 'Entretien caméra', color: 'border-sky-200 bg-sky-50 text-sky-800' },
            ].map((tile) => (
              <div key={tile.key} className={`rounded-xl border p-4 text-center ${tile.color}`}>
                <p className="text-2xl font-extrabold">{tile.key}</p>
                <p className="text-xs font-semibold uppercase tracking-wider">{tile.label}</p>
                <p className="mt-2 text-xl font-bold">{Math.round(tile.score)}<span className="text-sm font-medium">/100</span></p>
                <p className="text-[11px] opacity-70 mt-1">{tile.sub}</p>
              </div>
            ))}
          </div>

          {/* Weak points + recommendations */}
          {(kashResult.kash_score?.improvement_areas?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-800">Points à améliorer</p>
              <ul className="mt-2 space-y-1 text-sm text-amber-900">
                {kashResult.kash_score.improvement_areas.map((area: string) => (
                  <li key={area}>• {area}</li>
                ))}
              </ul>
            </div>
          )}

          {(kashResult.kash_score?.recommendations?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
              <p className="text-sm font-semibold text-indigo-800">Recommandations pour progresser</p>
              <ul className="mt-2 space-y-1.5 text-sm text-indigo-900">
                {kashResult.kash_score.recommendations.map((rec: string) => (
                  <li key={rec}>→ {rec}</li>
                ))}
              </ul>
            </div>
          )}

          {(kashResult.kash_score?.strengths?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-800">Points forts</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {kashResult.kash_score.strengths.map((s: string) => (
                  <span key={s} className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">{s}</span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3 flex-wrap">
            <a href="/intelligence/insights" className="btn-ghost">Voir le détail des insights →</a>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-rose-600">{error}</p>}
    </section>
  );
}
