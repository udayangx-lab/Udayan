// Spoken versions of blog posts. Saving a published post queues it; one low-priority child process
// (scripts/narrate.mjs) voices the queue one post at a time, so the website itself stays fast.
// The previous recording keeps playing until the new one is ready.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {setPriority} from 'node:os';
import {join} from 'node:path';
import {query} from './db';
import {allLive, getPost} from './posts';
import {readSeo} from './seo';
import {sarvamKey} from './sarvam';
import {defaultVoice, isSarvamVoice, isVoice, narrationScript, narrationVersion, type Segment} from '@/lib/narration';
import type {Post} from '@/lib/blog';

export type NarrationStatus = 'queued' | 'working' | 'ready' | 'failed' | 'off';
export type Narration = {status: NarrationStatus; hash: string; readyHash: string; voice: string; readyVoice: string; durationMs: number; bytes: number; error: string; updatedAt: string};
type Row = {post_id: number; hash: string; ready_hash: string; status: string; voice: string; ready_voice: string; duration_ms: number; bytes: number; error: string; updated_at: unknown};
const columns = 'post_id, hash, ready_hash, status, voice, ready_voice, duration_ms, bytes, error, updated_at';
const parse = (row: Row): Narration => ({status: row.status as NarrationStatus, hash: row.hash, readyHash: row.ready_hash, voice: row.voice, readyVoice: row.ready_voice || '',
  durationMs: Number(row.duration_ms), bytes: Number(row.bytes), error: row.error, updatedAt: new Date(String(row.updated_at)).toISOString()});

/** Whether a post gets a spoken version at all. */
const wanted = (post: Post) => post.kind === 'post' && post.status === 'published' && !post.deletedAt && post.options.audio !== false;

function job(post: Post, voice: string) {
  const segments = narrationScript(post);
  const hash = createHash('sha256').update(JSON.stringify({v: narrationVersion, voice, segments})).digest('hex').slice(0, 32);
  return {segments, hash};
}
async function currentVoice() {
  const voice = (await readSeo()).blog.voice;
  return isVoice(voice) ? voice : defaultVoice;
}

export async function getNarration(postId: number) {
  const [row] = await query<Row>(`SELECT ${columns} FROM post_audio WHERE post_id = $1`, [postId]);
  return row ? parse(row) : null;
}

/** Queues a post if its words or the voice changed since its last recording. Returns true if work was queued. */
export async function queueNarration(post: Post, {force = false, voice}: {force?: boolean; voice?: string} = {}) {
  if (!wanted(post)) return false;
  const chosen = voice || await currentVoice();
  const {hash} = job(post, chosen);
  const existing = await getNarration(post.id);
  if (!force && existing && existing.hash === hash && existing.status !== 'failed') return false;
  await query(`INSERT INTO post_audio (post_id, hash, status, voice) VALUES ($1, $2, 'queued', $3)
    ON CONFLICT (post_id) DO UPDATE SET hash = excluded.hash, voice = excluded.voice, error = '', updated_at = now(),
      status = CASE WHEN post_audio.ready_hash = excluded.hash AND NOT $4::boolean THEN 'ready' ELSE 'queued' END`, [post.id, hash, chosen, force]);
  kickNarrator();
  return true;
}

/** Makes sure every published post has an up-to-date recording (after a deploy or a voice change). */
export async function syncNarrations() {
  const voice = await currentVoice();
  let queued = 0;
  for (const post of await allLive('post')) if (await queueNarration(post, {voice})) queued++;
  // A recording in the old voice is stopped; its post is already queued again in the new one.
  if (narrator.current && narrator.current.voice !== voice) narrator.current.stop();
  kickNarrator();
  return queued;
}

export async function dropNarration(postId: number) {
  await query('DELETE FROM post_audio WHERE post_id = $1', [postId]);
}

/* ---------- the worker ---------- */
type Current = {voice: string; stop: () => void};
const state = globalThis as typeof globalThis & {udayanNarrator?: {running: boolean; recovered: boolean; current?: Current | null}};
const narrator = state.udayanNarrator ??= {running: false, recovered: false};

export function kickNarrator() {
  if (narrator.running) return;
  narrator.running = true;
  drain().catch(error => console.error('Narration queue stopped:', error)).finally(() => { narrator.running = false; });
}

async function drain() {
  // A recording that was in progress when the website restarted is started again.
  if (!narrator.recovered) { narrator.recovered = true; await query(`UPDATE post_audio SET status = 'queued' WHERE status = 'working'`); }
  for (;;) {
    const [next] = await query<{post_id: number}>(`UPDATE post_audio SET status = 'working', started_at = now()
      WHERE post_id = (SELECT post_id FROM post_audio WHERE status = 'queued' ORDER BY updated_at LIMIT 1) RETURNING post_id`);
    if (!next) return;
    await record(Number(next.post_id));
  }
}

