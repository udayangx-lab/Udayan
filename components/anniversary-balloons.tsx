'use client';

import {useEffect, useId, useRef, useState, type CSSProperties} from 'react';
import {eight, zero} from '@/lib/anniversary-art';
import {useAnniversary} from './anniversary';
import {useSight} from './use-sight';

type Colour = 'gold' | 'ruby' | 'ivory' | 'wine';
const foil: Record<Colour, [string, string, string, string]> = {
  gold: ['#FFF8DF', '#F6D27C', '#D49A36', '#8E5A12'], ruby: ['#FF9C96', '#D8213A', '#9A0E22', '#4A0510'],
  ivory: ['#FFFFFF', '#FBEFD3', '#E3C68E', '#A67C3C'], wine: ['#D8697A', '#8E1329', '#5C0A17', '#260308'],
};
// One balloon stands on its knot at 0,0 and is 80 wide and 112 high.
const body = 'M0 -4C-14 -11 -40 -38 -40 -69C-40 -94 -22 -112 0 -112C22 -112 40 -94 40 -69C40 -38 14 -11 0 -4Z';
const Foils = ({id, colours}: {id: string; colours: Colour[]}) => <defs>{colours.map(colour => <radialGradient key={colour} id={colour + id} cx=".34" cy=".26" r=".86"><stop offset="0" stopColor={foil[colour][0]}/><stop offset=".3" stopColor={foil[colour][1]}/><stop offset=".72" stopColor={foil[colour][2]}/><stop offset="1" stopColor={foil[colour][3]}/></radialGradient>)}</defs>;
function Balloon({id, colour, eighty}: {id: string; colour: Colour; eighty?: boolean}) {
  return <><path d="M-6 4Q0 1 6 4L1.5 -6H-1.5Z" fill={foil[colour][2]}/><path d={body} fill={`url(#${colour + id})`}/>
    <path d="M29 -92C37 -76 35 -50 18 -28" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="3" strokeLinecap="round"/><ellipse cx="-17" cy="-86" rx="6.5" ry="13" transform="rotate(28 -17 -86)" fill="#fff" opacity=".62"/>
    {eighty && <g transform="translate(-27 -78) scale(.133)" fill="#6E0917">{<><path d={eight}/><path d={zero}/></>}</g>}</>;
}

type Place = [x: number, y: number, size: number, tilt: number, colour: Colour, eighty?: boolean];
// Back to front. Their strings meet at 120,292.
const bunches: Record<'five' | 'three', Place[]> = {
  five: [[120, 122, .92, 0, 'wine'], [60, 156, .9, -15, 'ruby'], [182, 152, .9, 15, 'ivory'], [88, 204, .74, -9, 'ivory'], [160, 206, .74, 11, 'ruby'], [122, 176, 1.06, 1, 'gold', true]],
  three: [[72, 160, .98, -13, 'ruby'], [172, 166, .92, 13, 'ivory'], [122, 146, 1.12, 1, 'gold', true]],
};
/** Balloons tied together, swaying a little. Only on the anniversary. */
export function Bunch({of = 'five', className = ''}: {of?: keyof typeof bunches; className?: string}) {
  const id = useId().replace(/\W/g, ''), places = bunches[of];
  const ties = 'M120 291C108 280 98 284 102 291C105 297 114 295 120 291C132 280 142 284 138 291C135 297 126 295 120 291ZM119 292L109 304M121 292L131 303', bunch = useRef<HTMLSpanElement>(null);
  useSight(bunch);
  // Each balloon is a finished picture that only turns on its string. The shadow is a still picture of them all, underneath.
  return <span className={`anniv-bunch ${className}`} ref={bunch} aria-hidden="true">
    <svg className="anniv-bunch-shade" viewBox="0 0 240 304"><Foils id={id} colours={['gold', 'ruby', 'ivory', 'wine']}/>{places.map(([x, y, size, tilt], i) => <path key={i} d={body} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}/>)}</svg>
    {places.map(([x, y, size, tilt, colour, eighty], i) => <svg key={i} viewBox="0 0 240 304" className="anniv-sway" style={{'--turn': `${i % 2 ? 1.6 : -1.6}deg`, animationDelay: `${-i * 1.3}s`} as CSSProperties}>
      <path d={`M${x} ${y}Q${x + (120 - x) * .2} ${y + 60} 120 292`} fill="none" stroke="#E7B24A" strokeOpacity=".7" strokeWidth="1.3"/><g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}><Balloon id={id} colour={colour} eighty={eighty}/></g></svg>)}
    <svg viewBox="0 0 240 304"><path d={ties} fill="#C81B33" stroke="#F3CC72" strokeWidth="1.4" strokeLinejoin="round"/></svg></span>;
}

