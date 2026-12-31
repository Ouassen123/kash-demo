'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { setAuthUser } from '@/lib/auth-context';
import { CloudSky } from '@/components/landing/clouds';
import { GraduationCap, Mail, User, ArrowLeft } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';

export default function RegisterPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/auth/dev-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        throw new Error(detail.detail ?? `HTTP ${res.status}`);
      }

      const data = await res.json();
      const token: string = data.access_token;
      const userObj = data.user;

      // Pré-remplir le profil avec les noms saisis
      if (firstName || lastName) {
        await fetch(`${API_BASE}/auth/me`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ first_name: firstName, last_name: lastName }),
        }).catch(() => {});
      }

      setAuthUser({
        id: userObj.id,
        email: userObj.email,
        display_name: userObj.display_name ?? null,
        avatar_url: userObj.avatar_url ?? null,
        is_admin: userObj.is_admin ?? false,
        is_active: true,
      }, token);

      if (userObj.is_admin) {
        window.location.href = '/admin';
      } else if (data.needs_onboarding ?? data.is_new_user) {
        window.location.href = '/onboarding';
      } else {
        window.location.href = '/';
      }
    } catch (err: any) {
      setError(`Inscription échouée : ${err.message ?? 'Réessayez'}`);
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    'w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#4F9CF9] focus:outline-none focus:ring-2 focus:ring-[#4F9CF9]/25';

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4"
      style={{ background: 'linear-gradient(180deg, #0d2440 0%, #1c4979 45%, #5e93c4 80%, #8fb7dd 100%)' }}
    >
      <CloudSky />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/10 blur-3xl" />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="overflow-hidden rounded-3xl border border-white/40 bg-white/85 shadow-2xl backdrop-blur-xl">
          <div className="px-8 pt-8 pb-6 text-center" style={{ background: 'linear-gradient(180deg, #043873 0%, #0d4e9b 100%)' }}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <GraduationCap className="h-6 w-6" style={{ color: '#ffffff' }} />
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-[#9cc3ee]">Plateforme d'évaluation</p>
            <h1 className="mt-1 text-2xl font-extrabold" style={{ color: '#ffffff' }}>Inscription — KASH</h1>
            <p className="mt-1 text-sm text-blue-100">Knowledge · Attitude · Skills · Habits</p>
          </div>

          <div className="space-y-6 p-8">
            <p className="text-sm text-slate-600">
              Créez votre compte étudiant ingénieur. Vous déposerez ensuite votre CV pour lancer
              l'analyse automatique et commencer les 4 tests KASH.
            </p>

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Prénom</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Yassine" className={inputCls} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Nom</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Alaoui" className={inputCls} required />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Email institutionnel</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom.nom@ecole.ma"
                    className={inputCls}
                    required
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl py-3 text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
                style={{ backgroundColor: '#4F9CF9', color: '#ffffff' }}
              >
                {loading ? 'Création du compte…' : 'Créer mon compte'}
              </button>
            </form>

            <div className="border-t border-slate-200 pt-4 text-center">
              <p className="text-sm text-slate-500">
                Déjà inscrit ?{' '}
                <Link href="/login" className="font-semibold text-[#043873] hover:underline">
                  Se connecter
                </Link>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium transition hover:opacity-80" style={{ color: '#ffffff' }}>
            <ArrowLeft className="h-4 w-4" /> Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
