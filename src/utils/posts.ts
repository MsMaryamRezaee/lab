import { getCollection, type CollectionEntry } from 'astro:content';
import { TRACK_LIST, type TrackId } from '@/config/tracks';

export type PostEntry = CollectionEntry<'posts'>;

export interface SeriesSummary {
  slug: string;
  title: string;
  posts: PostEntry[];
  latestDate: Date;
}

/**
 * Estimates reading time in minutes from raw Markdown/MDX body.
 */
export function estimateReadingTime(body: string | undefined): number {
  if (!body) return 1;
  const plain = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_`[\]()>-]/g, ' ');
  const words = plain.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 215));
}

/**
 * Returns all published posts sorted strictly by manual `pubDate` descending.
 */
export async function getPublishedPosts(): Promise<PostEntry[]> {
  const all = await getCollection('posts', ({ data }) => {
    return import.meta.env.PROD ? !data.draft : true;
  });

  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function getFeaturedPosts(limit = 3): Promise<PostEntry[]> {
  const posts = await getPublishedPosts();
  const featured = posts
    .filter((p) => p.data.featured)
    .sort((a, b) => {
      const orderA = a.data.featuredOrder ?? 999;
      const orderB = b.data.featuredOrder ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
    });

  return featured.slice(0, limit);
}

export async function getPostsByTrack(track: TrackId): Promise<PostEntry[]> {
  const posts = await getPublishedPosts();
  return posts.filter((p) => p.data.track === track);
}

export async function getTrackCounts(): Promise<Record<TrackId, number>> {
  const posts = await getPublishedPosts();
  const counts = Object.fromEntries(TRACK_LIST.map((t) => [t.id, 0])) as Record<TrackId, number>;
  for (const post of posts) {
    counts[post.data.track] = (counts[post.data.track] ?? 0) + 1;
  }
  return counts;
}

export async function getAllTags(): Promise<Array<{ tag: string; count: number }>> {
  const posts = await getPublishedPosts();
  const map = new Map<string, number>();
  for (const post of posts) {
    for (const rawTag of post.data.tags) {
      const tag = rawTag.toLowerCase();
      map.set(tag, (map.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export async function getAllSeries(): Promise<SeriesSummary[]> {
  const posts = await getPublishedPosts();
  const map = new Map<string, SeriesSummary>();

  for (const post of posts) {
    if (!post.data.series) continue;
    const slug = post.data.series;
    const existing = map.get(slug);
    const title = post.data.seriesTitle ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

    if (existing) {
      existing.posts.push(post);
      if (post.data.pubDate > existing.latestDate) {
        existing.latestDate = post.data.pubDate;
      }
      if (post.data.seriesTitle) {
        existing.title = post.data.seriesTitle;
      }
    } else {
      map.set(slug, {
        slug,
        title,
        posts: [post],
        latestDate: post.data.pubDate,
      });
    }
  }

  for (const summary of map.values()) {
    summary.posts.sort((a, b) => {
      const orderA = a.data.seriesOrder ?? 999;
      const orderB = b.data.seriesOrder ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.data.pubDate.valueOf() - b.data.pubDate.valueOf();
    });
  }

  return Array.from(map.values()).sort(
    (a, b) => b.latestDate.valueOf() - a.latestDate.valueOf(),
  );
}
