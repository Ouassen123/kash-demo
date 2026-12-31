'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { uploadKnowledgeCv, API_BASE_URL } from '@/lib/api';

export default function OnboardingPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'form' | 'analyzing'>('form');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!cvFile) {
      setError('Merci de joindre ton CV (PDF, DOCX ou TXT).');
      return;
    }
    setError(null);
    setStep('analyzing');
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('kash_token') : null;

      // 1. Save student profile
      const profileRes = await fetch(`${API_BASE_URL}/auth/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          display_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
          profile_data: { phone: phone.trim(), cv_uploaded: true },
        }),
      });
      if (!profileRes.ok) throw new Error('Échec de la sauvegarde du profil');

      // 2. Upload + analyze CV (starts the Knowledge test automatically)
      const result = await uploadKnowledgeCv(cvFile);
      localStorage.setItem('kash_knowledge_result', JSON.stringify(result));

      router.push('/kash/start');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur pendant l\'enregistrement');
      setStep('form');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa] px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="rounded-t-2xl bg-gradient-to-r from-indigo-800 via-blue-800 to-blue-700 px-8 py-6 text-white">
          <p className="text-[11px] uppercase tracking-[0.35em] text-blue-200">Inscription étudiant</p>
          <h1 className="mt-1 text-2xl font-bold">Crée ton profil ingénieur</h1>
          <p className="mt-1 text-sm text-blue-100">
            Ton CV lance automatiquement le test Knowledge et détecte ton domaine.
          </p>
        </div>

        <div className="rounded-b-2xl border border-slate-200 border-t-0 bg-white p-8 shadow-panel">
          {step === 'analyzing' ? (
            <div className="py-10 text-center space-y-3">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-700" />
              <p className="text-sm font-semibold text-slate-800">Analyse de ton CV en cours…</p>
              <p className="text-xs text-slate-500">Extraction des compétences et détection de ta filière. Cela peut prendre une minute.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Prénom</label>
                  <input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nom</label>
                  <input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Téléphone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+212 6 00 00 00 00"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">CV (PDF, DOCX ou TXT)</label>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:border-indigo-400 hover:bg-indigo-50/40 transition">
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    className="hidden"
                    onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                  />
                  <span className="text-2xl">📄</span>
                  {cvFile ? (
                    <span className="text-sm font-semibold text-indigo-700">{cvFile.name}</span>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-slate-700">Clique pour choisir ton CV</span>
                      <span className="text-xs text-slate-400">Le CV est analysé puis conservé pour entraîner le modèle.</span>
                    </>
                  )}
                </label>
              </div>

              {error && <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}

              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-700 py-3 text-sm font-semibold text-white hover:bg-indigo-600 transition"
              >
                Enregistrer et lancer le test Knowledge →
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
