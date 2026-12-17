// Sarvam AI text-to-speech (Bulbul), a paid hosted service: https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert
// Used by the narration worker (scripts/narrate.mjs) and by the admin (checking a key, voice samples).
// Only the blog's public text is sent; the API key comes from Admin → SEO → Blog, or SARVAM_API_KEY.

export const endpoint = 'https://api.sarvam.ai/text-to-speech';
export const model = 'bulbul:v4-flash';
export const maxChars = 2500; // per request

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** A message the admin can act on, from Sarvam's HTTP status. */
function failure(status, detail) {
  if (status === 401 || status === 403) return 'Sarvam did not accept the API key. Copy it again from dashboard.sarvam.ai → API keys.';
  if (status === 402) return 'The Sarvam account is out of credit. Add credit at dashboard.sarvam.ai, then press Record again.';
  return `Sarvam answered ${status}${detail ? `: ${detail}` : ''}`;
}

/**
 * Speaks `text` with one Bulbul speaker and returns the audio file's bytes (WAV unless another codec is asked for).
 * Retries when Sarvam is busy (429, 5xx) or the network drops.
 */
export async function synthesize(key, text, speaker, {codec = 'wav', sampleRate = 24000, pace = 1, attempts = 5} = {}) {
  if (!key) throw new Error('No Sarvam API key is saved (Admin → SEO → Blog).');
  if (text.length > maxChars) throw new Error(`Sarvam takes at most ${maxChars} characters at a time.`);
  let last;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST', signal: AbortSignal.timeout(90_000),
        headers: {'api-subscription-key': key, 'Content-Type': 'application/json'},
        body: JSON.stringify({text, language_code: 'en-IN', model, speaker, pace, speech_sample_rate: sampleRate,
          output_audio_codec: codec, enable_preprocessing: true}),
      });
    } catch (error) {
      last = new Error(`Could not reach Sarvam: ${error instanceof Error ? error.message : error}`);
      await sleep(2000 * attempt); continue;
    }
    const body = await response.json().catch(() => ({}));
    if (response.ok && Array.isArray(body.audios) && body.audios.length) {
      // Normally one item; if Sarvam splits the audio, each item is a whole file or a piece of one base64 string.
      const parts = body.audios.map(item => Buffer.from(item, 'base64'));
      return parts.length > 1 && parts.every(part => part.subarray(0, 4).toString() === 'RIFF')
        ? parts : Buffer.from(body.audios.join(''), 'base64');
    }
    const detail = body?.error?.message || body?.message || body?.detail || '';
    last = new Error(failure(response.status, typeof detail === 'string' ? detail.slice(0, 200) : ''));
    if (response.status !== 429 && response.status < 500) throw last;
    await sleep(Math.min(30_000, 2000 * 2 ** (attempt - 1)));
  }
  throw last;
}

/** 16-bit PCM WAV bytes → samples between -1 and 1 (stereo is mixed down). */
export function wavSamples(bytes) {
  const files = Array.isArray(bytes) ? bytes : [bytes];
  const out = [];
  for (const file of files) {
    if (file.subarray(0, 4).toString() !== 'RIFF' || file.subarray(8, 12).toString() !== 'WAVE') throw new Error('Sarvam sent audio that is not a WAV file.');
    let offset = 12, channels = 1, bits = 16, data = null;
    while (offset + 8 <= file.length) {
      const id = file.subarray(offset, offset + 4).toString(), size = file.readUInt32LE(offset + 4);
      if (id === 'fmt ') { channels = file.readUInt16LE(offset + 10); bits = file.readUInt16LE(offset + 22); }
      if (id === 'data') { data = file.subarray(offset + 8, Math.min(file.length, offset + 8 + (size || file.length))); break; }
      offset += 8 + size + (size & 1);
    }
    if (!data || bits !== 16) throw new Error('Sarvam sent a WAV file this site cannot read.');
    const frames = Math.floor(data.length / (2 * channels)), samples = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      let sum = 0;
      for (let c = 0; c < channels; c++) sum += data.readInt16LE((i * channels + c) * 2);
      samples[i] = sum / channels / 32768;
    }
    out.push(samples);
  }
  if (out.length === 1) return out[0];
  const joined = new Float32Array(out.reduce((n, part) => n + part.length, 0));
  let at = 0; for (const part of out) { joined.set(part, at); at += part.length; }
  return joined;
}
