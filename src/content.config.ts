import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** Always explicitly authored — supports backdating old posts */
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    /** Provenance note for migrated / older writings */
    originalNote: z.string().optional(),
    track: z.enum(['research', 'guides', 'builds', 'workflows', 'snippets']),
    tags: z.array(z.string()).default([]),
    series: z.string().optional(),
    seriesTitle: z.string().optional(),
    seriesOrder: z.number().int().positive().optional(),
    featured: z.boolean().default(false),
    featuredOrder: z.number().int().positive().optional(),
    maturity: z.enum(['seedling', 'lab-note', 'field-tested']).default('lab-note'),
    labId: z.string().optional(),
    bibKey: z.string().optional(),
    showBibtex: z.boolean().optional(),
    coverImage: z.string().optional(),
    coverAlt: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
