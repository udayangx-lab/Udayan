'use client';

import {useRef} from 'react';
import {useSight} from './use-sight';

/**
 * "The last show": a hand-built vector scene for the bottom of the footer. Pure SVG and CSS animation (no images,
 * no script): a projector with spinning reels throws a flickering beam over a full house onto a curtained screen that
 * plays a film leader and the Udayan title card; marquee bulbs chase, popcorn pops, a couple's heart floats up, a
 * clapperboard snaps, searchlights sweep and a film strip rolls along the floor. Decorative only, and still for
 * visitors who prefer reduced motion.
 */
const backRow = [372, 416, 462, 508, 552, 600, 690, 736, 782, 828, 960, 1006, 1052, 1100, 1146, 1192, 1238, 1284];
const frontRow = [330, 402, 474, 548, 702, 778, 856, 934, 1012, 1046, 1122, 1198, 1274];
const bobbing = new Set([474, 856, 1198]);
const dust = [[360, 182, 0], [420, 168, 1.2], [470, 196, 2.6], [530, 150, .6], [585, 180, 3.1], [640, 142, 1.8], [690, 190, 4.2], [742, 128, 2.2], [790, 176, .3], [835, 110, 3.6], [560, 120, 5], [700, 160, 4.8]];
const stars = [[90, 40, 0], [210, 22, 1.4], [330, 58, 2.6], [470, 30, .8], [610, 50, 3.4], [1380, 36, 2], [1420, 92, .4], [40, 110, 3]];
const bulbs = Array.from({length: 17}, (_, i) => 868 + i * 27);
const holes = Array.from({length: 120}, (_, i) => i * 24);
const frames = Array.from({length: 40}, (_, i) => i * 72);

function Reel({x, y, r}: {x: number; y: number; r: number}) {
  return <g className="cs-reel">
    <circle cx={x} cy={y} r={r} className="cs-reel-rim"/>
    <circle cx={x} cy={y} r={r * .62} className="cs-reel-film"/>
    {[0, 72, 144, 216, 288].map(angle => <line key={angle} x1={x} y1={y} x2={x + Math.cos(angle * Math.PI / 180) * r * .88} y2={y + Math.sin(angle * Math.PI / 180) * r * .88} className="cs-reel-spoke"/>)}
    {[36, 108, 180, 252, 324].map(angle => <circle key={angle} cx={x + Math.cos(angle * Math.PI / 180) * r * .55} cy={y + Math.sin(angle * Math.PI / 180) * r * .55} r={r * .16} className="cs-reel-hole"/>)}
    <circle cx={x} cy={y} r={r * .14} className="cs-reel-hub"/>
  </g>;
}

function Person({x, y, r, front}: {x: number; y: number; r: number; front?: boolean}) {
  return <g className={bobbing.has(x) && front ? 'cs-person cs-bob' : 'cs-person'}>
    <path d={`M${x - r * 1.7} ${y + r * 3} C${x - r * 1.7} ${y + r * 1.1} ${x - r * 1.1} ${y + r * .8} ${x} ${y + r * .8} C${x + r * 1.1} ${y + r * .8} ${x + r * 1.7} ${y + r * 1.1} ${x + r * 1.7} ${y + r * 3} Z`}/>
    <circle cx={x} cy={y} r={r}/>
  </g>;
}

