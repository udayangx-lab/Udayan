'use server';

import {revalidatePath} from 'next/cache';
import {after} from 'next/server';
import {z} from 'zod';
import {requireAdmin} from '@/lib/server/auth';
import {logActivity} from '@/lib/server/activity';
import {back, field} from '@/lib/server/admin-helpers';
import {addRevision, createPost, deletePost, getPost, getRevision, restorePost, slugTaken, trashPost, updatePost, usedKeywords, type PostInput} from '@/lib/server/posts';
import {readSeo, saveRedirect} from '@/lib/server/seo';
import {cleanDoc, countWords, defaultPostOptions, defaultPostSeo, docText, emptyDoc, isLive, postPath, reservedSlugs, slugify, slugPattern, type PostKind} from '@/lib/blog';
import {analyzeDraft} from '@/lib/post-analysis';
import {dropNarration, getNarration, queueNarration} from '@/lib/server/narration';

const text = (max: number) => z.string().max(max).transform(value => value.trim());
const image = z.string().max(2000).refine(value => value === '' || /^(\/media\/|\/images\/|https:\/\/)/.test(value), 'Images must be uploaded here or use an https address.');
const payload = z.object({
  id: z.number().int().positive().nullable(), kind: z.enum(['post', 'page']),
  title: text(200), slug: text(90), excerpt: text(400), body: z.unknown(),
  cover: image, coverAlt: text(300), category: text(60), tags: z.array(text(40)).max(20),
  status: z.enum(['draft', 'published']), publishedAt: z.string().max(40).nullable(), author: text(80),
  seo: z.object({
    title: text(160), description: text(320), keywords: z.array(text(80)).max(5), canonical: z.string().max(500).refine(value => value === '' || /^(https:\/\/|\/)/.test(value), 'The canonical address must start with https:// or /.'),
    noindex: z.boolean(), nofollow: z.boolean(), noarchive: z.boolean(), noimageindex: z.boolean(), nosnippet: z.boolean(),
    socialTitle: text(160), socialDescription: text(320), socialImage: image,
    schema: z.enum(['BlogPosting', 'Article', 'NewsArticle', 'WebPage', 'none']),
    faq: z.array(z.object({id: z.string().max(60), question: text(300), answer: text(2000)})).max(30), breadcrumb: text(80), pillar: z.boolean(),
  }),
  options: z.object({toc: z.boolean(), menu: z.enum(['none', 'more', 'footer']), audio: z.boolean().optional()}),
});
export type SavePayload = z.input<typeof payload>;
export type SaveResult = {ok: true; id: number; slug: string; updatedAt: string; publishedAt: string | null; score: number; live: boolean} | {ok: false; error: string};

const listPath = (kind: PostKind) => kind === 'post' ? '/admin/blog' : '/admin/pages';

export async function savePost(input: SavePayload): Promise<SaveResult> {
  const admin = await requireAdmin('content');
  const parsed = payload.safeParse(input);
  if (!parsed.success) return {ok: false, error: parsed.error.issues[0]?.message || 'Some fields are not valid.'};
  const data = parsed.data;
  if (JSON.stringify(data.body ?? '').length > 1_500_000) return {ok: false, error: 'This post is too long to save. Split it into two posts.'};
  const title = data.title || 'Untitled';
  const slug = (data.slug ? slugify(data.slug) : slugify(title)) || `${data.kind}-${Date.now().toString(36)}`;
  if (!slugPattern.test(slug)) return {ok: false, error: 'Use only lower-case letters, numbers and hyphens in the address.'};
  if (data.kind === 'page' && reservedSlugs.has(slug)) return {ok: false, error: `“/${slug}” is already a page of the website. Choose another address.`};
  const taken = await slugTaken(data.kind, slug, data.id || 0);
  if (taken) return {ok: false, error: taken === 'trash' ? `A ${data.kind} in the Trash uses “${slug}”. Delete it permanently or choose another address.` : `Another ${data.kind} already uses the address “${slug}”.`};
  const previous = data.id ? await getPost(data.id) : null;
  if (data.id && !previous) return {ok: false, error: 'This post no longer exists.'};
  if (previous && previous.kind !== data.kind) return {ok: false, error: 'This item cannot change type.'};

  const body = cleanDoc(data.body) || emptyDoc;
  let publishedAt: string | null = null;
  if (data.publishedAt) {
    const when = Date.parse(data.publishedAt);
    if (Number.isNaN(when)) return {ok: false, error: 'The publish date is not valid.'};
    publishedAt = new Date(when).toISOString();
  }
  if (data.status === 'published' && !publishedAt) publishedAt = previous?.publishedAt || new Date().toISOString();
  const seo = {...defaultPostSeo(data.kind), ...data.seo, keywords: [...new Set(data.seo.keywords.filter(Boolean))], faq: data.seo.faq.filter(item => item.question || item.answer)};
  const options = {...defaultPostOptions(data.kind), ...data.options, menu: data.kind === 'page' ? data.options.menu : 'none' as const};
  const settings = await readSeo();
  const used = (await usedKeywords()).filter(item => item.id !== data.id).map(item => item.keyword);
  const analysis = analyzeDraft({kind: data.kind, title, slug, excerpt: data.excerpt, body, category: data.category, seo, toc: options.toc, cover: data.cover, coverAlt: data.coverAlt}, settings.separator, used);
  const record: PostInput = {
    kind: data.kind, slug, title, excerpt: data.excerpt, body, cover: data.cover, coverAlt: data.coverAlt, category: data.category,
    tags: [...new Set(data.tags.filter(Boolean))], status: data.status, publishedAt, author: data.author,
    seo, options, score: analysis.score, words: countWords(docText(body)),
  };
  const saved = previous ? await updatePost(previous.id, record) : await createPost(record);
  if (!saved) return {ok: false, error: 'This post could not be saved. Please try again.'};
  // A published address that changes keeps working: the old one redirects to the new one.
  if (previous && previous.slug !== saved.slug && isLive(previous)) await saveRedirect(postPath(previous), postPath(saved), true, `Address changed (${saved.kind} #${saved.id})`);
  await addRevision(saved, admin.name);
  const went = !previous ? 'Created' : previous.status !== saved.status ? (saved.status === 'published' ? 'Published' : 'Unpublished') : 'Updated';
  await logActivity(admin, `${went} ${saved.kind} “${saved.title}”`);
  revalidatePath('/', 'layout');
  // The audio version is re-recorded in the background whenever the words change.
  after(() => queueNarration(saved).catch(error => console.error('Could not queue narration:', error)));
  return {ok: true, id: saved.id, slug: saved.slug, updatedAt: saved.updatedAt, publishedAt: saved.publishedAt, score: saved.score, live: isLive(saved)};
}

