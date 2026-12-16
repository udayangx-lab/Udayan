import {iso, query} from './db';
import {defaultPostOptions, defaultPostSeo, emptyDoc, type DocNode, type Post, type PostKind, type PostOptions, type PostSeo} from '@/lib/blog';

type Row = {id: number; kind: string; slug: string; title: string; excerpt: string; body: DocNode; cover: string; cover_alt: string; category: string; tags: unknown;
  status: string; published_at: unknown; author: string; seo: Partial<PostSeo>; options: Partial<PostOptions>; score: number; words: number; created_at: unknown; updated_at: unknown; deleted_at: unknown};

const kindOf = (value: string): PostKind => value === 'page' ? 'page' : 'post';
function parse(row: Row): Post {
  const kind = kindOf(row.kind);
  return {
    id: Number(row.id), kind, slug: row.slug, title: row.title, excerpt: row.excerpt, body: row.body?.type === 'doc' ? row.body : emptyDoc,
    cover: row.cover, coverAlt: row.cover_alt, category: row.category, tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    status: row.status === 'published' ? 'published' : 'draft', publishedAt: iso(row.published_at), author: row.author,
    seo: {...defaultPostSeo(kind), ...row.seo}, options: {...defaultPostOptions(kind), ...row.options},
    score: Number(row.score) || 0, words: Number(row.words) || 0,
    createdAt: iso(row.created_at)!, updatedAt: iso(row.updated_at)!, deletedAt: iso(row.deleted_at),
  };
}
const live = `status = 'published' AND deleted_at IS NULL AND (published_at IS NULL OR published_at <= now())`;

export async function getPost(id: number) {
  if (!Number.isInteger(id) || id < 1) return null;
  const [row] = await query<Row>('SELECT * FROM posts WHERE id = $1', [id]);
  return row ? parse(row) : null;
}
/** Any post with this address, live or not (the page decides whether a signed-in admin may preview it). */
export async function getPostBySlug(kind: PostKind, slug: string) {
  const [row] = await query<Row>('SELECT * FROM posts WHERE kind = $1 AND slug = $2 AND deleted_at IS NULL', [kind, slug]);
  return row ? parse(row) : null;
}
export async function slugTaken(kind: PostKind, slug: string, except = 0) {
  const [row] = await query<{deleted: unknown}>('SELECT deleted_at AS deleted FROM posts WHERE kind = $1 AND slug = $2 AND id <> $3', [kind, slug, except]);
  return row ? (row.deleted ? 'trash' : 'live') : null;
}

export type ListFilter = {kind: PostKind; view?: 'all' | 'published' | 'scheduled' | 'draft' | 'trash'; search?: string; category?: string};
export async function listPosts({kind, view = 'all', search = '', category = ''}: ListFilter) {
  const where = ['kind = $1'];
  const params: unknown[] = [kind];
  if (view === 'trash') where.push('deleted_at IS NOT NULL'); else where.push('deleted_at IS NULL');
  if (view === 'published') where.push(live);
  if (view === 'scheduled') where.push(`status = 'published' AND published_at > now()`);
  if (view === 'draft') where.push(`status = 'draft'`);
  if (search) {params.push(`%${search.replace(/[%_\\]/g, '\\$&')}%`); where.push(`(title ILIKE $${params.length} OR slug ILIKE $${params.length} OR seo->>'keywords' ILIKE $${params.length})`);}
  if (category) {params.push(category); where.push(`category = $${params.length}`);}
  const rows = await query<Row>(`SELECT * FROM posts WHERE ${where.join(' AND ')} ORDER BY COALESCE(published_at, updated_at) DESC, id DESC LIMIT 500`, params);
  return rows.map(parse);
}
export async function countPosts(kind: PostKind) {
  const [row] = await query<Record<string, number>>(`SELECT
    count(*) FILTER (WHERE deleted_at IS NULL)::int AS all,
    count(*) FILTER (WHERE ${live})::int AS published,
    count(*) FILTER (WHERE status = 'published' AND published_at > now() AND deleted_at IS NULL)::int AS scheduled,
    count(*) FILTER (WHERE status = 'draft' AND deleted_at IS NULL)::int AS draft,
    count(*) FILTER (WHERE deleted_at IS NOT NULL)::int AS trash
    FROM posts WHERE kind = $1`, [kind]);
  return row as {all: number; published: number; scheduled: number; draft: number; trash: number};
}

