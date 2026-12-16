// The on-page SEO checks behind the score in the editors (modelled on Rank Math's test list).
// Pure functions: the editor runs them live in the browser, and the server runs them on save for the lists.
import {countWords, slugify} from './blog';
import {siteUrl} from './seo';

export type AnalysisInput = {
  keyword: string; extraKeywords?: string[];
  title: string; description: string; slug: string; path: string;
  text: string; headings: {level: number; text: string}[];
  images: {alt: string}[]; links: {href: string; rel?: string}[]; paragraphs: number[]; videos?: number;
  toc?: boolean; kind: 'post' | 'page' | 'builtin';
  /** Focus keywords already used by other posts and pages (lower case). */
  usedKeywords?: string[];
};
export type CheckStatus = 'good' | 'warn' | 'bad' | 'skip';
export type CheckGroup = 'basic' | 'additional' | 'title' | 'readability';
export type Check = {id: string; group: CheckGroup; status: CheckStatus; message: string; weight: number};
export type Analysis = {score: number; checks: Check[]; words: number; density: number; occurrences: number};
export const groupLabels: Record<CheckGroup, string> = {basic: 'Basic SEO', additional: 'Additional', title: 'Title readability', readability: 'Content readability'};

/** Lower case, letters and numbers only, single spaces: so "Movies, today!" matches "movies today". Works for Bengali and Hindi too. */
export const normalize = (text: string) => ' ' + text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim() + ' ';
export const contains = (haystack: string, needle: string) => {const n = normalize(needle); return n.trim().length > 0 && normalize(haystack).includes(n);};
const occurrences = (haystack: string, needle: string) => {
  const h = normalize(haystack), n = normalize(needle);
  if (!n.trim()) return 0;
  let count = 0, at = h.indexOf(n);
  while (at !== -1) {count++; at = h.indexOf(n, at + n.length - 1);}
  return count;
};

const powerWords = new Set(('amazing awesome best biggest blockbuster brilliant complete crazy definitive easy epic essential exclusive exciting extraordinary fantastic fast first free fresh guide hidden huge incredible insane instant iconic legendary limited magic massive must new now offer perfect powerful premiere premium proven quick rare remarkable revealed secret simple special spectacular stunning surprising thrilling tips top ultimate unbelievable unforgettable unmissable unique vip wonderful wow '
  + 'latest today tonight release releases ticket tickets booking showtimes').split(/\s+/).filter(Boolean));
const positiveWords = new Set('amazing awesome beautiful best brilliant celebrate delight enjoy exciting fabulous fantastic favourite favorite fun glorious good great happy heartwarming incredible joy love loved lovely magic magical perfect proud smile spectacular stunning success superb thrilling top unforgettable win wonderful'.split(' '));
const negativeWords = new Set('avoid bad beware danger disaster fail fear horror mistake mistakes never nightmare no problem risk scary shocking stop terrible warning worst wrong'.split(' '));

