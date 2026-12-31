'use client';

import { useState, FormEvent } from 'react';
import { setAuthUser } from '@/lib/auth-context';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleDevLogin(e: FormEvent) {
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
      setError(`Connexion échouée : ${err.message ?? 'Vérifiez vos identifiants'}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa] px-4">
      <div className="w-full max-w-md">
        <div className="rounded-t-2xl bg-gradient-to-r from-indigo-800 via-blue-800 to-blue-700 px-8 py-6 text-white">
          <p className="text-[11px] uppercase tracking-[0.35em] text-blue-200">Plateforme d'évaluation</p>
          <h1 className="mt-1 text-2xl font-bold">KASH Platform</h1>
          <p className="mt-1 text-sm text-blue-100">Knowledge · Attitude · Skills · Habits</p>
        </div>

        <div className="rounded-b-2xl border border-slate-200 border-t-0 bg-white p-8 space-y-6 shadow-panel">
          <p className="text-sm text-slate-600">
            Connectez-vous à votre espace étudiant. Si c'est votre première visite, un compte sera créé automatiquement.
          </p>

          <form onSubmit={handleDevLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email institutionnel</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@ecole.ma"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {error && <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-700 py-3 text-sm font-semibold text-white hover:bg-indigo-600 transition disabled:opacity-60"
            >
              {loading ? 'Connexion...' : 'Se connecter / Créer mon compte'}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-400 text-center">Comptes de démonstration</p>
            <div className="mt-3 flex flex-col gap-2">
              <button onClick={() => setEmail('dev.student@kash.local')} className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-700 hover:bg-teal-100 transition text-center">
                → Étudiant test : dev.student@kash.local
              </button>
              <button onClick={() => setEmail('admin@kash.local')} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 hover:bg-rose-100 transition text-center">
                → Administrateur : admin@kash.local
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
