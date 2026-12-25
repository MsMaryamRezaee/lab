import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { TRACKS } from '@/config/tracks';
import { getPublishedPosts } from '@/utils/posts';

export const GET: APIRoute = async (context) => {
  const posts = await getPublishedPosts();

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/posts/${post.id}/`,
      categories: [TRACKS[post.data.track].label, ...post.data.tags],
      author: SITE.author.name,
    })),
    customData: `<language>en-us</language>`,
  });
};
