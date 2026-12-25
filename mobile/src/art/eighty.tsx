import {useId} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {useAnimatedStyle, type SharedValue} from 'react-native-reanimated';
import Svg, {ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop} from 'react-native-svg';
import {Bulbs, Rays} from './marquee';

// Udayan's anniversary emblem: the logo's own arch, with ৮০ (80 in Bengali) rising like the sun where the projector
// stands. The outlines are the website's (lib/anniversary-art.ts), so the two emblems are one and need no font.
/** The two numerals, 408 wide and 200 high. */
export const eight = 'M59.3,192.7c-11.3,-4.9 -20,-12.3 -25.8,-22.2c-6.1,-9.9 -9.1,-22.5 -9.1,-37.7v-79.3c0,-3.2 -0.8,-5.9 -2.4,-7.9c-1.4,-1.8 -4.2,-2.7 -8.2,-2.7h-10.9l-2.7,-38.6h13.4c20.3,0 35.7,3.7 46.2,11.2c10.5,7.7 15.8,20.4 15.8,38v11l43.5,0.3c0.5,0 1.1,0 1.6,0l97.8,0.3v39.5l-37.6,-2.2c0.5,0.6 1,1.3 1.4,1.9c3.6,5.5 5.5,11.7 5.5,18.5c0,3.2 -0.2,6.7 -0.6,10.3c-0.6,3.9 -1.5,7.7 -2.7,11.6c-1.2,4.1 -2.9,8.1 -5.2,12.2c-2,4.3 -4.7,8.5 -7.9,12.8c-6.5,8.5 -15.5,15.7 -27.1,21.6c-11.6,5.9 -26.1,8.8 -43.8,8.8c-16,0 -29.7,-2.4 -41,-7.3zM75.4,105.2v28.9c0,4.9 1,9 3,12.5c1.8,3.4 4.6,6.1 8.2,7.9c3.9,1.8 8.4,2.7 13.7,2.7c5.9,0 10.9,-1.1 15.2,-3.3c4.3,-2.2 7.7,-4.9 10.3,-7.9c1.6,-2 3,-4.2 4.3,-6.4c1.2,-2 2.2,-4.3 3,-6.7c0.8,-2.2 1.4,-4.5 1.8,-6.7c0.4,-2 0.6,-4.1 0.6,-6.1c0,-5.3 -1.6,-9.1 -4.9,-11.6c-3.2,-2.2 -7.7,-3.3 -13.4,-3.3z';
export const zero = 'M324,200c-27,0 -47.8,-6.8 -62.6,-20.4c-14.8,-13.8 -22.2,-33.8 -22.2,-60.2v-38.6c0,-26.5 7.2,-46.7 21.6,-60.5c14.6,-13.6 35.5,-20.4 62.6,-20.4c27.2,0 48,6.9 62.6,20.7c14.8,13.8 22.2,33.8 22.2,60.2v38.6c0,26.3 -7.4,46.3 -22.2,59.9c-14.6,13.8 -35.3,20.7 -62,20.7M323.7,157.1c10.9,0 19.1,-3 24.6,-9.1c5.7,-5.9 8.5,-14.9 8.5,-27.1v-41.6c0,-12.4 -2.8,-21.5 -8.5,-27.4c-5.5,-5.9 -13.7,-8.8 -24.6,-8.8c-10.9,0 -19.3,2.9 -24.9,8.8c-5.5,5.9 -8.2,15 -8.2,27.4v41.6c0,12.2 2.7,21.2 8.2,27.1c5.7,6.1 14,9.1 24.9,9.1';
/** "1946 – 2026", 166 wide, centred on x = 0 and standing on y = 0. */
const years = 'M-74.7 0L-78.8 0L-78.8-16L-82.5-16L-82.5-19.4L-74.7-19.4M-64.1 0L-69 0L-62.4-8.3L-61.8-7.4Q-62.1-7.3-62.5-7.2Q-62.8-7-63.1-7Q-63.5-6.9-63.8-6.9Q-65.6-6.9-67-7.7Q-68.4-8.6-69.2-9.9Q-70-11.3-70-13.1Q-70-15-69.1-16.5Q-68.2-18-66.7-18.8Q-65.1-19.7-63.1-19.7Q-61.1-19.7-59.5-18.8Q-58-18-57.1-16.5Q-56.2-15.1-56.2-13.3Q-56.2-12.4-56.4-11.4Q-56.6-10.5-57.1-9.5Q-57.7-8.4-58.8-6.9L-64.1 0M-63.1-10.2Q-62.3-10.2-61.7-10.6Q-61-11-60.6-11.6Q-60.2-12.3-60.2-13.1Q-60.2-14-60.6-14.7Q-61-15.3-61.7-15.7Q-62.3-16-63.1-16Q-63.9-16-64.5-15.7Q-65.2-15.3-65.6-14.7Q-66-14-66-13.1Q-66-12.3-65.6-11.6Q-65.2-11-64.5-10.6Q-63.9-10.2-63.1-10.2M-40.3 0L-44.3 0L-44.3-4.2L-52.9-4.2L-52.9-7.5L-44.6-19.4L-40.3-19.4L-40.3-7.5L-37.3-7.5L-37.3-4.2L-40.3-4.2L-40.3 0M-43.3-15.9L-50-6.1L-50.7-7.5L-44.3-7.5L-44.3-16.2M-27.2 0.3Q-29.2 0.3-30.8-0.5Q-32.3-1.4-33.2-2.8Q-34.1-4.3-34.1-6.1Q-34.1-7-33.9-7.9Q-33.7-8.8-33.2-9.9Q-32.6-11-31.5-12.4L-26.2-19.4L-21.3-19.4L-27.9-11L-28.5-11.9Q-28.2-12.1-27.8-12.2Q-27.5-12.3-27.2-12.4Q-26.8-12.4-26.5-12.4Q-24.7-12.4-23.3-11.6Q-21.9-10.8-21.1-9.4Q-20.3-8-20.3-6.3Q-20.3-4.4-21.2-2.9Q-22.1-1.4-23.6-0.5Q-25.2 0.3-27.2 0.3M-27.2-3.3Q-26.4-3.3-25.8-3.7Q-25.1-4.1-24.7-4.7Q-24.3-5.4-24.3-6.2Q-24.3-7.1-24.7-7.8Q-25.1-8.4-25.8-8.8Q-26.4-9.1-27.2-9.1Q-28-9.1-28.6-8.8Q-29.3-8.4-29.7-7.8Q-30.1-7.1-30.1-6.2Q-30.1-5.4-29.7-4.7Q-29.3-4.1-28.6-3.7Q-28-3.3-27.2-3.3M3.7-5.4L-9.3-5.4L-9.3-8.8L3.7-8.8M28 0L14.9 0L14.9-3.1L20.1-8.5Q21.6-10.1 22.4-11Q23.2-11.9 23.5-12.5Q23.8-13.2 23.8-13.8Q23.8-14.8 23.1-15.4Q22.4-16 21.4-16Q20.3-16 19.5-15.4Q18.7-14.8 18.3-13.6L14.8-14.7Q15.1-16.2 16.1-17.3Q17.1-18.5 18.5-19.1Q19.9-19.7 21.4-19.7Q23.3-19.7 24.8-19Q26.2-18.3 27-17.1Q27.8-15.9 27.8-14.2Q27.8-13.2 27.5-12.2Q27.1-11.2 26.4-10.2Q25.6-9.2 24.5-8L20-3.4L28-3.4M39.9 0.3Q37.6 0.3 35.8-0.9Q34.1-2.2 33.1-4.4Q32.1-6.7 32.1-9.7Q32.1-12.7 33.1-15Q34-17.2 35.8-18.4Q37.6-19.7 39.9-19.7Q42.2-19.7 44-18.4Q45.7-17.2 46.7-14.9Q47.7-12.7 47.7-9.7Q47.7-6.7 46.7-4.5Q45.7-2.2 44-0.9Q42.2 0.3 39.9 0.3M39.9-3.3Q41.1-3.3 42-4.1Q42.8-4.8 43.2-6.3Q43.7-7.7 43.7-9.7Q43.7-11.7 43.2-13.1Q42.8-14.5 41.9-15.3Q41.1-16 39.9-16Q38.7-16 37.8-15.3Q37-14.5 36.6-13.1Q36.1-11.7 36.1-9.7Q36.1-7.7 36.6-6.3Q37-4.9 37.9-4.1Q38.7-3.3 39.9-3.3M64.7 0L51.6 0L51.6-3.1L56.8-8.5Q58.3-10.1 59.1-11Q59.9-11.9 60.2-12.5Q60.5-13.2 60.5-13.8Q60.5-14.8 59.8-15.4Q59.1-16 58.1-16Q57-16 56.2-15.4Q55.4-14.8 55-13.6L51.5-14.7Q51.8-16.2 52.8-17.3Q53.7-18.5 55.2-19.1Q56.6-19.7 58.1-19.7Q60-19.7 61.5-19Q62.9-18.3 63.7-17.1Q64.5-15.9 64.5-14.2Q64.5-13.2 64.2-12.2Q63.8-11.2 63.1-10.2Q62.3-9.2 61.2-8L56.7-3.4L64.7-3.4M75.3 0.3Q73.3 0.3 71.8-0.5Q70.2-1.4 69.3-2.8Q68.5-4.3 68.5-6.1Q68.5-7 68.6-7.9Q68.8-8.8 69.4-9.9Q69.9-11 71-12.4L76.4-19.4L81.2-19.4L74.7-11L74-11.9Q74.4-12.1 74.7-12.2Q75.1-12.3 75.4-12.4Q75.7-12.4 76.1-12.4Q77.9-12.4 79.3-11.6Q80.7-10.8 81.4-9.4Q82.2-8 82.2-6.3Q82.2-4.4 81.4-2.9Q80.5-1.4 78.9-0.5Q77.4 0.3 75.3 0.3M75.3-3.3Q76.2-3.3 76.8-3.7Q77.4-4.1 77.8-4.7Q78.2-5.4 78.2-6.2Q78.2-7.1 77.8-7.8Q77.4-8.4 76.8-8.8Q76.2-9.1 75.3-9.1Q74.6-9.1 73.9-8.8Q73.3-8.4 72.9-7.8Q72.5-7.1 72.5-6.2Q72.5-5.4 72.9-4.7Q73.3-4.1 73.9-3.7Q74.6-3.3 75.3-3.3';
/** The left curtain, tied back; the right one is its mirror. */
const drape = 'M34 74C44 66 74 58 104 52C104 104 88 146 40 176C38 178 36 178 34 178ZM34 186C64 196 80 230 78 282L34 282Z';
const folds = 'M60 66C62 108 56 142 40 168M80 60C82 108 70 144 42 172M34 200C50 212 58 240 58 282';

