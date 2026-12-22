// Blog posts and custom pages, shared by the website and the admin. Keep this module free of server-only imports.
import {pageSlugs} from './data';

/** A TipTap/ProseMirror JSON node. Only the types and attributes in `allowed` below are ever stored or rendered. */
export type DocNode = {type: string; attrs?: Record<string, unknown>; content?: DocNode[]; marks?: {type: string; attrs?: Record<string, unknown>}[]; text?: string};
export const emptyDoc: DocNode = {type: 'doc', content: [{type: 'paragraph'}]};

export type PostKind = 'post' | 'page';
export type PostStatus = 'draft' | 'published';
export type Faq = {id: string; question: string; answer: string};
export type SchemaType = 'BlogPosting' | 'Article' | 'NewsArticle' | 'WebPage' | 'none';
export type PostSeo = {
  title: string; description: string; keywords: string[]; canonical: string;
  noindex: boolean; nofollow: boolean; noarchive: boolean; noimageindex: boolean; nosnippet: boolean;
  socialTitle: string; socialDescription: string; socialImage: string;
  schema: SchemaType; faq: Faq[]; breadcrumb: string; pillar: boolean;
};
export type PostOptions = {toc: boolean; menu: 'none' | 'more' | 'footer'; audio: boolean};
export type Post = {
  id: number; kind: PostKind; slug: string; title: string; excerpt: string; body: DocNode;
  cover: string; coverAlt: string; category: string; tags: string[]; status: PostStatus; publishedAt: string | null;
  author: string; seo: PostSeo; options: PostOptions; score: number; words: number;
  createdAt: string; updatedAt: string; deletedAt: string | null;
};
export const defaultPostSeo = (kind: PostKind): PostSeo => ({
  title: kind === 'post' ? '%title% %sep% %sitename%' : '%title% %sep% %sitename%', description: '', keywords: [], canonical: '',
  noindex: false, nofollow: false, noarchive: false, noimageindex: false, nosnippet: false,
  socialTitle: '', socialDescription: '', socialImage: '', schema: kind === 'post' ? 'BlogPosting' : 'WebPage', faq: [], breadcrumb: '', pillar: false,
});
export const defaultPostOptions = (kind: PostKind): PostOptions => ({toc: kind === 'post', menu: 'none', audio: kind === 'post'});

export const postPath = (post: Pick<Post, 'kind' | 'slug'>) => post.kind === 'post' ? `/blog/${post.slug}` : `/${post.slug}`;
export const categoryPath = (category: string) => `/blog/category/${slugify(category)}`;
/** Published, and its date (if any) has arrived. A published post with a future date is scheduled. */
export const isLive = (post: Pick<Post, 'status' | 'publishedAt' | 'deletedAt'>, now = Date.now()) =>
  post.status === 'published' && !post.deletedAt && (!post.publishedAt || Date.parse(post.publishedAt) <= now);
export const isScheduled = (post: Pick<Post, 'status' | 'publishedAt' | 'deletedAt'>, now = Date.now()) =>
  post.status === 'published' && !post.deletedAt && Boolean(post.publishedAt) && Date.parse(post.publishedAt!) > now;

export function slugify(text: string) {
  return text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
}
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Addresses a custom page may not take: the site's own pages and routes. */
export const reservedSlugs = new Set<string>([...pageSlugs, 'privacy', 'blog', 'admin', 'api', 'media', 'data', 'images', 'brands', 'sitemap.xml', 'robots.txt', 'manifest.webmanifest', 'favicon.ico', 'feed', 'search', 'login']);

