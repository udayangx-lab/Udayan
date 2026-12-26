import {useEffect, type RefObject} from 'react';

/** Marks a decoration with `data-seen`, so the styles can rest its movement while it is out of view. */
export function useSight(target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = target.current;
    if (!element) return;
    const watch = new IntersectionObserver(([entry]) => {element.dataset.seen = String(entry.isIntersecting);}, {rootMargin: '80px'});
    watch.observe(element);
    return () => watch.disconnect();
  }, [target]);
}
