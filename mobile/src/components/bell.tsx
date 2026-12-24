import {Bell, BellRing} from 'lucide-react-native';
import {useEffect, useRef} from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import Animated, {cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue} from 'react-native-reanimated';
import {useCalm} from '@/lib/motion';
import {c} from '@/lib/theme';
import {Press} from './ui';

const size = 40, sparks = Array.from({length: 8}, (_, i) => i);
/** A gold or red speck thrown off by the bell. */
function Speck({index, burst}: {index: number; burst: SharedValue<number>}) {
  const angle = index * Math.PI / 4 + .3, far = index % 2 ? 34 : 27, big = index % 2 ? 5 : 7;
  const style = useAnimatedStyle(() => ({opacity: interpolate(burst.value, [0, .08, .6, 1], [0, 1, 1, 0]), transform: [{translateX: Math.cos(angle) * far * burst.value}, {translateY: Math.sin(angle) * far * burst.value}, {scale: interpolate(burst.value, [0, .3, 1], [.3, 1, .4])}]}));
  return <Animated.View style={[{position: 'absolute', width: big, height: big, borderRadius: big, backgroundColor: index % 2 ? c.redBright : c.sun}, style]}/>;
}
/** A ring of sound spreading from the bell. */
function Wave({wave}: {wave: SharedValue<number>}) {
  const style = useAnimatedStyle(() => ({opacity: interpolate(wave.value, [0, .1, 1], [0, .85, 0]), transform: [{scale: 1 + wave.value * .95}]}));
  return <Animated.View style={[{position: 'absolute', width: size, height: size, borderRadius: size, borderWidth: 2.5, borderColor: c.sun}, style]}/>;
}
/** The reminder bell. Setting it floods it red, swings it like a real bell and rings out in gold; taking it off lets it droop. */
export function ReminderBell({on, onPress, label, style}: {on: boolean; onPress: () => void; label: string; style?: StyleProp<ViewStyle>}) {
  const calm = useCalm(), before = useRef(on), fill = useSharedValue(on ? 1 : 0), swing = useSharedValue(0), pop = useSharedValue(1), burst = useSharedValue(0), first = useSharedValue(0), second = useSharedValue(0);
  useEffect(() => {
    if (before.current === on) return;
    before.current = on;
    fill.value = withTiming(on ? 1 : 0, {duration: calm ? 0 : on ? 260 : 200, easing: Easing.out(Easing.cubic)});
    if (calm) return;
    if (on) {
      const to = (angle: number, duration: number) => withTiming(angle, {duration, easing: Easing.inOut(Easing.sin)});
      swing.value = withDelay(90, withSequence(to(-28, 85), to(25, 130), to(-20, 125), to(15, 120), to(-10, 115), to(6, 110), to(0, 110)));
      pop.value = withSequence(withTiming(1.26, {duration: 150, easing: Easing.out(Easing.quad)}), withSpring(1, {mass: 1, damping: 9, stiffness: 190}));
      burst.value = 0; burst.value = withDelay(110, withTiming(1, {duration: 640, easing: Easing.out(Easing.cubic)}, () => {burst.value = 0;}));
      for (const [wave, wait] of [[first, 90], [second, 300]] as const) {wave.value = 0; wave.value = withDelay(wait, withTiming(1, {duration: 720, easing: Easing.out(Easing.quad)}, () => {wave.value = 0;}));}
    } else {
      swing.value = withSequence(withTiming(16, {duration: 110}), withTiming(-8, {duration: 130}), withTiming(0, {duration: 130}));
      pop.value = withSequence(withTiming(.84, {duration: 110}), withSpring(1, {mass: 1, damping: 13, stiffness: 220}));
    }
  }, [burst, calm, fill, first, on, pop, second, swing]);
  useEffect(() => () => {for (const value of [fill, swing, pop, burst, first, second]) cancelAnimation(value);}, [burst, fill, first, pop, second, swing]);
  const body = useAnimatedStyle(() => ({transform: [{scale: pop.value}]})), flood = useAnimatedStyle(() => ({opacity: Math.min(1, fill.value * 3), transform: [{scale: .2 + fill.value * .8}]})), bell = useAnimatedStyle(() => ({transform: [{rotate: `${swing.value}deg`}]}));
  // Both bells are always there and trade places with the red, so the button is never empty for a moment.
  const quiet = useAnimatedStyle(() => ({opacity: 1 - Math.min(1, fill.value * 2)})), ringing = useAnimatedStyle(() => ({opacity: Math.min(1, fill.value * 2)}));
  return <Press onPress={onPress} accessibilityLabel={label} accessibilityState={{selected: on}} scale={.88} hitSlop={8} style={[{width: size, height: size, alignItems: 'center', justifyContent: 'center'}, style]}>
    <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center', pointerEvents: 'none'}]}><Wave wave={first}/><Wave wave={second}/>{sparks.map(i => <Speck key={i} index={i} burst={burst}/>)}</View>
    <Animated.View style={[{width: size, height: size, borderRadius: size, overflow: 'hidden', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center'}, body]}><Animated.View style={[StyleSheet.absoluteFill, {borderRadius: size, backgroundColor: c.red}, flood]}/>
      <Animated.View style={[{transformOrigin: 'center top'}, bell]}><Animated.View style={quiet}><Bell size={18} color={c.ink} strokeWidth={2.3}/></Animated.View><Animated.View style={[StyleSheet.absoluteFill, ringing]}><BellRing size={18} color="#fff" strokeWidth={2.3}/></Animated.View></Animated.View></Animated.View></Press>;
}
