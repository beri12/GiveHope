'use client';

import { Suspense } from 'react';
import { SearchResults } from '@/components/SearchResults';
import { Loading } from '@/components/ui';

export default function Explore() { return <Suspense fallback={<Loading />}><SearchResults eyebrow="Explore" title="Explore everything" /></Suspense>; }