/* ---------- cleaning editor content ---------- */
const align = (value: unknown) => ['left', 'center', 'right', 'justify'].includes(String(value)) ? String(value) : null;
export const safeHref = (value: unknown) => {
  const href = String(value ?? '').trim();
  if (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(href)) return href.slice(0, 2000);
  return null;
};
export const safeImage = (value: unknown) => {
  const src = String(value ?? '').trim();
  return /^(\/media\/[\w.-]+|\/images\/[\w.%\-()]+|https:\/\/[^\s"'<>]+)$/i.test(src) ? src.slice(0, 2000) : null;
};
export function youtubeId(value: unknown) {
  const url = String(value ?? '');
  const match = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : null;
}
const int = (value: unknown, min: number, max: number) => {const n = Math.round(Number(value)); return Number.isFinite(n) && n >= min && n <= max ? n : null;};

type Rule = {attrs?: (attrs: Record<string, unknown>) => Record<string, unknown> | null};
const allowedNodes: Record<string, Rule> = {
  doc: {}, text: {}, paragraph: {attrs: a => ({textAlign: align(a.textAlign)})},
  heading: {attrs: a => ({level: Math.min(4, Math.max(2, int(a.level, 1, 6) ?? 2)), textAlign: align(a.textAlign)})},
  bulletList: {}, orderedList: {attrs: a => ({start: int(a.start, 1, 9999) ?? 1})}, listItem: {}, blockquote: {}, horizontalRule: {}, hardBreak: {},
  codeBlock: {attrs: a => ({language: /^[\w-]{1,20}$/.test(String(a.language ?? '')) ? String(a.language) : null})},
  image: {attrs: a => {const src = safeImage(a.src); return src ? {src, alt: String(a.alt ?? '').slice(0, 300), title: String(a.title ?? '').slice(0, 300) || null, width: int(a.width, 1, 10000), height: int(a.height, 1, 10000)} : null;}},
  youtube: {attrs: a => {const id = youtubeId(a.src); return id ? {src: `https://www.youtube.com/watch?v=${id}`} : null;}},
  table: {}, tableRow: {},
  tableHeader: {attrs: a => ({colspan: int(a.colspan, 1, 20) ?? 1, rowspan: int(a.rowspan, 1, 50) ?? 1})},
  tableCell: {attrs: a => ({colspan: int(a.colspan, 1, 20) ?? 1, rowspan: int(a.rowspan, 1, 50) ?? 1})},
  cta: {attrs: a => {const href = safeHref(a.href); return href ? {href, label: String(a.label ?? '').slice(0, 80) || 'Book tickets'} : null;}},
};
const allowedMarks: Record<string, Rule> = {
  bold: {}, italic: {}, underline: {}, strike: {}, code: {},
  link: {attrs: a => {const href = safeHref(a.href); if (!href) return null;
    const rel = String(a.rel ?? '').split(/\s+/).filter(word => ['nofollow', 'sponsored', 'ugc', 'noopener', 'noreferrer'].includes(word));
    return {href, target: a.target === '_blank' ? '_blank' : null, rel: rel.length ? [...new Set(rel)].join(' ') : null};}},
};

/** Keeps only known node types, marks and attributes. Anything else is dropped (unknown wrappers keep their children). */
export function cleanDoc(node: unknown, depth = 0): DocNode | null {
  if (!node || typeof node !== 'object' || depth > 40) return null;
  const input = node as DocNode;
  const rule = allowedNodes[input.type];
  if (!rule) return null;
  if (input.type === 'text') {
    const text = typeof input.text === 'string' ? input.text.slice(0, 20000) : '';
    if (!text) return null;
    const marks = (Array.isArray(input.marks) ? input.marks : []).flatMap(mark => {
      const markRule = allowedMarks[mark?.type];
      if (!markRule) return [];
      if (!markRule.attrs) return [{type: mark.type}];
      const attrs = markRule.attrs(mark.attrs || {});
      return attrs ? [{type: mark.type, attrs}] : [];
    });
    return marks.length ? {type: 'text', text, marks} : {type: 'text', text};
  }
  const out: DocNode = {type: input.type};
  if (rule.attrs) {
    const attrs = rule.attrs(input.attrs || {});
    if (!attrs) return null;
    out.attrs = attrs;
  }
  if (Array.isArray(input.content)) {
    const children = input.content.slice(0, 5000).map(child => cleanDoc(child, depth + 1)).filter((child): child is DocNode => Boolean(child));
    if (children.length) out.content = children;
  }
  return out;
}

/* ---------- reading the document (for the SEO analysis, the contents list and reading time) ---------- */
export function nodeText(node: DocNode | undefined): string {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return ' ';
  return (node.content || []).map(nodeText).join(node.type === 'paragraph' || node.type === 'heading' || node.type === 'codeBlock' ? '' : ' ');
}
/** The document as plain text, one block per line. */
export function docText(doc: DocNode): string {
  const lines: string[] = [];
  const walk = (node: DocNode) => {
    if (node.type === 'paragraph' || node.type === 'heading' || node.type === 'codeBlock') {lines.push(nodeText(node)); return;}
    if (node.type === 'cta') {lines.push(String(node.attrs?.label || '')); return;}
    (node.content || []).forEach(walk);
  };
  walk(doc);
  return lines.filter(Boolean).join('\n');
}
export const countWords = (text: string) => (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) || []).length;
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 200));

export type Heading = {level: number; text: string; id: string};
/** H2–H4 headings with unique ids, in order. The renderer uses the same ids, so contents links always match. */
export function docHeadings(doc: DocNode): Heading[] {
  const used = new Map<string, number>();
  const out: Heading[] = [];
  const walk = (node: DocNode) => {
    if (node.type === 'heading') {
      const text = nodeText(node).trim();
      if (!text) return;
      const base = slugify(text) || 'section';
      const count = used.get(base) || 0;
      used.set(base, count + 1);
      out.push({level: Number(node.attrs?.level) || 2, text, id: count ? `${base}-${count + 1}` : base});
      return;
    }
    (node.content || []).forEach(walk);
  };
  walk(doc);
  return out;
}
export function collect(doc: DocNode) {
  const images: {src: string; alt: string}[] = [];
  const links: {href: string; rel: string}[] = [];
  const paragraphs: number[] = [];
  let videos = 0;
  const walk = (node: DocNode) => {
    if (node.type === 'image') images.push({src: String(node.attrs?.src || ''), alt: String(node.attrs?.alt || '')});
    if (node.type === 'youtube') videos++;
    if (node.type === 'cta') links.push({href: String(node.attrs?.href || ''), rel: ''});
    if (node.type === 'paragraph') {const words = countWords(nodeText(node)); if (words) paragraphs.push(words);}
    for (const mark of node.marks || []) if (mark.type === 'link') links.push({href: String(mark.attrs?.href || ''), rel: String(mark.attrs?.rel || '')});
    (node.content || []).forEach(walk);
  };
  walk(doc);
  // A link split across bold and plain text is one link.
  const unique = links.filter((link, index) => index === 0 || link.href !== links[index - 1].href);
  return {images, links: unique, paragraphs, videos};
}
/** A short summary from the first paragraphs, for excerpts and descriptions left empty. */
export function summary(doc: DocNode, limit = 160) {
  const text = docText(doc).replace(/\s+/g, ' ').trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), limit * .6)).replace(/[,;:.\s]+$/, '') + '…';
}