export function analyze(input: AnalysisInput): Analysis {
  const checks: Check[] = [];
  const add = (id: string, group: CheckGroup, weight: number, status: CheckStatus, message: string) => checks.push({id, group, weight, status, message});
  const keyword = input.keyword.trim();
  const words = countWords(input.text);
  const isPost = input.kind === 'post';
  const titleWords = normalize(input.title).trim().split(' ').filter(Boolean);

  if (!keyword) {
    add('keyword', 'basic', 40, 'bad', 'Add a focus keyword: the main phrase people would search for to find this page.');
  } else {
    // Basic SEO
    add('kw-title', 'basic', 10, contains(input.title, keyword) ? 'good' : 'bad',
      contains(input.title, keyword) ? 'Focus keyword is in the SEO title.' : 'Add the focus keyword to the SEO title.');
    add('kw-description', 'basic', 6, contains(input.description, keyword) ? 'good' : 'bad',
      contains(input.description, keyword) ? 'Focus keyword is in the meta description.' : 'Use the focus keyword in the meta description.');
    const keySlug = slugify(keyword);
    if (input.kind === 'builtin' && input.path === '/') add('kw-url', 'basic', 5, 'skip', 'The home page address cannot contain a keyword.');
    else if (!keySlug) add('kw-url', 'basic', 5, 'skip', 'Bengali or Hindi keywords can’t appear in a web address, so this check is skipped.');
    else {
      const inSlug = keySlug.split('-').every(part => input.slug.split('-').includes(part));
      add('kw-url', 'basic', 5, inSlug ? 'good' : input.kind === 'builtin' ? 'skip' : 'bad', inSlug ? 'Focus keyword is in the page address.' : input.kind === 'builtin' ? 'Built-in page addresses are fixed.' : `Put the focus keyword in the address, e.g. “${keySlug}”.`);
    }
    const allWords = normalize(input.text).trim().split(' ');
    const intro = ' ' + allWords.slice(0, Math.max(60, Math.ceil(allWords.length * .1))).join(' ') + ' ';
    add('kw-intro', 'basic', 7, words === 0 ? 'bad' : intro.includes(normalize(keyword)) ? 'good' : 'bad',
      intro.includes(normalize(keyword)) ? 'Focus keyword appears at the start of the content.' : 'Use the focus keyword in the first paragraph (the first 10% of the content).');
    add('kw-content', 'basic', 8, contains(input.text, keyword) ? 'good' : 'bad',
      contains(input.text, keyword) ? 'Focus keyword is used in the content.' : 'The focus keyword doesn’t appear in the content yet.');
  }
  const descLength = input.description.trim().length;
  add('description-length', 'basic', 4, descLength >= 120 && descLength <= 160 ? 'good' : descLength >= 70 && descLength <= 175 ? 'warn' : 'bad',
    descLength === 0 ? 'Write a meta description (120–160 characters).' : `Meta description is ${descLength} characters${descLength >= 120 && descLength <= 160 ? '. Good length.' : '; aim for 120–160.'}`);
  const [goodLength, okLength] = isPost ? [600, 300] : [300, 150];
  const lengthPoints = isPost ? (words >= 2500 ? 'good' : words >= 1000 ? 'good' : words >= goodLength ? 'good' : words >= okLength ? 'warn' : 'bad') : (words >= goodLength ? 'good' : words >= okLength ? 'warn' : 'bad');
  add('length', 'basic', 10, lengthPoints, `Content is ${words} words long. ${isPost ? 'Aim for at least 600 words; 1,000+ ranks best.' : 'Aim for at least 300 words.'}`);

  // Additional
  let density = 0, count = 0;
  if (keyword) {
    const sub = input.headings.some(heading => contains(heading.text, keyword));
    add('kw-subheading', 'additional', 5, input.headings.length === 0 ? 'bad' : sub ? 'good' : 'warn',
      input.headings.length === 0 ? 'Add subheadings (H2, H3) to organise the content.' : sub ? 'Focus keyword is in a subheading.' : 'Use the focus keyword in at least one subheading (H2 or H3).');
    const alt = input.images.some(image => contains(image.alt, keyword));
    add('kw-alt', 'additional', 4, alt ? 'good' : input.images.length ? 'warn' : 'bad',
      alt ? 'An image’s alt text contains the focus keyword.' : input.images.length ? 'Add the focus keyword to an image’s alt text.' : 'Add an image with the focus keyword in its alt text.');
    count = occurrences(input.text, keyword);
    const keyWords = Math.max(1, normalize(keyword).trim().split(' ').length);
    density = words ? Math.round(count * keyWords / words * 1000) / 10 : 0;
    add('density', 'additional', 6, density >= .5 && density <= 2.5 ? 'good' : density > 2.5 ? 'bad' : 'warn',
      `Keyword density is ${density}% (used ${count} ${count === 1 ? 'time' : 'times'}). ${density > 2.5 ? 'That looks like keyword stuffing: use it less.' : density < .5 ? 'Use it a little more; 1–1.5% is ideal.' : 'Good.'}`);
    const used = (input.usedKeywords || []).includes(keyword.toLowerCase());
    add('kw-unique', 'additional', 3, used ? 'bad' : 'good', used ? 'Another page already targets this focus keyword. Pick a different one so they don’t compete.' : 'You haven’t used this focus keyword before.');
  }
  add('url-length', 'additional', 3, input.path.length <= 75 ? 'good' : 'warn', input.path.length <= 75 ? `The address is ${input.path.length} characters long. Good.` : `The address is ${input.path.length} characters long. Shorten it to the main words (under 75).`);
  const host = new URL(siteUrl).host;
  const internal = input.links.filter(link => link.href.startsWith('/') || link.href.startsWith('#') || link.href.includes('//' + host) || link.href.includes('//www.' + host));
  const external = input.links.filter(link => /^https?:\/\//.test(link.href) && !internal.includes(link));
  const followed = external.filter(link => !/nofollow|sponsored|ugc/.test(link.rel || ''));
  add('external-links', 'additional', 3, followed.length ? 'good' : external.length ? 'warn' : 'bad',
    followed.length ? `Links out to ${external.length} other ${external.length === 1 ? 'site' : 'sites'}.` : external.length ? 'All external links are nofollow. Make at least one a normal link to a trusted source.' : 'Link to a trusted outside source (for example the film’s trailer or District).');
  add('internal-links', 'additional', 4, internal.length ? 'good' : 'bad',
    internal.length ? `Has ${internal.length} ${internal.length === 1 ? 'link' : 'links'} to other Udayan pages.` : 'Link to other Udayan pages (Movies, a cinema, the café, another post).');

  // Title readability
  if (keyword) {
    const at = normalize(input.title).indexOf(normalize(keyword));
    add('kw-title-start', 'title', 3, at !== -1 && at <= normalize(input.title).length / 2 ? 'good' : 'warn',
      at !== -1 && at <= normalize(input.title).length / 2 ? 'Focus keyword is near the start of the SEO title.' : 'Move the focus keyword towards the start of the SEO title.');
  }
  const titleLength = input.title.trim().length;
  add('title-length', 'title', 3, titleLength >= 30 && titleLength <= 60 ? 'good' : titleLength > 0 && titleLength <= 70 ? 'warn' : 'bad',
    `SEO title is ${titleLength} characters${titleLength >= 30 && titleLength <= 60 ? '. Good length.' : titleLength > 60 ? '; Google may cut it off after about 60.' : '; aim for 30–60.'}`);
  if (input.kind !== 'builtin') {
    add('power-word', 'title', 2, titleWords.some(word => powerWords.has(word)) ? 'good' : 'warn',
      titleWords.some(word => powerWords.has(word)) ? 'Title has a power word.' : 'Add a power word to the title (e.g. “ultimate”, “new”, “best”, “unmissable”).');
    const sentiment = titleWords.some(word => positiveWords.has(word) || negativeWords.has(word));
    add('sentiment', 'title', 2, sentiment ? 'good' : 'warn', sentiment ? 'Title carries a feeling (positive or negative).' : 'Titles with feeling get more clicks (e.g. “love”, “unforgettable”, “avoid”).');
    add('number', 'title', 2, /\d/.test(input.title) ? 'good' : 'warn', /\d/.test(input.title) ? 'Title has a number.' : 'Titles with a number (e.g. “5 films to watch”) get more clicks.');
  }

  // Content readability
  if (isPost) add('toc', 'readability', 3, input.toc && input.headings.length >= 2 ? 'good' : 'warn',
    input.toc && input.headings.length >= 2 ? 'A table of contents is shown.' : input.toc ? 'Add two or more subheadings so the table of contents appears.' : 'Turn on the table of contents.');
  const long = input.paragraphs.filter(length => length > 120).length;
  add('paragraphs', 'readability', 3, long ? 'warn' : 'good', long ? `${long} ${long === 1 ? 'paragraph is' : 'paragraphs are'} longer than 120 words. Split them up.` : 'Paragraphs are short and easy to read.');
  const media = input.images.length + (input.videos || 0);
  add('media', 'readability', 4, media >= (isPost ? 2 : 1) ? 'good' : media ? 'warn' : 'bad',
    media ? `Has ${media} ${media === 1 ? 'image or video' : 'images and videos'}.${media < 2 && isPost ? ' Add another to break up the text.' : ''}` : 'Add images or a trailer video.');

  const counted = checks.filter(check => check.status !== 'skip');
  const possible = counted.reduce((sum, check) => sum + check.weight, 0);
  const earned = counted.reduce((sum, check) => sum + (check.status === 'good' ? check.weight : check.status === 'warn' ? check.weight / 2 : 0), 0);
  return {score: possible ? Math.round(earned / possible * 100) : 0, checks, words, density, occurrences: count};
}

export const scoreTone = (score: number) => score >= 80 ? 'good' : score >= 50 ? 'ok' : 'poor';
