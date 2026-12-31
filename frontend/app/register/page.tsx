'use client';

import { useState, FormEvent } from 'react';
import { setAuthUser } from '@/lib/auth-context';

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
    'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa] px-4">
      <div className="w-full max-w-md">
        <div className="rounded-t-2xl bg-gradient-to-r from-indigo-800 via-blue-800 to-blue-700 px-8 py-6 text-white">
          <p className="text-[11px] uppercase tracking-[0.35em] text-blue-200">Plateforme d'évaluation</p>
          <h1 className="mt-1 text-2xl font-bold">Inscription — KASH</h1>
          <p className="mt-1 text-sm text-blue-100">Knowledge · Attitude · Skills · Habits</p>
        </div>

        <div className="rounded-b-2xl border border-slate-200 border-t-0 bg-white p-8 space-y-6 shadow-panel">
          <p className="text-sm text-slate-600">
            Créez votre compte étudiant ingénieur. Vous déposerez ensuite votre CV pour lancer
            l'analyse automatique et commencer les 4 tests KASH.
          </p>

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Prénom</label>
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Yassine" className={inputCls} required />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nom</label>
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Alaoui" className={inputCls} required />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email institutionnel</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@ecole.ma"
                className={inputCls}
                required
              />
            </div>

            {error && <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-700 py-3 text-sm font-semibold text-white hover:bg-indigo-600 transition disabled:opacity-60"
            >
              {loading ? 'Création du compte...' : "Créer mon compte"}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-4 text-center">
            <p className="text-sm text-slate-500">
              Déjà inscrit ?{' '}
              <a href="/login" className="font-semibold text-indigo-700 hover:underline">
                Se connecter
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
