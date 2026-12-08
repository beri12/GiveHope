'use client';

import { Suspense } from 'react';
import { SearchResults } from '@/components/SearchResults';
import { Loading } from '@/components/ui';

export default function SearchPage() { return <Suspense fallback={<Loading />}><SearchResults /></Suspense>; }