const W = 440, H = 316, rise = W * .11 + 10, plate = 278, sun = {x: W / 2, y: 286};
/** The emblem's box: the arch with room for its gold edge, and the name plate that hangs below it. */
export const box = {x: -6, y: -4, width: 452, height: 350};
/** The arch at any scale, moved into the emblem's box. */
function arch(corner: number, inset: number, k = 1) {
  const y = inset + rise, right = W - inset, foot = H - inset, at = (px: number, py: number) => `${((px - box.x) * k).toFixed(1)} ${((py - box.y) * k).toFixed(1)}`;
  return `M${at(inset, y + 6)}Q${at(inset, y - 4)} ${at(inset + 10, y - 9)}Q${at(W / 2, inset - rise * .72)} ${at(right - 10, y - 9)}Q${at(right, y - 4)} ${at(right, y + 6)}L${at(right, foot - corner)}Q${at(right, foot)} ${at(right - corner, foot)}L${at(inset + corner, foot)}Q${at(inset, foot)} ${at(inset, foot - corner)}Z`;
}
const sides = Array.from({length: 9}, (_, i) => rise + 22 + i * 23.5);
/** Marquee bulbs up one side, over the arch and down the other, so neighbours always light in turn. */
const bulbs: [number, number][] = [...[...sides].reverse().map((y): [number, number] => [17, y]), ...Array.from({length: 17}, (_, i): [number, number] => {const t = i / 16; return [23 + (W - 46) * t, rise + 9 - 4 * rise * .855 * t * (1 - t)];}), ...sides.map((y): [number, number] => [W - 17, y])];

