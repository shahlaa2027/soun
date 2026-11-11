import { getCollection, type CollectionEntry } from 'astro:content';
import section from '../data/articles-section.json';

/** Articles section switch: while false, no article is built anywhere on the site. */
export const ARTICLES_PUBLISHED: boolean = section.published;
/** Design samples (sample: true) are built only where this is true (the test preview), never on the live site. */
export const SHOW_SAMPLES: boolean = Boolean((section as { samples?: boolean }).samples);

export type Article = CollectionEntry<'articles'>;

export const CATEGORIES: Record<string, string> = {
  custody: 'الحضانة',
  alimony: 'النفقة',
  visit: 'المشاهدة والاستزارة',
  procedure: 'الإجراءات',
  law: 'السياق القانوني',
};

const AR = '٠١٢٣٤٥٦٧٨٩';
export const arDigits = (n: number | string) => String(n).replace(/\d/g, (d) => AR[+d]);

export const readTime = (m: number) => `${arDigits(m)} ${m >= 3 && m <= 10 ? 'دقائق' : 'دقيقة'} قراءة`;

export const arDate = (d: Date) =>
  new Intl.DateTimeFormat('ar-SY', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);

export const hasPage = (a: Article) => Boolean(a.body && a.body.trim());

/** All articles: featured first, then by manual order, then newest first. */
export async function allArticles() {
  if (!ARTICLES_PUBLISHED) return [];
  const list = (await getCollection('articles')).filter((a) => SHOW_SAMPLES || !a.data.sample);
  return list.sort(
    (a, b) =>
      Number(b.data.featured) - Number(a.data.featured) ||
      (a.data.order ?? Infinity) - (b.data.order ?? Infinity) ||
      (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0),
  );
}

/** Card link: the article's own page, or (for samples without text) the first article that has one. */
export function hrefFor(a: Article, list: Article[]) {
  const target = hasPage(a) ? a : list.find(hasPage);
  return target ? `/articles/${target.id}.html` : '/articles.html';
}
