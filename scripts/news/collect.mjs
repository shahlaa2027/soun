// تجميع دوري (مرتين يوميًا) لأخبار ملف الأحوال الشخصية في سوريا.
// يبحث في خلاصات Bing News وGoogle News بالكلمات المفتاحية في keywords.json، ويستبعد ما نُشر
// أو عُرض في مسودة سابقة، ثم يكتب مسودة (Issue) بانتظار موافقة فريق صون. لا يكتب شيئًا في الموقع.
// الاستعمال: node scripts/news/collect.mjs OUT_DIR   (يقرأ GITHUB_TOKEN وGITHUB_REPOSITORY إن وُجدا)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const outDir = process.argv[2] || path.join(root, 'news-draft');
const DAYS = Number(process.env.NEWS_DAYS || 10);
const MAX = Number(process.env.NEWS_MAX || 40);
const kw = JSON.parse(await readFile(path.join(here, 'keywords.json'), 'utf8'));
const published = JSON.parse(await readFile(path.join(root, 'src/data/news.json'), 'utf8'));
const { reviewers } = JSON.parse(await readFile(path.join(here, 'reviewers.json'), 'utf8'));
const mention = reviewers.map((r) => `@${r}`).join(' ');

/* ---------- أدوات النص ---------- */
const AR_DIAC = /[\u064B-\u065F\u0670\u0640]/g;
const norm = (s) => String(s || '').replace(AR_DIAC, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
const has = (text, terms) => terms.filter((t) => text.includes(norm(t)));
const titleKey = (t) => norm(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').slice(0, 12).join(' ');
const decode = (s) => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')); return m ? m[1] : ''; };
const attr = (xml, name, a) => { const m = xml.match(new RegExp(`<${name}\\s[^>]*${a}="([^"]*)"`, 'i')); return m ? m[1] : ''; };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const cleanUrl = (u) => {
  try {
    const x = new URL(u);
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ocid|cmpid)/i.test(k)) x.searchParams.delete(k);
    x.hash = '';
    return x.toString();
  } catch { return u; }
};

async function get(url) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; soun-news-bot; +https://soun4sy.online)', 'accept-language': 'ar' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) { console.warn(`! ${r.status} ${url}`); return ''; }
    return await r.text();
  } catch (e) { console.warn(`! ${e.message} ${url}`); return ''; }
}

/* ---------- المصادر ---------- */
async function bing(q) {
  const xml = await get(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=ar&cc=SY&qft=sortbydate%3d%221%22`);
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    let link = decode(tag(it, 'link'));
    try { const real = new URL(link).searchParams.get('url'); if (real) link = real; } catch { /* keep */ }
    return { title: decode(tag(it, 'title')), url: cleanUrl(link), source: decode(tag(it, 'News:Source')) || host(link), desc: decode(tag(it, 'description')), date: new Date(decode(tag(it, 'pubDate'))), via: 'bing' };
  });
}

async function google(q) {
  const xml = await get(`https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${DAYS}d`)}&hl=ar&gl=SY&ceid=SY:ar`);
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const source = decode(tag(it, 'source'));
    let title = decode(tag(it, 'title'));
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    return { title, url: decode(tag(it, 'link')), source, sourceHost: host(attr(it, 'source', 'url')), desc: decode(tag(it, 'description')), date: new Date(decode(tag(it, 'pubDate'))), via: 'google' };
  });
}