const Foil = ({id}: {id: string}) => <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#9A6414"/><Stop offset="0.16" stopColor="#F3CC72"/><Stop offset="0.3" stopColor="#FFF6D6"/><Stop offset="0.46" stopColor="#E7B24A"/><Stop offset="0.6" stopColor="#B97B1D"/><Stop offset="0.78" stopColor="#FCE6A4"/><Stop offset="1" stopColor="#C48628"/></LinearGradient>;

/** ৮০ in gold. `plain` is one flat colour, for a quiet mark in a background or a bar. */
export function Numerals({width, plain}: {width: number; plain?: string}) {
  const id = useId().replace(/\W/g, '');
  if (plain) return <Svg width={width} height={width / 2.04} viewBox="0 0 408 200"><Path d={eight} fill={plain}/><Path d={zero} fill={plain}/></Svg>;
  // One gradient over both numerals, so the light falls across them as if they were one casting.
  return <Svg width={width} height={width / 1.99} viewBox="-2 -2 412 207"><Defs><LinearGradient id={`f${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="200"><Stop offset="0" stopColor="#FFF8DC"/><Stop offset="0.38" stopColor="#FFD979"/><Stop offset="0.52" stopColor="#E0A038"/><Stop offset="0.6" stopColor="#F6CB6C"/><Stop offset="1" stopColor="#B06F17"/></LinearGradient><ClipPath id={`n${id}`}><Path d={eight}/><Path d={zero}/></ClipPath></Defs>
    <Path d={eight} fill={`url(#f${id})`} stroke="#FFF3C9" strokeWidth={2}/><Path d={zero} fill={`url(#f${id})`} stroke="#FFF3C9" strokeWidth={2}/>
    <G clipPath={`url(#n${id})`}><Path d={eight} fill="none" stroke="#8A5312" strokeOpacity={.7} strokeWidth={13}/><Path d={zero} fill="none" stroke="#8A5312" strokeOpacity={.7} strokeWidth={13}/><Path d={eight} fill="none" stroke="#FFEFC0" strokeWidth={9}/><Path d={zero} fill="none" stroke="#FFEFC0" strokeWidth={9}/></G></Svg>;
}

/** The emblem. `up` lets ৮০ rise from behind the name plate, 0 to 1. The rays glow and the bulbs chase by themselves. */
export function Eighty({width, up}: {width: number; up?: SharedValue<number>}) {
  const id = useId().replace(/\W/g, ''), k = width / box.width, height = box.height * k, view = `${box.x} ${box.y} ${box.width} ${box.height}`, inner = arch(22, 32, k), url = (name: string) => `url(#${name}${id})`;
  const place = {left: (88 - box.x) * k, top: (104 - box.y) * k, width: 264 * k}, floor = (plate + 6 - 104) * k;
  const climb = useAnimatedStyle(() => {const at = up ? up.value : 1; return {transform: [{translateY: floor * (1 - at)}]};});
  const curtain = <><Path d={drape} fill={url('cloth')} stroke={url('foil')} strokeWidth={2.4}/><Path d={folds} fill="none" stroke="#5C0613" strokeOpacity={.55} strokeWidth={3}/></>;
  return <View accessible accessibilityRole="image" accessibilityLabel="80 years of Udayan Cinema, 1946 to 2026" style={{width, height}}>
    <Svg width={width} height={height}><Defs><Foil id={`foil${id}`}/><RadialGradient id={`glow${id}`} gradientUnits="userSpaceOnUse" cx={(sun.x - box.x) * k} cy={(sun.y - 60 - box.y) * k} r={260 * k}><Stop offset="0" stopColor="#E2402B"/><Stop offset="0.45" stopColor="#9E0E22"/><Stop offset="1" stopColor="#4A0610"/></RadialGradient></Defs>
      <Path d={arch(30, 0, k)} fill="#2A0509" stroke={url('foil')} strokeWidth={7 * k}/><Path d={inner} fill={url('glow')}/></Svg>
    <View style={StyleSheet.absoluteFill}><Rays width={width} height={height} x={(sun.x - box.x) * k} y={(sun.y - box.y) * k} count={40} color="#FFD36B" strength={.62} clip={inner}/></View>
    <Svg width={width} height={height} viewBox={view} style={StyleSheet.absoluteFill}><Defs><Foil id={`foil${id}`}/><LinearGradient id={`cloth${id}`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#7A0917"/><Stop offset="0.5" stopColor="#C6162C"/><Stop offset="1" stopColor="#8E0B1C"/></LinearGradient></Defs>
      {curtain}<G transform="translate(440 0) scale(-1 1)">{curtain}</G><Path transform={`translate(${box.x} ${box.y})`} d={arch(22, 32)} fill="none" stroke={url('foil')} strokeWidth={3}/></Svg>
    <View style={{position: 'absolute', left: place.left, top: place.top, width: place.width, height: floor, overflow: 'hidden'}}><Animated.View style={climb}><View style={{position: 'absolute', top: 4.5 * k, opacity: .55}}><Numerals width={place.width} plain="#2A0408"/></View><View><Numerals width={place.width}/></View></Animated.View></View>
    <Svg width={width} height={76 * k} viewBox={`${box.x} ${plate - 8} ${box.width} 76`} style={{position: 'absolute', left: 0, top: (plate - 8 - box.y) * k}}><Defs><Foil id={`foil${id}`}/></Defs><Rect x={82} y={plate} width={276} height={62} rx={14} fill="#2A0509" stroke={url('foil')} strokeWidth={5}/><Rect x={90} y={286} width={260} height={46} rx={9} fill={url('foil')}/><Path d={years} transform={`translate(${sun.x} 318.5)`} fill="#3A0610"/></Svg>
    {[0, 1].map(turn => <Bulbs key={turn} delay={turn * 420} size={k * 1.06} points={bulbs.filter((_, index) => index % 2 === turn).map(([x, y]): [number, number] => [(x - box.x) * k, (y - box.y) * k])}/>)}
  </View>;
}
/** The arch with ৮০ alone, where the logo stands in a bar. Still and simple, so it stays clear when it is small. */
export function Badge({width}: {width: number}) {
  const id = useId().replace(/\W/g, '');
  return <View accessible accessibilityRole="image" accessibilityLabel="Udayan Cinema, 80 years" style={{width, height: width * 324 / 452}}><Svg width={width} height={width * 324 / 452} viewBox={`0 0 ${box.width} 324`}><Defs><Foil id={`foil${id}`}/><RadialGradient id={`glow${id}`} cx="50%" cy="78%" r="75%"><Stop offset="0" stopColor="#D32A2C"/><Stop offset="0.55" stopColor="#8F0C1F"/><Stop offset="1" stopColor="#3A0610"/></RadialGradient></Defs><Path d={arch(30, 3)} fill={url(id)} stroke={`url(#foil${id})`} strokeWidth={17}/></Svg>
    <View style={{position: 'absolute', left: width * .16, top: width * .235}}><Numerals width={width * .68}/></View></View>;
}
const url = (id: string) => `url(#glow${id})`;
