'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronDown, LogOut, Menu, Shield, UserRound, X } from 'lucide-react';

import { KashMark } from '@/components/ui/icons';
import { useAuth } from '@/lib/auth-context';

const LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/intelligence/insights', label: 'Résultats' },
  { href: '/knowledge/deep-dive', label: 'Knowledge' },
  { href: '/abilities/deep-dive', label: 'Attitude' },
  { href: '/skills/deep-dive', label: 'Skills' },
  { href: '/habits/deep-dive', label: 'Habits' },
];

const menuItem = 'flex min-h-[44px] w-full items-center gap-3 px-4 text-sm text-ink hover:bg-sunken';

export function TopNav() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState<'account' | 'links' | null>(null);

  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (pathname === '/login') return null;

  const name = user ? user.display_name ?? user.email.split('@')[0] : '';
  const links = user ? LINKS : [];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-4 flex min-h-[44px] items-center gap-2.5">
          <KashMark />
          <span className="font-display text-lg font-semibold">KASH</span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const current = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                  current ? 'bg-brand-tint text-brand' : 'text-ink-soft hover:bg-sunken hover:text-ink'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {loading ? (
            <div className="skeleton h-10 w-28" />
          ) : user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpen(open === 'account' ? null : 'account')}
                aria-expanded={open === 'account'}
                aria-label={`Compte de ${name}`}
                className="flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-sunken"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
                  {name.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden max-w-[10rem] truncate sm:inline">{name}</span>
                <ChevronDown size={16} className="text-ink-faint" aria-hidden />
              </button>

              {open === 'account' && (
                <div className="absolute right-0 top-full z-20 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
                  <p className="truncate border-b border-line px-4 py-3 text-sm text-ink-faint">{user.email}</p>
                  <Link href="/profile" className={menuItem}>
                    <UserRound size={16} aria-hidden /> Mon profil
                  </Link>
                  {user.is_admin && (
                    <Link href="/admin" className={menuItem}>
                      <Shield size={16} aria-hidden /> Administration
                    </Link>
                  )}
                  <button type="button" onClick={logout} className={`${menuItem} border-t border-line`}>
                    <LogOut size={16} aria-hidden /> Se déconnecter
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="btn-secondary">
              Se connecter
            </Link>
          )}

          {links.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen(open === 'links' ? null : 'links')}
              aria-expanded={open === 'links'}
              aria-label="Menu"
              className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-sunken lg:hidden"
            >
              {open === 'links' ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
            </button>
          )}
        </div>
      </div>

      {open === 'links' && (
        <nav aria-label="Navigation principale" className="absolute inset-x-0 z-20 border-b border-line bg-surface px-4 py-2 shadow-lg lg:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? 'page' : undefined}
              className={`flex min-h-[48px] items-center rounded-lg px-3 font-medium ${
                pathname === link.href ? 'bg-brand-tint text-brand' : 'text-ink'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
      {open && <div className="fixed inset-0 z-10" onClick={() => setOpen(null)} aria-hidden />}
    </header>
  );
}
