'use client';

import { useState, FormEvent } from 'react';
import { KashMark } from '@/components/ui/icons';
import { KashFigure } from '@/components/ui/kash-figure';
import { setAuthUser } from '@/lib/auth-context';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';

export default function LoginPage() {
  const [email, setEmail] = useState('');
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

      window.location.href = userObj.is_admin ? '/admin' : '/';
    } catch (err: any) {
      setError(`Connexion impossible : ${err.message ?? 'vérifie ton adresse e-mail'}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-between gap-10 bg-brand p-12 text-white lg:flex">
        <p className="max-w-lg font-display text-4xl font-semibold leading-[1.1]">Quatre étapes pour faire le point sur tes forces</p>
        <KashFigure className="w-full max-w-md self-center" />
        <p className="text-white/80">Attitude, connaissances, entretien, compétences.</p>
      </section>

      <section className="flex items-center justify-center bg-surface px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm">
          <KashMark size={44} />
          <h1 className="page-title mt-6">Connexion à KASH</h1>

          <form onSubmit={handleDevLogin} className="mt-8">
            <label htmlFor="email" className="block font-medium">
              Adresse e-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'login-error' : undefined}
              className="field mt-2 w-full"
              required
            />
            {error && (
              <p id="login-error" role="alert" className="mt-3 rounded-lg bg-danger-tint px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}
            <button type="submit" disabled={loading} className="btn-primary mt-5 w-full text-base">
              {loading ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <div className="mt-10 border-t border-line pt-5">
            <p className="text-sm text-ink-faint">Version de démonstration : choisis un compte de test.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setEmail('dev.student@kash.local')} className="btn-secondary flex-1">
                Candidat
              </button>
              <button type="button" onClick={() => setEmail('admin@kash.local')} className="btn-secondary flex-1">
                Administrateur
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
