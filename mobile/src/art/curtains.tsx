import {StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {interpolate, useAnimatedStyle, type SharedValue} from 'react-native-reanimated';
import Svg, {Defs, G, LinearGradient, Path, Rect, Stop} from 'react-native-svg';

// The velvet curtain from Udayan's logo, big enough to fill the phone. Each half gathers towards its own side, the way a
// real curtain bunches up as it is drawn, and the scalloped pelmet lifts away last.
const folds = 7;
function Half({side}: {side: 'l' | 'r'}) {
  const width = 700 / folds;
  return <Svg width="100%" height="100%" viewBox="0 0 700 1500" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id={`fold-${side}`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#5E0611"/><Stop offset=".28" stopColor="#C40F27"/><Stop offset=".46" stopColor="#EF2A40"/><Stop offset=".68" stopColor="#A90B1F"/><Stop offset="1" stopColor="#4A040D"/></LinearGradient>
      <LinearGradient id={`fall-${side}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1A0508" stopOpacity=".62"/><Stop offset=".22" stopColor="#1A0508" stopOpacity="0"/><Stop offset=".74" stopColor="#1A0508" stopOpacity="0"/><Stop offset="1" stopColor="#1A0508" stopOpacity=".55"/></LinearGradient>
    </Defs>
    {Array.from({length: folds}, (_, i) => <Path key={i} fill={`url(#fold-${side})`} d={`M${i * width} 0 H${(i + 1) * width + 1} V1476 Q${(i + .5) * width} 1524 ${i * width} 1476 Z`}/>)}
    {Array.from({length: folds}, (_, i) => <Path key={`h${i}`} fill="none" stroke="#FFC81E" strokeWidth={9} d={`M${i * width} 1452 Q${(i + .5) * width} 1500 ${(i + 1) * width} 1452`}/>)}
    <Rect width={700} height={1500} fill={`url(#fall-${side})`}/>
  </Svg>;
}

/** `open` runs from 0 (closed) to 1 (drawn fully aside). */
export function Curtains({open}: {open: SharedValue<number>}) {
  const {width, height} = useWindowDimensions(), half = width / 2 + 10;
  const left = useAnimatedStyle(() => ({transform: [{translateX: interpolate(open.value, [0, 1], [0, -half * .3])}, {scaleX: interpolate(open.value, [0, 1], [1, 0])}]}));
  const right = useAnimatedStyle(() => ({transform: [{translateX: interpolate(open.value, [0, 1], [0, half * .3])}, {scaleX: interpolate(open.value, [0, 1], [1, 0])}]}));
  const pelmet = useAnimatedStyle(() => ({transform: [{translateY: interpolate(open.value, [0, .55, 1], [0, -10, -190])}]}));
  return <View style={[StyleSheet.absoluteFill, {pointerEvents: 'none', overflow: 'hidden'}]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Animated.View style={[{position: 'absolute', left: -6, top: 0, width: half + 6, height, transformOrigin: 'left center'}, left]}><Half side="l"/></Animated.View>
    <Animated.View style={[{position: 'absolute', right: -6, top: 0, width: half + 6, height, transformOrigin: 'right center'}, right]}><Half side="r"/></Animated.View>
    <Animated.View style={[{position: 'absolute', left: 0, right: 0, top: 0, height: 170}, pelmet]}><Pelmet/></Animated.View>
  </View>;
}

const swags = 4;
export function Pelmet() {
  const w = 800 / swags;
  return <Svg width="100%" height="100%" viewBox="0 0 800 340" preserveAspectRatio="none">
    <Defs><LinearGradient id="swag" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#7A0817"/><Stop offset=".55" stopColor="#D5142B"/><Stop offset="1" stopColor="#8E0A1D"/></LinearGradient></Defs>
    {Array.from({length: swags}, (_, i) => <G key={i}>
      <Path fill="url(#swag)" d={`M${i * w - 2} 0 H${(i + 1) * w + 2} V178 Q${(i + .5) * w} 352 ${i * w - 2} 178 Z`}/>
      {[.35, .6, .82].map(k => <Path key={k} fill="none" stroke="#4A040D" strokeOpacity={.42} strokeWidth={6} d={`M${i * w + 6} ${170 * k} Q${(i + .5) * w} ${330 * k} ${(i + 1) * w - 6} ${170 * k}`}/>)}
      <Path fill="none" stroke="#FFC81E" strokeWidth={11} strokeLinecap="round" d={`M${i * w} 178 Q${(i + .5) * w} 352 ${(i + 1) * w} 178`}/>
    </G>)}
  </Svg>;
}
