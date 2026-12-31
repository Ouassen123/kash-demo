'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { getStoredToken } from '@/lib/auth-context';
import { MOROCCAN_SCHOOLS } from '@/lib/moroccan-schools';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';
const OTHER_SCHOOL = '__other__';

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
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [student, setStudent] = useState({
    school: '', schoolCustom: '', specialty: '', objective: '', phone: '', city: '',
  });
  const [otherSchool, setOtherSchool] = useState(false);
  const [cvHints, setCvHints] = useState<string[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem('kash_user');
    if (!stored) router.push('/login');
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('kash_user');
    if (!stored) return;
    const token = getStoredToken();
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_BASE}/auth/me`, { headers }).then(r => r.json()).then(async (d) => {
      setProfile(d);
      setDisplayName(d.display_name ?? '');
      setAvatarUrl(d.avatar_url ?? null);
      const pd = d.profile_data ?? {};
      setStudent({
        school: pd.school ?? '', schoolCustom: pd.school_custom ?? '',
        specialty: pd.specialty ?? '', objective: pd.objective ?? '',
        phone: pd.phone ?? '', city: pd.city ?? '',
      });
      setOtherSchool(!!pd.school_custom && !pd.school);

      // Auto-remplissage depuis la dernière analyse de CV (seulement les champs vides)
      try {
        const listRes = await fetch(`${API_BASE}/knowledge/assessments?limit=1`, { headers });
        const list = await listRes.json();
        const latest = Array.isArray(list) ? list[0] : null;
        if (!latest) return;
        const detRes = await fetch(`${API_BASE}/knowledge/assessments/${latest.assessment_id}`, { headers });
        if (!detRes.ok) return;
        const det = await detRes.json();
        const ks = det.knowledge_scores ?? {};
        const hints: string[] = [];
        setStudent(prev => {
          const next = { ...prev };
          const doms = ks.detected_tech_domains ?? {};
          const topDomain = Object.keys(doms).sort((a, b) => doms[b] - doms[a])[0];
          const filiere = ks.predicted_filiere ?? topDomain ?? '';
          if (!next.specialty && filiere) { next.specialty = filiere; hints.push('spécialité'); }
          const inst = det.education?.[0]?.institution ?? '';
          if (!next.school && inst) {
            if (MOROCCAN_SCHOOLS.includes(inst)) next.school = inst;
            else { next.schoolCustom = inst; setOtherSchool(true); }
            hints.push('établissement');
          }
          const phoneCv = det.contact_info?.phone ?? '';
          if (!next.phone && phoneCv) { next.phone = phoneCv; hints.push('téléphone'); }
          return next;
        });
        setCvHints(hints);
      } catch { /* auto-fill best effort */ }
    });

    fetch(`${API_BASE}/intelligence/profile`, { headers }).then(r => r.json()).then(d => {
      const s = d.current_kash_score ?? {};
      setScores({
        knowledge: Math.round(s.knowledge ?? 0),
        abilities: Math.round(s.abilities ?? 0),
        skills: Math.round(s.skills ?? 0),
        overall: Math.round(s.overall ?? 0),
      });
    });
  }, [user]);

  async function saveProfile() {
    setSaving(true);
    const token = getStoredToken();
    await fetch(`${API_BASE}/auth/me`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        display_name: displayName,
        avatar_url: avatarUrl,
        profile_data: {
          school: student.school,
          school_custom: student.schoolCustom,
          specialty: student.specialty,
          objective: student.objective,
          phone: student.phone,
          city: student.city,
        },
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  if (loading || !user) return null;

  const initials = (profile?.display_name ?? user.email).slice(0, 2).toUpperCase();

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(91,129,255,0.25),_rgba(4,8,20,0.9))] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm text-white/50 hover:text-white transition">← Dashboard</Link>
        </div>

        {/* Avatar + info */}
        <div className="glass-card p-6 flex items-center gap-5 animate-fade-in">
          <label className="relative cursor-pointer group" title="Changer la photo">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Photo de profil" className="h-16 w-16 rounded-full object-cover shadow-lg ring-2 ring-indigo-200" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-aurora text-xl font-bold text-white shadow-lg">
                {initials}
              </div>
            )}
            <span className="absolute -bottom-1 -right-1 rounded-full bg-indigo-600 p-1 text-white opacity-90 group-hover:opacity-100">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3">
                <path d="M2.695 14.763l-1.262 3.154a.5.5 0 00.65.65l3.155-1.262a4 4 0 001.343-.885L17.5 5.5a2.121 2.121 0 00-3-3L3.58 13.42a4 4 0 00-.885 1.343z" />
              </svg>
            </span>
            <input type="file" accept="image/*" className="hidden" onChange={onPhotoChange} />
          </label>
          <div className="flex-1">
            <p className="text-lg font-semibold text-white">{profile?.display_name ?? user.email}</p>
            <p className="text-sm text-white/50">{user.email}</p>
            <p className="text-xs text-white/30 mt-1">
              {user.is_admin ? '🛡 Admin' : '👤 Candidat'} · Membre depuis {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('fr-FR') : '—'}
            </p>
          </div>
          <button onClick={logout} className="rounded-xl border border-rose-400/30 px-4 py-2 text-xs text-rose-300 hover:bg-rose-500/10 transition">
            Déconnexion
          </button>
        </div>

        {/* KASH Scores */}
        {scores && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            <p className="text-xs uppercase tracking-widest text-white/50">Mes scores KASH</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Global', value: scores.overall, color: 'from-indigo-500 to-violet-500', text: 'text-indigo-300' },
                { label: 'Knowledge', value: scores.knowledge, color: 'from-knowledge to-[#178F66]', text: 'text-knowledge' },
                { label: 'Attitude', value: scores.abilities, color: 'from-abilities to-[#4C3BCE]', text: 'text-abilities' },
                { label: 'Skills', value: scores.skills, color: 'from-skills to-corail', text: 'text-skills' },
              ].map(({ label, value, color, text }) => (
                <div key={label} className="glass-card p-4 text-center">
                  <p className={`text-2xl font-bold ${text}`}>{value}</p>
                  <div className="progress-bar mt-2">
                    <div className={`progress-fill bg-gradient-to-r ${color}`} style={{ width: `${Math.min(value, 100)}%` }} />
                  </div>
                  <p className="text-xs text-white/50 mt-2">{label}</p>
                </div>
              ))}
            </div>
            <div className="text-center">
              <Link href="/kash/start" className="btn-primary">
                Repasser les tests KASH →
              </Link>
            </div>
          </div>
        )}

        {/* Edit profile */}
        <div className="glass-card p-6 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-widest text-white/50">Profil étudiant — informations facultatives</p>
            {cvHints.length > 0 && (
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] text-emerald-700">
                Pré-rempli depuis votre CV : {cvHints.join(', ')}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs text-white/60">Nom affiché</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white focus:border-indigo-400/60 focus:outline-none transition"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs text-white/60">Établissement</label>
              <select
                value={otherSchool ? OTHER_SCHOOL : student.school}
                onChange={(e) => {
                  const v = e.target.value;
                  setOtherSchool(v === OTHER_SCHOOL);
                  setStudent(s => ({ ...s, school: v === OTHER_SCHOOL ? '' : v }));
                }}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white focus:border-indigo-400/60 focus:outline-none transition"
              >
                <option value="">— Choisir un établissement —</option>
                {MOROCCAN_SCHOOLS.map((s) => <option key={s} value={s}>{s}</option>)}
                <option value={OTHER_SCHOOL}>Autre (saisie manuelle)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-white/60">Spécialité / domaine</label>
              <input
                value={student.specialty}
                onChange={(e) => setStudent(s => ({ ...s, specialty: e.target.value }))}
                placeholder="Ex : Logistique & Supply Chain"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-indigo-400/60 focus:outline-none transition"
              />
            </div>
          </div>

          {otherSchool && (
            <div className="space-y-2">
              <label className="text-xs text-white/60">Nom de l'établissement (si absent de la liste)</label>
              <input
                value={student.schoolCustom}
                onChange={(e) => setStudent(s => ({ ...s, schoolCustom: e.target.value }))}
                placeholder="Ex : École Supérieure de Technologie — Guelmim"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-indigo-400/60 focus:outline-none transition"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs text-white/60">Téléphone</label>
              <input
                value={student.phone}
                onChange={(e) => setStudent(s => ({ ...s, phone: e.target.value }))}
                placeholder="+212 6 00 00 00 00"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-indigo-400/60 focus:outline-none transition"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-white/60">Ville</label>
              <input
                value={student.city}
                onChange={(e) => setStudent(s => ({ ...s, city: e.target.value }))}
                placeholder="Casablanca, Rabat, Tanger..."
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-indigo-400/60 focus:outline-none transition"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-white/60">Objectif futur</label>
            <textarea
              value={student.objective}
              onChange={(e) => setStudent(s => ({ ...s, objective: e.target.value }))}
              placeholder="Ex : obtenir un stage PFE en logistique, intégrer un programme Graduate..."
              rows={3}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-indigo-400/60 focus:outline-none transition"
            />
          </div>

          <button onClick={saveProfile} disabled={saving} className="btn-primary disabled:opacity-60">
            {saving ? 'Sauvegarde...' : saved ? '✓ Sauvegardé' : 'Sauvegarder'}
          </button>
        </div>
      </div>
    </main>
  );
}
