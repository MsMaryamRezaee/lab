import type { APIRoute } from 'astro';
import { getPublishedPosts, type PostEntry } from '@/utils/posts';
import { formatDateMono } from '@/utils/format';
import { renderOgPng } from '@/utils/og';

export async function getStaticPaths() {
  const posts = await getPublishedPosts();

  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: PostEntry };

  const png = await renderOgPng({
    title: post.data.title,
    description: post.data.description,
    track: post.data.track,
    labId: post.data.labId,
    dateText: formatDateMono(post.data.pubDate),
    tags: post.data.tags,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
