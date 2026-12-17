import type { APIRoute } from 'astro';
import news from '../data/news.json';
import { NEWS_CATEGORIES, newsHref, type NewsItem } from '../lib/news';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async ({ site }) => {
  const list = [...(news as NewsItem[])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50);
  const items = list.map((n) => {
    const desc = [n.summary || '', `المصدر: ${n.source}`].filter(Boolean).join(' — ');
    return `  <item>
    <title>${esc(n.title)}</title>
    <link>${esc(new URL(newsHref(n), site).href)}</link>
    <source url="${esc(n.url)}">${esc(n.source)}</source>
    <guid isPermaLink="false">soun-news-${esc(n.id)}</guid>
    <pubDate>${new Date(`${n.date}T12:00:00Z`).toUTCString()}</pubDate>
    <category>${esc(NEWS_CATEGORIES[n.category] ?? n.category)}</category>
    <description>${esc(desc)}</description>
  </item>`;
  }).join('\n');
  const self = new URL('/news.xml', site).href;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>أخبار الملف — صون</title>
  <link>${new URL('/news.html', site).href}</link>
  <atom:link href="${self}" rel="self" type="application/rss+xml"/>
  <description>متابعة أسبوعية لأخبار ملف الأحوال الشخصية في سوريا، يراجعها فريق صون قبل نشرها. @soun4sy · www.soun4sy.online</description>
  <language>ar</language>
${items}
</channel>
</rss>
`, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
