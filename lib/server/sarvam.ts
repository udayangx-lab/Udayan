import {synthesize} from '@/scripts/lib/sarvam.mjs';
import {readSetting, writeSetting} from './content';
import {seal, unseal} from './secrets';

// The Sarvam AI API key for blog narration: saved encrypted under Admin → SEO → Blog, or SARVAM_API_KEY on the server.
type Saved = {key: string; last4: string};

export async function sarvamKey(): Promise<string> {
  const saved = await readSetting<Saved>('sarvam');
  if (saved?.key) { const key = await unseal(saved.key, 'sarvam').catch(() => ''); if (key) return key; }
  return process.env.SARVAM_API_KEY || '';
}

/** For the admin: whether a key is set, and its last four characters (never the key itself). */
export async function sarvamStatus() {
  const saved = await readSetting<Saved>('sarvam');
  const key = await sarvamKey();
  return {set: Boolean(key), last4: key ? key.slice(-4) : '', fromServer: Boolean(key) && !saved?.key, unreadable: Boolean(saved?.key) && !key};
}

/** Checks the key with a one-word request (a fraction of a paisa), then saves it. */
export async function saveSarvamKey(value: string) {
  const key = value.trim();
  if (!/^[\w-]{16,200}$/.test(key)) throw new Error('That does not look like a Sarvam API key. Copy it from dashboard.sarvam.ai → API keys.');
  // A 400 means the key was accepted and only the request was refused, so the key is still good.
  await synthesize(key, 'Hello.', 'simran_en_narration', {attempts: 2}).catch(error => {
    if (!(error instanceof Error && error.message.startsWith('Sarvam answered 400'))) throw error;
  });
  await writeSetting('sarvam', {key: await seal(key, 'sarvam'), last4: key.slice(-4)} satisfies Saved);
}

export async function removeSarvamKey() {await writeSetting('sarvam', null);}

// Voice samples for the admin, made once per voice and kept in memory.
const samples = new Map<string, Buffer>();
const sampleText = 'Welcome to the Udayan Cinema blog. This week, Avengers: Doomsday opens at Sheoraphuli and Tarakeswar, in Hindi and English, with shows from 9 in the morning.';
export async function voiceSample(speaker: string) {
  const cached = samples.get(speaker);
  if (cached) return cached;
  const audio = await synthesize(await sarvamKey(), sampleText, speaker, {codec: 'mp3', attempts: 2});
  const bytes = Array.isArray(audio) ? Buffer.concat(audio) : audio;
  samples.set(speaker, bytes);
  return bytes;
}
