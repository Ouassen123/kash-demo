'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, getStoredToken } from '@/lib/auth-context';
import { Users, Activity, BarChart3, TrendingUp, Search, Shield, XCircle, CheckCircle, Edit2, Plus, X, Save, Brain, FlaskConical } from 'lucide-react';
import { getKnowledgeModelStatus, getTrainingHistory } from '@/lib/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';

interface Stats {
  total_candidates: number;
  active_candidates: number;
  assessments_today: number;
  assessments_this_week: number;
  avg_kash_score: number;
}

interface Candidate {
  id: string;
  email: string;
  display_name: string;
  is_active: boolean;
  is_admin: boolean;
  kash_score: number;
  knowledge_score: number;
  abilities_score: number;
  skills_score: number;
  habits_score: number;
  total_assessments: number;
  last_assessment_at: string | null;
  created_at: string;
  last_login_at: string | null;
}

interface ActivityPoint { date: string; count: number; }

interface KnowledgeTrainingRun {
  trained_at: string;
  cv_accuracy: number;
  train_accuracy: number;
  n_samples: number;
  n_samples_after_smote: number;
  n_features: number;
  smote_applied: boolean;
  best_algorithm: string;
}

interface KnowledgeStatus {
  is_trained: boolean;
  n_features: number;
  classes: string[];
  training_report: {
    cv_accuracy?: number;
    train_accuracy?: number;
    best_algorithm?: string;
    model_type?: string;
    smote_applied?: boolean;
    n_samples?: number;
    n_samples_after_smote?: number;
  } | null;
}

