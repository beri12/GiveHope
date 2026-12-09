import { readdirSync } from 'node:fs';

// Photo slots: every image in public/images is listed at build/start time, so the site only
// requests photos that exist (see src/components/ui/Photo.tsx and public/images/README.md).
let photos = [];
try { photos = readdirSync(new URL('./public/images', import.meta.url)).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)); } catch {}
// `<slot>.sample.jpg` files are AI-generated placeholders (scripts/images). SAMPLE_PHOTOS=off hides them.
if (process.env.SAMPLE_PHOTOS === 'off') photos = photos.filter((f) => !/\.sample\./i.test(f));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_PHOTOS: photos.join(',') },
};

export default nextConfig;
