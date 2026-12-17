// يقرأ مسودة أخبار (نص Issue) ويضيف الأخبار المعلَّمة «نشر» إلى src/data/news.json.
// الاستعمال: node scripts/news/publish.mjs ISSUE_BODY_FILE ISSUE_NUMBER
// يطبع عدد الأخبار المضافة؛ وصفر يعني أن لا شيء تغيّر.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(here, '../../src/data/news.json');
const [bodyFile, issue] = process.argv.slice(2);
const body = (await readFile(bodyFile, 'utf8')).replace(/\r\n/g, '\n');
const news = JSON.parse(await readFile(file, 'utf8'));
const CATS = ['law', 'marriage', 'separation', 'custody', 'abroad', 'soun'];
const EN = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
const field = (sec, name) => { const m = sec.match(new RegExp(`^- \\*\\*${name}:\\*\\*[ \\t]*(.*)$`, 'm')); return m ? m[1].trim() : ''; };
const known = new Set(news.map((n) => n.url));

let added = 0;
for (const sec of body.split(/^### /m).slice(1)) {
  if (!/^- \[[xX]\] نشر/m.test(sec)) continue;
  const metaM = sec.match(/<!-- news-item (\{.*?\}) -->/);
  if (!metaM) continue;
  const meta = JSON.parse(metaM[1]);
  const title = sec.split('\n')[0].replace(/^[\d٠-٩]+\.\s*/, '').trim() || meta.title;
  const url = (field(sec, 'الرابط').match(/https?:\/\/\S+/) || [meta.url])[0];
  if (known.has(url)) continue;
  let category = field(sec, 'التصنيف').replace(/`/g, '').split(/\s/)[0];
  if (!CATS.includes(category)) category = 'law';
  const summary = field(sec, 'الملخص');
  const body = field(sec, 'التفاصيل');
  const dateRaw = field(sec, 'المصدر').split('—').pop().replace(/[٠-٩]/g, (d) => EN[d]).match(/\d{4}-\d{2}-\d{2}/);
  const item = {
    id: `${(dateRaw ? dateRaw[0] : meta.date)}-${Buffer.from(url).toString('base64url').slice(-8)}`,
    title,
    url,
    source: meta.source,
    date: dateRaw ? dateRaw[0] : meta.date,
    category,
    ...(summary ? { summary } : {}),
    ...(body ? { body } : {}),
    ...(issue ? { issue: Number(issue) } : {}),
  };
  news.push(item); known.add(url); added++;
}

news.sort((a, b) => b.date.localeCompare(a.date));
if (added) await writeFile(file, JSON.stringify(news, null, 2) + '\n');
console.log(added);
