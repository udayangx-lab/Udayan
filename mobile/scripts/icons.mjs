// Draws the app icon, Android layers, splash and notification icon from vectors, in the logo's colours.
//   npm run icons   (uses sharp from the website's node_modules)
import {createRequire} from 'node:module';
const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');
const dark = '#16302A', edge = '#0D201C', gold = '#FFC81E';
const reel = (x, y, s, hole = gold, a = dark, b = edge) => `<g transform="translate(${x} ${y}) scale(${s / 120})"><circle cx="60" cy="60" r="59" fill="${b}"/><circle cx="60" cy="60" r="54" fill="${a}"/>${Array.from({length: 6}, (_, i) => `<circle cx="${60 + 33 * Math.cos(i * Math.PI / 3)}" cy="${60 + 33 * Math.sin(i * Math.PI / 3)}" r="12.5" fill="${hole}"/>`).join('')}<circle cx="60" cy="60" r="9" fill="${hole}"/></g>`;
const projector = (hole = gold, a = dark, b = edge) => `<path d="M150 108 L206 60 L262 112 L236 146 H140 Z" fill="${b}"/><g transform="rotate(8 96 150)"><rect x="62" y="126" width="70" height="50" rx="7" fill="${a}"/><rect x="56" y="120" width="20" height="62" rx="9" fill="${b}"/></g>
<path d="M122 128 H262 Q270 128 270 136 V226 H122 Z" fill="${a}"/><circle cx="172" cy="178" r="16" fill="${hole}"/>${[0, 1, 2].map(i => `<rect x="208" y="${150 + i * 16}" width="44" height="8" rx="4" fill="${hole}"/>`).join('')}<path d="M108 226 H284 L296 252 H96 Z" fill="${b}"/><path d="M88 252 H304 V270 Q304 276 298 276 H94 Q88 276 88 270 Z" fill="${a}"/>${reel(92, -4, 112, hole, a, b)}${reel(198, 36, 94, hole, a, b)}`;
const rays = Array.from({length: 14}, (_, i) => {const a = i * Math.PI / 7, b = a + Math.PI / 14; return `<path fill="#FFF3BF" opacity=".5" d="M512 720 L${512 + 1200 * Math.cos(a)} ${720 + 1200 * Math.sin(a)} L${512 + 1200 * Math.cos(b)} ${720 + 1200 * Math.sin(b)} Z"/>`;}).join('');
const defs = `<defs><radialGradient id="g" cx="50%" cy="70%" r="80%"><stop offset="0" stop-color="#FFF1B0"/><stop offset=".45" stop-color="#FFC81E"/><stop offset="1" stop-color="#F58A12"/></radialGradient><linearGradient id="v" x1="0" x2="1"><stop offset="0" stop-color="#8E0A1D"/><stop offset=".35" stop-color="#EF2A40"/><stop offset=".6" stop-color="#C40F27"/><stop offset="1" stop-color="#6E0714"/></linearGradient><linearGradient id="b" x1="1" x2="0"><stop offset="0" stop-color="#FFFDF2"/><stop offset="1" stop-color="#FFFDF2" stop-opacity="0"/></linearGradient></defs>`;
const drape = `<path fill="url(#v)" d="M0 0 H330 C320 220 250 420 96 560 C130 700 150 860 150 1024 H0 Z"/><path fill="#5E0611" opacity=".5" d="M150 0 H205 C200 230 150 400 60 540 L36 520 C110 380 150 220 150 0 Z"/><path fill="#5E0611" opacity=".45" d="M60 600 C84 760 92 900 92 1024 H50 C50 880 46 740 30 610 Z"/><rect x="-10" y="538" width="128" height="44" rx="22" fill="#FFC81E"/>`;
const pelmet = `<path fill="#A90B1F" d="M0 0 H1024 V96 Q896 210 768 96 Q640 210 512 96 Q384 210 256 96 Q128 210 0 96 Z"/><path fill="none" stroke="#FFC81E" stroke-width="16" d="M0 96 Q128 210 256 96 Q384 210 512 96 Q640 210 768 96 Q896 210 1024 96"/>`;
const svg = (body, size = 1024) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}">${defs}${body}</svg>`);
const beam = '<path fill="url(#b)" d="M372 520 L372 600 L60 800 L60 330 Z"/>';
const scene = `<rect width="1024" height="1024" fill="url(#g)"/>${rays}${beam}<g transform="translate(262 330) scale(1.78)">${projector()}</g>${drape}<g transform="translate(1024 0) scale(-1 1)">${drape}</g>${pelmet}`;
const out = (body, name, size = 1024) => sharp(svg(body, size)).png().toFile(new URL(`../assets/${name}`, import.meta.url).pathname.replace(/%20/g, ' '));
// The logo's name plate is see-through in the website's file. On the app's dark red it needs its white plate, and at
// this size the tiny tagline under it can't be read, so it is trimmed off.
const file = path => new URL(path, import.meta.url).pathname.replace(/%20/g, ' ');
const plate = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="524" height="476"><rect x="64" y="306" width="396" height="122" rx="14" fill="#fff"/></svg>');
const logo = await sharp({create: {width: 524, height: 476, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}}).composite([{input: plate}, {input: file('../../public/images/udayancinema-logo.png')}]).png().toBuffer();
await sharp(logo).extract({left: 0, top: 0, width: 524, height: 438}).png({palette: true}).toFile(file('../assets/logo.png'));
// The app icon is the logo itself on a sunrise. Android crops its layers to a circle or squircle, so there the logo stays
// inside the middle two thirds; iPhone and the stores show the whole square.
const sun = `<rect width="1024" height="1024" fill="url(#s)"/><g opacity=".5">${rays.replaceAll('512 720', '512 512').replaceAll('720', '512')}</g>`;
const sunrise = size => Buffer.from(svg(sun, size).toString().replace('</defs>', '<radialGradient id="s" cx="50%" cy="50%" r="72%"><stop offset="0" stop-color="#FFFBEA"/><stop offset=".5" stop-color="#FFE08A"/><stop offset="1" stop-color="#FFB81F"/></radialGradient></defs>'));
const centred = async (width, name, back) => {const mark = await sharp(logo).extract({left: 0, top: 0, width: 524, height: 438}).resize({width, kernel: 'lanczos3'}).sharpen({sigma: .8}).toBuffer(), {height} = await sharp(mark).metadata();
  await sharp(back || {create: {width: 1024, height: 1024, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}}).composite([{input: mark, left: Math.round((1024 - width) / 2), top: Math.round((1024 - height) / 2)}]).png().toFile(file(`../assets/${name}`));};
