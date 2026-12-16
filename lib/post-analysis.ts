// Builds the SEO analysis input for a post or custom page. Shared by the editor (live) and the server (on save).
import {collect, docHeadings, docText, postPath, summary, type DocNode, type PostKind, type PostSeo} from './blog';
import {analyze} from './seo-analysis';
import {fillTitle} from './seo';

export type Draft = {kind: PostKind; title: string; slug: string; excerpt: string; body: DocNode; category: string; seo: PostSeo; toc: boolean; coverAlt?: string; cover?: string};

export function resolvedTitle(draft: Pick<Draft, 'title' | 'category' | 'seo'>, separator = '|') {
  return fillTitle(draft.seo.title || '%title% %sep% %sitename%', {title: draft.title, category: draft.category, separator});
}
export const resolvedDescription = (draft: Pick<Draft, 'excerpt' | 'body' | 'seo'>) => draft.seo.description || draft.excerpt || summary(draft.body);

export function analyzeDraft(draft: Draft, separator: string, usedKeywords: string[]) {
  const parts = collect(draft.body);
  // The featured image is on the page too, so its alt text counts. Posts without one show
  // the generated banner, which is labelled with the title.
  const cover = draft.cover ? [{alt: draft.coverAlt || ''}] : draft.kind === 'post' ? [{alt: draft.title}] : [];
  const images = [...cover, ...parts.images];
  return analyze({
    keyword: draft.seo.keywords[0] || '', extraKeywords: draft.seo.keywords.slice(1),
    title: resolvedTitle(draft, separator), description: resolvedDescription(draft), slug: draft.slug, path: postPath(draft),
    text: [draft.excerpt, docText(draft.body)].filter(Boolean).join('\n'), headings: docHeadings(draft.body),
    images, links: parts.links, paragraphs: parts.paragraphs, videos: parts.videos, toc: draft.toc, kind: draft.kind, usedKeywords,
  });
}