type Riser = {left: string; size: number; time: number; wait: number; colour: Colour; eighty?: boolean};
const Risers = ({list}: {list: Riser[]}) => {
  const id = useId().replace(/\W/g, '');
  return list.map(({left, size, time, wait, colour, eighty}, i) => <span key={i} className="anniv-riser" style={{left, width: size, '--time': `${time}s`, '--wait': `${wait}s`} as CSSProperties}>
    <svg viewBox="-44 -116 88 190"><Foils id={id + i} colours={[colour]}/><path d="M0 2C10 24 -9 44 2 72" fill="none" stroke="#F3CC72" strokeOpacity=".6" strokeWidth="1.4"/><Balloon id={id + i} colour={colour} eighty={eighty}/></svg></span>);
};
// Kept to the edges and the gap between columns, clear of the words. A minus sign means it is already on its way.
const drifting: Record<'hero' | 'heading' | 'footer', Riser[]> = {
  hero: [{left: '1.5%', size: 34, time: 25, wait: -6, colour: 'ruby'}, {left: '45.5%', size: 30, time: 29, wait: -19, colour: 'gold'}, {left: '95.5%', size: 44, time: 23, wait: -12, colour: 'gold', eighty: true}, {left: '92.5%', size: 26, time: 31, wait: -2, colour: 'ivory'}],
  heading: [{left: '60%', size: 26, time: 21, wait: -4, colour: 'ivory'}, {left: '96%', size: 34, time: 18, wait: -11, colour: 'ruby'}, {left: '1%', size: 28, time: 24, wait: -15, colour: 'gold'}],
  footer: [{left: '1.5%', size: 46, time: 27, wait: -8, colour: 'gold', eighty: true}, {left: '47%', size: 30, time: 33, wait: -22, colour: 'ruby'}, {left: '94.5%', size: 40, time: 25, wait: -15, colour: 'ivory'}, {left: '97%', size: 28, time: 30, wait: -3, colour: 'ruby'}],
};