await centred(820, 'icon.png', sunrise(1024)); await sharp(sunrise(1024)).png().toFile(file('../assets/android-background.png')); await centred(560, 'android-foreground.png');
await sharp(await sharp(file('../assets/icon.png')).flatten({background: '#FFC81E'}).png().toBuffer()).toFile(file('../assets/icon.png')); // Apple refuses icons with transparency
await sharp(file('../assets/icon.png')).resize(96).toFile(file('../assets/favicon.png'));
// Android paints these two in one flat colour, so the projector is redrawn simply, with real holes, to stay readable at 24 px.
const wheel = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z M${x - r * .42} ${y} a${r * .42} ${r * .42} 0 1 0 ${r * .84} 0 a${r * .42} ${r * .42} 0 1 0 ${-r * .84} 0 Z`;
const glyph = `<g fill="#fff"><path fill-rule="evenodd" d="${wheel(410, 270, 190)}"/><path fill-rule="evenodd" d="${wheel(770, 310, 150)}"/><rect x="330" y="510" width="590" height="330" rx="64"/><path d="M270 580 V770 L110 850 Q70 868 70 826 V524 Q70 482 110 500 Z"/><rect x="250" y="890" width="750" height="74" rx="37"/></g>`;
await out(`<g transform="translate(266 254) scale(.48)">${glyph}</g>`, 'android-monochrome.png');
await out(`<g transform="translate(-10 -10)">${glyph}</g>`, 'notification.png', 96);
// The splash is only the arch window, in white on red. src/components/opening.tsx carries on from exactly this shape.
const rise = 148 * .11 + 10;
const arch = `M0 ${rise + 6} Q0 ${rise - 4} 10 ${rise - 9} Q74 ${-rise * .72} 138 ${rise - 9} Q148 ${rise - 4} 148 ${rise + 6} V106 Q148 128 126 128 H22 Q0 128 0 106 Z`;
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1184" height="1184" viewBox="0 -10 148 148"><path d="${arch}" fill="#fff"/></svg>`)).png().toFile(file('../assets/splash.png'));
