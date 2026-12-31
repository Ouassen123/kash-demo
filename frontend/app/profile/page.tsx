'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Meter } from '@/components/ui/meter';
import { useAuth } from '@/lib/auth-context';
import { getStoredToken } from '@/lib/auth-context';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';

interface ProfileData {
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  created_at: string;
  last_login_at: string | null;
}

interface Scores {
  knowledge: number;
  abilities: number;
  skills: number;
  habits: number | null;
  overall: number;
}

export default function ProfilePage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [scores, setScores] = useState<Scores | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('kash_user');
    if (!stored) router.push('/login');
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('kash_user');
    if (!stored) return;
    const token = getStoredToken();
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_BASE}/auth/me`, { headers }).then(r => (r.ok ? r.json() : Promise.reject(r.status))).then(d => {
      setProfile(d);
      setDisplayName(d.display_name ?? '');
    }).catch(() => {});

    fetch(`${API_BASE}/intelligence/profile`, { headers }).then(r => (r.ok ? r.json() : Promise.reject(r.status))).then(d => {
      const s = d.current_kash_score ?? {};
      setScores({
        knowledge: Math.round(s.knowledge ?? 0),
        abilities: Math.round(s.abilities ?? 0),
        skills: Math.round(s.skills ?? 0),
        habits: typeof s.habits === 'number' ? Math.round(s.habits) : null,
        overall: Math.round(s.overall ?? 0),
      });
    }).catch(() => {});
  }, [user]);

  async function saveProfile() {
    setSaving(true);
    setSaveError(false);
    const token = getStoredToken();
    const response = await fetch(`${API_BASE}/auth/me`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ display_name: displayName }),
    }).catch(() => null);
    setSaving(false);
    if (!response?.ok) {
      setSaveError(true);
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (loading || !user) return null;

  const name = profile?.display_name ?? user.display_name ?? user.email;

  return (
    <main className="page !max-w-3xl">
      <header className="flex flex-wrap items-center gap-5">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand font-display text-xl font-semibold text-white" aria-hidden>
          {name.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <h1 className="page-title break-words">{name}</h1>
          <p className="break-words text-ink-soft">{user.email}</p>
          {profile?.created_at && (
            <p className="text-sm text-ink-faint">
              {user.is_admin ? 'Administrateur' : 'Candidat'} depuis le {new Date(profile.created_at).toLocaleDateString('fr-FR')}
            </p>
          )}
        </div>
      </header>

      {scores && scores.overall > 0 && (
        <section className="panel p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="section-title">Mes scores</h2>
            <p>
              <span className="figure text-4xl">{scores.overall}</span>
              <span className="ml-1 text-ink-faint">/ 100</span>
            </p>
          </div>
          <dl className="mt-5 space-y-4">
            {(
              [
                ['Knowledge', scores.knowledge, 'knowledge'],
                ['Attitude', scores.abilities, 'abilities'],
                ['Skills', scores.skills, 'skills'],
                ['Habits', scores.habits, 'habits'],
              ] as const
            ).map(([title, value, tone]) => (
              <div key={title}>
                <div className="mb-1.5 flex justify-between">
                  <dt>{title}</dt>
                  <dd className="font-semibold tabular-nums">{value ?? 'Pas encore évalué'}</dd>
                </div>
                <Meter value={value ?? 0} label={title} tone={tone} />
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="panel p-5 sm:p-6">
        <h2 className="section-title">Mes informations</h2>
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            void saveProfile();
          }}
        >
          <label htmlFor="display-name" className="block font-medium">
            Nom affiché
          </label>
          <div className="mt-2 flex flex-wrap gap-3">
            <input
              id="display-name"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="field min-w-0 flex-1 basis-56"
            />
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
          <p role="status" className={`mt-2 min-h-[1.5rem] text-sm ${saveError ? 'text-danger' : 'text-positive'}`}>
            {saveError ? 'L’enregistrement a échoué. Réessaie.' : saved ? 'Nom enregistré.' : ''}
          </p>
        </form>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/kash/start" className="btn-accent">
          {scores && scores.overall > 0 ? 'Refaire le bilan' : 'Commencer mon bilan'}
        </Link>
        <button type="button" onClick={logout} className="btn-secondary">
          Se déconnecter
        </button>
      </div>
    </main>
  );
}
