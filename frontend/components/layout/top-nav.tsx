'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Shield, LogOut, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export function TopNav() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  if (pathname === '/login' || pathname === '/register' || pathname === '/onboarding') return null;

  const initials = user
    ? (user.display_name ?? user.email).slice(0, 2).toUpperCase()
    : '?';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 lg:px-0">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#16324f] text-xs font-bold text-white">K</span>
          <span className="text-sm font-bold tracking-wider text-[#16324f]">KASH</span>
          <span className="hidden text-xs text-slate-400 sm:inline">Intelligence Platform</span>
        </Link>

        <nav className="flex items-center gap-2">
          {!loading && user?.is_admin && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 transition"
            >
              <Shield size={12} /> Admin
            </Link>
          )}

          {!loading && !user?.is_admin && (
            <Link
              href={user ? '/kash/start' : '/register'}
              className="rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 transition shadow-sm"
            >
              Démarrer KASH
            </Link>
          )}

          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
          ) : user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50 transition"
              >
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#16324f] text-[10px] font-bold text-white">
                  {initials}
                </div>
                <span className="text-xs text-slate-700 hidden sm:inline">
                  {user.display_name ?? user.email.split('@')[0]}
                </span>
                {user.is_admin && (
                  <span className="text-[9px] text-amber-600 hidden sm:inline">· Admin</span>
                )}
                <ChevronDown size={12} className="text-slate-400" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 z-20 w-48 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden animate-fade-in">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-xs font-medium text-slate-900 truncate">{user.display_name ?? user.email.split('@')[0]}</p>
                      <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
                      {user.is_admin && (
                        <span className="mt-1 inline-block text-[9px] text-amber-700 bg-amber-50 rounded px-1.5 py-0.5">🛡 Admin</span>
                      )}
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 transition"
                    >
                      Mon profil
                    </Link>
                    {user.is_admin && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-xs text-amber-700 hover:bg-amber-50 transition"
                      >
                        <Shield size={12} /> Dashboard Admin
                      </Link>
                    )}
                    <button
                      onClick={() => { setMenuOpen(false); logout(); }}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-xs text-rose-600 hover:bg-rose-50 transition border-t border-slate-100"
                    >
                      <LogOut size={12} /> Se déconnecter
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition"
            >
              Connexion
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
