import { SITE } from '@/config/site';
import type { PostEntry } from '@/utils/posts';

export function formatDateReadable(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDateMono(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function buildBibtex(post: PostEntry): string {
  const year = post.data.pubDate.getUTCFullYear();
  const month = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    timeZone: 'UTC',
  })
    .format(post.data.pubDate)
    .toLowerCase();

  const fallbackSlug = post.id
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase();
  const key = post.data.bibKey ?? `rezaee${year}_${fallbackSlug}`;
  const url = `${SITE.url}/posts/${post.id}/`;

  return `@misc{${key},
  author       = {${SITE.author.bibtexName}},
  title        = {{${post.data.title}}},
  howpublished = {Maryam Lab (${SITE.wordmark})},
  month        = ${month},
  year         = ${year},
  url          = {${url}}
}`;
}