/* ---------- ما سبق عرضه أو نشره ---------- */
const seenUrls = new Set(published.map((n) => cleanUrl(n.url)));
const seenTitles = new Set(published.map((n) => titleKey(n.title)));
if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY) {
  for (let page = 1; page <= 5; page++) {
    const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/issues?labels=news-draft&state=all&per_page=100&page=${page}`,
      { headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' } });
    if (!r.ok) break;
    const issues = await r.json();
    for (const i of issues) for (const m of (i.body || '').matchAll(/<!-- news-item (\{.*?\}) -->/g)) {
      try { const o = JSON.parse(m[1]); seenUrls.add(cleanUrl(o.url)); seenTitles.add(titleKey(o.title)); } catch { /* ignore */ }
    }
    if (issues.length < 100) break;
  }
}

/* ---------- البحث والتصفية ---------- */
const since = Date.now() - DAYS * 864e5;
const ctx = kw.context.map(norm);
const exclude = kw.exclude.map(norm);
const found = new Map();
for (const g of kw.groups) {
  for (const q of g.queries) {
    const results = [...await bing(q), ...await google(q)];
    for (const it of results) {
      if (!it.title || !it.url || isNaN(it.date) || it.date.getTime() < since) continue;
      const text = norm(`${it.title} ${it.desc}`);
      if (!ctx.some((c) => text.includes(c)) || exclude.some((x) => text.includes(x))) continue;
      const key = titleKey(it.title);
      if (seenUrls.has(cleanUrl(it.url)) || seenTitles.has(key)) continue;
      const prev = found.get(key);
      if (prev) { if (prev.via === 'google' && it.via === 'bing') { prev.url = it.url; prev.via = 'bing'; } prev.queries.add(q); continue; }
      found.set(key, { ...it, queries: new Set([q]) });
    }
    await new Promise((r) => setTimeout(r, 400));
  }
}

const items = [];
for (const it of found.values()) {
  const text = norm(`${it.title} ${it.desc}`);
  const tnorm = norm(it.title);
  let best = null;
  for (const g of kw.groups) {
    const hits = has(text, g.terms);
    const score = hits.length + has(tnorm, g.terms).length;
    if (!best || score > best.score) best = { g, hits, score };
  }
  if (!best || best.hits.length === 0) continue;
  const h = it.sourceHost || host(it.url);
  const preferred = kw.preferredSources.some((s) => h === s || h.endsWith(`.${s}`));
  items.push({ ...it, category: best.g.category, hits: best.hits, score: best.score + (preferred ? 3 : 0) + it.queries.size, host: h });
}
items.sort((a, b) => b.score - a.score || b.date - a.date);
const picked = items.slice(0, MAX).sort((a, b) => b.date - a.date);

/* ---------- كتابة المسودة ---------- */
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, (d) => AR[+d]);
const day = (d) => d.toISOString().slice(0, 10);
const label = Object.fromEntries(kw.groups.map((g) => [g.category, g.label]));
const now = new Date();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus' }).format(now); // تاريخ دمشق
const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Damascus', hour: '2-digit', hourCycle: 'h23' }).format(now));
const slot = hour >= 6 && hour < 18 ? 'دفعة الظهر' : 'دفعة منتصف الليل';
const lines = [
  `${mention} مسودة أخبار جديدة جاهزة للمراجعة: ${ar(picked.length)} خبرًا جديدًا عن ملف الأحوال الشخصية في سوريا، من آخر ${ar(DAYS)} أيام.`,
  '',
  '**لا يُنشر أي خبر قبل موافقة أحد المراجِعين، وموافقة واحد تكفي.** طريقة الاعتماد:',
  '1. افتحي الرابط وتأكدي من صحة الخبر وصلته بالملف.',
  '2. ضع علامة ✓ في مربع «نشر» للخبر المعتمد (يمكن الضغط على المربع مباشرة).',
  '3. عدّل إن شئت العنوان أو التصنيف، واكتب في سطر «الملخص» سطرين بصياغة صون (لا تنسخ نص المقال). ويمكن إضافة سطر «- **التفاصيل:** …» لنص أطول يظهر في صفحة الخبر.',
  '4. حين تنتهي اكتب تعليقًا فيه كلمة **نشر**، فيُفتح طلب دمج بالأخبار المعتمدة، ولا تظهر في الموقع إلا بعد دمجه.',
  '',
  `التصنيفات المتاحة: ${[...kw.groups.map((g) => `\`${g.category}\` ${g.label}`), '`soun` نشاطات صون'].join('، ')}.`,
  '',
  '---',
  '',
];
if (!picked.length) lines.push('لم يُعثر في هذه الدفعة على أخبار جديدة تطابق الكلمات المفتاحية.');
picked.forEach((it, i) => {
  const meta = { url: it.url, title: it.title, source: it.source || it.host, date: day(it.date) };
  lines.push(
    `### ${ar(i + 1)}. ${it.title}`,
    '- [ ] نشر',
    `- **المصدر:** ${meta.source} — ${meta.date}${it.via === 'google' ? ' (رابط عبر Google News)' : ''}`,
    `- **الرابط:** ${it.url}`,
    `- **التصنيف:** ${it.category}`,
    `- **الملخص:** `,
    `<sub>تصنيف مقترح: ${label[it.category]} · كلمات مطابقة: ${it.hits.slice(0, 5).join('، ')} · بحث: ${[...it.queries][0]}</sub>`,
    `<!-- news-item ${JSON.stringify(meta).replace(/-->/g, '—>')} -->`,
    '',
  );
});

await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, 'issue.md'), lines.join('\n'));
await writeFile(path.join(outDir, 'title.txt'), `مسودة أخبار الملف — ${today} (${slot})`);
await writeFile(path.join(outDir, 'count.txt'), String(picked.length));
await writeFile(path.join(outDir, 'assignees.txt'), reviewers.join(','));
console.log(`candidates: ${found.size}, relevant: ${items.length}, in draft: ${picked.length}`);
