import {useEffect, useRef, type RefObject} from 'react';

/** How far the curtain has to be pulled before letting go opens it the rest of the way. */
const enough = .22;
/**
 * Udayan's closed curtain parts with a scroll or a swipe, up or down: it follows the hand, falls shut again after a small
 * nudge, and opens by itself once it has been pulled far enough. The position is `--pull` (0 to 1) on the loader, and
 * `data-pull` is there while a hand is on it; app/anniversary.css does the rest.
 */
export function useCurtainPull(active: boolean, loader: RefObject<HTMLElement | null>, stir: () => void, open: () => void) {
  const latest = useRef({stir, open});
  useEffect(() => {latest.current = {stir, open};});
  useEffect(() => {
    const root = loader.current;
    if (!active || !root) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, began = performance.now();
    let target = 0, shown = 0, way = 0, frame = 0, last = 0, done = false, resting: ReturnType<typeof setTimeout>;

    const finish = () => {
      if (done) return;
      done = true; cancelAnimationFrame(frame); clearTimeout(resting);
      latest.current.open();
    };
    const paint = (time: number) => {
      const step = Math.min(time - (last || time - 16), 40); last = time;
      shown += (target - shown) * (1 - Math.exp(-step / 55));
      if (Math.abs(target - shown) < .001) shown = target;
      root.style.setProperty('--pull', shown.toFixed(4));
      if (shown === target) {frame = 0; last = 0; if (!shown) {root.removeAttribute('data-pull'); way = 0;}} else frame = requestAnimationFrame(paint);
    };
    const pull = (to: number) => {
      if (done) return;
      target = Math.min(.92, Math.max(0, to));
      if (calm) {if (target >= enough) finish(); return;}
      if (target && !root.hasAttribute('data-pull')) {root.setAttribute('data-pull', ''); latest.current.stir();}
      if (!frame && target !== shown) frame = requestAnimationFrame(paint);
    };
    /** On a very small screen the welcome itself is longer than the window, and is read to its end first. */
    const more = (down: boolean) => {
      const stage = root.querySelector('.anniv-stage');
      return Boolean(stage && (down ? stage.scrollTop + stage.clientHeight < stage.scrollHeight - 2 : stage.scrollTop > 2));
    };

    // A trackpad keeps sending movement after the fingers have left it. What is left over from before the welcome could be
    // read, or from reading to its end, is not a new scroll.
    let heard = 0, stale = true;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      const now = performance.now(), pause = now - heard; heard = now;
      if (!done && more(event.deltaY > 0)) {stale = true; return;}
      if (event.cancelable) event.preventDefault();
      if (done || now - began < 900) return;
      if (stale && pause < 140) return;
      stale = false;
      const moved = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 400 : 1);
      if (!way) way = Math.sign(moved);
      pull(target + way * moved / 420);
      clearTimeout(resting);
      if (target >= .5) finish(); else if (target >= enough) resting = setTimeout(finish, 60); else resting = setTimeout(() => pull(0), 190);
    };

    let touch: {id: number; x: number; y: number; at: number; time: number; speed: number; state: 'new' | 'pull' | 'leave'} | null = null;
    const down = (event: TouchEvent) => {
      if (done) return;
      if (event.touches.length > 1) {if (touch?.state === 'pull') pull(0); touch = null; return;}
      const {identifier, clientX, clientY} = event.touches[0];
      touch = {id: identifier, x: clientX, y: clientY, at: clientY, time: event.timeStamp, speed: 0, state: 'new'};
    };
    const move = (event: TouchEvent) => {
      const finger = touch && Array.from(event.changedTouches).find(item => item.identifier === touch!.id);
      if (done) {if (event.cancelable) event.preventDefault(); return;}
      if (!touch || !finger || touch.state === 'leave') return;
      const by = touch.y - finger.clientY;
      if (touch.state === 'new') {
        if (more(by > 0)) {touch.state = 'leave'; return;}
        // Held from the first movement, so the browser neither scrolls the page nor pulls it down to refresh.
        if (event.cancelable) event.preventDefault();
        if (Math.hypot(by, touch.x - finger.clientX) < 8) return;
        touch.state = 'pull'; touch.y = finger.clientY; way = Math.sign(by) || 1;
      }
      if (event.cancelable) event.preventDefault();
      const passed = Math.max(1, event.timeStamp - touch.time);
      touch.speed = touch.speed * .6 + way * (touch.at - finger.clientY) / passed * .4; touch.at = finger.clientY; touch.time = event.timeStamp;
      pull(way * (touch.y - finger.clientY) / (window.innerHeight * .62));
    };
    const up = (event: TouchEvent) => {
      if (!touch || !Array.from(event.changedTouches).some(item => item.identifier === touch!.id)) return;
      const {state, speed} = touch; touch = null;
      if (state !== 'pull' || done) return;
      if (event.type === 'touchend' && (target >= enough ? speed > -.25 : target > .03 && speed > .45)) finish(); else pull(0);
    };
    const key = (event: KeyboardEvent) => {
      if (!['ArrowDown', 'PageDown', ' '].includes(event.key) || event.target instanceof HTMLButtonElement || event.repeat) return;
      if (more(true)) return;
      event.preventDefault(); finish();
    };

    const held = {passive: false} as const;
    window.addEventListener('wheel', wheel, held); window.addEventListener('touchstart', down, {passive: true}); window.addEventListener('touchmove', move, held);
    window.addEventListener('touchend', up); window.addEventListener('touchcancel', up); document.addEventListener('keydown', key);
    return () => {
      clearTimeout(resting); cancelAnimationFrame(frame);
      window.removeEventListener('touchstart', down); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', up); window.removeEventListener('touchcancel', up); document.removeEventListener('keydown', key);
      window.removeEventListener('wheel', wheel);
      if (!done) {root.removeAttribute('data-pull'); root.style.removeProperty('--pull'); return;}
      // The rest of the same scroll must not carry the page behind the curtain away.
      let quiet: ReturnType<typeof setTimeout>;
      const stop = () => {window.removeEventListener('wheel', swallow); clearTimeout(quiet); clearTimeout(longest);};
      const swallow = (event: WheelEvent) => {if (event.cancelable) event.preventDefault(); clearTimeout(quiet); quiet = setTimeout(stop, 130);};
      const longest = setTimeout(stop, 1800);
      quiet = setTimeout(stop, 130);
      window.addEventListener('wheel', swallow, held);
    };
  }, [active, loader]);
}