function ScoreBadge({ value }: { value: number }) {
  const color = value >= 70 ? 'text-positive' : value >= 40 ? 'text-warning' : 'text-danger';
  return <span className={`font-semibold ${color}`}>{Math.round(value)}</span>;
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [activity, setActivity] = useState<ActivityPoint[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [candidateAssessments, setCandidateAssessments] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const [editName, setEditName] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [knowledgeStatus, setKnowledgeStatus] = useState<KnowledgeStatus | null>(null);
  const [knowledgeHistory, setKnowledgeHistory] = useState<KnowledgeTrainingRun[]>([]);

  useEffect(() => {
    // Read directly from localStorage to avoid redirect before AuthProvider hydrates
    const stored = localStorage.getItem('kash_user');
    if (!stored) { router.push('/login'); return; }
    try {
      const u = JSON.parse(stored);
      if (!u.is_admin) { router.push('/'); return; }
    } catch { router.push('/login'); }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('kash_user');
    if (!stored) return;
    let isAdmin = false;
    try { isAdmin = JSON.parse(stored).is_admin; } catch {}
    if (!isAdmin) return;
    const token = getStoredToken();
    const h = { Authorization: `Bearer ${token}` };
    const load = async () => {
      setFetching(true);
      const [sRes, cRes, aRes] = await Promise.all([
        fetch(`${API_BASE}/admin/stats`, { headers: h }),
        fetch(`${API_BASE}/admin/candidates?limit=100`, { headers: h }),
        fetch(`${API_BASE}/admin/activity?days=14`, { headers: h }),
      ]);
      if (sRes.ok) setStats(await sRes.json());
      if (cRes.ok) setCandidates(await cRes.json());
      if (aRes.ok) setActivity(await aRes.json());
      setFetching(false);
    };
    load();
  }, [user]);

  useEffect(() => {
    const loadKnowledge = async () => {
      const stored = localStorage.getItem('kash_user');
      if (!stored) return;
      let isAdmin = false;
      try { isAdmin = JSON.parse(stored).is_admin; } catch {}
      if (!isAdmin) return;
      try {
        const [status, history] = await Promise.all([
          getKnowledgeModelStatus(),
          getTrainingHistory(),
        ]);
        setKnowledgeStatus(status as KnowledgeStatus);
        setKnowledgeHistory(history.history || []);
      } catch {
        setKnowledgeStatus(null);
        setKnowledgeHistory([]);
      }
    };
    loadKnowledge();
  }, []);

  async function loadCandidateDetail(c: Candidate) {
    setSelected(c);
    setEditName(c.display_name);
    setEditMode(false);
    const token = getStoredToken();
    const r = await fetch(`${API_BASE}/admin/candidates/${c.id}/assessments`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.ok) setCandidateAssessments(await r.json());
  }

  async function toggleActive(c: Candidate) {
    const token = getStoredToken();
    const r = await fetch(`${API_BASE}/admin/candidates/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_active: !c.is_active }),
    });
    if (r.ok) {
      const updated = (await r.json()).candidate;
      setCandidates(prev => prev.map(x => x.id === c.id ? { ...x, is_active: !c.is_active } : x));
      if (selected?.id === c.id) setSelected({ ...selected, is_active: !c.is_active });
    }
  }

  async function saveName() {
    if (!selected) return;
    const token = getStoredToken();
    const r = await fetch(`${API_BASE}/admin/candidates/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ display_name: editName }),
    });
    if (r.ok) {
      setCandidates(prev => prev.map(x => x.id === selected.id ? { ...x, display_name: editName } : x));
      setSelected({ ...selected, display_name: editName });
      setEditMode(false);
    }
  }

  async function createCandidate() {
    if (!newEmail.trim()) return;
    setCreating(true);
    setCreateError(null);
    const token = getStoredToken();
    const r = await fetch(`${API_BASE}/admin/candidates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ email: newEmail.trim(), display_name: newName.trim() || null, is_active: true }),
    });
    if (!r.ok) {
      const detail = await r.json().catch(() => ({} as any));
      setCreateError(detail.detail ?? `Erreur création: ${r.status}`);
      setCreating(false);
      return;
    }

    const reload = await fetch(`${API_BASE}/admin/candidates?limit=100`, { headers: { Authorization: `Bearer ${token}` } });
    if (reload.ok) setCandidates(await reload.json());
    setShowCreate(false);
    setNewEmail('');
    setNewName('');
    setCreating(false);
  }


  const filtered = candidates.filter(c =>
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    (c.display_name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const maxActivity = Math.max(...activity.map(a => a.count), 1);
  const latestKnowledgeRun = knowledgeHistory[knowledgeHistory.length - 1] ?? null;

  if (loading || !user) return null;

  return (
    <div className="mx-auto flex max-w-screen-2xl flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="shrink-0 border-b border-line bg-surface px-4 py-4 sm:px-6 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-60 lg:border-b-0 lg:border-r lg:py-6">
        <div>
          <h1 className="font-display text-lg font-semibold">Administration</h1>
        </div>
        <nav aria-label="Administration" className="mt-3 flex gap-1 overflow-x-auto lg:mt-6 lg:flex-col">
          <Link href="/admin" className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-brand-tint px-3 text-sm font-medium text-brand">
            <Users size={15} /> Candidats
          </Link>
          <Link href="/admin/model-test" className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-3 text-sm text-ink-soft hover:bg-sunken">
            <FlaskConical size={15} /> Tester les modèles
          </Link>
          <Link href="/knowledge/train-model" className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-3 text-sm text-ink-soft hover:bg-sunken">
            <Brain size={15} /> Entraîner le modèle
          </Link>
          <Link href="/" className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-3 text-sm text-ink-soft hover:bg-sunken">
            <BarChart3 size={15} /> Vue candidat
          </Link>
        </nav>
        <div className="mt-6 hidden border-t border-line pt-4 lg:block">
          <p className="text-xs text-ink-faint">{user.email}</p>
          <p className="text-xs text-warning mt-0.5">Administrateur</p>
        </div>
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 space-y-6">

        {/* Stats cards */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[
              { label: 'Candidats total', value: stats.total_candidates, icon: <Users size={16} />, color: 'text-ink-faint' },
              { label: 'Actifs', value: stats.active_candidates, icon: <Users size={16} />, color: 'text-ink-faint' },
              { label: 'Tests aujourd\'hui', value: stats.assessments_today, icon: <Activity size={16} />, color: 'text-ink-faint' },
              { label: 'Tests cette semaine', value: stats.assessments_this_week, icon: <TrendingUp size={16} />, color: 'text-ink-faint' },
              { label: 'Score KASH moyen', value: `${stats.avg_kash_score}/100`, icon: <BarChart3 size={16} />, color: 'text-ink-faint' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="panel p-4">
                <div className={`flex items-center gap-1.5 ${color} mb-2`}>{icon}<span className="text-xs">{label}</span></div>
                <p className="text-2xl font-bold text-ink">{value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Knowledge model summary */}
        <section className="panel p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-brand">
                <Brain size={18} />
                <p className="text-xs">Knowledge ML</p>
              </div>
              <h2 className="section-title mt-2">Modèle de prédiction des filières</h2>
              <p className="mt-1 max-w-2xl text-sm text-ink-faint">
                Qualité du dernier entraînement et accès à la console.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/knowledge/train-model" className="btn-primary">
                <Brain size={15} /> Ouvrir la console
              </Link>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="panel p-4">
              <p className="text-xs text-ink-faint">Statut</p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {knowledgeStatus?.is_trained ? 'Entraîné' : 'À entraîner'}
              </p>
            </div>
            <div className="panel p-4">
              <p className="text-xs text-ink-faint">Précision (validation croisée)</p>
              <p className="mt-1 text-lg font-semibold text-positive">
                {knowledgeStatus?.training_report?.cv_accuracy != null
                  ? `${(knowledgeStatus.training_report.cv_accuracy * 100).toFixed(1)}%`
                  : '—'}
              </p>
            </div>
            <div className="panel p-4">
              <p className="text-xs text-ink-faint">Meilleur algorithme</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {knowledgeStatus?.training_report?.best_algorithm ?? '—'}
              </p>
            </div>
            <div className="panel p-4">
              <p className="text-xs text-ink-faint">Entraînements</p>
              <p className="mt-1 text-lg font-semibold text-ink">{knowledgeHistory.length}</p>
            </div>
          </div>

          {latestKnowledgeRun && (
            <div className="mt-4 panel p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs text-ink-faint">Dernier entraînement</p>
                  <p className="text-sm text-ink-soft">
                    {new Date(latestKnowledgeRun.trained_at).toLocaleString('fr-FR')} · {latestKnowledgeRun.best_algorithm}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-ink-faint">
                  <span className="rounded-full bg-sunken px-3 py-1">Train {(latestKnowledgeRun.train_accuracy * 100).toFixed(1)}%</span>
                  <span className="rounded-full bg-sunken px-3 py-1">CV {(latestKnowledgeRun.cv_accuracy * 100).toFixed(1)}%</span>
                  <span className="rounded-full bg-sunken px-3 py-1">SMOTE {latestKnowledgeRun.smote_applied ? 'On' : 'Off'}</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Activity chart */}
        {activity.length > 0 && (
          <div className="panel p-5">
            <p className="label mb-4">Activité — 14 derniers jours</p>
            <div className="flex items-end gap-1 h-20">
              {activity.map((a) => (
                <div key={a.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div
                    className="w-full rounded-t bg-brand hover:bg-brand transition"
                    style={{ height: `${(a.count / maxActivity) * 100}%`, minHeight: '4px' }}
                    title={`${a.date}: ${a.count} tests`}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          {/* Candidates table */}
          <div className="panel overflow-hidden">
            <div className="p-4 border-b border-line flex items-center gap-3">
              <p className="text-sm font-semibold text-ink flex-1">Candidats ({filtered.length})</p>
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus size={12} /> Nouveau
              </button>
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher"
                  aria-label="Rechercher un candidat"
                  className="field pl-8"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-line text-ink-faint">
                    <th className="text-left px-4 py-2">Candidat</th>
                    <th className="text-center px-3 py-2">KASH</th>
                    <th className="text-center px-3 py-2">K</th>
                    <th className="text-center px-3 py-2">A</th>
                    <th className="text-center px-3 py-2">S</th>
                    <th className="text-center px-3 py-2">H</th>
                    <th className="text-center px-3 py-2">Tests</th>
                    <th className="text-center px-3 py-2">Statut</th>
                    <th className="text-center px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {fetching ? (
                    <tr><td colSpan={9} className="text-center py-8 text-ink-faint">Chargement...</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={9} className="text-center py-8 text-ink-faint">Aucun candidat trouvé</td></tr>
                  ) : filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => loadCandidateDetail(c)}
                      className={`border-b border-line cursor-pointer hover:bg-line/60 transition ${selected?.id === c.id ? 'bg-brand-tint' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <p className="text-ink font-medium">{c.display_name}</p>
                        <p className="text-ink-faint">{c.email}</p>
                      </td>
                      <td className="text-center px-3"><ScoreBadge value={c.kash_score} /></td>
                      <td className="text-center px-3 text-ink-faint">{Math.round(c.knowledge_score)}</td>
                      <td className="text-center px-3 text-ink-faint">{Math.round(c.abilities_score)}</td>
                      <td className="text-center px-3 text-ink-faint">{Math.round(c.skills_score)}</td>
                      <td className="text-center px-3 text-ink-faint">{Math.round(c.habits_score)}</td>
                      <td className="text-center px-3 text-ink-faint">{c.total_assessments}</td>
                      <td className="text-center px-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${c.is_active ? 'bg-positive-tint text-positive' : 'bg-danger-tint text-danger'}`}>
                          {c.is_active ? 'Actif' : 'Inactif'}
                        </span>
                      </td>
                      <td className="text-center px-3" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => toggleActive(c)}
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-lg transition hover:bg-sunken ${c.is_active ? 'text-danger' : 'text-positive'}`}
                          title={c.is_active ? 'Désactiver' : 'Activer'}
                          aria-label={`${c.is_active ? 'Désactiver' : 'Activer'} ${c.display_name}`}
                        >
                          {c.is_active ? <XCircle size={14} /> : <CheckCircle size={14} />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Candidate detail panel */}
          <div className="panel p-5 space-y-4">
            {!selected ? (
              <div className="text-center py-8">
                <Users size={32} className="mx-auto text-ink-faint mb-2" />
                <p className="text-sm text-ink-faint">Cliquez sur un candidat pour voir le détail</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                    {selected.display_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    {editMode ? (
                      <div className="flex items-center gap-1">
                        <input aria-label="Nom affiché" value={editName} onChange={e => setEditName(e.target.value)}
                          className="field flex-1"
                        />
                        <button onClick={saveName} aria-label="Enregistrer le nom" className="flex h-11 w-11 items-center justify-center rounded-lg text-positive hover:bg-sunken"><Save size={13} /></button>
                        <button onClick={() => setEditMode(false)} aria-label="Annuler" className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-faint hover:bg-sunken"><X size={13} /></button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <p className="text-sm font-semibold text-ink">{selected.display_name}</p>
                        <button onClick={() => setEditMode(true)} aria-label="Modifier le nom" className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-faint hover:bg-sunken"><Edit2 size={11} /></button>
                      </div>
                    )}
                    <p className="text-xs text-ink-faint">{selected.email}</p>
                  </div>
                  <button onClick={() => toggleActive(selected)}
                    className={`rounded-full border min-h-[44px] px-3 text-sm transition ${
                      selected.is_active ? 'border-danger/30 text-danger hover:bg-danger-tint' : 'border-positive/30 text-positive hover:bg-positive-tint'
                    }`}>
                    {selected.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { l: 'KASH', v: selected.kash_score },
                    { l: 'Knowledge', v: selected.knowledge_score },
                    { l: 'Attitude', v: selected.abilities_score },
                    { l: 'Skills', v: selected.skills_score },
                    { l: 'Habits', v: selected.habits_score },
                  ].map(({ l, v }) => (
                    <div key={l} className="rounded-lg bg-sunken border border-line p-3">
                      <p className="text-xs text-ink-faint">{l}</p>
                      <p className="text-lg font-bold text-ink">{Math.round(v)}<span className="text-xs text-ink-faint">/100</span></p>
                      <div className="mt-1 h-1 rounded-full bg-sunken">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(v, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <p className="text-xs text-ink-faint">Infos</p>
                  <p className="text-xs text-ink-faint">Inscrit : {new Date(selected.created_at).toLocaleDateString('fr-FR')}</p>
                  <p className="text-xs text-ink-faint">Dernière connexion : {selected.last_login_at ? new Date(selected.last_login_at).toLocaleDateString('fr-FR') : '—'}</p>
                  <p className="text-xs text-ink-faint">Dernier test : {selected.last_assessment_at ? new Date(selected.last_assessment_at).toLocaleDateString('fr-FR') : '—'}</p>
                  <p className="text-xs text-ink-faint">Total tests : {selected.total_assessments}</p>
                </div>

                {candidateAssessments.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-ink-faint">Historique assessments</p>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {candidateAssessments.map((a) => (
                        <div key={a.id} className="flex items-center justify-between rounded-lg bg-sunken px-3 py-2">
                          <div>
                            <p className="text-xs text-ink capitalize">{a.type}</p>
                            <p className="text-xs text-ink-faint">{new Date(a.created_at).toLocaleDateString('fr-FR')}</p>
                          </div>
                          <ScoreBadge value={a.score} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Create candidate modal */}
      {showCreate && (
        <>
          <div className="fixed inset-0 z-50 bg-ink/50" onClick={() => setShowCreate(false)} />
          <div role="dialog" aria-modal="true" aria-label="Nouveau candidat" className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-ink">Nouveau candidat</p>
              <button onClick={() => setShowCreate(false)} aria-label="Fermer" className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-faint hover:bg-sunken"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label htmlFor="new-email" className="text-xs text-ink-faint">E-mail <span className="text-ink-faint">(servira d'identifiant de connexion)</span></label>
                <input id="new-email" type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)}
                  placeholder="candidat@example.com"
                  className="field mt-1 w-full"
                />
              </div>
              <div>
                <label htmlFor="new-name" className="text-xs text-ink-faint">Nom affiché <span className="text-ink-faint">(optionnel)</span></label>
                <input id="new-name" value={newName} onChange={e => setNewName(e.target.value)}
                  placeholder="Prénom Nom"
                  className="field mt-1 w-full"
                />
              </div>

              {createError && (
                <div className="rounded-lg bg-danger-tint border border-danger/30 px-3 py-2 text-xs text-danger">
                  {createError}
                </div>
              )}

              {/* Login info box */}
              <div className="rounded-lg bg-brand-tint border border-brand/30 px-3 py-2.5 text-xs text-brand space-y-0.5">
                <p className="font-medium text-brand">Connexion sans mot de passe</p>
                <p>Le candidat se connecte sur <span className="font-mono text-ink-soft">/login</span> avec son email uniquement. Aucun mot de passe n'est requis.</p>
              </div>
              <button onClick={createCandidate} disabled={creating || !newEmail.trim()}
                className="btn-primary w-full">
                {creating ? 'Création...' : 'Créer le candidat'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
