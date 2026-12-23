import {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming} from 'react-native-reanimated';
import Svg, {Defs, LinearGradient, Path, RadialGradient, Rect, Stop} from 'react-native-svg';
import {Rays} from './marquee';

/** A spotlight hung above the stage, swinging slowly round its own lamp. */
function Spotlight({left, width, height, side, delay}: {left: number; width: number; height: number; side: 1 | -1; delay: number}) {
  const swing = useSharedValue(0), calm = useReducedMotion();
  useEffect(() => {if (!calm) swing.value = withDelay(delay, withRepeat(withTiming(1, {duration: 5200, easing: Easing.inOut(Easing.sin)}), -1, true)); return () => cancelAnimation(swing);}, [calm, delay, swing]);
  const style = useAnimatedStyle(() => ({opacity: .75 + .25 * swing.value, transform: [{rotate: `${side * (-27 + 8 * swing.value)}deg`}]}));
  return <Animated.View style={[{position: 'absolute', left: left - width / 2, top: -20, width, height, transformOrigin: 'center top'}, style]}><Svg width={width} height={height} viewBox="0 0 100 300" preserveAspectRatio="none"><Defs><LinearGradient id={`cone${side}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFF3C4" stopOpacity=".62"/><Stop offset=".55" stopColor="#FFD876" stopOpacity=".2"/><Stop offset="1" stopColor="#FFC81E" stopOpacity="0"/></LinearGradient></Defs><Path d="M46 0 H54 L100 300 H0 Z" fill={`url(#cone${side})`}/></Svg></Animated.View>;
}

const folds = 9;
/** Udayan's stage: velvet folds, sunrise light behind the poster at `focus`, and two spotlights. It darkens towards the bottom so text stays easy to read. */
export function StageBackdrop({width, height, focus}: {width: number; height: number; focus: number}) {
  const fold = 900 / folds;
  return <View style={[StyleSheet.absoluteFill, {overflow: 'hidden', backgroundColor: '#7D0A1B', pointerEvents: 'none'}]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={width} height={height} viewBox="0 0 900 1000" preserveAspectRatio="none" style={StyleSheet.absoluteFill}><Defs>
      <LinearGradient id="velvet" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#6A0615"/><Stop offset=".35" stopColor="#B50F26"/><Stop offset=".52" stopColor="#CB1730"/><Stop offset=".72" stopColor="#960B1F"/><Stop offset="1" stopColor="#5E0512"/></LinearGradient></Defs>
      {Array.from({length: folds}, (_, i) => <Rect key={i} x={i * fold} y={0} width={fold + 1} height={1000} fill="url(#velvet)"/>)}</Svg>
    <Rays width={width} height={height} x={width / 2} y={focus} count={18} color="#FFC233" strength={.5}/>
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}><Defs>
      <RadialGradient id="halo" gradientUnits="userSpaceOnUse" cx={width / 2} cy={focus} r={width * .72}><Stop offset="0" stopColor="#FFD76A" stopOpacity=".95"/><Stop offset=".42" stopColor="#FF8A1F" stopOpacity=".5"/><Stop offset="1" stopColor="#E3122D" stopOpacity="0"/></RadialGradient>
      <LinearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#2B0309" stopOpacity=".8"/><Stop offset=".2" stopColor="#2B0309" stopOpacity="0"/><Stop offset=".48" stopColor="#2A0409" stopOpacity="0"/><Stop offset=".68" stopColor="#2A0409" stopOpacity=".86"/><Stop offset="1" stopColor="#23040A"/></LinearGradient></Defs>
      <Rect width={width} height={height} fill="url(#halo)"/><Rect width={width} height={height} fill="url(#dusk)"/></Svg>
    <Spotlight left={width * .02} width={width * .62} height={focus * 2.1} side={1} delay={0}/><Spotlight left={width * .98} width={width * .62} height={focus * 2.1} side={-1} delay={1500}/>
  </View>;
}
