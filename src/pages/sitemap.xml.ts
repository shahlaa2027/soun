import type { APIRoute } from 'astro';
import { allArticles, hasPage } from '../lib/articles';

const PAGES = ['/', '/about.html', '/timeline.html', '/articles.html', '/report.html', '/kick-off-session.html',
  '/contribute.html', '/faq.html', '/contact.html', '/media.html', '/team.html', '/privacy.html'];

export const GET: APIRoute = async ({ site }) => {
  const articles = (await allArticles()).filter(hasPage).map((a) => `/articles/${a.id}.html`);
  const urls = [...PAGES, ...articles].map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'content-type': 'application/xml' } });
};
