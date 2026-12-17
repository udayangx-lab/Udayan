#!/usr/bin/env node
// Blog narration worker. Reads a job (JSON) on stdin and writes an MP3 to stdout.
// Sarvam AI's Bulbul voices (sarvam_*), a paid hosted service that speaks Indian English fluently and fast, and two
// free, open voices that run on this machine's CPU:
// * Svara-TTS (Apache-2.0), Indian English, for voices named svara_* (scripts/lib/svara.mjs). Needs llama.cpp.
// * Kokoro-82M (Apache-2.0, https://huggingface.co/hexgrad/Kokoro-82M) through kokoro-js, for the American and
//   British voices.
// The website starts this as a low-priority child process; it never runs inside the web server itself.
//
//   node scripts/narrate.mjs --prefetch      download the models once (done on deploy)
//   echo '{"voice":"svara_en_female","segments":[{"text":"Hello.","pause":300}]}' | node scripts/narrate.mjs > out.mp3
import {createHash} from 'node:crypto';
import {mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, utimesSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import * as svara from './lib/svara.mjs';
import * as sarvam from './lib/sarvam.mjs';

// stdout carries the MP3; anything a library prints goes to stderr instead.
console.log = console.info = (...args) => console.error(...args);

const cacheDir = process.env.NARRATOR_CACHE || join(process.cwd(), '.models');
const svaraDir = join(cacheDir, 'svara');
const {Mp3Encoder} = await import('@breezystack/lamejs');

const modelId = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const rate = 24000; // both voices speak at 24 kHz
let phonemize;
async function loadKokoro() {
  const transformers = await import('@huggingface/transformers');
  const env = transformers.env ?? transformers.default?.env;
  env.cacheDir = cacheDir;
  const {KokoroTTS} = await import('kokoro-js');
  ({phonemize} = await import('phonemizer'));
  return KokoroTTS.from_pretrained(modelId, {dtype: 'fp32', device: 'cpu'});
}

if (process.argv.includes('--prefetch')) {
  await loadKokoro();
  await svara.prefetch(svaraDir);
  console.error(`Narration models ready in ${cacheDir}`);
  process.exit(0);
}

/* ---------- pronunciation ---------- */
// Local names the English phonemizer gets wrong, as Kokoro phonemes.
const lexicon = {
  udayan: 'ʊdˈʌjən', sheoraphuli: 'ʃˈeɪoʊɹəfˌuːli', tarakeswar: 'tˈɑːɹəkˌɛʃwɚ', tarakeshwar: 'tˈɑːɹəkˌɛʃwɚ',
  chandannagar: 'tʃˌʌndənˈʌɡəɹ', baidyabati: 'bˌaɪdjəbˈɑːti', gure: 'ɡˈʊɹeɪ',
  siddharth: 'sɪdˈɑːɹt', anand: 'ˈɑːnənd', pathaan: 'pətˈɑːn', jawan: 'dʒəwˈɑːn', mukerji: 'mˈʊkɚdʒi',
  jaideep: 'dʒˈaɪdiːp', ahlawat: 'ˈɑːlɑːwət', raghav: 'ɹˈɑːɡəv', juyal: 'dʒˈuːjəl', abhishek: 'ɐbˈɪʃeɪk',
  bachchan: 'bˈʌtʃən', padukone: 'pˈɑːdʊkoʊn', kahaani: 'kəhˈɑːni', sujoy: 'sˈuːdʒɔɪ', ghosh: 'ɡˈoʊʃ',
  sadhak: 'sˈɑːdək', bamakhyapa: 'bˌɑːmɑːkjˈɑːpə',
};
const lexiconPattern = new RegExp(`\\b(${Object.keys(lexicon).join('|')})('s)?\\b`, 'gi');

// Text clean-up from kokoro-js (Apache-2.0), so numbers, times and money read naturally.
function splitNumber(match) {
  if (match.includes('.')) return match;
  if (match.includes(':')) {
    const [h, m] = match.split(':').map(Number);
    return m === 0 ? `${h} o'clock` : m < 10 ? `${h} oh ${m}` : `${h} ${m}`;
  }
  const year = parseInt(match.slice(0, 4), 10);
  if (year < 1100 || year % 1000 < 10) return match;
  const left = match.slice(0, 2), right = parseInt(match.slice(2, 4), 10), s = match.endsWith('s') ? 's' : '';
  if (year % 1000 >= 100 && year % 1000 <= 999) {
    if (right === 0) return `${left} hundred${s}`;
    if (right < 10) return `${left} oh ${right}${s}`;
  }
  return `${left} ${right}${s}`;
}
const pointNumber = match => {const [a, b] = match.split('.'); return `${a} point ${b.split('').join(' ')}`;};
function normalize(text) {
  return text.replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/\(/g, '«').replace(/\)/g, '»')
    .replace(/[^\S \n]/g, ' ').replace(/  +/g, ' ')
    .replace(/\bD[Rr]\.(?= [A-Z])/g, 'Doctor').replace(/\b(?:Mr\.|MR\.(?= [A-Z]))/g, 'Mister').replace(/\b(?:Ms\.|MS\.(?= [A-Z]))/g, 'Miss').replace(/\b(?:Mrs\.|MRS\.(?= [A-Z]))/g, 'Mrs')
    .replace(/\betc\.(?! [A-Z])/gi, 'etc').replace(/\b(y)eah?\b/gi, "$1e'a")
    .replace(/\d*\.\d+|\b\d{4}s?\b|(?<!:)\b(?:[1-9]|1[0-2]):[0-5]\d\b(?!:)/g, splitNumber)
    .replace(/(?<=\d),(?=\d)/g, '').replace(/\d*\.\d+/g, pointNumber).replace(/(?<=\d)-(?=\d)/g, ' to ')
    .replace(/(?<=\d)S/g, ' S').replace(/(?<=[BCDFGHJ-NP-TV-Z])'?s\b/g, "'S").replace(/(?<=X')S\b/g, 's')
    .replace(/(?:[A-Za-z]\.){2,} [a-z]/g, m => m.replace(/\./g, '-')).replace(/(?<=[A-Z])\.(?=[A-Z])/gi, '-').trim();
}
const punctuation = /(\s*[;:,.!?¡¿—…"«»“”(){}[\]]+\s*)+/g;
function pieces(text, pattern) {
  const out = []; let last = 0;
  for (const m of text.matchAll(pattern)) {
    if (last < m.index) out.push({match: null, text: text.slice(last, m.index)});
    out.push({match: m, text: m[0]});
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({match: null, text: text.slice(last)});
  return out;
}
async function phonemes(text, british) {
  const language = british ? 'en' : 'en-us';
  let out = '';
  for (const part of pieces(normalize(text), lexiconPattern)) {
    if (part.match) { out += lexicon[part.match[1].toLowerCase()] + (part.match[2] ? 'z' : ''); continue; }
    for (const chunk of pieces(part.text, punctuation)) {
      if (chunk.match) { out += chunk.text; continue; }
      const spoken = (await phonemize(chunk.text, language)).join(' ');
      out += (/^\s/.test(chunk.text) ? ' ' : '') + spoken + (/\s$/.test(chunk.text) && spoken ? ' ' : '');
    }
  }
  out = out.replace(/kəkˈoːɹoʊ/g, 'kˈoʊkəɹoʊ').replace(/kəkˈɔːɹəʊ/g, 'kˈəʊkəɹəʊ').replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l')
    .replace(/(?<=[a-zɹː])(?=hˈʌndɹɪd)/g, ' ').replace(/ z(?=[;:,.!?¡¿—…"«»“” ]|$)/g, 'z').replace(/  +/g, ' ');
  if (!british) out = out.replace(/(?<=nˈaɪn)ti(?!ː)/g, 'di');
  return out.trim();
}

/* ---------- audio ---------- */
function trim(samples) {
  let start = 0, end = samples.length;
  while (start < end && Math.abs(samples[start]) < 0.003) start++;
  while (end > start && Math.abs(samples[end - 1]) < 0.003) end--;
  const pad = Math.round(rate * 0.025);
  const out = samples.slice(Math.max(0, start - pad), Math.min(samples.length, end + pad));
  // A short fade at both ends, so lines never start or stop with a click.
  const fade = Math.min(Math.round(rate * 0.008), out.length >> 1);
  for (let i = 0; i < fade; i++) { const g = i / fade; out[i] *= g; out[out.length - 1 - i] *= g; }
  return out;
}
function mp3(chunks, total) {
  const encoder = new Mp3Encoder(1, rate, 64);
  const parts = [];
  const block = new Int16Array(1152 * 16);
  let filled = 0;
  const push = () => { const out = encoder.encodeBuffer(block.subarray(0, filled)); if (out.length) parts.push(Buffer.from(out)); filled = 0; };
  for (const chunk of chunks) for (let i = 0; i < chunk.length; i++) {
    block[filled++] = Math.max(-32768, Math.min(32767, Math.round(chunk[i] * 32767)));
    if (filled === block.length) push();
  }
  if (filled) push();
  const end = encoder.flush(); if (end.length) parts.push(Buffer.from(end));
  return {bytes: Buffer.concat(parts), durationMs: Math.round(total / rate * 1000)};
}

const input = await new Promise((resolve, reject) => {
  let data = ''; process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => data += chunk).on('end', () => resolve(data)).on('error', reject);
});
const job = JSON.parse(input);
const voice = job.voice || 'svara_en_female';
const sarvamSpeaker = voice.startsWith('sarvam_') ? voice.slice('sarvam_'.length) : null;
// Sarvam reads a whole paragraph in one go, so sentences flow into each other the way a narrator reads them; only
// the longer pauses (between paragraphs, headings, list items) are added here.
if (sarvamSpeaker) {
  const merged = [];
  for (const segment of job.segments) {
    const last = merged.at(-1);
    if (last && last.pause <= 390 && last.text.length + segment.text.length < 1800) { last.text += ' ' + segment.text; last.pause = segment.pause; }
    else merged.push({text: segment.text, pause: segment.pause});
  }
  job.segments = merged;
}
const british = /^b/.test(voice);
const started = Date.now();

// Every finished line is kept on disk (16-bit, 24 kHz), keyed by voice and text. A restart of the website (a deploy)
// then resumes a recording instead of starting over, and editing a post re-voices only the lines that changed.
// Lines unused for 45 days are removed.
const partsDir = process.env.NARRATION_PARTS || join(process.cwd(), '.next', 'cache', 'narration');
mkdirSync(partsDir, {recursive: true});
for (const name of readdirSync(partsDir)) {
  try { if (Date.now() - statSync(join(partsDir, name)).mtimeMs > 45 * 864e5) unlinkSync(join(partsDir, name)); } catch {}
}
const partFile = segment => join(partsDir, createHash('sha256').update(`${voice}\n${segment.speed || 1}\n${segment.text}`).digest('hex').slice(0, 32) + '.pcm');
function readPart(file) {
  try {
    const raw = readFileSync(file);
    const now = new Date(); utimesSync(file, now, now);
    const ints = new Int16Array(raw.buffer, raw.byteOffset, raw.length >> 1), out = new Float32Array(ints.length);
    for (let i = 0; i < ints.length; i++) out[i] = ints[i] / 32767;
    return out;
  } catch { return null; }
}
function writePart(file, samples) {
  const ints = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) ints[i] = Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767)));
  writeFileSync(file + '.tmp', Buffer.from(ints.buffer)); renameSync(file + '.tmp', file);
}

// The voice model loads only when a line isn't on disk yet, so a fully kept post never starts it.
let speak, close = () => {};
async function engine() {
  if (speak) return speak;
  if (sarvamSpeaker) {
    speak = async segment => sarvam.wavSamples(await sarvam.synthesize(job.sarvamKey, segment.text, sarvamSpeaker, {sampleRate: rate}));
  } else if (voice in svara.speakers) {
    // Svara reads plain text and says Indian names naturally, so it gets the text, not phonemes. It has no speed
    // control; punctuation and the pauses between lines carry the rhythm.
    const model = await svara.load(svaraDir);
    close = model.close;
    speak = segment => model.say(segment.text.replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"'), voice);
  } else {
    const tts = await loadKokoro();
    speak = async segment => {
      const ids = tts.tokenizer(await phonemes(segment.text, british), {truncation: true}).input_ids;
      return (await tts.generate_from_ids(ids, {voice, speed: segment.speed || 1})).audio;
    };
  }
  return speak;
}
process.on('exit', () => close());
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { close(); process.exit(1); });
const chunks = []; let total = 0, kept = 0;
for (const [index, segment] of job.segments.entries()) {
  const file = partFile(segment);
  let speech = readPart(file);
  if (speech) kept++;
  else { speech = trim(await (await engine())(segment)); writePart(file, speech); }
  const gap = new Float32Array(Math.round(rate * (segment.pause ?? 250) / 1000));
  chunks.push(speech, gap); total += speech.length + gap.length;
  if (index % 10 === 0) console.error(`narrate: ${index + 1}/${job.segments.length} (${kept} kept from earlier)`);
}
close();
const {bytes, durationMs} = mp3(chunks, total);
console.error(`narrate: done ${JSON.stringify({durationMs, bytes: bytes.length, kept, seconds: Math.round((Date.now() - started) / 1000)})}`);
process.stdout.write(bytes, () => process.exit(0));
