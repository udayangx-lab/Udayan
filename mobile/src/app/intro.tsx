import {router} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {ArrowRight} from 'lucide-react-native';
import {useState} from 'react';
import {StyleSheet, View, type ScrollViewInstance} from 'react-native';
import Animated, {Extrapolation, interpolate, interpolateColor, runOnJS, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Defs, RadialGradient, Rect, Stop} from 'react-native-svg';
import {IntroArt} from '@/art/scenes';
import {Button, Press, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {pagesOf, useGlide} from '@/lib/motion';
import {useScreen} from '@/lib/screen';
import {c, gutter} from '@/lib/theme';

// Udayan's own three colours, one to a screen: velvet red, screen white, sunrise yellow.
const looks = [
  {glow: ['#FF5468', '#E3122D', '#B00C22'], ring: '#FFFFFF', ringOpacity: .13, title: '#FFFFFF', text: 'rgba(255,255,255,.92)', dot: '#FFC81E', button: 'light', bar: 'light', tone: 'gold'},
  {glow: ['#FFFFFF', '#FFFFFF', '#FFF1E2'], ring: '#E3122D', ringOpacity: .09, title: c.ink, text: c.text, dot: '#E3122D', button: 'red', bar: 'dark', tone: 'gold'},
  {glow: ['#FFE680', '#FFCB2B', '#FFAE1A'], ring: '#FFFFFF', ringOpacity: .36, title: c.ink, text: '#46310A', dot: '#121117', button: 'dark', bar: 'dark', tone: 'cream'},
] as const;
const look = (index: number) => looks[index % looks.length];

/** One full-screen colour with soft rings spreading from behind the picture. It fades into the next as you swipe. */
function Backdrop({index, x, width, height, focus}: {index: number; x: SharedValue<number>; width: number; height: number; focus: number}) {
  const {glow, ring, ringOpacity} = look(index), style = useAnimatedStyle(() => ({opacity: index === 0 ? 1 : interpolate(x.value / width, [index - 1, index], [0, 1], Extrapolation.CLAMP)}));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Svg width={width} height={height}><Defs><RadialGradient id={`bg${index}`} gradientUnits="userSpaceOnUse" cx={width / 2} cy={focus} r={height * .78}><Stop offset="0" stopColor={glow[0]}/><Stop offset="0.5" stopColor={glow[1]}/><Stop offset="1" stopColor={glow[2]}/></RadialGradient></Defs><Rect width={width} height={height} fill={`url(#bg${index})`}/>
    {[[.52, 1], [.74, .7], [.98, .38], [1.24, .2]].map(([r, fade]) => <Circle key={r} cx={width / 2} cy={focus} r={width * r} fill="none" stroke={ring} strokeOpacity={ringOpacity * fade} strokeWidth={width * .055}/>)}</Svg></Animated.View>;
}
function Copy({index, x, width, title, text}: {index: number; x: SharedValue<number>; width: number; title: string; text: string}) {
  // Words travel a little faster than the picture, so each page settles in two beats.
  const style = useAnimatedStyle(() => {const at = x.value / width - index; return {opacity: interpolate(Math.abs(at), [0, .45], [1, 0], Extrapolation.CLAMP), transform: [{translateX: -at * 70}]};});
  return <Animated.View style={[{paddingHorizontal: gutter + 6, gap: 12, minHeight: 176}, style]}><T as="hero" color={look(index).title}>{title}</T><T color={look(index).text} style={{fontSize: 16.5, lineHeight: 25}}>{text}</T></Animated.View>;
}
/** Progress as a strip of film: the frame being shown is wide and lit. */
function Frame({index, count, x, width}: {index: number; count: number; x: SharedValue<number>; width: number}) {
  const stops = Array.from({length: Math.max(2, count)}, (_, i) => i), colors = stops.map(i => look(i).dot);
  const style = useAnimatedStyle(() => {const at = x.value / width, near = interpolate(Math.abs(at - index), [0, 1], [1, 0], Extrapolation.CLAMP); return {width: 12 + 26 * near, opacity: .34 + .66 * near, backgroundColor: interpolateColor(at, stops, colors)};});
  return <Animated.View style={[{height: 12, borderRadius: 4}, style]}/>;
}
export default function Intro() {
  const {start, setPrefs} = useApp(), {width, height} = useScreen(), {top, bottom} = useSafeAreaInsets(), slides = start?.settings.intro.slides || [];
  const x = useSharedValue(0), [page, setPage] = useState(0), pages = useAnimatedRef<ScrollViewInstance>(), {go, stop} = useGlide(pages, true), last = page >= slides.length - 1, now = look(page), short = height < 720;
  const onScroll = useAnimatedScrollHandler(event => {x.value = event.contentOffset.x;});
  // The button and status bar change colour half way through a swipe, together with the background.
  useAnimatedReaction(() => Math.round(x.value / width), (next, before) => {if (before !== null && next !== before) runOnJS(setPage)(next);}, [width]);
  const finish = () => {setPrefs({introSeen: true}); router.replace('/permissions');};
  const artWidth = Math.min(width * .7, 310), artHeight = Math.min(artWidth * 1.02, height * (short ? .34 : .37)), gap = short ? 22 : 46, focus = height * (short ? .3 : .34);
  return <View style={{flex: 1, backgroundColor: look(0).glow[1], paddingTop: top + 10, paddingBottom: bottom + 18}}><StatusBar style={now.bar}/>
    {slides.map((_, i) => <Backdrop key={i} index={i} x={x} width={width} height={height} focus={focus}/>)}
    <View style={{height: 44, paddingHorizontal: gutter, alignItems: 'flex-end', justifyContent: 'center'}}>{!last && <Press onPress={finish} hitSlop={12} style={{padding: 8}}><T as="label" color={now.title}>Skip</T></Press>}</View>
    <Animated.ScrollView ref={pages as never} horizontal {...pagesOf(width)} onScrollBeginDrag={stop} showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll} contentContainerStyle={{alignItems: 'center'}}>
      {slides.map((slide, i) => <View key={i} style={{width, gap}} accessibilityLabel={`${slide.title} ${slide.text}`}><View style={{alignItems: 'center'}}><IntroArt scene={slide.scene} width={artWidth} height={artHeight} active={page === i} tone={look(i).tone}/></View><Copy index={i} x={x} width={width} title={slide.title} text={slide.text}/></View>)}
    </Animated.ScrollView>
    <View style={{paddingHorizontal: gutter, gap: 22, marginTop: 10}}><View style={{flexDirection: 'row', gap: 6, paddingLeft: 6}} accessible accessibilityLabel={`Page ${page + 1} of ${slides.length}`}>{slides.map((_, i) => <Frame key={i} index={i} count={slides.length} x={x} width={width}/>)}</View>
      <Button label={last ? 'Let’s go' : 'Next'} icon={ArrowRight} trailing kind={now.button} onPress={() => {if (last) finish(); else go(x.value, (page + 1) * width);}}/></View>
  </View>;
}
