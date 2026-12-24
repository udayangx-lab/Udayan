import {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue} from 'react-native-reanimated';
import Svg, {Circle, Ellipse, G, Path, Rect} from 'react-native-svg';
import type {Scene} from '@/lib/api';
import {Marquee} from './marquee';
import {Projector} from './projector';

const Line = Animated.createAnimatedComponent(Path);
/** 0 → 1 → 0, for ever. `active` starts it, so a scene moves only while it is on screen. */
function useSway(active: boolean, ms: number, delay = 0): SharedValue<number> {
  const value = useSharedValue(0), calm = useReducedMotion();
  useEffect(() => {
    if (active && !calm) value.value = withDelay(delay, withRepeat(withTiming(1, {duration: ms, easing: Easing.inOut(Easing.sin)}), -1, true));
    return () => cancelAnimation(value);
  }, [active, calm, delay, ms, value]);
  return value;
}
function useArrive(active: boolean, delay = 0): SharedValue<number> {
  const value = useSharedValue(active ? 0 : 0), calm = useReducedMotion();
  useEffect(() => {value.value = active ? (calm ? 1 : withDelay(delay, withSpring(1, {mass: 1, damping: 13, stiffness: 120}))) : 0;}, [active, calm, delay, value]);
  return value;
}

function Mote({x, y, size, delay, active}: {x: number; y: number; size: number; delay: number; active: boolean}) {
  const t = useSway(active, 2600 + delay, delay), style = useAnimatedStyle(() => ({opacity: .25 + .75 * t.value, transform: [{translateY: -18 * t.value}, {translateX: 8 * t.value}]}));
  return <Animated.View style={[{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size, backgroundColor: '#FFFDF2'}, style]}/>;
}
function ProjectorScene({w, h, active}: {w: number; h: number; active: boolean}) {
  return <><View style={{marginLeft: w * .2, marginTop: h * .16}}><Projector size={w * .62}/></View>
    {[[.12, .3, 5, 0], [.2, .52, 4, 500], [.08, .62, 6, 900], [.27, .38, 3, 300], [.16, .74, 4, 1200], [.3, .6, 3, 700]].map(([x, y, s, d]) => <Mote key={`${x}${y}`} x={x * w} y={y * h} size={s} delay={d} active={active}/>)}</>;
}

/** A cinema ticket with notched edges; `lit` seats show the ones just chosen. */
function TicketArt({w, tone, lit}: {w: number; tone: string; lit: number}) {
  return <Svg width={w} height={w * .5} viewBox="0 0 240 120">
    <Path fill={tone} d="M12 0 H164 A9 9 0 0 0 182 0 H228 Q240 0 240 12 V108 Q240 120 228 120 H182 A9 9 0 0 0 164 120 H12 Q0 120 0 108 V12 Q0 0 12 0 Z"/>
    {Array.from({length: 7}, (_, i) => <Rect key={i} x={172} y={16 + i * 13} width={2.6} height={7} rx={1.3} fill="#fff" opacity={.65}/>)}
    {Array.from({length: 18}, (_, i) => <Rect key={i} x={18 + (i % 6) * 23} y={44 + Math.floor(i / 6) * 22} width={17} height={14} rx={4.5} fill={i >= 8 && i < 8 + lit ? '#FFC81E' : '#fff'} opacity={i >= 8 && i < 8 + lit ? 1 : .32}/>)}
    <Path d="M20 26 Q86 12 152 26" stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="none"/>
    <Rect x={194} y={26} width={26} height={7} rx={3.5} fill="#fff" opacity={.9}/><Rect x={194} y={42} width={18} height={7} rx={3.5} fill="#fff" opacity={.5}/><Circle cx={207} cy={86} r={13} fill="#fff" opacity={.9}/><Path d="M203 79 L214 86 L203 93 Z" fill={tone}/>
  </Svg>;
}
function TicketScene({w, box, active}: {w: number; box: number; active: boolean}) {
  const k = w / 353;
  const a = useArrive(active, 120), b = useArrive(active, 240), d = useArrive(active, 380), sway = useSway(active, 2200, 900), tw = w * .72;
  const one = useAnimatedStyle(() => ({opacity: a.value, transform: [{translateY: 60 * (1 - a.value) - 66 * k}, {rotate: `${-13 * a.value}deg`}]}));
  const two = useAnimatedStyle(() => ({opacity: b.value, transform: [{translateY: 60 * (1 - b.value) + 4 * k}, {translateX: 10}, {rotate: `${7 * b.value}deg`}]}));
  const three = useAnimatedStyle(() => ({opacity: d.value, transform: [{translateY: 80 * (1 - d.value) + 78 * k - 7 * sway.value}, {translateX: -8}, {rotate: `${-4 * d.value - 2 * sway.value}deg`}]}));
  return <View style={{width: box, alignItems: 'center', justifyContent: 'center', marginTop: 26 * k}}>{([[one, '#5C0714', 0], [two, '#B00C22', 0], [three, '#E3122D', 3]] as const).map(([style, tone, lit], i) => <Animated.View key={i} style={[{position: 'absolute'}, style]}><TicketArt w={tw} tone={tone} lit={lit}/></Animated.View>)}</View>;
}

