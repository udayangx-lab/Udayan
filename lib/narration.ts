// Turns a post into a narration script: what the voice says, how long it pauses after each line,
// and how fast it reads. Punctuation drives the rhythm (commas and full stops become natural
// pauses, exclamations are read a touch faster, headings slower), so it sounds read, not recited.
import {nodeText, type DocNode, type Post} from './blog';

export type Segment = {text: string; pause: number; speed?: number};
export const narrationVersion = 1; // bump when the script rules change, so every post is re-voiced

// sarvam_* voices are Sarvam AI's Bulbul v4 Flash English personas (paid, needs an API key, a post takes seconds);
// svara_* are Svara-TTS on this server's CPU (free, about 45 minutes a post); the rest are Kokoro (free, fast, not Indian).
export const narrationVoices = [
  {id: 'sarvam_simran_en_narration', name: 'Sarvam · Simran', note: 'Indian English, narration (recommended)', sarvam: true},
  {id: 'sarvam_shubh_en_narration', name: 'Sarvam · Shubh', note: 'Indian English, narration', sarvam: true},
  {id: 'sarvam_sarang_en_narration', name: 'Sarvam · Sarang', note: 'Indian English, narration', sarvam: true},
  {id: 'sarvam_shubh_en_narration_gentle', name: 'Sarvam · Shubh gentle', note: 'Indian English, softer narration', sarvam: true},
  {id: 'sarvam_shubh_en_audiobook', name: 'Sarvam · Shubh audiobook', note: 'Indian English, audiobook', sarvam: true},
  {id: 'sarvam_aditi_en_stories', name: 'Sarvam · Aditi', note: 'Indian English, storytelling', sarvam: true},
  {id: 'sarvam_ishita_en_stories', name: 'Sarvam · Ishita', note: 'Indian English, storytelling', sarvam: true},
  {id: 'sarvam_chandrika_en_stories', name: 'Sarvam · Chandrika', note: 'Indian English, storytelling', sarvam: true},
  {id: 'svara_en_female', name: 'Svara female', note: 'Indian English, free on this server (slow)'},
  {id: 'svara_en_male', name: 'Svara male', note: 'Indian English, free on this server (slow)'},
  {id: 'af_heart', name: 'Heart', note: 'Warm female voice, American English (most natural)'},
  {id: 'af_bella', name: 'Bella', note: 'Lively female voice, American English'},
  {id: 'bf_emma', name: 'Emma', note: 'Clear female voice, British English'},
  {id: 'am_michael', name: 'Michael', note: 'Friendly male voice, American English'},
  {id: 'am_fenrir', name: 'Fenrir', note: 'Energetic male voice, American English'},
  {id: 'bm_george', name: 'George', note: 'Calm male voice, British English'},
] as const;
export type NarrationVoice = typeof narrationVoices[number]['id'];
export const defaultVoice: NarrationVoice = 'svara_en_female';
export const isVoice = (value: unknown): value is NarrationVoice => narrationVoices.some(voice => voice.id === value);
export const isSarvamVoice = (value: unknown) => typeof value === 'string' && value.startsWith('sarvam_') && isVoice(value);

const ordinals = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];

