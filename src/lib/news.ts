/** تصنيفات أخبار الملف؛ الأربعة الوسطى تقابل تصنيفات «التقرير الأول» (أ، ب، ج، د). */
export const NEWS_CATEGORIES: Record<string, string> = {
  law: 'التشريع والقضاء',
  marriage: 'عقد الزواج',
  separation: 'الفرقة والنفقة',
  custody: 'الحضانة والولاية',
  abroad: 'السوريون في الخارج',
  soun: 'نشاطات صون',
};

export interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  date: string;
  category: string;
  summary?: string;
  /** نص أطول اختياري يظهر في صفحة الخبر؛ الفقرات يفصل بينها سطر فارغ. */
  body?: string;
  issue?: number;
}

const SITE = 'https://soun4sy.online';

/** خبر عن نشاط لصون له صفحته على الموقع أصلًا، فلا يحتاج صفحة خبر مستقلة. */
export const isSoun = (u: string) => u.startsWith(`${SITE}/`);

/** للأخبار الخارجية صفحة خاصة على الموقع؛ وأخبار صون تشير إلى صفحتها الأصلية. */
export const hasItemPage = (n: NewsItem) => !isSoun(n.url);

/** رابط الخبر داخل الموقع: صفحة الخبر، أو صفحة النشاط لأخبار صون. */
export const newsHref = (n: NewsItem) => (hasItemPage(n) ? `/news/${n.id}.html` : n.url.replace(SITE, ''));

/** التاريخ كاملًا بالعربية، مثل «٨ تموز ٢٠٢٦». */
export const newsDate = (iso: string) =>
  new Intl.DateTimeFormat('ar-SY', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00:00Z`));

/** يقسم النص إلى فقرات عند كل سطر فارغ. */
export const paragraphs = (s = '') => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
