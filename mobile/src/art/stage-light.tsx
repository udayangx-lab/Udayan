import {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming} from 'react-native-reanimated';
import Svg, {Defs, LinearGradient, Path, RadialGradient, Rect, Stop} from 'react-native-svg';
import {asset} from '@/lib/api';
import {DoodleField, type Placed} from './doodles';
import {Rays} from './marquee';
import {Fade} from '@/components/ui';
import {useCalm} from '@/lib/motion';
import {useParty} from '@/lib/party';

const around: Placed[] = [['popcorn', .08, .2, 46, -14], ['spark', .2, .13, 18, 0], ['reel', .93, .24, 46, 12], ['ticket', .06, .42, 44, 16], ['star', .92, .44, 26, 12], ['clapper', .94, .6, 44, -10], ['spark', .07, .6, 20, 8], ['glasses', .1, .78, 46, -12], ['note', .92, .8, 36, 10]];

/** A spotlight hung above the stage, swinging slowly round its own lamp. */
export function Spotlight({left, width, height, side, delay}: {left: number; width: number; height: number; side: 1 | -1; delay: number}) {
  const swing = useSharedValue(0), calm = useCalm();
  useEffect(() => {if (!calm) swing.value = withDelay(delay, withRepeat(withTiming(1, {duration: 5200, easing: Easing.inOut(Easing.sin)}), -1, true)); return () => cancelAnimation(swing);}, [calm, delay, swing]);
  const style = useAnimatedStyle(() => ({opacity: .75 + .25 * swing.value, transform: [{rotate: `${side * (-27 + 8 * swing.value)}deg`}]}));
  return <Animated.View style={[{position: 'absolute', left: left - width / 2, top: -20, width, height, transformOrigin: 'center top'}, style]}><Svg width={width} height={height} viewBox="0 0 100 300" preserveAspectRatio="none"><Defs><LinearGradient id={`cone${side}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFF3C4" stopOpacity=".62"/><Stop offset="0.55" stopColor="#FFD876" stopOpacity=".2"/><Stop offset="1" stopColor="#FFC81E" stopOpacity="0"/></LinearGradient></Defs><Path d="M46 0 H54 L100 300 H0 Z" fill={`url(#cone${side})`}/></Svg></Animated.View>;
}

/** A film's colours behind the stage. The next film's fade in over the last one's. */
function Mood({src}: {src: string}) {
  const [layers, setLayers] = useState([{src, id: 0}]), last = layers[layers.length - 1];
  if (last.src !== src) setLayers([last, {src, id: last.id + 1}]);
  return <View style={[StyleSheet.absoluteFill, {opacity: .5}]}>{layers.map(layer => <Fade key={layer.id} source={{uri: asset(layer.src)}} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={46}/>)}</View>;
}

const folds = 9;
/** Udayan's stage: velvet folds, sunrise light behind the poster at `focus`, and two spotlights. It darkens towards the bottom so text stays easy to read. */
export function StageBackdrop({width, height, focus, mood}: {width: number; height: number; focus: number; /** The film on stage: its artwork, blurred, tints the velvet. */ mood?: string}) {
  const fold = 900 / folds, {on} = useParty(), cloth = on ? ['#24030A', '#6B0A1B', '#8E1024', '#560816', '#240308'] : ['#6A0615', '#B50F26', '#CB1730', '#960B1F', '#5E0512'];
  return <View style={[StyleSheet.absoluteFill, {overflow: 'hidden', backgroundColor: on ? '#3A0610' : '#7D0A1B', pointerEvents: 'none'}]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={width} height={height} viewBox="0 0 900 1000" preserveAspectRatio="none" style={StyleSheet.absoluteFill}><Defs>
      <LinearGradient id="velvet" x1="0" y1="0" x2="1" y2="0">{cloth.map((color, i) => <Stop key={i} offset={[0, .35, .52, .72, 1][i]} stopColor={color}/>)}</LinearGradient></Defs>
      {Array.from({length: folds}, (_, i) => <Rect key={i} x={i * fold} y={0} width={fold + 1} height={1000} fill="url(#velvet)"/>)}</Svg>
    {mood && !on ? <><Mood src={mood}/><View style={[StyleSheet.absoluteFill, {backgroundColor: 'rgba(125,10,27,.34)'}]}/></> : null}
    <Rays width={width} height={height} x={width / 2} y={focus} count={18} color="#FFC233" strength={on ? .62 : mood ? .26 : .5}/>
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}><Defs>
      <RadialGradient id="halo" gradientUnits="userSpaceOnUse" cx={width / 2} cy={focus} r={width * .72}><Stop offset="0" stopColor="#FFD76A" stopOpacity=".95"/><Stop offset="0.42" stopColor="#FF8A1F" stopOpacity=".5"/><Stop offset="1" stopColor="#E3122D" stopOpacity="0"/></RadialGradient>
      <LinearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#2B0309" stopOpacity=".8"/><Stop offset="0.2" stopColor="#2B0309" stopOpacity="0"/><Stop offset="0.48" stopColor="#2A0409" stopOpacity="0"/><Stop offset="0.68" stopColor="#2A0409" stopOpacity=".86"/><Stop offset="1" stopColor="#23040A"/></LinearGradient></Defs>
      <Rect width={width} height={height} fill="url(#halo)"/><Rect width={width} height={height} fill="url(#dusk)"/></Svg>
    <DoodleField items={around} color="#FFD34D" opacity={.15}/>
    <Spotlight left={width * .02} width={width * .62} height={focus * 2.1} side={1} delay={0}/><Spotlight left={width * .98} width={width * .62} height={focus * 2.1} side={-1} delay={1500}/>
  </View>;
}
