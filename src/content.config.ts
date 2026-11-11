import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One Markdown file per article in src/content/articles/. The file name is the URL:
// best-interest-of-the-child.md -> /articles/best-interest-of-the-child.html
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),     // search/social description; defaults to the lead or excerpt
    lead: z.string().optional(),            // shown under the title on the article page
    excerpt: z.string(),                    // shown on cards
    categories: z.array(z.enum(['custody', 'alimony', 'visit', 'procedure', 'law'])).min(1),
    image: z.string(),
    imageWidth: z.number(),
    imageHeight: z.number(),
    imageAlt: z.string(),
    socialImage: z.string().optional(),     // 1200×630 JPEG for link previews; defaults to image
    updated: z.coerce.date().optional(),    // last meaningful edit (sitemap lastmod, dateModified)
    tags: z.array(z.string()).optional(),   // keywords for search engines
    readMinutes: z.number().int().positive(),
    author: z.string().optional(),
    date: z.coerce.date().optional(),       // publication date; articles sort newest first
    order: z.number().optional(),           // manual position in the list (lower first); otherwise newest first
    featured: z.boolean().default(false),   // the large card at the top of /articles.html
    sample: z.boolean().default(false),     // design sample, shows the "sample text" notice
  }),
});

export const collections = { articles };
