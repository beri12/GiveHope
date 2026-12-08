import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthForm } from './AuthForm';
import { Cover } from '@/components/campaign/Cover';

export const metadata: Metadata = { title: 'Sign in' };

export default function AuthPage() {
  return (
    <div className="flex min-h-[calc(100vh-70px)] flex-wrap">
      <div className="relative min-h-[320px] flex-[1_1_420px]">
        <Cover alt="Supporters together" label="Auth photo" />
        <figure className="absolute inset-x-6 bottom-6 max-w-[460px] rounded-[18px] bg-white p-[22px]">
          <blockquote className="text-lg font-extrabold leading-snug">&ldquo;Our neighbors raised $14,000 in a weekend to rebuild our bakery after the flood.&rdquo;</blockquote>
          <figcaption className="mt-2.5 text-sm font-bold text-muted">Rosa Alvarez, Chicago</figcaption>
        </figure>
      </div>
      <div className="grid flex-[1_1_420px] place-items-center px-6 py-12">
        <Suspense><AuthForm /></Suspense>
      </div>
    </div>
  );
}