/** Rewrites things a voice would read badly (₹, UA 13+, links, symbols). */
export function speakable(text: string) {
  return text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\budayancinema\.com\b/gi, 'Udayan Cinema dot com')
    // Phone numbers are read digit by digit, in two groups, the way people say them.
    .replace(/(?<!\d|\d[.,])(?:\+91[\s-]?)?(\d{5})[\s-]?(\d{5})(?!\d|[.,]\d)/g, (_, a: string, b: string) => `${a.split('').join(' ')}, ${b.split('').join(' ')}`)
    .replace(/₹\s?([\d,]+(?:\.\d+)?)(\s?(?:crore|lakh|thousand|million))?/gi, (_, amount, unit = '') => `${amount}${unit} rupees`)
    .replace(/\bU\/?A\s?(\d+)\s?\+/g, 'U A $1 plus').replace(/(\d)\s?\+(?=\s|$|[.,;:])/g, '$1 plus')
    .replace(/\s&\s/g, ' and ').replace(/\bvs\.?(?=\s)/gi, 'versus')
    .replace(/\be\.g\.,?/gi, 'for example,').replace(/\bi\.e\.,?/gi, 'that is,')
    .replace(/[*#_]/g, '').replace(/\s·\s/g, ', ').replace(/\s*\/\s*/g, ' or ')
    .replace(/\s+/g, ' ').trim();
}
const finish = (text: string) => /[.!?…]["”’']?$/.test(text) ? text : text.replace(/[:;,]$/, '') + '.';

/** Splits text into sentences, and long sentences at commas, so no line is too long to voice. */
function sentences(text: string) {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?…]["”’']?)\s+(?=["“‘']?[A-Z0-9₹])/)) {
    if (sentence.length <= 260) { if (sentence.trim()) out.push(sentence.trim()); continue; }
    let rest = sentence;
    while (rest.length > 260) {
      const cut = Math.max(rest.lastIndexOf(', ', 240), rest.lastIndexOf('; ', 240), rest.lastIndexOf(': ', 240));
      const at = cut > 60 ? cut + 1 : rest.lastIndexOf(' ', 240);
      out.push(rest.slice(0, at).trim()); rest = rest.slice(at).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}
const pauseFor = (sentence: string) => sentence.endsWith('?') ? 420 : sentence.endsWith('!') ? 380 : sentence.endsWith('…') ? 520 : 300;
const speedFor = (sentence: string) => sentence.endsWith('!') ? 1.06 : 1;

export function narrationScript(post: Pick<Post, 'title' | 'excerpt' | 'body' | 'seo'>): Segment[] {
  const out: Segment[] = [];
  const say = (text: string, end: number, speed?: number) => {
    const lines = sentences(finish(speakable(text)));
    lines.forEach((line, i) => out.push({text: line, pause: i === lines.length - 1 ? end : pauseFor(line), speed: speed ?? speedFor(line)}));
  };
  const breathe = (ms: number) => { const last = out.at(-1); if (last) last.pause = Math.max(last.pause, ms); };

  say('You’re listening to the Udayan Cinema blog.', 450);
  say(post.title, 750, .97);
  if (post.excerpt) say(post.excerpt, 900);

  const block = (node: DocNode) => {
    const text = nodeText(node).trim();
    switch (node.type) {
      case 'heading': if (text) { breathe(800); say(text, 520, .95); } break;
      case 'paragraph': if (text) say(text, 620); break;
      case 'blockquote': (node.content || []).forEach(block); break;
      case 'bulletList': case 'orderedList': {
        const items = (node.content || []).map(item => nodeText(item).trim()).filter(Boolean);
        items.forEach((item, i) => say(node.type === 'orderedList' ? `${ordinals[i] || 'Next'}, ${item.charAt(0).toLowerCase()}${item.slice(1)}` : item, i === items.length - 1 ? 650 : 400));
        break;
      }
      case 'table': {
        const rows = (node.content || []).map(row => (row.content || []).map(cell => nodeText(cell).trim()));
        const [head = [], ...body] = rows;
        body.forEach((cells, i) => {
          const line = cells.length === 2 ? `${cells[0]}: ${cells[1]}` : cells.map((cell, c) => c === 0 ? `${cell}.` : `${head[c] ? head[c] + ': ' : ''}${cell}.`).join(' ');
          say(line, i === body.length - 1 ? 650 : 420);
        });
        break;
      }
      case 'horizontalRule': breathe(900); break;
      default: break; // images, videos, buttons and code are not read out
    }
  };
  (post.body.content || []).forEach(block);

  const faq = post.seo.faq.filter(item => item.question && item.answer);
  if (faq.length) {
    breathe(850); say('A few quick questions.', 520, .95);
    faq.forEach(item => { say(item.question.endsWith('?') ? item.question : item.question + '?', 380); say(item.answer, 620); });
  }
  breathe(900);
  say('Thanks for listening. Book your seats at Udayan Cinema dot com, and we’ll see you at the movies!', 400);
  return out;
}
