import {useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {cancelAnimation, Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue} from 'react-native-reanimated';
import Svg, {Path} from 'react-native-svg';
import {archPath} from '@/art/marquee';
import {Treat, treatCount} from '@/art/treats';
import {useCalm} from '@/lib/motion';
import {useScreen} from '@/lib/screen';
import {c, font} from '@/lib/theme';

// The loading mark: the arch from Udayan's logo as a window, with cinema treats rolling past like a slot reel.
// scripts/icons.mjs draws the same arch on the phone's own splash screen, so the two join without a jump.
const mark = {width: 148, height: 128, treat: 78, centre: 71}, beat = 250;

function Item({index, roll, size, step}: {index: number; roll: SharedValue<number>; size: number; step: number}) {
  // Each one tips as it arrives and as it leaves, and stands straight in the middle.
  const style = useAnimatedStyle(() => {const at = index - roll.value; return {opacity: interpolate(Math.abs(at), [0, .55, 1], [1, .9, 0], 'clamp'), transform: [{translateY: at * step}, {rotate: `${interpolate(at, [-1, 0, 1], [-38, 0, 38], 'clamp')}deg`}, {scale: interpolate(Math.abs(at), [0, 1], [1, .72], 'clamp')}]};});
  return <Animated.View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center'}, style]}><Treat index={index} size={size}/></Animated.View>;
}
function Window({width, fill, line, onRound, rolling = true}: {width: number; fill: string; line?: string; onRound?: () => void; rolling?: boolean}) {
  const roll = useSharedValue(0), calm = useCalm(), k = width / mark.width, height = mark.height * k, size = mark.treat * k;
  useEffect(() => {
    if (!rolling) return;
    if (calm) {onRound?.(); return;}
    // One roll per treat with a short rest on each. The eighth place repeats the first, so going back to the start can't be seen.
    const round = (done?: boolean) => {'worklet'; if (done && onRound) runOnJS(onRound)();};
    roll.value = withRepeat(withSequence(...Array.from({length: treatCount}, (_, i) => withDelay(i ? 60 : 130, withTiming(i + 1, {duration: beat, easing: Easing.bezier(.3, 0, .15, 1)}, i === treatCount - 1 ? round : undefined))), withTiming(0, {duration: 0})), -1);
    return () => cancelAnimation(roll);
  }, [calm, onRound, roll, rolling]);
  return <View style={{width, height}}><Svg width={width} height={height + 4 * k} viewBox={`0 -4 ${mark.width} ${mark.height + 4}`} style={{marginTop: -4 * k}}><Path d={archPath(mark.width, mark.height, 22, line ? 2.5 : 0)} fill={fill} stroke={line} strokeWidth={line ? 4 : 0}/></Svg>
    <View style={{position: 'absolute', left: 14 * k, right: 14 * k, top: 7 * k, bottom: 5 * k, overflow: 'hidden', borderRadius: 18 * k, opacity: rolling ? 1 : 0}}><View style={{position: 'absolute', left: 0, right: 0, top: (mark.centre - 7) * k - size / 2, height: size}}>{Array.from({length: treatCount + 1}, (_, i) => <Item key={i} index={i} roll={roll} size={size} step={mark.height * k}/>)}</View></View></View>;
}

/** For waiting inside the app: the same window, small. */
export const RollLoader = ({width = 72}: {width?: number}) => <View accessibilityRole="progressbar" accessibilityLabel="Loading" style={{alignSelf: 'center'}}><Window width={width} fill={c.blush} line={width > 50 ? c.red : undefined}/></View>;

/** The app opening: every treat rolls by once, and keeps rolling if the listings are still on their way; then gold opens out into the app. */
export function Opening({ready, rolling, onDone}: {ready: boolean; /** Only the arch until then, as on the splash screen: on the anniversary it turns to gold instead. */ rolling: boolean; onDone: () => void}) {
  const {width, height} = useScreen(), calm = useCalm(), [seen, setSeen] = useState(false), leaving = useRef(false), round = useRef(() => setSeen(true)).current;
  const word = useSharedValue(0), grow = useSharedValue(0), leave = useSharedValue(1), full = Math.hypot(width, height) * 2.1;
  useEffect(() => {if (rolling) word.value = withDelay(120, withTiming(1, {duration: 480, easing: Easing.out(Easing.cubic)}));}, [rolling, word]);
  useEffect(() => {
    if (!seen || !ready || leaving.current) return;
    leaving.current = true;
    const end = (done?: boolean) => {'worklet'; if (done) runOnJS(onDone)();};
    if (calm) {leave.value = withDelay(500, withTiming(0, {duration: 220}, end)); return;}
    grow.value = withTiming(1, {duration: 520, easing: Easing.in(Easing.cubic)});
    leave.value = withDelay(500, withTiming(0, {duration: 280, easing: Easing.out(Easing.quad)}, end));
  }, [calm, grow, leave, onDone, ready, seen]);
  const screen = useAnimatedStyle(() => ({opacity: leave.value})), name = useAnimatedStyle(() => ({opacity: word.value, transform: [{translateY: 10 * (1 - word.value)}]}));
  // Drawn large and shown small, so its edge stays sharp when it fills the screen.
  const gold = useAnimatedStyle(() => ({opacity: grow.value > 0 ? 1 : 0, transform: [{scale: Math.max(.0001, grow.value)}]}));
  return <Animated.View accessible accessibilityLabel="Udayan Cinema is opening" style={[StyleSheet.absoluteFill, {zIndex: 50, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}, screen]}>
    <View style={{width: mark.width, height: mark.height}}><Window width={mark.width} fill="#fff" rolling={rolling} onRound={round}/>
      <Animated.Text maxFontSizeMultiplier={1} style={[{position: 'absolute', top: mark.height + 24, left: -90, right: -90, textAlign: 'center', fontFamily: font.heavy, fontSize: 28, lineHeight: 36, letterSpacing: -.9, color: '#fff'}, name]}>Udayan Cinema</Animated.Text>
      <Animated.View style={[{position: 'absolute', left: mark.width / 2 - full / 2, top: mark.centre - full / 2, width: full, height: full, borderRadius: full / 2, backgroundColor: c.sun}, gold]}/></View>
  </Animated.View>;
}
/** The loader in the exact middle of the screen, whatever else is on it. */
export const ScreenLoader = () => <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center', pointerEvents: 'none'}]}><RollLoader width={88}/></View>;
