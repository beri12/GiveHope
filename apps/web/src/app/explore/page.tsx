import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ExploreClient } from './ExploreClient';

export const metadata: Metadata = { title: 'Explore fundraisers' };

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="container py-16 text-muted">Loading…</div>}>
      <ExploreClient />
    </Suspense>
  );
}
