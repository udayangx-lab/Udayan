// Automatic vector banners for posts without a featured image. The artwork is
// drawn from the post itself (topic picks the motif, the address seeds the
// details), so every post gets its own banner. An uploaded image always wins.
import type {Post} from './blog';

export type CoverMotif = 'cosmic' | 'crown' | 'reel';
type CoverPost = Pick<Post, 'slug' | 'title' | 'category' | 'tags' | 'cover' | 'updatedAt'> & {seo?: {keywords?: string[]}};

const topics: [CoverMotif, RegExp][] = [
  ['cosmic', /avenger|doomsday|doctor doom|marvel|multiverse|x-men|spider|superhero|thor|dune|sci-?fi|space|galaxy/],
  ['crown', /\bking\b|shah ?rukh|\bsrk\b|bollywood|royal|queen|emperor|legend/],
];
export function coverMotif(post: CoverPost): CoverMotif {
  const text = [post.title, post.category, ...(post.tags || []), ...(post.seo?.keywords || [])].join(' ').toLowerCase();
  return topics.find(([, pattern]) => pattern.test(text))?.[0] || 'reel';
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
// Small deterministic generator, so a banner looks the same on every visit.
function random(seed: number) {
  let s = seed || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s >>> 0) % 100000) / 100000);
}
const n = (value: number) => Math.round(value * 10) / 10;

export const coverSize = {width: 1200, height: 630};

