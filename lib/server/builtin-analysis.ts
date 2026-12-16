import * as cheerio from 'cheerio';
import {headers} from 'next/headers';
import {readContent} from './content';
import {readSeo} from './seo';
import {usedKeywords} from './posts';
import {pageSlugs} from '@/lib/data';
import {analyze, type AnalysisInput} from '@/lib/seo-analysis';
import {builtinPath, builtinSeo, type BuiltinPage} from '@/lib/seo';
import {countWords} from '@/lib/blog';

export const builtinPages: BuiltinPage[] = ['home', ...pageSlugs];
export type PageContentSample = Pick<AnalysisInput, 'text' | 'headings' | 'images' | 'links' | 'paragraphs' | 'videos'> & {h1: string; ok: boolean};

/** The live page as Google sees it: fetched from this server, with the header, footer and chat window left out. */
async function origin() {
  const list = await headers();
  const host = list.get('host') || '';
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? `http://${host}` : `http://127.0.0.1:${process.env.PORT || 3000}`;
}
const cache = new Map<string, {at: number; sample: PageContentSample}>();

export async function sampleBuiltin(page: BuiltinPage, fresh = false): Promise<PageContentSample> {
  const hit = cache.get(page);
  if (hit && !fresh && Date.now() - hit.at < 10 * 60 * 1000) return hit.sample;
  const empty: PageContentSample = {text: '', headings: [], images: [], links: [], paragraphs: [], videos: 0, h1: '', ok: false};
  try {
    const response = await fetch((await origin()) + builtinPath(page), {headers: {'user-agent': 'UdayanSEOCheck/1.0 (bot)', 'x-forwarded-proto': 'https'}, signal: AbortSignal.timeout(8000), cache: 'no-store'});
    if (!response.ok) return empty;
    const $ = cheerio.load(await response.text());
    const main = $('#main');
    main.find('script, style, noscript, [class*="assistant"], .site-loader, [aria-hidden="true"]').remove();
    const sample: PageContentSample = {
      text: main.text().replace(/\s+/g, ' ').trim(),
      headings: main.find('h2, h3, h4').toArray().map(element => ({level: Number(element.tagName.slice(1)), text: $(element).text().replace(/\s+/g, ' ').trim()})).filter(item => item.text),
      images: main.find('img').toArray().map(element => ({alt: $(element).attr('alt') || ''})),
      links: main.find('a[href]').toArray().map(element => ({href: $(element).attr('href') || '', rel: $(element).attr('rel') || ''})),
      paragraphs: main.find('p').toArray().map(element => countWords($(element).text())).filter(Boolean),
      videos: main.find('iframe, video').length,
      h1: main.find('h1').first().text().replace(/\s+/g, ' ').trim(),
      ok: true,
    };
    cache.set(page, {at: Date.now(), sample});
    return sample;
  } catch {
    return empty;
  }
}

/** Scores every built-in page, three at a time so the server isn't flooded with self-requests. */
export async function analyzeAllBuiltin() {
  const out: ({page: BuiltinPage} & Awaited<ReturnType<typeof analyzeBuiltin>>)[] = [];
  for (let i = 0; i < builtinPages.length; i += 3) out.push(...await Promise.all(builtinPages.slice(i, i + 3).map(async page => ({page, ...(await analyzeBuiltin(page))}))));
  return out;
}

export async function analyzeBuiltin(page: BuiltinPage, fresh = false) {
  const [content, seo, sample, used] = await Promise.all([readContent(), readSeo(), sampleBuiltin(page, fresh), usedKeywords()]);
  const settings = builtinSeo(page, seo, content);
  const others = builtinPages.filter(other => other !== page).map(other => builtinSeo(other, seo, content).keyword.toLowerCase());
  const analysis = analyze({
    ...sample, keyword: settings.keyword, title: settings.resolvedTitle, description: settings.description, slug: page === 'home' ? '' : page, path: builtinPath(page),
    kind: 'builtin', usedKeywords: [...others, ...used.map(item => item.keyword)],
  });
  return {settings, sample, analysis, others: [...others, ...used.map(item => item.keyword)]};
}
