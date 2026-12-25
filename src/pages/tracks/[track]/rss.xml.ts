import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { TRACK_LIST, TRACKS, type TrackId } from '@/config/tracks';
import { getPostsByTrack } from '@/utils/posts';

export function getStaticPaths() {
  return TRACK_LIST.map((track) => ({
    params: { track: track.id },
  }));
}

export const GET: APIRoute = async (context) => {
  const trackId = context.params.track as TrackId;
  const track = TRACKS[trackId];
  const posts = await getPostsByTrack(trackId);

  return rss({
    title: `${SITE.title} — ${track.label} (${track.subtitle})`,
    description: track.description,
    site: context.site ?? SITE.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/posts/${post.id}/`,
      categories: [track.label, ...post.data.tags],
      author: SITE.author.name,
    })),
    customData: `<language>en-us</language>`,
  });
};
