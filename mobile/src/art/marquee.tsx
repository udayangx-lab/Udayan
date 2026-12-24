import {useEffect, useId, type ReactNode} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming} from 'react-native-reanimated';
import Svg, {Circle, ClipPath, Defs, G, Path, RadialGradient, Stop} from 'react-native-svg';
import {useCalm} from '@/lib/motion';

// The curved top of Udayan's logo and building: a shallow arch with soft shoulders. It frames films across the app.
export const archRise = .11;
export function archPath(w: number, h: number, corner = 22, inset = 0) {
  const x = inset, y = inset, r = w - inset, b = h - inset, rise = w * archRise + 10;
  return `M${x} ${y + rise + 6} Q${x} ${y + rise - 4} ${x + 10} ${y + rise - 9} Q${w / 2} ${y - rise * .72} ${r - 10} ${y + rise - 9} Q${r} ${y + rise - 4} ${r} ${y + rise + 6} V${b - corner} Q${r} ${b} ${r - corner} ${b} H${x + corner} Q${x} ${b} ${x} ${b - corner} Z`;
}
/** Covers everything outside the arch with the colour behind it, which keeps photos crisp and fast on every phone. */
export function ArchMask({width, height, color, stroke, corner = 22}: {width: number; height: number; color: string; stroke?: string; corner?: number}) {
  return <Svg width={width + 4} height={height + 4} viewBox={`-2 -2 ${width + 4} ${height + 4}`} style={{position: 'absolute', left: -2, top: -2, pointerEvents: 'none'}}>
    <Path fillRule="evenodd" fill={color} d={`M-3 -3 H${width + 3} V${height + 3} H-3 Z ${archPath(width, height, corner)}`}/>
    {stroke && <Path d={archPath(width, height, corner, .75)} fill="none" stroke={stroke} strokeWidth={1.5}/>}
  </Svg>;
}

export function Bulbs({points, delay, size = 1}: {points: [number, number][]; delay: number; size?: number}) {
  const on = useSharedValue(1), calm = useCalm();
  useEffect(() => {
    if (!calm) on.value = withDelay(delay, withRepeat(withSequence(withTiming(.25, {duration: 420}), withTiming(1, {duration: 420})), -1));
    return () => cancelAnimation(on);
  }, [calm, delay, on]);
  const style = useAnimatedStyle(() => ({opacity: on.value}));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Svg width="100%" height="100%">{points.map(([x, y]) => <G key={`${x}-${y}`}><Circle cx={x} cy={y} r={7 * size} fill="#FFC81E" opacity={.28}/><Circle cx={x} cy={y} r={3.4 * size} fill="#FFF3C4"/></G>)}</Svg></Animated.View>;
}

const wedge = (index: number, count: number, x: number, y: number, r: number) => {const a = index * Math.PI * 2 / count, b = a + Math.PI / count; return `M${x} ${y} L${x + r * Math.cos(a)} ${y + r * Math.sin(a)} L${x + r * Math.cos(b)} ${y + r * Math.sin(b)} Z`;};
/** Sun rays that glow in turn, as if the light were moving round. `clip` keeps them inside a shape. */
export function Rays({width, height, x, y, count = 14, color = '#FFF7D6', strength = .42, clip}: {width: number; height: number; x: number; y: number; count?: number; color?: string; strength?: number; clip?: string}) {
  const id = useId().replace(/\W/g, ''), turn = useSharedValue(0), calm = useCalm(), reach = Math.hypot(width, height);
  useEffect(() => {if (!calm) turn.value = withRepeat(withTiming(1, {duration: 3400, easing: Easing.inOut(Easing.sin)}), -1, true); return () => cancelAnimation(turn);}, [calm, turn]);
  const even = useAnimatedStyle(() => ({opacity: strength * (.45 + .55 * turn.value)})), odd = useAnimatedStyle(() => ({opacity: strength * (1 - .55 * turn.value)}));
  return <>{[even, odd].map((style, set) => <Animated.View key={set} style={[StyleSheet.absoluteFill, style]}><Svg width={width} height={height}><Defs><RadialGradient id={`r${id}${set}`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={reach * .8}><Stop offset="0" stopColor={color}/><Stop offset="1" stopColor={color} stopOpacity={clip ? .7 : 0}/></RadialGradient>{clip ? <ClipPath id={`k${id}${set}`}><Path d={clip}/></ClipPath> : null}</Defs>
    <G clipPath={clip ? `url(#k${id}${set})` : undefined}>{Array.from({length: count}, (_, i) => i).filter(i => i % 2 === set).map(i => <Path key={i} fill={`url(#r${id}${set})`} d={wedge(i, count, x, y, reach)}/>)}</G></Svg></Animated.View>)}</>;
}

const tones = {gold: ['#FFF1B0', '#FFC81E', '#F58A12'], cream: ['#FFFFFF', '#FFF6DC', '#FFE2A0']} as const;
/** A lit arch window: golden sunrise rays (Udayan means "sunrise") behind whatever it frames, with chasing bulbs around it. Any background can sit behind it. */
export function Marquee({width, height, tone = 'gold', children}: {width: number; height: number; tone?: keyof typeof tones; children: ReactNode}) {
  const id = useId().replace(/\W/g, ''), frame = 15, rise = width * archRise + 10, colors = tones[tone];
  // One path round the frame, up the left side, over the arch and down the right, so neighbours always alternate.
  const sides: number[] = []; for (let y = rise + 30; y < height - 14; y += 25) sides.push(y);
  const points: [number, number][] = [...[...sides].reverse().map((y): [number, number] => [frame / 2, y]), ...Array.from({length: 15}, (_, i): [number, number] => {const t = i / 14; return [10 + (width - 20) * t, rise + 4 - 4 * (rise * .86) * t * (1 - t)];}), ...sides.map((y): [number, number] => [width - frame / 2, y])];
  const inner = archPath(width, height, 16, frame);
  return <View style={{width, height}}>
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}><Defs><RadialGradient id={`g${id}`} cx="50%" cy="82%" r="85%"><Stop offset="0" stopColor={colors[0]}/><Stop offset="0.4" stopColor={colors[1]}/><Stop offset="1" stopColor={colors[2]}/></RadialGradient></Defs>
      <Path d={archPath(width, height)} fill="#3A0910"/><Path d={inner} fill={`url(#g${id})`}/></Svg>
    <Rays width={width} height={height} x={width / 2} y={height * .82} clip={inner} color={tone === 'cream' ? '#FFD45A' : '#FFF7D6'}/>
    <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 24}]}>{children}</View>
    <Svg width={width} height={height} style={[StyleSheet.absoluteFill, {pointerEvents: 'none'}]}><Path fillRule="evenodd" fill="#3A0910" d={`${archPath(width, height)} ${inner}`}/></Svg>
    <Bulbs points={points.filter((_, i) => i % 2 === 0)} delay={0}/><Bulbs points={points.filter((_, i) => i % 2 === 1)} delay={420}/>
  </View>;
}
