// Several parts of the site lock page scrolling, sometimes at the same moment: the mobile menu, the page loader,
// the showtimes dialog and the brochure viewer. Each takes a lock and gets back a function that releases it; the page
// scrolls again only when the last lock is released.
//
// Saving and restoring body.style.overflow in each component instead breaks when two locks overlap and end in the
// other order. Tapping a link in the mobile menu did exactly that: the loader saved the menu's "hidden" as the value to
// restore, the menu closed, then the loader put "hidden" back, and the page stayed frozen until a reload.
let holders = 0;
let saved = '';

export function lockScroll(): () => void {
  if (holders++ === 0) {
    saved = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--holders === 0) document.body.style.overflow = saved;
  };
}
