import {useEffect, useSyncExternalStore} from 'react';

// Tickets, trailers, photos and popups open in a window of their own, above everything else in the app. The
// anniversary's curtain would close unseen behind one, so it waits until none is open.
let open = 0;
const hears = new Set<() => void>(), say = () => hears.forEach(hear => hear());
const listen = (hear: () => void) => {hears.add(hear); return () => {hears.delete(hear);};}, read = () => open > 0;

/** For anything shown in a `Modal`, while it is open. */
export function useCovering(active = true) {
  useEffect(() => {if (!active) return; open += 1; say(); return () => {open -= 1; say();};}, [active]);
}
/** Whether one of them is open now. */
export const useCovered = () => useSyncExternalStore(listen, read, read);

// Android keeps every drawing on the screen on the graphics chip, up to about twelve screens' worth, and draws in jerks beyond
// that. So the stage of the page behind Udayan's closed curtain, which nobody can see, is put away until the curtain parts.
let shut = false;
const hung = () => shut;
export function setCurtained(on: boolean) {if (on !== shut) {shut = on; say();}}
export const useCurtained = () => useSyncExternalStore(listen, hung, hung);