function Kernel({x, delay, active, lift}: {x: number; delay: number; active: boolean; lift: number}) {
  const t = useSharedValue(0), calm = useReducedMotion();
  useEffect(() => {
    if (active && !calm) t.value = withDelay(delay, withRepeat(withSequence(withTiming(1, {duration: 620, easing: Easing.out(Easing.quad)}), withTiming(0, {duration: 560, easing: Easing.in(Easing.quad)}), withTiming(0, {duration: 500})), -1));
    return () => cancelAnimation(t);
  }, [active, calm, delay, t]);
  const style = useAnimatedStyle(() => ({transform: [{translateY: -lift * t.value}, {rotate: `${200 * t.value}deg`}]}));
  return <Animated.View style={[{position: 'absolute', left: x, top: 0}, style]}><Svg width={28} height={28} viewBox="0 0 28 28"><G fill="#FFF9E6" stroke="#F2C24B" strokeWidth={1}><Circle cx={9} cy={11} r={7}/><Circle cx={18} cy={9} r={7}/><Circle cx={14} cy={18} r={8}/></G><Circle cx={14} cy={13} r={2.6} fill="#F5A623"/></Svg></Animated.View>;
}
function ReminderScene({w, active}: {w: number; active: boolean}) {
  const swing = useSharedValue(0), calm = useReducedMotion(), box = w * .4;
  useEffect(() => {
    if (active && !calm) swing.value = withRepeat(withSequence(...[14, -13, 10, -8, 5, 0].map(angle => withTiming(angle, {duration: 150})), withDelay(1300, withTiming(0, {duration: 10}))), -1);
    return () => cancelAnimation(swing);
  }, [active, calm, swing]);
  const bell = useAnimatedStyle(() => ({transform: [{rotate: `${swing.value}deg`}]}));
  return <View style={{width: w, height: w * .86}}>
    <Animated.View style={[{position: 'absolute', left: w * .47, top: w * .1, transformOrigin: 'center 8%'}, bell]}><Svg width={w * .4} height={w * .44} viewBox="0 0 120 132">
      <Path d="M60 6 V18" stroke="#8E0A1D" strokeWidth={7} strokeLinecap="round"/><Path d="M60 14 C32 14 24 38 24 62 C24 84 14 92 10 102 H110 C106 92 96 84 96 62 C96 38 88 14 60 14 Z" fill="#E3122D"/>
      <Path d="M60 14 C74 14 96 24 96 62 C96 84 106 92 110 102 H78 C82 70 78 34 60 14 Z" fill="#B00C22"/><Path d="M40 40 C36 50 36 58 36 68" stroke="#fff" strokeOpacity={.6} strokeWidth={6} strokeLinecap="round" fill="none"/><Circle cx={60} cy={114} r={12} fill="#5C0714"/><Rect x={6} y={98} width={108} height={9} rx={4.5} fill="#8E0A1D"/></Svg></Animated.View>
    <View style={{position: 'absolute', left: w * .13, top: w * .37, width: box, height: 40}}>{[[2, 0, 62], [22, 260, 88], [46, 120, 70], [66, 420, 96], [box - 34, 200, 58]].map(([x, d, lift]) => <Kernel key={x} x={x} delay={d} lift={lift} active={active}/>)}</View>
    <Svg width={box} height={box * 1.1} viewBox="0 0 120 132" style={{position: 'absolute', left: w * .13, top: w * .42}}>
      {[14, 34, 54, 74, 94].map((x, i) => <Ellipse key={x} cx={x + 6} cy={i % 2 ? 10 : 15} rx={15} ry={12} fill="#FFF9E6" stroke="#F2C24B"/>)}
      <Path d="M4 18 H116 L104 128 Q103 132 99 132 H21 Q17 132 16 128 Z" fill="#fff"/>{[0, 2, 4].map(i => <Path key={i} fill="#E3122D" d={`M${4 + i * 22.4} 18 h22.4 L${35 + i * 16.6} 132 h-16.6 Z`}/>)}<Path d="M2 18 H118" stroke="#B00C22" strokeWidth={6} strokeLinecap="round"/></Svg>
  </View>;
}

