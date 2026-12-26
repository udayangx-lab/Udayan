'use client';

import {useEffect, useRef, type ReactNode} from 'react';

/** The heading whose gold words catch the light: it travels across them and back in small steps, and rests out of view. */
export default function FoilWords({children}: {children: ReactNode}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = heading.current, words = element ? Array.from(element.querySelectorAll('em')) : [];
    if (!element || !words.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    // Six seconds each way, easing at both ends.
    const move = () => {const at = (1 - Math.cos(performance.now() / 6000 * Math.PI)) / 2; for (const word of words) word.style.backgroundPosition = `${(at * 100).toFixed(1)}% 0`;};
    const watch = new IntersectionObserver(([entry]) => {clearInterval(timer); timer = entry.isIntersecting ? setInterval(move, 100) : undefined;});
    watch.observe(element);
    return () => {watch.disconnect(); clearInterval(timer);};
  }, []);
  return <h1 ref={heading}>{children}</h1>;
}