export default function CinemaScene() {
  const scene = useRef<HTMLDivElement>(null);
  useSight(scene);
  return <div className="cinema-scene" ref={scene} aria-hidden="true">
    <svg viewBox="0 0 1440 320" role="presentation" focusable="false">
      <defs>
        <linearGradient id="cs-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFF1C9" stopOpacity=".62"/><stop offset=".55" stopColor="#FFE3A3" stopOpacity=".2"/><stop offset="1" stopColor="#FFE3A3" stopOpacity=".07"/>
        </linearGradient>
        <linearGradient id="cs-search" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFC81E" stopOpacity=".28"/><stop offset="1" stopColor="#FFC81E" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id="cs-screen" cx=".5" cy=".45" r=".75">
          <stop offset="0" stopColor="#FFF8E8"/><stop offset=".7" stopColor="#F7E3BE"/><stop offset="1" stopColor="#E6C48F"/>
        </radialGradient>
        <radialGradient id="cs-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFE7B0" stopOpacity=".45"/><stop offset="1" stopColor="#FFE7B0" stopOpacity="0"/>
        </radialGradient>
        {/* Drawn glows: a blur filter would be worked out again on every frame. */}
        <radialGradient id="cs-halo">
          <stop offset="0" stopColor="#FFC81E" stopOpacity=".32"/><stop offset=".3" stopColor="#FFC81E" stopOpacity=".24"/><stop offset=".6" stopColor="#FFC81E" stopOpacity=".09"/><stop offset="1" stopColor="#FFC81E" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="cs-lens">
          <stop offset="0" stopColor="#FFE3A3" stopOpacity=".52"/><stop offset=".35" stopColor="#FFE3A3" stopOpacity=".33"/><stop offset=".65" stopColor="#FFE3A3" stopOpacity=".11"/><stop offset="1" stopColor="#FFE3A3" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id="cs-drape" x1="0" y1="0" x2="1" y2="0" spreadMethod="repeat" gradientTransform="scale(.16 1)">
          <stop offset="0" stopColor="#6E0717"/><stop offset=".5" stopColor="#C8102E"/><stop offset="1" stopColor="#6E0717"/>
        </linearGradient>
        <linearGradient id="cs-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0"/><stop offset=".5" stopColor="#fff" stopOpacity=".75"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
        </linearGradient>
        <pattern id="cs-stripes" width="16" height="12" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)">
          <rect width="8" height="12" fill="#F7F1E8"/><rect x="8" width="8" height="12" fill="#14060A"/>
        </pattern>
        <clipPath id="cs-screen-clip"><rect x="880" y="66" width="420" height="152" rx="6"/></clipPath>
      </defs>

      {/* Sky: twinkling stars and premiere searchlights */}
      {stars.map(([x, y, delay]) => <path key={`${x}-${y}`} className="cs-star" style={{animationDelay: `${delay}s`}}
        d={`M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z`}/>)}
      <polygon className="cs-search cs-search-a" points="452,286 404,-40 500,-40" fill="url(#cs-search)"/>
      <polygon className="cs-search cs-search-b" points="1396,286 1348,-40 1444,-40" fill="url(#cs-search)"/>

      {/* The screen, its glow, curtains, pelmet and chasing marquee bulbs */}
      <ellipse cx="1090" cy="142" rx="300" ry="150" fill="url(#cs-glow)" className="cs-glow"/>
      <rect x="872" y="58" width="436" height="168" rx="10" className="cs-screen-frame"/>
      <g clipPath="url(#cs-screen-clip)" className="cs-film">
        <rect x="880" y="66" width="420" height="152" fill="url(#cs-screen)"/>
        <g className="cs-leader">
          <circle cx="1090" cy="142" r="62" className="cs-leader-ring"/>
          <circle cx="1090" cy="142" r="50" className="cs-leader-ring thin"/>
          <line x1="1090" y1="66" x2="1090" y2="218" className="cs-leader-cross"/><line x1="880" y1="142" x2="1300" y2="142" className="cs-leader-cross"/>
          <path d="M1090 142 L1090 80 A62 62 0 0 1 1152 142 Z" className="cs-leader-sweep"/>
          <text x="1090" y="166" className="cs-digit d3">3</text><text x="1090" y="166" className="cs-digit d2">2</text><text x="1090" y="166" className="cs-digit d1">1</text>
        </g>
        <g className="cs-title">
          <text x="1090" y="140" className="cs-title-main">UDAYAN</text>
          <text x="1090" y="164" className="cs-title-sub">CINEMA · ENTERTAINING SINCE 1946</text>
          <text x="1090" y="198" className="cs-title-tag">SHEORAPHULI · TARAKESWAR</text>
          <rect x="880" y="66" width="90" height="152" fill="url(#cs-shine)" className="cs-shine"/>
        </g>
        <rect x="880" y="66" width="420" height="152" className="cs-grain"/>
      </g>
      <path className="cs-drape" fill="url(#cs-drape)" d="M846 48 H906 C900 110 902 170 916 232 H846 Z"/>
      <path className="cs-drape" fill="url(#cs-drape)" d="M1334 48 H1274 C1280 110 1278 170 1264 232 H1334 Z"/>
      <path className="cs-valance" d="M840 40 H1340 V64 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-15 14 -30 0 q-10 9 -20 0 Z"/>
      {[0, 1, 2, 3, 4, 5].map(turn => <g key={turn} className="cs-bulb" style={{animationDelay: `${turn * .18}s`}}>
        {bulbs.filter((_, i) => i % 6 === turn).map(x => <g key={x}><circle cx={x} cy="50" r="12" fill="url(#cs-halo)"/><circle cx={x} cy="50" r="3.4"/></g>)}
      </g>)}

      {/* Projector, reels and the beam with dust in it */}
      <polygon points="314,192 314,214 880,222 880,64" fill="url(#cs-beam)" className="cs-beam"/>
      {dust.map(([x, y, delay]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" className="cs-dust" style={{animationDelay: `${delay}s`}}/>)}
      <g className="cs-projector">
        <path d="M158 198 L132 284 M200 198 L200 284 M244 198 L268 284" className="cs-legs"/>
        <path d="M150 104 C176 150 214 150 236 96" className="cs-film-loop"/>
        <rect x="118" y="160" width="160" height="66" rx="14" className="cs-body"/>
        <path d="M136 178 h40 M136 188 h40 M136 198 h40" className="cs-vents"/>
        <circle cx="236" cy="193" r="9" className="cs-knob"/>
        <rect x="270" y="186" width="34" height="34" rx="6" className="cs-barrel"/>
        <g className="cs-lens"><circle cx="306" cy="203" r="34" fill="url(#cs-lens)"/><circle cx="306" cy="203" r="12"/></g>
        <Reel x={150} y={104} r={36}/>
        <Reel x={236} y={96} r={44}/>
      </g>

      {/* A full house: back row, then the front row with popcorn and a couple */}
      <g className="cs-row back">{backRow.map(x => <Person key={x} x={x} y={232} r={10}/>)}</g>
      <g className="cs-popcorn">
        {[[616, 0], [628, .5], [640, 1.1], [622, 1.6], [636, 2.1]].map(([x, delay]) => <circle key={`${x}-${delay}`} cx={x} cy={252} r="4" className="cs-kernel" style={{animationDelay: `${delay}s`}}/>)}
        <path d="M606 254 h44 l-6 34 h-32 Z" className="cs-bucket"/>
        <path d="M614 254 l3 34 M628 254 v34 M642 254 l-3 34" className="cs-bucket-stripes"/>
        <path d="M604 252 q6 -10 12 -2 q6 -10 12 -2 q6 -10 12 -2 q6 -10 12 -2 v4 h-48 Z" className="cs-pop-top"/>
      </g>
      <g className="cs-row front">{frontRow.map(x => <Person key={x} x={x} y={254} r={15} front/>)}</g>
      <path className="cs-heart" d="M1029 236 c-4 -6 -12 -3 -10 3 c1 4 6 7 10 10 c4 -3 9 -6 10 -10 c2 -6 -6 -9 -10 -3 Z"/>

      {/* Clapperboard, snapping shut every few seconds */}
      <g className="cs-clapper">
        <rect x="1352" y="238" width="68" height="46" rx="4" className="cs-clapper-board"/>
        <text x="1386" y="256" className="cs-clapper-text">UDAYAN</text>
        <text x="1386" y="267" className="cs-clapper-text small">ENTERTAINING</text><text x="1386" y="275" className="cs-clapper-text small">SINCE 1946</text>
        <rect x="1352" y="228" width="68" height="10" fill="url(#cs-stripes)"/>
        <g className="cs-clapper-stick"><rect x="1352" y="216" width="68" height="10" fill="url(#cs-stripes)"/></g>
      </g>

      {/* The film strip rolling along the floor */}
      <rect x="0" y="286" width="1440" height="34" className="cs-strip-base"/>
      <g className="cs-strip">
        {holes.map(x => <g key={x}><rect x={x + 6} y="290" width="10" height="6" rx="1.5" className="cs-hole"/><rect x={x + 6} y="310" width="10" height="6" rx="1.5" className="cs-hole"/></g>)}
        {frames.map((x, i) => <rect key={x} x={x + 4} y="298" width="64" height="10" rx="2" className={i % 5 === 2 ? 'cs-frame lit' : 'cs-frame'}/>)}
      </g>
    </svg>
  </div>;
}