/** The artwork (no text) as SVG markup for a 1200×630 canvas. `id` keeps gradient ids unique on a page. */
export function coverArt(post: CoverPost, id = 'c'): string {
  const motif = coverMotif(post);
  const rand = random(hash(post.slug || post.title));
  const p = `${id}-`;
  const fade = `<linearGradient id="${p}fade" x1="0" x2="1"><stop offset="0" stop-color="#05030A" stop-opacity=".78"/><stop offset=".55" stop-color="#05030A" stop-opacity=".25"/><stop offset="1" stop-color="#05030A" stop-opacity="0"/></linearGradient>`;
  const shade = `<rect width="1200" height="630" fill="url(#${p}fade)"/>`;
  const grain = Array.from({length: 26}, () => `<circle cx="${n(rand() * 1200)}" cy="${n(rand() * 630)}" r="${n(40 + rand() * 120)}" fill="#fff" opacity="${n(rand() * .025)}"/>`).join('');

  if (motif === 'cosmic') {
    const cx = 860 + rand() * 60, cy = 300 + rand() * 40, tilt = -24 + rand() * 18;
    const stars = Array.from({length: 120}, () => `<circle cx="${n(rand() * 1200)}" cy="${n(rand() * 630)}" r="${n(.5 + rand() * 1.8)}" fill="#fff" opacity="${n(.25 + rand() * .7)}"/>`).join('');
    const rings = [300, 250, 205, 165, 128, 95].map((r, i) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${r}" ry="${n(r * .42)}" fill="none" stroke="url(#${p}ring)" stroke-width="${[2, 5, 2.5, 7, 3, 9][i]}" stroke-dasharray="${i % 2 ? `${n(30 + rand() * 90)} ${n(8 + rand() * 24)}` : 'none'}" opacity="${n(.45 + i * .09)}" transform="rotate(${n(tilt + i * 4)} ${n(cx)} ${n(cy)})"/>`).join('');
    const bolts = Array.from({length: 5}, (_, i) => {
      const a = (i / 5) * Math.PI * 2 + rand(), len = 180 + rand() * 160;
      let x = cx, y = cy, d = `M${n(x)} ${n(y)}`;
      for (let s = 1; s <= 5; s++) { x = cx + Math.cos(a) * len * s / 5 + (rand() - .5) * 40; y = cy + Math.sin(a) * len * .55 * s / 5 + (rand() - .5) * 30; d += ` L${n(x)} ${n(y)}`; }
      return `<path d="${d}" fill="none" stroke="#7DFFC4" stroke-width="${n(1.5 + rand() * 2)}" stroke-linecap="round" opacity=".7"/>`;
    }).join('');
    const shards = Array.from({length: 14}, () => {
      const x = 560 + rand() * 620, y = rand() * 630, s = 8 + rand() * 26, r = rand() * 360;
      return `<path d="M0 ${-s} L${n(s * .35)} 0 L0 ${s} L${n(-s * .35)} 0Z" fill="${rand() > .5 ? '#3CF0A0' : '#FFC81E'}" opacity="${n(.25 + rand() * .5)}" transform="translate(${n(x)} ${n(y)}) rotate(${n(r)})"/>`;
    }).join('');
    return `<defs>
      <linearGradient id="${p}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06051A"/><stop offset=".55" stop-color="#1C0A33"/><stop offset="1" stop-color="#5A0A24"/></linearGradient>
      <radialGradient id="${p}core" cx="${n(cx / 1200)}" cy="${n(cy / 630)}" r=".42"><stop offset="0" stop-color="#C9FFE6" stop-opacity=".95"/><stop offset=".18" stop-color="#3CF0A0" stop-opacity=".7"/><stop offset=".5" stop-color="#1B7A6A" stop-opacity=".25"/><stop offset="1" stop-color="#06051A" stop-opacity="0"/></radialGradient>
      <linearGradient id="${p}ring" x1="0" x2="1"><stop offset="0" stop-color="#3CF0A0"/><stop offset=".5" stop-color="#FFC81E"/><stop offset="1" stop-color="#E3122D"/></linearGradient>
      ${fade}</defs>
      <rect width="1200" height="630" fill="url(#${p}bg)"/>${stars}
      <rect width="1200" height="630" fill="url(#${p}core)"/>${rings}${bolts}${shards}
      <ellipse cx="${n(cx)}" cy="${n(cy)}" rx="34" ry="15" fill="#E9FFF5" opacity=".8" transform="rotate(${n(tilt)} ${n(cx)} ${n(cy)})"/>
      ${grain}${shade}`;
  }

  if (motif === 'crown') {
    const cx = 815 + rand() * 30, cy = 320, spin = rand() * 15;
    const rays = Array.from({length: 28}, (_, i) => {
      const a1 = ((i + spin / 15) / 28) * Math.PI * 2, a2 = a1 + Math.PI / 40, r = 900;
      return `<path d="M${n(cx)} ${n(cy)} L${n(cx + Math.cos(a1) * r)} ${n(cy + Math.sin(a1) * r)} L${n(cx + Math.cos(a2) * r)} ${n(cy + Math.sin(a2) * r)}Z" fill="#FFC81E" opacity="${i % 2 ? .05 : .11}"/>`;
    }).join('');
    const w = 310, top = cy - 120, base = cy + 70;
    const tips = [0, .25, .5, .75, 1].map((f, i) => [cx - w / 2 + f * w, top + (i === 2 ? -36 : i % 2 ? 22 : 0)]);
    const crown = `M${n(cx - w / 2)} ${base} L${n(tips[0][0])} ${n(tips[0][1])} L${n(cx - w * .32)} ${n(cy - 10)} L${n(tips[1][0])} ${n(tips[1][1])} L${n(cx - w * .1)} ${n(cy - 30)} L${n(tips[2][0])} ${n(tips[2][1])} L${n(cx + w * .1)} ${n(cy - 30)} L${n(tips[3][0])} ${n(tips[3][1])} L${n(cx + w * .32)} ${n(cy - 10)} L${n(tips[4][0])} ${n(tips[4][1])} L${n(cx + w / 2)} ${base}Z`;
    const jewels = tips.map(([x, y], i) => `<circle cx="${n(x)}" cy="${n(y - 6)}" r="${i === 2 ? 15 : 11}" fill="url(#${p}gold)" stroke="#7A3D00" stroke-width="2"/>`).join('')
      + [-.3, -.1, .1, .3].map((f, i) => `<path d="M${n(cx + f * w)} ${base + 22} l14 18 l-14 18 l-14 -18Z" fill="${i % 2 ? '#FFF6D6' : '#E3122D'}" stroke="#7A3D00" stroke-width="2"/>`).join('');
    const sparkles = Array.from({length: 18}, () => {
      const x = 520 + rand() * 660, y = 20 + rand() * 590, s = 5 + rand() * 16;
      return `<path d="M0 ${-s} Q0 0 ${s} 0 Q0 0 0 ${s} Q0 0 ${-s} 0 Q0 0 0 ${-s}Z" fill="#FFE7A0" opacity="${n(.35 + rand() * .6)}" transform="translate(${n(x)} ${n(y)})"/>`;
    }).join('');
    const folds = Array.from({length: 6}, (_, i) => `<path d="M${1090 + i * 22} 0 C${1070 + i * 22} 210 ${1112 + i * 22} 420 ${1084 + i * 22} 630" stroke="#3A0510" stroke-width="7" fill="none" opacity=".55"/>`).join('');
    return `<defs>
      <radialGradient id="${p}bg" cx="${n(cx / 1200)}" cy=".45" r=".85"><stop offset="0" stop-color="#B3122A"/><stop offset=".45" stop-color="#5C0717"/><stop offset="1" stop-color="#14030A"/></radialGradient>
      <linearGradient id="${p}gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1B8"/><stop offset=".45" stop-color="#FFC81E"/><stop offset="1" stop-color="#C46A00"/></linearGradient>
      <linearGradient id="${p}beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D6" stop-opacity=".32"/><stop offset="1" stop-color="#FFF6D6" stop-opacity="0"/></linearGradient>
      <linearGradient id="${p}curtain" x1="0" x2="1"><stop offset="0" stop-color="#8E0A1D"/><stop offset=".5" stop-color="#C8102E"/><stop offset="1" stop-color="#5C0717"/></linearGradient>
      <radialGradient id="${p}halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD866" stop-opacity=".55"/><stop offset="1" stop-color="#FFD866" stop-opacity="0"/></radialGradient>
      ${fade}</defs>
      <rect width="1200" height="630" fill="url(#${p}bg)"/>${rays}
      <path d="M560 0 L640 0 L${n(cx + 40)} ${base + 60} L${n(cx - 120)} ${base + 60}Z" fill="url(#${p}beam)"/>
      <path d="M1180 0 L1110 0 L${n(cx - 40)} ${base + 60} L${n(cx + 140)} ${base + 60}Z" fill="url(#${p}beam)"/>
      <ellipse cx="${n(cx)}" cy="${n(cy)}" rx="300" ry="230" fill="url(#${p}halo)"/>
      <ellipse cx="${n(cx)}" cy="${base + 70}" rx="230" ry="26" fill="#000" opacity=".35"/>
      <path d="${crown}" fill="url(#${p}gold)" stroke="#7A3D00" stroke-width="4" stroke-linejoin="round"/>
      <rect x="${n(cx - w / 2 - 8)}" y="${base}" width="${w + 16}" height="62" rx="10" fill="url(#${p}gold)" stroke="#7A3D00" stroke-width="4"/>
      ${jewels}${sparkles}
      <path d="M1075 0 H1200 V630 H1068 C1100 420 1058 210 1075 0Z" fill="url(#${p}curtain)"/>${folds}
      ${grain}${shade}`;
  }

  // Default: projector light and film for any other topic.
  const tilt = -14 + rand() * 8;
  const perfs = Array.from({length: 22}, (_, i) => `<rect x="${-40 + i * 62}" y="8" width="30" height="20" rx="4" fill="#14030A" opacity=".85"/><rect x="${-40 + i * 62}" y="132" width="30" height="20" rx="4" fill="#14030A" opacity=".85"/>`).join('');
  const frames = Array.from({length: 7}, (_, i) => `<rect x="${-20 + i * 196}" y="40" width="170" height="80" rx="8" fill="#FFC81E" opacity="${n(.12 + rand() * .2)}"/>`).join('');
  const reel = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#14030A" opacity=".85"/><circle r="${n(r * .86)}" fill="none" stroke="#FFC81E" stroke-width="6"/>${Array.from({length: 6}, (_, i) => `<circle cx="${n(Math.cos(i * Math.PI / 3) * r * .5)}" cy="${n(Math.sin(i * Math.PI / 3) * r * .5)}" r="${n(r * .18)}" fill="#E3122D"/>`).join('')}<circle r="${n(r * .12)}" fill="#FFC81E"/></g>`;
  return `<defs>
    <linearGradient id="${p}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E3122D"/><stop offset=".6" stop-color="#8E0A1D"/><stop offset="1" stop-color="#2A040C"/></linearGradient>
    <linearGradient id="${p}beam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D6" stop-opacity=".55"/><stop offset="1" stop-color="#FFC81E" stop-opacity="0"/></linearGradient>
    ${fade}</defs>
    <rect width="1200" height="630" fill="url(#${p}bg)"/>
    <path d="M1010 150 L380 -40 L300 700 L1010 210Z" fill="url(#${p}beam)" opacity=".6"/>
    <g transform="translate(0 400) rotate(${n(tilt)} 600 80)"><rect x="-60" width="1320" height="160" fill="#2A040C" opacity=".9"/>${frames}${perfs}</g>
    ${reel(1010, 160, 92)}${reel(1100, 330, 70)}
    ${grain}${shade}`;
}

export const coverSvg = (post: CoverPost, id = 'c') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">${coverArt(post, id)}</svg>`;

/** The image to share and to list in search: the uploaded banner, or the generated one. */
export function postImage(post: CoverPost) {
  if (post.cover) return post.cover;
  return `/og/post/${post.slug}.png?v=${hash(post.title + '|' + post.category + '|' + post.updatedAt).toString(36)}`;
}
