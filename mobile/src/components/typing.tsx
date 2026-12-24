import {useEffect, useMemo, useRef, useState} from 'react';
import {View} from 'react-native';
import Animated, {cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming} from 'react-native-reanimated';
import {useCalm} from '@/lib/motion';
import {c} from '@/lib/theme';
import {T} from './ui';

const tail = [.72, .46, .24, .08], perWord = 42, longest = 2400;
/**
 * A reply that writes itself: whole words arrive one after another, each fading in. Words, not letters, because Bengali
 * and Hindi letters change shape while a word is being spelled out. Touching the bubble shows the rest (`skip`).
 */
export function Typed({text, skip, onDone}: {text: string; skip?: boolean; onDone: () => void}) {
  const calm = useCalm(), words = useMemo(() => text.match(/\s*\S+/g) || [], [text]), end = words.length + tail.length, [shown, setShown] = useState(0), done = useRef(onDone);
  useEffect(() => {done.current = onDone;});
  const instant = calm || skip;
  useEffect(() => {
    if (instant) {done.current(); return;}
    const began = Date.now(), speed = Math.min(perWord, longest / words.length);
    const timer = setInterval(() => {const next = Math.min(end, Math.floor((Date.now() - began) / speed)); setShown(next); if (next >= end) {clearInterval(timer); done.current();}}, 32);
    return () => clearInterval(timer);
  }, [end, instant, words.length]);
  const solid = instant ? words.length : Math.max(0, shown - tail.length);
  return <T accessible accessibilityLabel={text} accessibilityLiveRegion="polite">{words.slice(0, solid).join('')}{words.slice(solid, instant ? solid : shown).map((word, i, all) => <T key={solid + i} color={`rgba(18,17,23,${tail[tail.length - all.length + i] ?? 1})`}>{word}</T>)}</T>;
}
function Dot({index}: {index: number}) {
  const up = useSharedValue(0), calm = useCalm();
  useEffect(() => {if (!calm) up.value = withDelay(index * 130, withRepeat(withSequence(withTiming(1, {duration: 280, easing: Easing.out(Easing.quad)}), withTiming(0, {duration: 280, easing: Easing.in(Easing.quad)}), withTiming(0, {duration: 260})), -1)); return () => cancelAnimation(up);}, [calm, index, up]);
  const style = useAnimatedStyle(() => ({opacity: .4 + .6 * up.value, transform: [{translateY: -5 * up.value}]}));
  return <Animated.View style={[{width: 8, height: 8, borderRadius: 4, backgroundColor: c.red}, style]}/>;
}
/** Shown while an answer is on its way. */
export const Thinking = () => <Animated.View entering={FadeIn.duration(200)} accessible accessibilityLabel="Udayan is typing" style={{alignSelf: 'flex-start', height: 46, paddingHorizontal: 18, borderRadius: 22, borderBottomLeftRadius: 6, backgroundColor: c.soft, flexDirection: 'row', alignItems: 'center'}}><View style={{flexDirection: 'row', gap: 6}}>{[0, 1, 2].map(index => <Dot key={index} index={index}/>)}</View></Animated.View>;
