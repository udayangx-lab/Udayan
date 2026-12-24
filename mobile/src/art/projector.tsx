import {useEffect} from 'react';
import {View} from 'react-native';
import Animated, {cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming} from 'react-native-reanimated';
import Svg, {Circle, Defs, G, LinearGradient, Path, Rect, Stop} from 'react-native-svg';
import {useCalm} from '@/lib/motion';

const dark = '#16302A', edge = '#0D201C', gold = '#FFC81E';

/** Turns forever; stands still when the phone asks for less motion. */
export function useSpin(seconds: number, direction = 1) {
  const turn = useSharedValue(0), calm = useCalm();
  useEffect(() => {
    if (!calm) turn.value = withRepeat(withTiming(360 * direction, {duration: seconds * 1000, easing: Easing.linear}), -1);
    return () => cancelAnimation(turn);
  }, [calm, direction, seconds, turn]);
  return useAnimatedStyle(() => ({transform: [{rotate: `${turn.value}deg`}]}));
}

export function Reel({size}: {size: number}) {
  return <Svg width={size} height={size} viewBox="0 0 120 120">
    <Circle cx={60} cy={60} r={59} fill={edge}/><Circle cx={60} cy={60} r={54} fill={dark}/>
    {Array.from({length: 6}, (_, i) => {const a = i * Math.PI / 3; return <Circle key={i} cx={60 + 33 * Math.cos(a)} cy={60 + 33 * Math.sin(a)} r={12.5} fill={gold}/>;})}
    <Circle cx={60} cy={60} r={9} fill={gold}/><Circle cx={60} cy={60} r={4} fill={edge}/>
  </Svg>;
}

/** The projector from the Udayan logo: two turning reels, and a lens that throws a flickering beam to the left. */
export function Projector({size, beam = true}: {size: number; beam?: boolean}) {
  const k = size / 300, one = useSpin(5), two = useSpin(4.2), calm = useCalm(), glow = useSharedValue(.85);
  useEffect(() => {
    if (!calm) glow.value = withRepeat(withSequence(withTiming(1, {duration: 90}), withTiming(.8, {duration: 130}), withTiming(.95, {duration: 70}), withTiming(.86, {duration: 420})), -1);
    return () => cancelAnimation(glow);
  }, [calm, glow]);
  const light = useAnimatedStyle(() => ({opacity: glow.value}));
  return <View style={{width: size, height: size * .92}}>
    {beam && <Animated.View style={[{position: 'absolute', left: -190 * k, top: -40 * k, width: 270 * k, height: 330 * k}, light]}>
      <Svg width="100%" height="100%" viewBox="0 0 270 330"><Defs><LinearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><Stop offset="0" stopColor="#FFFDF2" stopOpacity=".95"/><Stop offset="1" stopColor="#FFF6D2" stopOpacity="0"/></LinearGradient></Defs>
        <Path d="M268 168 L268 214 L0 322 L0 20 Z" fill="url(#beam)"/></Svg></Animated.View>}
    <Svg width="100%" height="100%" viewBox="0 0 300 276" style={{position: 'absolute'}}>
      <Path d="M150 108 L206 60 L262 112 L236 146 H140 Z" fill={edge}/>
      <G transform="rotate(8 96 150)"><Rect x={62} y={126} width={70} height={50} rx={7} fill={dark}/><Rect x={56} y={120} width={20} height={62} rx={9} fill={edge}/><Circle cx={64} cy={151} r={15} fill="#FFF6D2"/><Rect x={92} y={126} width={9} height={50} fill={edge}/></G>
      <Path d="M122 128 H262 Q270 128 270 136 V226 H122 Z" fill={dark}/><Path d="M122 128 H140 V226 H122 Z" fill={edge}/>
      {[0, 1, 2, 3].map(i => <Rect key={i} x={208} y={146 + i * 13} width={44} height={6} rx={3} fill={gold}/>)}
      <Circle cx={172} cy={178} r={20} fill={edge}/><Circle cx={172} cy={178} r={12} fill={gold}/>
      <Path d="M108 226 H284 L296 252 H96 Z" fill={edge}/><Path d="M88 252 H304 V270 Q304 276 298 276 H94 Q88 276 88 270 Z" fill={dark}/>
    </Svg>
    <Animated.View style={[{position: 'absolute', left: 92 * k, top: -4 * k}, one]}><Reel size={112 * k}/></Animated.View>
    <Animated.View style={[{position: 'absolute', left: 198 * k, top: 36 * k}, two]}><Reel size={94 * k}/></Animated.View>
  </View>;
}
