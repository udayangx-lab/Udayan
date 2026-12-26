'use client';

import {useEffect, useRef, useState} from 'react';
import {ArrowRight, ChevronsUp, Eye, Timer, X} from 'lucide-react';
import {anniversaryState} from '@/lib/anniversary';
import {useAnniversary} from './anniversary';
import AnniversaryMark from './anniversary-mark';
import {Lines} from './rich-text';

/** Under the emblem: the usual loading line on an ordinary day; on the anniversary its own loading line, the welcome (and `soon`, the moment before it, which keeps its room), or thanks when the day ends. */
export type CurtainScene = 'usual' | 'wait' | 'soon' | 'welcome' | 'farewell';
export function AnniversaryCurtain({scene, draw, title, caption, onEnter}: {scene: CurtainScene; draw: boolean; title: string; caption: string; onEnter: () => void}) {
  const {words} = useAnniversary(), stage = useRef<HTMLDivElement>(null), greeting = scene === 'welcome';
  // Focus goes to the welcome itself, so it is read out in full and Tab leads to its button.
  useEffect(() => {if (greeting) stage.current?.focus({preventScroll: true});}, [greeting]);
  return <><div className="anniv-beams" aria-hidden="true"><span className="anniv-beam"/><span className="anniv-beam right"/></div>
  <div className="anniv-stage" ref={stage} data-scene={scene} {...(greeting ? {role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'anniv-welcome', 'aria-describedby': 'anniv-text', tabIndex: -1} : {'aria-hidden': true})}>
    <AnniversaryMark draw={draw} className="anniv-stage-mark"/>
    <div className="anniv-below">
      <div className="anniv-wait" aria-hidden="true"><p className="loader-title">{scene === 'usual' ? title : scene === 'farewell' ? 'Thank you for celebrating with us.' : 'Eighty years. The show goes on.'}</p><div className="loader-track"><span/></div><span className="loader-caption">{caption}</span></div>
      {scene !== 'usual' && <div className="anniv-words" inert={!greeting}>
        <p className="anniv-bengali bengali" lang="bn">{words.bengali}</p>
        <h2 id="anniv-welcome"><Lines text={words.welcomeHeading}/></h2>
        <p id="anniv-text" className="anniv-text">{words.welcomeText}</p>
        <button type="button" className="anniv-button" onClick={onEnter}>{words.welcomeButton}<ArrowRight size={19} aria-hidden="true"/></button>
        <p className="anniv-hint" aria-hidden="true"><span className="with-mouse"><i/>or scroll to open</span><span className="with-finger"><ChevronsUp size={18}/>or swipe up to open</span></p>
      </div>}
    </div>
  </div></>;
}

type Piece = {x: number; y: number; vx: number; vy: number; w: number; h: number; turn: number; spin: number; flip: number; flipping: number; sway: number; color: string; wait: number};
const leaf = ['#F3CC72', '#FFF1C2', '#D99A2B', '#F8DC96', '#C8162E', '#FFFFFF'];
/** Gold leaf over the page for a few seconds, then nothing: the canvas goes away when the last piece has landed. */
export function GoldLeaf({run}: {run: number}) {
  const canvas = useRef<HTMLCanvasElement>(null), [live, setLive] = useState(0);
  useEffect(() => {if (run && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setLive(run);}, [run]);
  useEffect(() => {
    const board = canvas.current, ink = board?.getContext('2d');
    if (!live || !board || !ink) return;
    const width = window.innerWidth, height = window.innerHeight, ratio = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(3.4e6 / (width * height)))), lasts = 7200, between = (a: number, b: number) => a + Math.random() * (b - a);
    board.width = width * ratio; board.height = height * ratio; ink.scale(ratio, ratio);
    const pieces: Piece[] = Array.from({length: Math.round(Math.min(170, 70 + width / 11))}, (_, i) => {
      const burst = i % 5 < 2, left = i % 2 === 0, base = {w: between(6, 11), h: between(9, 17), turn: between(0, 6), spin: between(-.05, .05), flip: between(0, 6), flipping: between(.05, .13), sway: between(0, 6), color: leaf[i % leaf.length]};
      return burst ? {...base, x: left ? -10 : width + 10, y: height * between(.55, .8), vx: (left ? 1 : -1) * between(4, 11) * Math.min(1, width / 900 + .35), vy: -between(8, 15), wait: between(250, 700)}
        : {...base, x: between(0, width), y: between(-height * .5, -20), vx: between(-.5, .5), vy: between(1.4, 3), wait: between(300, 1600)};
    });
    let frame = 0, last = 0, began = 0;
    const draw = (time: number) => {
      began ||= time; const past = time - began, step = Math.min((time - (last || time)) / 16.7, 3); last = time;
      ink.clearRect(0, 0, width, height); ink.globalAlpha = Math.min(1, Math.max(0, (lasts - past) / 1100));
      for (const p of pieces) {
        if (past < p.wait) continue;
        p.vy = Math.min(p.vy + .16 * step, 2.6 + p.h * .06); p.vx *= .985 ** step; p.sway += .035 * step;
        p.x += (p.vx + Math.sin(p.sway) * .9) * step; p.y += p.vy * step; p.turn += p.spin * step; p.flip += p.flipping * step;
        ink.save(); ink.translate(p.x, p.y); ink.rotate(p.turn); ink.scale(1, Math.cos(p.flip)); ink.fillStyle = p.color; ink.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ink.restore();
      }
      if (past < lasts) frame = requestAnimationFrame(draw); else setLive(0);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [live]);
  return live ? <canvas ref={canvas} className="anniv-leaf" aria-hidden="true"/> : null;
}

/** Midnight for someone in the middle of something: the page turns gold around them and says why, without stopping them. */
export function AnniversaryNote({onClose}: {onClose: () => void}) {
  useEffect(() => {const timer = setTimeout(onClose, 9000); return () => clearTimeout(timer);}, [onClose]);
  const {words} = useAnniversary();
  return <div className="anniv-note" role="status"><AnniversaryMark/><p><b lang="bn">{words.bengali}</b><span>{words.welcomeHeading.replace(/\*/g, '').replace(/\n/g, ' ')}</span></p><button type="button" aria-label="Close" onClick={onClose}><X size={17}/></button></div>;
}

const span = (ms: number) => {const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;};
/** Tells a signed-in admin that this is their private preview, and counts a rehearsal of the clock down. */
export function PreviewBar() {
  const {preview, plan, clock} = useAnniversary(), [now, setNow] = useState(0);
  useEffect(() => {setNow(clock()); const timer = setInterval(() => setNow(clock()), 250); return () => clearInterval(timer);}, [clock]);
  if (!preview) return null;
  const {stage, next} = anniversaryState(plan, now), again = '/admin/anniversary/preview?show=rehearsal';
  return <div className="anniv-preview" role="note">
    {preview.kind === 'look' ? <><Eye size={16} aria-hidden="true"/><span><b>Preview.</b><span className="wide"> Only you can see this.</span></span></>
      : <><Timer size={16} aria-hidden="true"/><span><b>Rehearsal.</b> {!now ? '' : stage === 'before' ? <>Starts in <time>{span(next! - now)}</time></> : stage === 'live' ? <>On. Ends in <time>{span(next! - now)}</time></> : <>Over.<span className="wide"> The usual website is back.</span></>}</span>{now > 0 && stage === 'after' && <a href={again}>Again</a>}</>}
    <a href="/admin/anniversary/preview?show=off">Exit</a>
  </div>;
}
