'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { CloudSky } from '@/components/landing/clouds';

// Pages qui ont déjà leur propre ciel animé
const OWN_SKY_ROUTES = ['/login', '/register', '/onboarding'];

/**
 * Fond "ciel nuageux d'hiver" appliqué à toutes les pages, sauf :
 * - la landing publique (pathname '/' en anonyme) qui garde son design,
 * - les pages auth qui portent déjà leur propre CloudSky.
 * Le ciel est clair pour garder le texte foncé lisible.
 */
export function CloudBackdrop() {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  if (loading) return null;
  if (OWN_SKY_ROUTES.includes(pathname ?? '')) return null;
  if (pathname === '/' && !user) return null; // landing publique

  return (
    <div
      className="fixed inset-0 -z-10"
      aria-hidden="true"
      style={{
        background:
          'linear-gradient(180deg, #9db8d4 0%, #c3d6e8 35%, #dde9f4 70%, #eef4fa 100%)',
      }}
    >
      <CloudSky />
    </div>
  );
}
