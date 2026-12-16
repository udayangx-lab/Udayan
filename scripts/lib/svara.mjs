// Svara-TTS v1 (Kenpath, Apache-2.0, https://huggingface.co/kenpath/svara-tts-v1): Indian English voices trained on
// studio recordings from IISc Bangalore (SPICOR) and IIT Madras (IndicTTS). A 3B language model writes SNAC audio
// codes, which llama.cpp's llama-server runs on the CPU from a GGUF file. The SNAC decoder (MIT,
// https://huggingface.co/onnx-community/snac_24khz-ONNX) turns the codes into 24 kHz audio through onnxruntime.
// Everything runs on this machine; nothing is sent anywhere.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createWriteStream} from 'node:fs';
import http from 'node:http';
import {mkdir, rename, stat, rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {cpus, platform} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';

export const rate = 24000;
const files = {
  model: {name: 'svara-tts-v1.Q8_0.gguf', size: 3516431424, url: 'https://huggingface.co/mradermacher/svara-tts-v1-GGUF/resolve/main/svara-tts-v1.Q8_0.gguf'},
  decoder: {name: 'snac_24khz_decoder.onnx', url: 'https://huggingface.co/onnx-community/snac_24khz-ONNX/resolve/main/onnx/decoder_model.onnx'},
};
export const speakers = {svara_en_female: 'English (Female)', svara_en_male: 'English (Male)'};

// Svara's prompt tokens (Orpheus format): <bos> <start of human> <audio> text <end of human> <eot> <start of AI> <start of speech>
const BOS = 128000, START_HUMAN = 128259, AUDIO = 156939, END_HUMAN = 128260, END_TURN = 128009, START_AI = 128261, START_SPEECH = 128257;
const END_SPEECH = 128258, CODES_START = 128266, CODEBOOK = 4096;

const exists = async (path, size) => { try { const s = await stat(path); return size ? s.size === size : s.size > 0; } catch { return false; } };

async function download(file, dir) {
  const path = join(dir, file.name);
  if (await exists(path, file.size)) return path;
  await mkdir(dir, {recursive: true});
  const part = path + '.part';
  const response = await fetch(file.url, {redirect: 'follow'});
  if (!response.ok || !response.body) throw new Error(`Download failed (${response.status}) for ${file.name}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(part));
  if (file.size && !(await exists(part, file.size))) { await rm(part, {force: true}); throw new Error(`Incomplete download for ${file.name}`); }
  await rename(part, path);
  return path;
}

/** Downloads the model and decoder once (about 3.6 GB), into `dir`. */
export async function prefetch(dir) {
  const model = await download(files.model, dir);
  const decoder = await download(files.decoder, dir);
  return {model, decoder};
}

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer().once('error', reject).listen(0, '127.0.0.1', () => { const {port} = server.address(); server.close(() => resolve(port)); });
});

async function startServer(model) {
  const port = await freePort();
  // On a Mac the GPU (Metal) is used; on the server, CPU only, so a software GPU never gets the work.
  const layers = process.env.NARRATOR_GPU_LAYERS ?? (platform() === 'darwin' ? '99' : '0');
  const threads = process.env.NARRATOR_THREADS || String(Math.max(1, cpus().length));
  const child = spawn(process.env.LLAMA_SERVER || 'llama-server',
    // -to: a long line on a busy CPU can take minutes, so the server never times a request out.
    ['-m', model, '--host', '127.0.0.1', '--port', String(port), '-c', '4096', '-t', threads, '-ngl', layers, '-np', '1', '-to', '3600'],
    {stdio: ['ignore', 'ignore', 'pipe']});
  let log = '';
  child.stderr.on('data', chunk => { log = (log + chunk).slice(-3000); });
  const failed = new Promise((_, reject) => {
    child.once('error', error => reject(new Error(`llama-server could not start: ${error.message}. Install llama.cpp (apt install llama.cpp).`)));
    child.once('exit', code => reject(new Error(`llama-server stopped (exit ${code}): ${log.split('\n').slice(-3).join(' ')}`)));
  });
  const base = `http://127.0.0.1:${port}`;
  const ready = (async () => {
    for (let i = 0; i < 600; i++) {
      try { if ((await (await fetch(base + '/health')).json()).status === 'ok') return; } catch {}
      await new Promise(r => setTimeout(r, 500));
    }
    throw new Error('llama-server did not become ready');
  })();
  await Promise.race([ready, failed]);
  failed.catch(() => {});
  // Plain HTTP, not fetch: fetch gives up after five minutes without a reply, and a long take can need longer.
  const request = (path, body) => new Promise((resolve, reject) => {
    const req = http.request(base + path, {method: 'POST', headers: {'Content-Type': 'application/json'}}, res => {
      let data = '';
      res.setEncoding('utf8').on('data', chunk => data += chunk).on('end', () => {
        if (res.statusCode !== 200) return reject(new Error(`llama-server ${path} answered ${res.statusCode}: ${data.slice(0, 300)}`));
        try { resolve(JSON.parse(data)); } catch (error) { reject(error); }
      });
    });
    req.on('error', reject);
    req.end(JSON.stringify(body));
  });
  const post = (path, body) => Promise.race([request(path, body), failed]);
  return {post, stop: () => child.kill('SIGTERM')};
}

/** Splits a long line at commas, semicolons or dashes (then spaces) into parts of at most `limit` characters. */
export function split(text, limit = 180) {
  const parts = [];
  let rest = text.trim();
  while (rest.length > limit) {
    const window = rest.slice(0, limit);
    const cut = Math.max(window.lastIndexOf(', '), window.lastIndexOf('; '), window.lastIndexOf(' – '), window.lastIndexOf(' — '));
    const at = cut > 50 ? cut + 1 : window.lastIndexOf(' ') > 50 ? window.lastIndexOf(' ') : limit;
    parts.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}
const trimEdges = samples => {
  let start = 0, end = samples.length;
  while (start < end && Math.abs(samples[start]) < 0.003) start++;
  while (end > start && Math.abs(samples[end - 1]) < 0.003) end--;
  const pad = Math.round(rate * 0.02);
  return samples.subarray(Math.max(0, start - pad), Math.min(samples.length, end + pad));
};

/** Roughly how long a line takes to say, in seconds, at a calm podcast pace. */
const expectedSeconds = text => Math.max(0.8, text.split(/\s+/).filter(Boolean).length / 2.5);
const seedFor = (text, attempt) => createHash('sha256').update(text).digest().readUInt32BE(0) % 1_000_000 + attempt * 7919;

/** Loads the voice. `say(text, voice)` returns Float32Array audio at 24 kHz. Call `close()` when done. */
export async function load(dir) {
  const {model, decoder} = await prefetch(dir);
  const ort = await import('onnxruntime-node');
  const snac = await ort.InferenceSession.create(decoder, {intraOpNumThreads: 2});
  const server = await startServer(model);

  async function decode(codes) {
    const frames = Math.floor(codes.length / 7);
    const c0 = new BigInt64Array(frames), c1 = new BigInt64Array(frames * 2), c2 = new BigInt64Array(frames * 4);
    for (let f = 0; f < frames; f++) {
      const o = f * 7;
      c0[f] = BigInt(codes[o]);
      c1[2 * f] = BigInt(codes[o + 1]); c1[2 * f + 1] = BigInt(codes[o + 4]);
      c2[4 * f] = BigInt(codes[o + 2]); c2[4 * f + 1] = BigInt(codes[o + 3]); c2[4 * f + 2] = BigInt(codes[o + 5]); c2[4 * f + 3] = BigInt(codes[o + 6]);
    }
    const out = await snac.run({
      'audio_codes.0': new ort.Tensor('int64', c0, [1, frames]),
      'audio_codes.1': new ort.Tensor('int64', c1, [1, frames * 2]),
      'audio_codes.2': new ort.Tensor('int64', c2, [1, frames * 4]),
    });
    return Float32Array.from(out.audio_values.data);
  }

  async function attempt(text, speaker, seed, maxTokens) {
    const {tokens: ids} = await server.post('/tokenize', {content: `${speaker}: ${text}`, add_special: false});
    const result = await server.post('/completion', {
      prompt: [BOS, START_HUMAN, AUDIO, ...ids, END_HUMAN, END_TURN, START_AI, START_SPEECH],
      n_predict: maxTokens, temperature: 0.75, top_p: 0.9, top_k: 40, repeat_penalty: 1.1, seed,
      return_tokens: true, cache_prompt: false, stop: [],
    });
    const tokens = result.tokens || [];
    const end = tokens.indexOf(END_SPEECH);
    const finished = end >= 0;
    const audio = (finished ? tokens.slice(0, end) : tokens).filter(token => token >= CODES_START);
    const codes = [];
    for (const [i, token] of audio.entries()) codes.push(token - CODES_START - (i % 7) * CODEBOOK);
    codes.length -= codes.length % 7;
    if (!codes.length || codes.some(code => code < 0 || code >= CODEBOOK)) return {ok: false, reason: 'unreadable audio codes'};
    return {ok: finished, reason: finished ? '' : 'did not finish', samples: await decode(codes)};
  }

  /** One short line. Retries a take that fails, runs away, stops early, or comes out far too short or long. */
  async function line(text, speaker) {
    const expected = expectedSeconds(text);
    const maxTokens = Math.min(3000, Math.ceil((expected * 2.4 + 2) * 86));
    let best = null, lastError = null;
    for (let i = 0; i < 4; i++) {
      let take;
      try { take = await attempt(text, speaker, seedFor(text, i), maxTokens); } catch (error) { lastError = error; continue; }
      if (!take.samples) continue;
      const seconds = take.samples.length / rate;
      const sane = seconds >= expected * 0.35 && seconds <= expected * 2.6 + 1.5;
      if (take.ok && sane) return take.samples;
      // Keep the closest take in case every attempt misses.
      const miss = Math.abs(Math.log(seconds / expected));
      if (take.ok && (!best || miss < best.miss)) best = {samples: take.samples, miss};
    }
    if (best) return best.samples;
    throw new Error(`Could not voice: "${text.slice(0, 60)}"${lastError ? ` (${lastError.message})` : ''}`);
  }

  /** A line of any length: Svara is most reliable up to about 200 characters, so longer lines are said in parts. */
  async function say(text, voice) {
    const speaker = speakers[voice];
    if (!speaker) throw new Error(`Unknown Svara voice ${voice}`);
    const parts = split(text);
    if (parts.length === 1) return line(parts[0], speaker);
    const pieces = [];
    for (const [i, part] of parts.entries()) {
      pieces.push(trimEdges(await line(part, speaker)));
      if (i < parts.length - 1) pieces.push(new Float32Array(Math.round(rate * 0.16)));
    }
    const out = new Float32Array(pieces.reduce((sum, piece) => sum + piece.length, 0));
    let at = 0; for (const piece of pieces) { out.set(piece, at); at += piece.length; }
    return out;
  }

  return {say, close: () => { server.stop(); snac.release?.(); }};
}
