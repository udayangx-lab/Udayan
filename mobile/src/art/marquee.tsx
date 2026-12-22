import {useEffect, useId, type ReactNode} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming} from 'react-native-reanimated';
import Svg, {Circle, ClipPath, Defs, G, Path, RadialGradient, Stop} from 'react-native-svg';
import {useSpin} from './projector';

// The curved top of Udayan's logo and building: a shallow arch with soft shoulders. It frames films across the app.
export const archRise = .11;
export function archPath(w: number, h: number, corner = 22, inset = 0) {
  const x = inset, y = inset, r = w - inset, b = h - inset, rise = w * archRise + 10;
  return `M${x} ${y + rise + 6} Q${x} ${y + rise - 4} ${x + 10} ${y + rise - 9} Q${w / 2} ${y - rise * .72} ${r - 10} ${y + rise - 9} Q${r} ${y + rise - 4} ${r} ${y + rise + 6} V${b - corner} Q${r} ${b} ${r - corner} ${b} H${x + corner} Q${x} ${b} ${x} ${b - corner} Z`;
}
/** Covers everything outside the arch with the colour behind it, which keeps photos crisp and fast on every phone. */
export function ArchMask({width, height, color, stroke, corner = 22}: {width: number; height: number; color: string; stroke?: string; corner?: number}) {
  return <Svg width={width + 2} height={height + 2} viewBox={`-1 -1 ${width + 2} ${height + 2}`} style={{position: 'absolute', left: -1, top: -1, pointerEvents: 'none'}}>
    <Path fillRule="evenodd" fill={color} d={`M-2 -2 H${width + 2} V${height + 2} H-2 Z ${archPath(width, height, corner)}`}/>
    {stroke && <Path d={archPath(width, height, corner, .75)} fill="none" stroke={stroke} strokeWidth={1.5}/>}
  </Svg>;
}

function Bulbs({points, delay}: {points: [number, number][]; delay: number}) {
  const on = useSharedValue(1), calm = useReducedMotion();
  useEffect(() => {
    if (!calm) on.value = withDelay(delay, withRepeat(withSequence(withTiming(.25, {duration: 420}), withTiming(1, {duration: 420})), -1));
    return () => cancelAnimation(on);
  }, [calm, delay, on]);
  const style = useAnimatedStyle(() => ({opacity: on.value}));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Svg width="100%" height="100%">{points.map(([x, y]) => <G key={`${x}-${y}`}><Circle cx={x} cy={y} r={7} fill="#FFC81E" opacity={.28}/><Circle cx={x} cy={y} r={3.4} fill="#FFF3C4"/></G>)}</Svg></Animated.View>;
}

/** A lit arch window: golden sunrise rays (Udayan means "sunrise") behind whatever it frames, with chasing bulbs around it. */
export function Marquee({width, height, children, still}: {width: number; height: number; children: ReactNode; /** No turning rays, so nothing needs hiding outside the arch and any background can sit behind it. */ still?: boolean}) {
  const id = useId().replace(/\W/g, ''), rays = useSpin(70), frame = 15, rise = width * archRise + 10;
  const points: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {const t = i / 14, x = 10 + (width - 20) * t; points.push([x, rise + 4 - 4 * (rise * .86) * t * (1 - t)]);}
  for (let y = rise + 30; y < height - 14; y += 25) points.push([frame / 2, y], [width - frame / 2, y]);
  const size = Math.hypot(width, height) * 1.25;
  return <View style={{width, height}}>
    <View style={[StyleSheet.absoluteFill, {overflow: 'hidden', borderRadius: 24}]}>
      <Svg width={width} height={height}><Defs><RadialGradient id={`g${id}`} cx="50%" cy="82%" r="85%"><Stop offset="0" stopColor="#FFF1B0"/><Stop offset=".4" stopColor="#FFC81E"/><Stop offset="1" stopColor="#F58A12"/></RadialGradient>
        <ClipPath id={`c${id}`}><Path d={archPath(width, height, 16, frame)}/></ClipPath></Defs>
        <Path d={archPath(width, height)} fill="#3A0910"/><Path d={archPath(width, height, 16, frame)} fill={`url(#g${id})`}/></Svg>
      {!still && <Animated.View style={[{position: 'absolute', width: size, height: size, left: (width - size) / 2, top: height * .82 - size / 2, opacity: .28}, rays]}>
        <Svg width={size} height={size} viewBox="-100 -100 200 200">{Array.from({length: 14}, (_, i) => {const a = i * Math.PI / 7, b = a + Math.PI / 14; return <Path key={i} fill="#FFF7D6" d={`M0 0 L${100 * Math.cos(a)} ${100 * Math.sin(a)} L${100 * Math.cos(b)} ${100 * Math.sin(b)} Z`}/>;})}</Svg></Animated.View>}
      <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center'}]}>{children}</View>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}><Path fillRule="evenodd" fill="#3A0910" d={`${archPath(width, height)} ${archPath(width, height, 16, frame)}`}/>
        {!still && <Path fillRule="evenodd" fill="#1A0508" d={`M-2 -2 H${width + 2} V${height + 2} H-2 Z ${archPath(width, height)}`}/>}</Svg>
    </View>
    <Bulbs points={points.filter((_, i) => i % 2 === 0)} delay={0}/><Bulbs points={points.filter((_, i) => i % 2 === 1)} delay={420}/>
  </View>;
}
