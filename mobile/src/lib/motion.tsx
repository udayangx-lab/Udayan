import {useIsFocused} from 'expo-router/react-navigation';
import {useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode} from 'react';
import {Platform, type ScrollViewInstance} from 'react-native';
import Animated, {cancelAnimation, Easing, ReducedMotionConfig, ReduceMotion, scrollTo, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming, type AnimatedRef} from 'react-native-reanimated';

// Android switches every app's animations off when its animation scale is 0. Battery savers, "cleaner" tools and developer
// options do that without the owner meaning to, so here Udayan keeps moving, and You → Animations is the way to still it.
// iPhones only do it when someone asks for less motion, so there (and in browsers) the phone's own setting is followed.
const android = Platform.OS === 'android', hears = new Set<() => void>();
let picked: boolean | null = null;
export function setMotion(on: boolean | null) {if (on !== picked) {picked = on; hears.forEach(hear => hear());}}
const listen = (hear: () => void) => {hears.add(hear); return () => {hears.delete(hear);};}, read = () => picked;
/** True when nothing should move. */
export function useCalm() {
  const system = useReducedMotion(), choice = useSyncExternalStore(listen, read, read);
  return choice === null ? !android && system : !choice;
}
/** At the root, before anything moves: makes the animation library follow the app's answer instead of Android's switch. */
export const MotionRule = () => <ReducedMotionConfig mode={useCalm() ? ReduceMotion.Always : ReduceMotion.Never}/>;

/** Pages that turn one at a time. Android's own paging stands still with its animations off; snapping to a width does not. */
export const pagesOf = (width: number) => android ? {snapToInterval: width, disableIntervalMomentum: true, decelerationRate: 'fast' as const} : {pagingEnabled: true};

/** Scrolls smoothly by the app's own clock, for the same reason. */
export function useGlide(view: AnimatedRef<ScrollViewInstance>, across = false) {
  const at = useSharedValue(0), on = useSharedValue(false);
  useAnimatedReaction(() => at.value, now => {if (on.value) scrollTo(view as never, across ? now : 0, across ? 0 : now, false);}, [across]);
  const stop = useCallback(() => {on.value = false; cancelAnimation(at);}, [at, on]);
  const go = useCallback((from: number, to: number) => {
    if (!android) {view.current?.scrollTo(across ? {x: to, animated: true} : {y: to, animated: true}); return;}
    on.value = true;
    at.value = withSequence(withTiming(from, {duration: 0}), withTiming(to, {duration: Math.min(620, 260 + Math.abs(to - from) * .35), easing: Easing.inOut(Easing.cubic)}, done => {if (done) on.value = false;}));
  }, [across, at, on, view]);
  return {go, stop};
}

/** For anything laid over a screen: `leave` lets it play its closing animation (`exiting`) before it is really taken away. */
export function useLeave(gone: () => void, ms = 200) {
  const [shown, setShown] = useState(true), going = useRef(false);
  const leave = useCallback(() => {if (going.current) return; going.current = true; setShown(false); setTimeout(gone, ms + 20);}, [gone, ms]);
  return {shown, leave};
}

/** Screens slide in even where Android has frozen its own screen changes. Everywhere else the phone does it, and this adds nothing. */
export function PageIn({children, up}: {children: ReactNode; /** Rises from below instead of coming from the side. */ up?: boolean}) {
  const frozen = useReducedMotion() && android, calm = useCalm(), focused = useIsFocused(), at = useSharedValue(frozen && !calm ? 1 : 0), been = useRef(false);
  useEffect(() => {
    if (!frozen || calm || !focused) return;
    // In from the right the first time; back from the left when the screen above it closes.
    at.value = withSequence(withTiming(been.current ? -1 : 1, {duration: 0}), withTiming(0, {duration: been.current ? 260 : 340, easing: Easing.out(Easing.cubic)}));
    been.current = true;
  }, [at, calm, focused, frozen]);
  const style = useAnimatedStyle(() => {const far = at.value > 0 ? at.value * (up ? 150 : 110) : at.value * 36; return {opacity: 1 - Math.min(1, Math.abs(at.value)) * (at.value > 0 ? 1 : .45), transform: up && at.value > 0 ? [{translateY: far}] : [{translateX: far}]};});
  return frozen ? <Animated.View style={[{flex: 1}, style]}>{children}</Animated.View> : children;
}