/* ---------- the public site ---------- */
export async function livePosts({category = '', page = 1, perPage = 9, tag = ''}: {category?: string; page?: number; perPage?: number; tag?: string} = {}) {
  const params: unknown[] = [];
  const where = [`kind = 'post'`, live];
  if (category) {params.push(category); where.push(`lower(category) = lower($${params.length})`);}
  if (tag) {params.push(JSON.stringify([tag])); where.push(`tags @> $${params.length}::jsonb`);}
  const [{total}] = await query<{total: number}>(`SELECT count(*)::int AS total FROM posts WHERE ${where.join(' AND ')}`, params);
  params.push(perPage, (page - 1) * perPage);
  const rows = await query<Row>(`SELECT * FROM posts WHERE ${where.join(' AND ')} ORDER BY COALESCE(published_at, created_at) DESC, id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return {total, posts: rows.map(parse)};
}
export async function liveCategories() {
  return await query<{category: string; count: number}>(`SELECT category, count(*)::int AS count FROM posts WHERE kind = 'post' AND ${live} AND category <> '' GROUP BY category ORDER BY count DESC, category`);
}
/** Same category first, then shared tags, then newest. */
export async function relatedPosts(post: Post, limit = 3) {
  const rows = await query<Row>(`SELECT *, (CASE WHEN category = $2 AND $2 <> '' THEN 2 ELSE 0 END) + (SELECT count(*) FROM jsonb_array_elements_text(tags) t WHERE t.value = ANY($3::text[])) AS rank
    FROM posts WHERE kind = 'post' AND ${live} AND id <> $1 ORDER BY rank DESC, COALESCE(published_at, created_at) DESC LIMIT $4`, [post.id, post.category, post.tags, limit]);
  return rows.map(parse);
}
export async function livePages() {
  return (await query<Row>(`SELECT * FROM posts WHERE kind = 'page' AND ${live} ORDER BY title`)).map(parse);
}
/** For the sitemap and the feed. */
export async function allLive(kind?: PostKind) {
  return (await query<Row>(`SELECT * FROM posts WHERE ${live} ${kind ? 'AND kind = $1' : ''} ORDER BY COALESCE(published_at, created_at) DESC LIMIT 5000`, kind ? [kind] : [])).map(parse);
}
/** Focus keywords in use, for the "used before" check: {id, keyword}. */
export async function usedKeywords() {
  return (await query<{id: number; kind: string; title: string; keyword: string}>(`SELECT id, kind, title, lower(seo->'keywords'->>0) AS keyword FROM posts WHERE deleted_at IS NULL AND seo->'keywords'->>0 IS NOT NULL`))
    .map(row => ({id: Number(row.id), kind: kindOf(row.kind), title: row.title, keyword: row.keyword}));
}
export async function postCategories() {
  return (await query<{category: string}>(`SELECT DISTINCT category FROM posts WHERE kind = 'post' AND category <> '' AND deleted_at IS NULL ORDER BY category`)).map(row => row.category);
}
/** Page views over the last 30 days, by path. */
export async function viewsByPath(prefix: string) {
  const rows = await query<{path: string; views: number}>(`SELECT path, count(*)::int AS views FROM pageviews WHERE at > now() - interval '30 days' AND path LIKE $1 GROUP BY path`, [prefix + '%']);
  return Object.fromEntries(rows.map(row => [row.path, row.views])) as Record<string, number>;
}

/* ---------- saving ---------- */
export type PostInput = Omit<Post, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export async function createPost(input: PostInput) {
  const [row] = await query<Row>(`INSERT INTO posts (kind, slug, title, excerpt, body, cover, cover_alt, category, tags, status, published_at, author, seo, options, score, words)
    VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9::jsonb,$10,$11,$12,$13::jsonb,$14::jsonb,$15,$16) RETURNING *`, values(input));
  return parse(row);
}
export async function updatePost(id: number, input: PostInput) {
  const [row] = await query<Row>(`UPDATE posts SET kind=$1, slug=$2, title=$3, excerpt=$4, body=$5::jsonb, cover=$6, cover_alt=$7, category=$8, tags=$9::jsonb, status=$10,
    published_at=$11, author=$12, seo=$13::jsonb, options=$14::jsonb, score=$15, words=$16, updated_at=now() WHERE id=$17 RETURNING *`, [...values(input), id]);
  return row ? parse(row) : null;
}
const values = (p: PostInput) => [p.kind, p.slug, p.title, p.excerpt, JSON.stringify(p.body), p.cover, p.coverAlt, p.category, JSON.stringify(p.tags), p.status,
  p.publishedAt, p.author, JSON.stringify(p.seo), JSON.stringify(p.options), p.score, p.words];

export async function trashPost(id: number) {await query('UPDATE posts SET deleted_at = now() WHERE id = $1', [id]);}
export async function restorePost(id: number) {await query('UPDATE posts SET deleted_at = NULL WHERE id = $1', [id]);}
export async function deletePost(id: number) {
  await query('DELETE FROM post_revisions WHERE post_id = $1', [id]);
  await query('DELETE FROM posts WHERE id = $1 AND deleted_at IS NOT NULL', [id]);
}

/* ---------- revisions (the last 25 saves of each post) ---------- */
export type Revision = {id: number; postId: number; title: string; body: DocNode; seo: PostSeo; savedBy: string; createdAt: string};
export async function addRevision(post: Post, savedBy: string) {
  await query('INSERT INTO post_revisions (post_id, title, body, seo, saved_by) VALUES ($1, $2, $3::jsonb, $4::jsonb, $5)', [post.id, post.title, JSON.stringify(post.body), JSON.stringify(post.seo), savedBy]);
  await query('DELETE FROM post_revisions WHERE post_id = $1 AND id NOT IN (SELECT id FROM post_revisions WHERE post_id = $1 ORDER BY created_at DESC LIMIT 25)', [post.id]);
}
export async function listRevisions(postId: number) {
  const rows = await query<{id: number; post_id: number; title: string; body: DocNode; seo: PostSeo; saved_by: string; created_at: unknown}>('SELECT * FROM post_revisions WHERE post_id = $1 ORDER BY created_at DESC LIMIT 25', [postId]);
  return rows.map(row => ({id: Number(row.id), postId: Number(row.post_id), title: row.title, body: row.body, seo: row.seo, savedBy: row.saved_by, createdAt: iso(row.created_at)!}));
}
export async function getRevision(id: number) {
  const [row] = await query<{id: number; post_id: number; title: string; body: DocNode; seo: PostSeo}>('SELECT * FROM post_revisions WHERE id = $1', [id]);
  return row ? {id: Number(row.id), postId: Number(row.post_id), title: row.title, body: row.body, seo: row.seo} : null;
}