async function record(postId: number) {
  const post = await getPost(postId);
  const row = await getNarration(postId);
  if (!post || !row || !wanted(post)) { await query(`UPDATE post_audio SET status = 'off' WHERE post_id = $1`, [postId]); return; }
  const voice = isVoice(row.voice) ? row.voice : defaultVoice;
  const {segments, hash} = job(post, voice);
  try {
    const {bytes, durationMs} = await voiceSegments(segments, voice, isSarvamVoice(voice) ? await sarvamKey() : undefined);
    // If the post was saved again meanwhile, `hash` moved on and the row stays queued for another pass.
    await query(`UPDATE post_audio SET audio = $2, ready_hash = $3, duration_ms = $4, bytes = $5, ready_voice = $6, error = '', updated_at = now(),
      status = CASE WHEN hash = $3 THEN 'ready' ELSE 'queued' END WHERE post_id = $1`, [postId, bytes.toString('base64'), hash, durationMs, bytes.length, voice]);
    audioCache.clear();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Narration failed for post ${postId}:`, message);
    await query(`UPDATE post_audio SET status = CASE WHEN hash = $3 THEN 'failed' ELSE 'queued' END, error = $2, updated_at = now() WHERE post_id = $1`, [postId, message.slice(0, 500), hash]);
  }
}

function voiceSegments(segments: Segment[], voice: string, sarvamKey?: string) {
  return new Promise<{bytes: Buffer; durationMs: number}>((resolve, reject) => {
    // Its own process group, so stopping it also stops the llama-server it starts for Svara voices.
    const child = spawn(process.execPath, [join(process.cwd(), 'scripts/narrate.mjs')], {cwd: process.cwd(), env: process.env, stdio: ['pipe', 'pipe', 'pipe'], detached: true});
    try { if (child.pid) setPriority(child.pid, 15); } catch {}
    const kill = () => { try { if (child.pid) process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } };
    narrator.current = {voice, stop: kill};
    const out: Buffer[] = []; let log = '';
    // Svara on a 4-core CPU takes about six times a post's length; a 15-minute post needs well over an hour.
    const timer = setTimeout(kill, 4 * 60 * 60 * 1000);
    child.stdout.on('data', chunk => out.push(chunk));
    child.stderr.on('data', chunk => { log = (log + chunk).slice(-4000); });
    child.on('error', error => { clearTimeout(timer); narrator.current = null; reject(error); });
    child.on('close', code => {
      clearTimeout(timer);
      narrator.current = null;
      const done = log.match(/narrate: done (\{.*\})/);
      if (code !== 0 || !done) return reject(new Error(`The voice could not be made (exit ${code}). ${log.split('\n').filter(line => /error/i.test(line)).slice(-2).join(' ').slice(0, 300)}`));
      resolve({bytes: Buffer.concat(out), durationMs: JSON.parse(done[1]).durationMs});
    });
    child.stdin.end(JSON.stringify({voice, segments, sarvamKey}));
  });
}

/* ---------- serving ---------- */
const audioCache = new Map<string, Buffer>();

/** The recording for a live post, or null. */
export async function postAudio(postId: number) {
  const [row] = await query<{audio: string | null; ready_hash: string; ready_voice: string}>(`SELECT audio, ready_hash, ready_voice FROM post_audio WHERE post_id = $1 AND audio IS NOT NULL`, [postId]);
  if (!row?.audio || !isVoice(row.ready_voice)) return null;
  const key = `${postId}:${row.ready_hash}`;
  let bytes = audioCache.get(key);
  if (!bytes) {
    bytes = Buffer.from(row.audio, 'base64');
    if (audioCache.size > 20) audioCache.clear();
    audioCache.set(key, bytes);
  }
  return {bytes, version: row.ready_hash.slice(0, 10)};
}

/** What the public player needs: where the audio is and how long it runs. */
export async function playerFor(post: Post) {
  const row = await getNarration(post.id);
  // Only recordings in a voice the site still offers play; a retired voice stays silent until the new recording is ready.
  if (!row || !row.readyHash || !row.durationMs || !isVoice(row.readyVoice) || post.options.audio === false) return null;
  return {src: `/audio/post/${post.slug}.mp3?v=${row.readyHash.slice(0, 10)}`, durationMs: row.durationMs, voice: row.voice};
}