const sparks = ['#FFF1C2', '#F3CC72', '#E7B24A', '#FF8A7A', '#FFFFFF'];
/** A few quiet fireworks each time the footer comes into view. */
function light(board: HTMLCanvasElement) {
  const ink = board.getContext('2d'), {width, height} = board.getBoundingClientRect(), ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (!ink || !width) return () => {};
  board.width = width * ratio; board.height = height * ratio; ink.scale(ratio, ratio); ink.lineCap = 'round';
  const between = (a: number, b: number) => a + Math.random() * (b - a), small = width < 650;
  const shells = [.2, .78, .5, .32, .88, .64].slice(0, small ? 4 : 6).map((x, i) => ({x: width * x, y: height * between(.14, .4), at: 200 + i * 620, colour: sparks[i % sparks.length],
    rays: Array.from({length: small ? 26 : 38}, (_, k, all = small ? 26 : 38) => ({turn: k / all * Math.PI * 2 + between(-.06, .06), speed: between(.55, 1) * (small ? 82 : 128), lasts: between(1100, 1700)}))}));
  let frame = 0, began = 0;
  const draw = (time: number) => {
    began ||= time; const past = time - began; let live = false;
    ink.clearRect(0, 0, width, height);
    for (const {x, y, at, colour, rays} of shells) {
      const rise = (past - at) / 620;
      if (rise < 0) {live = true; continue;}
      ink.strokeStyle = colour; ink.fillStyle = colour;
      if (rise < 1) {live = true; const top = height + (y - height) * (1 - (1 - rise) ** 2.2); ink.globalAlpha = .8 * (1 - rise * .6); ink.lineWidth = 2; ink.beginPath(); ink.moveTo(x, top + 26); ink.lineTo(x, top); ink.stroke(); continue;}
      for (const {turn, speed, lasts} of rays) {
        const age = (past - at - 620) / lasts;
        if (age >= 1) continue;
        live = true;
        const spread = (t: number) => speed * (1 - (1 - t) ** 3), fall = (t: number) => 46 * t * t, tail = Math.max(0, age - .11);
        ink.globalAlpha = Math.min(1, (1 - age) * 1.5) * .9; ink.lineWidth = 1.9 * (1 - age * .6);
        ink.beginPath(); ink.moveTo(x + Math.cos(turn) * spread(tail), y + Math.sin(turn) * spread(tail) + fall(tail)); ink.lineTo(x + Math.cos(turn) * spread(age), y + Math.sin(turn) * spread(age) + fall(age)); ink.stroke();
      }
    }
    if (live) frame = requestAnimationFrame(draw); else ink.clearRect(0, 0, width, height);
  };
  frame = requestAnimationFrame(draw);
  return () => {cancelAnimationFrame(frame); ink.clearRect(0, 0, width, height);};
}

/** Balloons drifting up behind a part of the page, and fireworks over the footer. They only move while they can be seen. */
export function Air({where}: {where: keyof typeof drifting}) {
  const {on} = useAnniversary(), sky = useRef<HTMLSpanElement>(null), board = useRef<HTMLCanvasElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!on || !sky.current) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), {threshold: 0});
    watch.observe(sky.current);
    return () => watch.disconnect();
  }, [on]);
  useEffect(() => {
    if (!on || !board.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop = () => {};
    // The top of the footer, where the words are, has to be well in view.
    const watch = new IntersectionObserver(([entry]) => {stop(); if (entry.isIntersecting) stop = light(entry.target as HTMLCanvasElement);}, {threshold: .45});
    watch.observe(board.current);
    return () => {watch.disconnect(); stop();};
  }, [on]);
  if (!on) return null;
  return <span className={`anniv-air in-${where}`} ref={sky} data-seen={seen} aria-hidden="true">{where === 'footer' && <canvas ref={board}/>}<Risers list={drifting[where]}/></span>;
}

/** The heading of an inner page: balloons beside the golden numerals. */
export function HeadingBalloons() {
  return useAnniversary().on ? <><Air where="heading"/><Bunch className="anniv-heading-bunch"/></> : null;
}
/** Balloons beside a section's title. */
export function SectionBalloons({className}: {className: string}) {
  return useAnniversary().on ? <Bunch of="three" className={className}/> : null;
}

const colours: Colour[] = ['gold', 'ruby', 'ivory', 'gold', 'wine'];
/** The balloons let go when the curtain opens. They leave the page when the last one has gone. */
export function Release({run}: {run: number}) {
  const [list, setList] = useState<Riser[]>([]);
  useEffect(() => {
    if (!run || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const small = window.innerWidth < 650, count = small ? 9 : 15, between = (a: number, b: number) => a + Math.random() * (b - a);
    setList(Array.from({length: count}, (_, i) => ({left: `${(i + between(.1, .7)) / count * 100 - 2}%`, size: between(small ? 38 : 50, small ? 62 : 92), time: between(4.6, 7.2), wait: between(.15, 1.7), colour: colours[i % colours.length], eighty: i % 5 === 0})));
    const timer = setTimeout(() => setList([]), 9200);
    return () => clearTimeout(timer);
  }, [run]);
  return list.length ? <span key={run} className="anniv-air anniv-release" data-seen="true" aria-hidden="true"><Risers list={list}/></span> : null;
}