export async function loadRevision(id: number) {
  await requireAdmin('content');
  return await getRevision(id);
}

const target = (formData: FormData) => ({id: Number(field(formData, 'id', 12)), kind: (field(formData, 'kind', 4) === 'page' ? 'page' : 'post') as PostKind});

export async function trashPostAction(formData: FormData) {
  const admin = await requireAdmin('content');
  const {id, kind} = target(formData);
  const post = await getPost(id);
  if (!post) back(listPath(kind), {error: 'That item no longer exists.'});
  await trashPost(id);
  await logActivity(admin, `Moved ${post.kind} “${post.title}” to the Trash`);
  revalidatePath('/', 'layout');
  back(listPath(post.kind), {notice: 'trashed'});
}
export async function restorePostAction(formData: FormData) {
  const admin = await requireAdmin('content');
  const {id, kind} = target(formData);
  const post = await getPost(id);
  if (!post) back(listPath(kind), {error: 'That item no longer exists.'});
  await restorePost(id);
  await logActivity(admin, `Restored ${post.kind} “${post.title}” from the Trash`);
  revalidatePath('/', 'layout');
  back(`${listPath(post.kind)}?view=trash`, {notice: 'restored'});
}
export async function deletePostAction(formData: FormData) {
  const admin = await requireAdmin('content');
  const {id, kind} = target(formData);
  const post = await getPost(id);
  if (!post?.deletedAt) back(`${listPath(kind)}?view=trash`, {error: 'Move it to the Trash first.'});
  await deletePost(id);
  await dropNarration(id);
  await logActivity(admin, `Deleted ${post.kind} “${post.title}” permanently`);
  back(`${listPath(post.kind)}?view=trash`, {notice: 'post-deleted'});
}
export async function duplicatePostAction(formData: FormData) {
  const admin = await requireAdmin('content');
  const {id, kind} = target(formData);
  const post = await getPost(id);
  if (!post) back(listPath(kind), {error: 'That item no longer exists.'});
  let slug = `${post.slug}-copy`.slice(0, 80), n = 2;
  while (await slugTaken(post.kind, slug)) slug = `${post.slug}-copy-${n++}`.slice(0, 80);
  const copy = await createPost({...post, slug, title: `${post.title} (copy)`, status: 'draft', publishedAt: null, seo: {...post.seo, keywords: []}});
  await logActivity(admin, `Duplicated ${post.kind} “${post.title}”`);
  back(`${listPath(post.kind)}/${copy.id}`, {notice: 'duplicated'});
}

/** Records the audio version again, even if nothing changed (for example, after a pronunciation fix). */
export async function rerecordNarration(id: number) {
  const admin = await requireAdmin('content');
  const post = await getPost(id);
  if (!post || post.kind !== 'post') return {ok: false as const, error: 'This post no longer exists.'};
  if (post.status !== 'published') return {ok: false as const, error: 'The audio version is made when the post is published.'};
  await queueNarration(post, {force: true});
  await logActivity(admin, `Re-recorded the audio of “${post.title}”`);
  return {ok: true as const};
}
/** The editor polls this while a recording is being made. */
export async function narrationStatus(id: number) {
  await requireAdmin('content');
  return await getNarration(id);
}
