'use client';

import { FormEvent, useMemo, useState } from 'react';

import { startAttitudeAssessment, submitAttitudeAnswer } from '@/lib/api';
import { Meter } from '@/components/ui/meter';
import type { AttitudeAssessmentQuestion, SubmitAttitudeAnswerResponse } from '@/lib/types';

const domainOptions = [
  { value: 'memory', label: 'Mémoire' },
  { value: 'attention', label: 'Attention' },
  { value: 'processing_speed', label: 'Vitesse de traitement' },
  { value: 'executive_function', label: 'Fonctions exécutives' },
  { value: 'language', label: 'Langage' },
  { value: 'visual_spatial', label: 'Visuo-spatial' },
  { value: 'problem_solving', label: 'Résolution de problèmes' },
  { value: 'creativity', label: 'Créativité' },
] as const;

export function AttitudeAssessmentRunner() {
  const [domain, setDomain] = useState<(typeof domainOptions)[number]['value']>('memory');
  const [numQuestions, setNumQuestions] = useState(10);
  const [adaptive, setAdaptive] = useState(true);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState<AttitudeAssessmentQuestion | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);

  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [questionStartMs, setQuestionStartMs] = useState<number>(0);
  const [lastResult, setLastResult] = useState<SubmitAttitudeAnswerResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRunning = !!sessionId && !!question;
  const isCompleted = !!sessionId && !question && !!lastResult?.quiz_completed;

  const progressPct = useMemo(() => {
    if (!totalQuestions) return 0;
    return Math.min(100, Math.round((questionIndex / totalQuestions) * 100));
  }, [questionIndex, totalQuestions]);

  async function handleStartAssessment(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setLastResult(null);

    try {
      const response = await startAttitudeAssessment({
        quiz_type: 'cognitive',
        domain,
        num_questions: numQuestions,
        adaptive,
      });

      setSessionId(response.session_id);
      setQuestion(response.current_question);
      setQuestionIndex(response.question_number);
      setTotalQuestions(response.total_questions);
      setSelectedAnswer('');
      setQuestionStartMs(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de démarrer le test');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitAnswer(e: FormEvent) {
    e.preventDefault();
    if (!sessionId || !question || !selectedAnswer) return;

    setLoading(true);
    setError(null);

    try {
      const response = await submitAttitudeAnswer({
        session_id: sessionId,
        question_id: question.id,
        answer: selectedAnswer,
        response_time_ms: Math.max(1, Date.now() - questionStartMs),
      });

      setLastResult(response);
      setQuestion(response.next_question ?? null);
      // question_number is the index of the answered question; next question is +1
      setQuestionIndex(response.quiz_completed ? totalQuestions : response.question_number + 1);
      setSelectedAnswer('');
      setQuestionStartMs(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de soumettre la réponse');
    } finally {
      setLoading(false);
    }
  }

  function resetRunner() {
    setSessionId(null);
    setQuestion(null);
    setQuestionIndex(0);
    setTotalQuestions(0);
    setSelectedAnswer('');
    setQuestionStartMs(0);
    setLastResult(null);
    setError(null);
  }

  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="section-title">{sessionId ? 'Test en cours' : 'T’entraîner sur un domaine'}</h2>

      {!sessionId && (
        <form className="mt-4 grid items-end gap-4 sm:grid-cols-[1fr_10rem_auto]" onSubmit={handleStartAssessment}>
          <div>
            <label htmlFor="domaine" className="block font-medium">
              Domaine
            </label>
            <select
              id="domaine"
              className="field mt-2 w-full"
              value={domain}
              onChange={(e) => setDomain(e.target.value as (typeof domainOptions)[number]['value'])}
            >
              {domainOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="nb-questions" className="block font-medium">
              Questions (5 à 50)
            </label>
            <input
              id="nb-questions"
              type="number"
              min={5}
              max={50}
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="field mt-2 w-full"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Démarrage…' : 'Commencer le test'}
          </button>
          <label className="flex min-h-[44px] items-center gap-3 sm:col-span-3">
            <input type="checkbox" checked={adaptive} onChange={(e) => setAdaptive(e.target.checked)} className="h-5 w-5" />
            Adapter la difficulté à mes réponses
          </label>
        </form>
      )}

      {isRunning && question && (
        <form onSubmit={handleSubmitAnswer} className="mt-4 space-y-5">
          <div>
            <p className="mb-2 text-sm text-ink-faint">
              Question {questionIndex} sur {totalQuestions}
              {lastResult && !lastResult.quiz_completed && (lastResult.is_correct ? ', réponse précédente correcte' : ', réponse précédente incorrecte')}
            </p>
            <Meter value={progressPct} label="Progression du test" tone="abilities" />
          </div>
          <fieldset>
            <legend className="text-lg font-semibold">{question.question_text}</legend>
            <div className="mt-4 space-y-2">
              {question.options.map((option) => (
                <label
                  key={option}
                  className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border border-line-strong px-4 py-2 transition-colors hover:bg-sunken has-[:checked]:border-brand has-[:checked]:bg-brand-tint"
                >
                  <input
                    type="radio"
                    name="answer"
                    value={option}
                    checked={selectedAnswer === option}
                    onChange={(e) => setSelectedAnswer(e.target.value)}
                    className="h-5 w-5 shrink-0"
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" disabled={loading || !selectedAnswer} className="btn-primary">
            {loading ? 'Envoi…' : 'Valider'}
          </button>
        </form>
      )}

      {isCompleted && (
        <div role="status" className="mt-4 space-y-4 rounded-lg bg-positive-tint p-4">
          <p className="font-semibold text-positive">
            Test terminé : {Math.round(lastResult?.results?.percentage ?? 0)} %, {lastResult?.results?.correct_answers ?? 0} bonnes réponses sur{' '}
            {lastResult?.results?.total_questions ?? totalQuestions}
          </p>
          <button type="button" onClick={resetRunner} className="btn-secondary">
            Refaire un test
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-danger-tint px-4 py-3 text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
