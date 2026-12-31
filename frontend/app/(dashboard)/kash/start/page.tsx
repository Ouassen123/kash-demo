'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { KashJourneyRunner } from '@/components/kash/kash-journey-runner';
import { useAuth } from '@/lib/auth-context';

export default function KashStartPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/register');
  }, [loading, user, router]);

  if (loading || !user) return null;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 lg:px-0">
      <div className="flex items-center justify-between gap-3 flex-wrap text-sm text-white/70">
        <Link href="/" className="text-mist hover:text-white transition">
          ← Back to dashboard
        </Link>
      </div>

      <KashJourneyRunner />
    </main>
  );
}
