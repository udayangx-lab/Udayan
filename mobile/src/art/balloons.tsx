import {useEffect, useId} from 'react';
import {View, type StyleProp, type ViewStyle} from 'react-native';
import Animated, {cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming} from 'react-native-reanimated';
import Svg, {Defs, Ellipse, G, Path, RadialGradient, Stop} from 'react-native-svg';
import {useCalm} from '@/lib/motion';
import {eight, zero} from './eighty';

// The website's anniversary balloons (components/anniversary-balloons.tsx), so the two are dressed alike.
export type BalloonColour = 'gold' | 'ruby' | 'ivory' | 'wine';
const foil: Record<BalloonColour, [string, string, string, string]> = {
  gold: ['#FFF8DF', '#F6D27C', '#D49A36', '#8E5A12'], ruby: ['#FF9C96', '#D8213A', '#9A0E22', '#4A0510'],
  ivory: ['#FFFFFF', '#FBEFD3', '#E3C68E', '#A67C3C'], wine: ['#D8697A', '#8E1329', '#5C0A17', '#260308'],
};
// One balloon stands on its knot at 0,0 and is 80 wide and 112 high. Its colours are set in its own units, which phones and browsers read alike.
const body = 'M0 -4C-14 -11 -40 -38 -40 -69C-40 -94 -22 -112 0 -112C22 -112 40 -94 40 -69C40 -38 14 -11 0 -4Z';
const Foils = ({id, colours}: {id: string; colours: BalloonColour[]}) => <Defs>{colours.map(colour => <RadialGradient key={colour} id={colour + id} gradientUnits="userSpaceOnUse" cx={-13} cy={-84} r={92}><Stop offset="0" stopColor={foil[colour][0]}/><Stop offset="0.3" stopColor={foil[colour][1]}/><Stop offset="0.72" stopColor={foil[colour][2]}/><Stop offset="1" stopColor={foil[colour][3]}/></RadialGradient>)}</Defs>;
function Balloon({id, colour, eighty}: {id: string; colour: BalloonColour; eighty?: boolean}) {
  return <><Path d="M-6 4Q0 1 6 4L1.5 -6H-1.5Z" fill={foil[colour][2]}/><Path d={body} fill={`url(#${colour + id})`}/>
    <Path d="M29 -92C37 -76 35 -50 18 -28" fill="none" stroke="#fff" strokeOpacity={.3} strokeWidth={3} strokeLinecap="round"/><Ellipse cx={-17} cy={-86} rx={6.5} ry={13} transform="rotate(28 -17 -86)" fill="#fff" opacity={.62}/>
    {eighty && <G transform="translate(-27 -78) scale(0.133)"><Path d={eight} fill="#6E0917"/><Path d={zero} fill="#6E0917"/></G>}</>;
}
type Place = [x: number, y: number, size: number, tilt: number, colour: BalloonColour, eighty?: boolean];
// Back to front. Their strings meet at 120,292.
const five: Place[] = [[120, 122, .92, 0, 'wine'], [60, 156, .9, -15, 'ruby'], [182, 152, .9, 15, 'ivory'], [88, 204, .74, -9, 'ivory'], [160, 206, .74, 11, 'ruby'], [122, 176, 1.06, 1, 'gold', true]];
/** Balloons tied together, swaying a little from their knot. Only on the anniversary. */
export function Bunch({height, style}: {height: number; style?: StyleProp<ViewStyle>}) {
  const id = useId().replace(/\W/g, ''), sway = useSharedValue(0), calm = useCalm();
  useEffect(() => {if (!calm) sway.value = withRepeat(withTiming(1, {duration: 3200, easing: Easing.inOut(Easing.sin)}), -1, true); return () => cancelAnimation(sway);}, [calm, sway]);
  const turn = useAnimatedStyle(() => ({transform: [{rotate: `${-2.4 + 4.8 * sway.value}deg`}]}));
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{position: 'absolute', width: height * 240 / 304, height, pointerEvents: 'none'}, style]}><Animated.View style={[{flex: 1, transformOrigin: 'bottom'}, turn]}><Svg width="100%" height="100%" viewBox="0 0 240 304"><Foils id={id} colours={['gold', 'ruby', 'ivory', 'wine']}/>
    {five.map(([x, y]) => <Path key={x} d={`M${x} ${y}Q${x + (120 - x) * .2} ${y + 60} 120 292`} fill="none" stroke="#E7B24A" strokeOpacity={.7} strokeWidth={1.5}/>)}
    {five.map(([x, y, size, tilt, colour, eighty]) => <G key={x} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}><Balloon id={id} colour={colour} eighty={eighty}/></G>)}
    <Path d="M120 291C108 280 98 284 102 291C105 297 114 295 120 291C132 280 142 284 138 291C135 297 126 295 120 291ZM119 292L109 304M121 292L131 303" fill="#C81B33" stroke="#F3CC72" strokeWidth={1.6} strokeLinejoin="round"/></Svg></Animated.View></View>;
}
/** One balloon with its string, 88 by 190 in its own units. */
export function Single({width, colour, eighty}: {width: number; colour: BalloonColour; eighty?: boolean}) {
  const id = useId().replace(/\W/g, '');
  return <Svg width={width} height={width * 190 / 88} viewBox="-44 -116 88 190"><Foils id={id} colours={[colour]}/><Path d="M0 2C10 24 -9 44 2 72" fill="none" stroke="#F3CC72" strokeOpacity={.6} strokeWidth={1.6}/><Balloon id={id} colour={colour} eighty={eighty}/></Svg>;
}