const river = 'M206 -10 C250 50 176 84 214 138 S 284 214 236 262 S 214 320 250 350';
function Pin({x, y, delay, active, color}: {x: number; y: number; delay: number; active: boolean; color: string}) {
  const t = useArrive(active, delay), style = useAnimatedStyle(() => ({opacity: Math.min(1, t.value * 2), transform: [{translateY: -70 * (1 - t.value)}]}));
  return <Animated.View style={[{position: 'absolute', left: x - 32, top: y - 82}, style]}><Svg width={64} height={86} viewBox="0 0 64 86"><Ellipse cx={32} cy={80} rx={13} ry={4.5} fill="#7A3B00" opacity={.35}/><Path d="M32 80 C22 60 4 50 4 30 A28 28 0 0 1 60 30 C60 50 42 60 32 80 Z" fill={color}/><Path d="M17 24 Q32 13 47 24 V42 H17 Z" fill="#fff"/><Path d="M27 28 L39 33 L27 38 Z" fill={color}/></Svg></Animated.View>;
}
function CinemasScene({w, h, active}: {w: number; h: number; active: boolean}) {
  const draw = useSharedValue(0), calm = useReducedMotion();
  useEffect(() => {draw.value = active ? (calm ? 1 : withTiming(1, {duration: 1500, easing: Easing.inOut(Easing.cubic)})) : 0;}, [active, calm, draw]);
  const water = useAnimatedProps(() => ({strokeDashoffset: 460 * (1 - draw.value)}));
  return <View style={StyleSheet.absoluteFill}><Svg width="100%" height="100%" viewBox="0 0 320 340" preserveAspectRatio="xMidYMid slice">
      {['M-10 90 Q120 60 330 112', 'M-10 210 Q140 246 330 196', 'M92 -10 Q70 160 128 350'].map(d => <Path key={d} d={d} stroke="#fff" strokeOpacity={.5} strokeWidth={5} fill="none"/>)}
      <Line d={river} stroke="#3E8FD0" strokeWidth={24} strokeLinecap="round" fill="none" strokeDasharray={460} animatedProps={water}/><Path d="M108 176 Q150 150 206 128" stroke="#8E0A1D" strokeWidth={3} strokeDasharray="7 8" fill="none"/></Svg>
    <Pin x={w * .33} y={h * .56} delay={700} active={active} color="#E3122D"/><Pin x={w * .63} y={h * .42} delay={950} active={active} color="#5C0714"/></View>;
}

export function IntroArt({scene, width, height, active, tone}: {scene: Scene; width: number; height: number; active: boolean; tone?: 'gold' | 'cream'}) {
  return <Marquee width={width} height={height} tone={tone}>
    {scene === 'projector' && <ProjectorScene w={width} h={height} active={active}/>}{scene === 'ticket' && <TicketScene w={Math.min(width, height * .94)} box={width} active={active}/>}
    {scene === 'reminder' && <ReminderScene w={Math.min(width, height * 1.05)} active={active}/>}{scene === 'cinemas' && <CinemasScene w={width} h={height} active={active}/>}
  </Marquee>;
}
