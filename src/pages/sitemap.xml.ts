import type { APIRoute } from 'astro';
import { allArticles, hasPage } from '../lib/articles';
import news from '../data/news.json';
import { hasItemPage, type NewsItem } from '../lib/news';

const PAGES = ['/', '/about.html', '/timeline.html', '/articles.html', '/news.html', '/report.html', '/sessions.html', '/kick-off-session.html', '/field-testimony-workshop.html',
  '/contribute.html', '/faq.html', '/contact.html', '/media.html', '/privacy.html'];

export const GET: APIRoute = async ({ site }) => {
  const articles = (await allArticles()).filter(hasPage).map((a) => {
    const d = a.data.updated ?? a.data.date;
    return { p: `/articles/${a.id}.html`, lastmod: d ? d.toISOString().slice(0, 10) : undefined };
  });
  const newsPages = (news as NewsItem[]).filter(hasItemPage).map((n) => ({ p: `/news/${n.id}.html`, lastmod: n.date }));
  const entries = [...PAGES.map((p) => ({ p, lastmod: undefined as string | undefined })), ...articles, ...newsPages];
  const urls = entries
    .map(({ p, lastmod }) => `  <url><loc>${new URL(p, site)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'content-type': 'application/xml' } });
};
