import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { renderOgPng } from '@/utils/og';

export const GET: APIRoute = async () => {
  const png = await renderOgPng({
    title: SITE.heroTagline,
    description: SITE.heroSubline,
    eyebrow: 'OPEN LAB NOTEBOOK',
    labId: 'MARYAM.LAB',
    dateText: SITE.wordmark,
    tags: ['research', 'guides', 'builds'],
  });

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
