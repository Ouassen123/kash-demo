'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { AttitudeIcon, HabitsIcon, KnowledgeIcon, SkillsIcon } from '@/components/ui/icons';
import { Meter } from '@/components/ui/meter';
import { AssistantPopup } from '@/components/onboarding/assistant-popup';
import { TagList } from '@/components/results/panels';
import { label } from '@/lib/labels';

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
import type { MediaChoice } from '@/lib/media';
import { CameraCheck } from './camera-check';
import { WebcamAudioRecorder } from './WebcamAudioRecorder';
import type { WebcamAudioRecorderHandle } from './WebcamAudioRecorder';
import { HabitsResultsView } from './HabitsResultsView';

const interviewQuestions = [
  { id: 'q1', question_text: 'Présente ton objectif académique ou professionnel principal.' },
  { id: 'q2', question_text: 'Décris un défi que tu as résolu et ce que tu as appris.' },
  { id: 'q3', question_text: 'Quelles compétences veux-tu améliorer dans les 3 prochains mois ?' },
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

  const attitudeSectionRef = useRef<HTMLElement | null>(null);
  const skillsSectionRef = useRef<HTMLElement | null>(null);
  const habitsSectionRef = useRef<HTMLElement | null>(null);
  const scrollToSection = (section: RefObject<HTMLElement>) => section.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const loadPsychometricQuestions = useCallback(async () => {
    setPsyLoading(true);
    setPsyError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/habits/psychometric/questions`);
      if (!res.ok) {
        throw new Error(`Le questionnaire n’a pas pu être chargé (erreur ${res.status}).`);
      }
      const questions = await res.json();
      setPsyQuestions(Array.isArray(questions) ? questions : []);
    } catch (err) {
      setPsyError(err instanceof Error ? err.message : 'Le questionnaire n’a pas pu être chargé.');
    } finally {
      setPsyLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPsychometricQuestions();
  }, [loadPsychometricQuestions]);

  // Une étape terminée ouvre la suivante ; chacune reste accessible en cliquant sur son titre.
  const [openSteps, setOpenSteps] = useState<Record<number, boolean>>({ 1: true });
  const toggleStep = (step: number) => setOpenSteps((prev) => ({ ...prev, [step]: !prev[step] }));
  useEffect(() => {
    const unlocked = [knowledgeDone && 2, attitudeDone && 3, skillsDone && 4].filter(Boolean) as number[];
    if (!unlocked.length) return;
    setOpenSteps((prev) => unlocked.reduce((next, step) => ({ ...next, [step]: true }), prev));
  }, [knowledgeDone, attitudeDone, skillsDone]);

  // Attitude n'affiche qu'un score : on passe directement à Skills. Les autres étapes ont un résultat à lire.
  useEffect(() => {
    if (attitudeDone && skillsSectionRef.current) {
      setTimeout(() => skillsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  }, [attitudeDone]);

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
      setPsyError(`Il reste ${psyQuestions.length - answered} affirmation(s) à noter.`);
      return;
    }
    setPsySubmitting(true);
    setPsyError(null);
    try {
      const responses = Object.entries(psyAnswers).map(([qid, answer]) => ({ question_id: qid, answer }));
      const token = localStorage.getItem('kash_token');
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
        setPsyError(typeof data.detail === 'string' ? data.detail : 'L’envoi de tes réponses a échoué. Réessaie.');
      }
    } catch (err) {
      setPsyError(err instanceof Error ? err.message : 'L’envoi de tes réponses a échoué. Réessaie.');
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
  // Renseigné une fois l'essai caméra réussi ; les questions s'affichent alors.
  const [mediaChoice, setMediaChoice] = useState<MediaChoice | null>(null);
  const [pendingFinalAnalysis, setPendingFinalAnalysis] = useState(false);
  const pendingFinalResponsesRef = useRef<InterviewQuestionState[] | null>(null);
  const [interviewRecorderRunning, setInterviewRecorderRunning] = useState(false);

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

  const currentInterviewQuestion = interviewQuestions[currentInterviewIndex] ?? null;
  const currentInterviewResponse = interviewResponses[currentInterviewIndex] ?? null;
  const completedCount = [knowledgeDone, attitudeDone, skillsDone, interviewDone].filter(Boolean).length;
  const allDone = completedCount === 4;
  const currentInterviewTranscript = currentInterviewDraft.trim();
  const currentInterviewWordCount = currentInterviewTranscript ? currentInterviewTranscript.split(/\s+/).filter(Boolean).length : 0;
  const voiceDetected = interviewRecorderRunning || currentInterviewWordCount > 0;
  const interviewReady = useMemo(() => {
    return currentInterviewTranscript.length >= 10;
  }, [currentInterviewTranscript]);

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
  }, []);

  const handleInterviewRecordingStateChange = useCallback((isRecording: boolean) => {
    setInterviewRecorderRunning(isRecording);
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
      setError(err instanceof Error ? err.message : 'L’analyse de l’entretien a échoué. Réessaie.');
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
    if (!interviewReady) return;

    updateCurrentInterviewResponse({
      answer_text: currentInterviewDraft.trim(),
    });

    if (currentInterviewIndex < interviewQuestions.length - 1) {
      interviewRecorderRef.current?.resetTranscript();
      setCurrentInterviewDraft('');
      setCurrentInterviewIndex((value) => value + 1);
      return;
    }

    const finalResponses = interviewResponses.map((response, index) => (
      index === currentInterviewIndex
        ? { ...response, answer_text: currentInterviewDraft.trim() }
        : response
    ));
    // Déjà en pause : tout l'enregistrement est là, rien d'autre ne déclenchera l'analyse.
    if (!interviewRecorderRef.current?.hasPendingCapture()) {
      void submitHabitsInterview(finalResponses);
      return;
    }
    pendingFinalResponsesRef.current = finalResponses;
    setPendingFinalAnalysis(true);
    interviewRecorderRef.current?.stopRecording();
  }, [currentInterviewDraft, currentInterviewIndex, currentInterviewQuestion, currentInterviewResponse, interviewReady, interviewResponses, submitHabitsInterview, updateCurrentInterviewResponse]);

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

      // Auto-load practical challenges adapted to detected domain
      try {
        const domains = ks.detected_tech_domains ?? {};
        const topDomain = Object.entries(domains)
          .sort(([, a]: any, [, b]: any) => b - a)[0];

        let challengeDomain = '';
        if (topDomain) {
          const domainKey = topDomain[0];
          const domainMap: Record<string, string> = {
            electrical: 'electrical', mechanical: 'mechanical',
            quality: 'quality', logistics: 'logistics', management: 'management',
            software: 'management',
          };
          challengeDomain = domainMap[domainKey] ?? domainKey;
        }

        const challengesUrl = challengeDomain
          ? `${API_BASE_URL}/skills/practical/challenges?domain=${challengeDomain}`
          : `${API_BASE_URL}/skills/practical/challenges`;
        const token = typeof window !== 'undefined' ? localStorage.getItem('kash_token') : null;
        const res = await fetch(challengesUrl, {
          headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        });
        if (res.ok) {
          const challenges = await res.json();
          setPracticalChallenges(challenges);
          if (challenges.length > 0) {
            setSelectedPracticalChallenge(challenges[0]);
            const init: Record<string, string> = {};
            challenges[0].test_cases?.forEach((tc: any) => { init[tc.name] = ''; });
            setPracticalAnswers(init);
          }
        }
      } catch (e) {
        // Fallback: load all practical challenges
        try {
          const token2 = typeof window !== 'undefined' ? localStorage.getItem('kash_token') : null;
          const res = await fetch(`${API_BASE_URL}/skills/practical/challenges`, {
            headers: { ...(token2 ? { Authorization: `Bearer ${token2}` } : {}) },
          });
          if (res.ok) {
            const challenges = await res.json();
            setPracticalChallenges(challenges);
            if (challenges.length > 0) {
              setSelectedPracticalChallenge(challenges[0]);
              const init: Record<string, string> = {};
              challenges[0].test_cases?.forEach((tc: any) => { init[tc.name] = ''; });
              setPracticalAnswers(init);
            }
          }
        } catch {}
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ton CV n’a pas pu être envoyé. Réessaie.');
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
      if (!res.ok) {
        setError(typeof data.detail === 'string' ? data.detail : 'L’envoi du cas pratique a échoué. Réessaie.');
        return;
      }
      setPracticalResult(data);
      if (data.passed === data.total) {
        setSkillsDone(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'L’envoi du cas pratique a échoué. Réessaie.');
    } finally {
      setPracticalLoading(false);
    }
  }

  const answeredCount = Object.keys(psyAnswers).length;
  const alertBox = error && (
    <p role="alert" className="rounded-lg bg-danger-tint px-4 py-3 text-danger">
      {error}
    </p>
  );

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-start justify-between gap-4">
          <h1 className="page-title">Ton bilan KASH</h1>
          <AssistantPopup />
        </div>
        <p className="mt-2 text-ink-soft">Quatre étapes, à faire dans l’ordre. Garde cette page ouverte jusqu’au résultat.</p>
        <div className="mt-5" role="status">
          <p className="mb-2 text-sm font-medium">
            {completedCount === 0 ? 'Première étape' : `${completedCount} étape${completedCount > 1 ? 's' : ''} sur 4 terminée${completedCount > 1 ? 's' : ''}`}
          </p>
          <Meter value={completedCount * 25} label="Progression du bilan" tone="positive" />
        </div>
      </header>

      <Step
        number={1}
        title="Knowledge"
        summary="Tes connaissances, à partir de ton CV"
        icon={KnowledgeIcon}
        tile="bg-knowledge-tint text-knowledge"
        done={knowledgeDone}
        open={!!openSteps[1]}
        onToggle={toggleStep}
      >
        {knowledgeDone && (
          <Result title={knowledgeScore !== null ? `Score : ${Math.round(knowledgeScore)} / 100` : 'CV analysé'}>
            {knowledgeFiliere && (
              <p>
                Filière détectée : <strong className="font-semibold">{knowledgeFiliere}</strong>
              </p>
            )}
            {Object.keys(knowledgeTechDomains).length > 0 && (
              <p>
                Domaines techniques :{' '}
                {Object.keys(knowledgeTechDomains)
                  .map(label)
                  .join(', ')}
              </p>
            )}
          </Result>
        )}
        {knowledgeSkills.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-3 font-semibold">{knowledgeSkills.length} compétences trouvées</h3>
            <TagList items={knowledgeSkills} empty="" />
          </div>
        )}
        {knowledgeDone && (
          <button type="button" onClick={() => scrollToSection(attitudeSectionRef)} className="btn-primary mt-5">
            Passer à Attitude
          </button>
        )}
        <form className={`flex flex-col items-start gap-4 ${knowledgeDone ? 'mt-6 border-t border-line pt-5' : ''}`} onSubmit={handleUploadCv}>
          <label htmlFor="cv" className="font-medium">
            {knowledgeDone ? 'Envoyer un autre CV' : 'Choisis ton CV'}
          </label>
          <input id="cv" type="file" accept=".txt,.pdf,.docx" onChange={(e) => setCvFile(e.target.files?.[0] ?? null)} />
          <button type="submit" disabled={!cvFile || loadingStep === 'knowledge'} className={knowledgeDone ? 'btn-secondary' : 'btn-primary'}>
            {loadingStep === 'knowledge' ? 'Analyse en cours…' : 'Analyser mon CV'}
          </button>
        </form>
      </Step>

      <Step
        number={2}
        title="Attitude"
        summary="Ta façon d’être, en 20 affirmations à noter de 1 à 5"
        icon={AttitudeIcon}
        tile="bg-abilities-tint text-abilities"
        done={attitudeDone}
        open={!!openSteps[2]}
        onToggle={toggleStep}
        sectionRef={attitudeSectionRef}
      >
        {attitudeDone && psyResult ? (
          <Result title={`Score : ${Math.round(psyResult.overall_habits_score)} / 100`}>Tes réponses sont enregistrées.</Result>
        ) : psyLoading ? (
          <p role="status" className="text-ink-soft">
            Chargement des affirmations…
          </p>
        ) : psyQuestions.length === 0 ? (
          <div className="space-y-4">
            <p role="alert" className="text-danger">
              {psyError ?? 'Aucune affirmation disponible.'}
            </p>
            <button type="button" onClick={() => void loadPsychometricQuestions()} className="btn-secondary">
              Réessayer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitPsychometric}>
            <p className="text-ink-soft">Réponds spontanément, il n’y a pas de bonne réponse.</p>
            <ol className="mt-4">
              {psyQuestions.map((q, idx) => (
                <li key={q.id} className="border-t border-line py-5 first:border-t-0">
                  <fieldset>
                    <legend className="font-medium">
                      {idx + 1}. {q.text}
                    </legend>
                    <div className="mt-3 grid grid-cols-5 gap-2">
                      {q.scale.labels.map((text: string, i: number) => (
                        <label
                          key={text}
                          className="flex min-h-[48px] cursor-pointer items-center justify-center rounded-lg border border-line-strong font-semibold transition-colors hover:bg-sunken has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#8b5cf6]"
                        >
                          <input
                            type="radio"
                            name={`psy-${q.id}`}
                            value={i + 1}
                            checked={psyAnswers[q.id] === i + 1}
                            onChange={() => setPsyAnswers((prev) => ({ ...prev, [q.id]: i + 1 }))}
                            className="sr-only"
                          />
                          <span aria-hidden>{i + 1}</span>
                          <span className="sr-only">{text}</span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-1.5 flex justify-between gap-4 text-sm text-ink-faint" aria-hidden>
                      <span>{q.scale.labels[0]}</span>
                      <span className="text-right">{q.scale.labels[q.scale.labels.length - 1]}</span>
                    </div>
                  </fieldset>
                </li>
              ))}
            </ol>
            <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-b-xl border-t border-line bg-surface px-5 py-3 sm:-mx-6 sm:-mb-6 sm:px-6">
              <button type="submit" disabled={psySubmitting || answeredCount < psyQuestions.length} className="btn-primary">
                {psySubmitting ? 'Envoi…' : 'Valider mes réponses'}
              </button>
              <span className="text-sm text-ink-soft tabular-nums">
                {answeredCount} sur {psyQuestions.length}
              </span>
              {psyError && (
                <p role="alert" className="text-sm text-danger">
                  {psyError}
                </p>
              )}
            </div>
          </form>
        )}
      </Step>

      <Step
        number={3}
        title="Skills"
        summary={knowledgeFiliere ? `Ce que tu sais faire, sur un cas pratique : ${knowledgeFiliere}` : 'Ce que tu sais faire, sur un cas pratique'}
        icon={SkillsIcon}
        tile="bg-skills-tint text-skills"
        done={skillsDone}
        open={!!openSteps[3]}
        onToggle={toggleStep}
        sectionRef={skillsSectionRef}
      >
        {practicalChallenges.length === 0 ? (
          <p className="text-ink-soft">
            {knowledgeDone
              ? 'Aucun cas pratique n’a pu être chargé pour ta filière. Renvoie ton CV à l’étape 1 pour réessayer.'
              : 'Envoie d’abord ton CV (étape 1) : le cas pratique dépend de ta filière.'}
          </p>
        ) : (
          <form className="space-y-6" onSubmit={handleSubmitPracticalChallenge}>
            {practicalChallenges.length > 1 && (
              <div>
                <label htmlFor="challenge" className="block font-medium">
                  Cas pratique
                </label>
                <select
                  id="challenge"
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
                  className="field mt-2 w-full"
                >
                  {practicalChallenges.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedPracticalChallenge && (
              <div className="rounded-lg bg-sunken p-4">
                <h3 className="font-semibold">{selectedPracticalChallenge.title}</h3>
                <p className="mt-2 whitespace-pre-wrap">{selectedPracticalChallenge.statement}</p>
                <p className="mt-3 text-sm text-ink-faint">
                  Difficulté : {label(selectedPracticalChallenge.difficulty).toLowerCase()}, environ {selectedPracticalChallenge.estimated_time_minutes} min
                </p>
              </div>
            )}

            {selectedPracticalChallenge?.test_cases?.map((tc: any, idx: number) => (
              <div key={tc.name}>
                <label htmlFor={`reponse-${tc.name}`} className="block font-medium">
                  {idx + 1}. {tc.question}
                </label>
                <textarea
                  id={`reponse-${tc.name}`}
                  value={practicalAnswers[tc.name] ?? ''}
                  onChange={(e) => setPracticalAnswers((prev) => ({ ...prev, [tc.name]: e.target.value }))}
                  className="field mt-2 w-full"
                  rows={4}
                />
              </div>
            ))}

            <button type="submit" disabled={practicalLoading || !selectedPracticalChallenge} className={skillsDone ? 'btn-secondary' : 'btn-primary'}>
              {practicalLoading ? 'Évaluation en cours…' : 'Envoyer mes réponses'}
            </button>

            {practicalResult && Array.isArray(practicalResult.results) && (
              <div
                role="status"
                className={`rounded-lg p-4 ${practicalResult.passed === practicalResult.total ? 'bg-positive-tint text-positive' : 'bg-warning-tint text-warning'}`}
              >
                <p className="font-semibold">
                  Score : {Math.round(practicalResult.overall_score)} / 100, {practicalResult.passed} réponse(s) validée(s) sur {practicalResult.total}
                </p>
                {practicalResult.recommendation && <p className="mt-1">{label(practicalResult.recommendation)}</p>}
                <ul className="mt-2 text-sm">
                  {practicalResult.results.map((r: any) => (
                    <li key={r.name}>
                      {label(r.name)} : {r.passed ? 'validé' : 'à revoir'} ({Math.round(r.score * 100)} %)
                    </li>
                  ))}
                </ul>
                {skillsDone && (
                  <button type="button" onClick={() => scrollToSection(habitsSectionRef)} className="btn-primary mt-4">
                    Passer à Habits
                  </button>
                )}
                {practicalResult.passed < practicalResult.total && <p className="mt-2">Complète les réponses à revoir, puis renvoie-les.</p>}
              </div>
            )}
          </form>
        )}
      </Step>

      <Step
        number={4}
        title="Habits"
        summary="Tes habitudes, dans un entretien de 3 questions face à la caméra"
        icon={HabitsIcon}
        tile="bg-habits-tint text-habits"
        done={interviewDone}
        open={!!openSteps[4]}
        onToggle={toggleStep}
        sectionRef={habitsSectionRef}
      >
        {interviewAnalysisLoading && (
          <p role="status" className="rounded-lg bg-brand-tint px-4 py-3 text-brand">
            Analyse de ton entretien en cours…
          </p>
        )}

        {/* Démonté quand l'étape est repliée : la caméra s'éteint avec lui. */}
        {!interviewDone && !mediaChoice && openSteps[4] && <CameraCheck onReady={setMediaChoice} />}

        {!interviewAnalysisLoading && mediaChoice && currentInterviewQuestion && currentInterviewResponse && !interviewDone && (
          <div className="space-y-5">
            <div>
              <p className="label">
                Question {currentInterviewIndex + 1} sur {interviewQuestions.length}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold leading-snug">{currentInterviewQuestion.question_text}</h3>
            </div>

            {/* Un seul enregistreur, monté pour les trois questions. */}
            <WebcamAudioRecorder
              key="continuous-habits-recorder"
              title="Enregistrement de l’entretien"
              devices={mediaChoice}
              ref={interviewRecorderRef}
              onTranscriptChange={handleInterviewTranscriptChange}
              onRecordingStateChange={handleInterviewRecordingStateChange}
              onCaptureComplete={handleInterviewCaptureComplete}
            />

            <div className="rounded-lg bg-sunken p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-semibold">Ta réponse</h4>
                <span className={`flex items-center gap-2 text-sm ${voiceDetected ? 'text-positive' : 'text-ink-faint'}`}>
                  <span className={`h-2 w-2 rounded-full ${voiceDetected ? 'bg-positive' : 'bg-line-strong'}`} aria-hidden />
                  {voiceDetected ? `Micro actif, ${currentInterviewWordCount} mot${currentInterviewWordCount > 1 ? 's' : ''}` : 'Micro en attente'}
                </span>
              </div>
              <p className={`mt-2 ${currentInterviewTranscript ? '' : 'text-ink-faint'}`}>
                {currentInterviewTranscript || 'Démarre l’entretien et parle : le texte s’affiche ici avec un léger délai.'}
              </p>
            </div>

            <p className="text-sm text-ink-faint">
              La caméra reste active pendant tout l’entretien, et les changements d’onglet sont pris en compte dans l’analyse
              {browserAttentionEvents.length > 0 ? ` (${browserAttentionEvents.length} relevé${browserAttentionEvents.length > 1 ? 's' : ''}).` : '.'}
            </p>

            <button
              type="button"
              onClick={handleNextInterviewQuestion}
              disabled={!interviewReady || interviewAnalysisLoading}
              className={`${interviewReady ? 'btn-primary' : 'btn-secondary'} w-full sm:w-auto`}
            >
              {currentInterviewIndex < interviewQuestions.length - 1 ? 'Question suivante' : 'Terminer l’entretien'}
            </button>
          </div>
        )}

        {interviewAnalysis && <HabitsResultsView analysis={interviewAnalysis} />}
      </Step>

      {alertBox}

      {allDone && (
        <section className="rounded-xl bg-brand p-6 text-white sm:p-8">
          <h2 className="font-display text-2xl font-semibold">Bravo, ton bilan est complet</h2>
          <p className="mt-2 text-white/90">Il ne reste qu’à calculer ton score global et tes pistes de métiers.</p>
          <button
            type="button"
            onClick={async () => {
              setGeneratingInsights(true);
              setError(null);
              try {
                await generateIntelligenceAssessment({ industry: 'technology', career_goals: ['software_engineer'] });
                window.location.href = '/intelligence/insights';
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Le calcul du résultat a échoué. Réessaie.');
              } finally {
                setGeneratingInsights(false);
              }
            }}
            disabled={generatingInsights}
            className="btn-accent mt-5 w-full sm:w-auto"
          >
            {generatingInsights ? 'Calcul en cours…' : 'Voir mon résultat'}
          </button>
        </section>
      )}
    </div>
  );
}

function Result({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg bg-positive-tint p-4 text-positive">
      <p className="font-semibold">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Step({
  number,
  title,
  summary,
  icon: Icon,
  tile,
  done,
  open,
  onToggle,
  sectionRef,
  children,
}: {
  number: number;
  title: string;
  summary: string;
  icon: typeof AttitudeIcon;
  tile: string;
  done: boolean;
  open: boolean;
  onToggle: (step: number) => void;
  sectionRef?: RefObject<HTMLElement>;
  children: ReactNode;
}) {
  return (
    <section ref={sectionRef} className="panel scroll-mt-20" aria-labelledby={`etape-${number}`}>
      <h2 id={`etape-${number}`}>
        <button
          type="button"
          onClick={() => onToggle(number)}
          aria-expanded={open}
          aria-controls={`etape-${number}-contenu`}
          className="flex w-full items-center gap-4 rounded-xl p-5 text-left hover:bg-sunken sm:p-6"
        >
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${done ? 'bg-positive text-white' : tile}`}>
            {done ? <Check size={24} aria-hidden /> : <Icon />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-semibold">
              {number}. {title}
            </span>
            <span className="block text-sm text-ink-faint">{done ? 'Terminé' : summary}</span>
          </span>
          <ChevronDown size={20} aria-hidden className={`shrink-0 text-ink-faint transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </h2>
      {/* `hidden` et non un démontage : l'enregistrement de l'entretien doit survivre au repli. */}
      <div id={`etape-${number}-contenu`} hidden={!open} className="border-t border-line p-5 sm:p-6">
        {children}
      </div>
    </section>
  );
}
