import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {Children, isValidElement, useEffect, useState, type ReactNode} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewProps} from 'react-native';
import Animated, {cancelAnimation, Easing, FadeIn, FadeInDown, FadeOut, SlideInUp, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, ZoomIn} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {Bunch} from '@/art/balloons';
import {Valance} from '@/art/curtains';
import {Doodle, DoodleField, scatter, type Placed} from '@/art/doodles';
import {Numerals} from '@/art/eighty';
import {Rays} from '@/art/marquee';
import {useCalm} from '@/lib/motion';
import {useDye, useParty} from '@/lib/party';
import {useScreen} from '@/lib/screen';
import {c, gutter, tabBarSpace} from '@/lib/theme';
import {T} from './ui';

/** A tab's main scroll view. Once the red top has scrolled away, a red strip stays behind the phone's clock so it can still be read. */
export function TabScroll(props: ScrollViewProps & {ref?: React.Ref<React.ComponentRef<typeof ScrollView>>}) {
  const {top} = useSafeAreaInsets(), {on} = useParty(), [past, setPast] = useState(false);
  return <View style={{flex: 1}}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: tabBarSpace}} scrollEventThrottle={32} {...props} onScroll={event => setPast(event.nativeEvent.contentOffset.y > 96)}/>
    {past && <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={{position: 'absolute', top: 0, left: 0, right: 0, height: top, pointerEvents: 'none'}}><LinearGradient colors={on ? ['#3A0610', '#5E0A18'] : ['#8E0B1F', '#B00C22']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{flex: 1}}/></Animated.View>}</View>;
}

/** The white floor under a dark stage: a wide, shallow curve, the same one as on the website. */
export function StageEdge({color = '#fff', height = 34, flip}: {color?: string; height?: number; flip?: boolean}) {
  return <View style={{height, marginBottom: flip ? 0 : -1, marginTop: flip ? -1 : 0}}><Svg width="100%" height={height} viewBox="0 0 400 34" preserveAspectRatio="none"><Path fill={color} d={flip ? 'M0 0 H400 V4 Q200 62 0 4 Z' : 'M0 34 V30 Q200 -28 400 30 V34 Z'}/></Svg></View>;
}
/** ৮০, large and faint, behind a page's title on the anniversary. */
export const Watermark = ({top}: {top: number}) => <View style={[StyleSheet.absoluteFill, {overflow: 'hidden', pointerEvents: 'none'}]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><View style={{position: 'absolute', right: -14, top, opacity: .22}}><Numerals width={214}/></View></View>;
/** The top of a tab: curtain, title, anything that belongs with it, then the white floor. */
export function TabTop({title, text, children}: {title: string; text?: string; children?: ReactNode}) {
  const {top} = useSafeAreaInsets(), {on, top: colors} = useDye();
  return <LinearGradient colors={colors} start={{x: 0, y: 0}} end={{x: .7, y: 1}}>{on ? <Watermark top={top + 62}/> : <DoodleField items={scatter.top} color="#FFD34D" opacity={.14}/>}{on && <Bunch height={122} style={{right: -6, top: top + 44}}/>}<View style={StyleSheet.absoluteFill}><Valance solid={top + 26}/></View><View style={{paddingTop: top + 78, paddingHorizontal: gutter, gap: 16, paddingBottom: 14}}><View style={{gap: 2}}><T as="hero" color="#fff">{title}</T>{text ? <T color="rgba(255,255,255,.92)">{text}</T> : null}</View>{children}</View><StageEdge height={26}/></LinearGradient>;
}
/** A full-width strip with curved edges, for the section that matters most on a page. */
export function Band({tone, children}: {tone: 'red' | 'soft'; children: ReactNode}) {
  const {on} = useParty();
  return <View>{tone === 'red' ? <LinearGradient colors={on ? ['#3A0610', '#6E0A1A', '#2A0509'] : ['#8F0A1C', '#B00C22', '#7D0A1B']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={StyleSheet.absoluteFill}/> : <View style={[StyleSheet.absoluteFill, {backgroundColor: c.soft}]}/>}<StageEdge height={28} flip/><View style={{paddingVertical: 24}}>{children}</View><StageEdge height={28}/></View>;
}

const scenes: Record<'in' | 'up', Placed[]> = {
  in: [['ticket', .13, .5, 46, -16], ['popcorn', .87, .48, 50, 12], ['star', .24, .8, 24, 10], ['glasses', .82, .82, 46, -10], ['spark', .3, .42, 18, 0]],
  up: [['clapper', .13, .48, 48, -12], ['cup', .88, .5, 46, 12], ['heart', .22, .8, 26, -12], ['film', .8, .83, 46, 10], ['spark', .72, .42, 18, 0]],
};
/** A drawing that flies out from behind the logo to its place, then floats there. */
function Flyer({item: [name, x, y, size, turn], index, width, height}: {item: Placed; index: number; width: number; height: number}) {
  const out = useSharedValue(0), float = useSharedValue(0), calm = useCalm();
  useEffect(() => {
    out.value = calm ? 1 : withDelay(420 + index * 90, withSpring(1, {mass: 1, damping: 11, stiffness: 90}));
    if (!calm) float.value = withDelay(1300 + index * 240, withRepeat(withTiming(1, {duration: 2300 + index * 260, easing: Easing.inOut(Easing.sin)}), -1, true));
    return () => {cancelAnimation(out); cancelAnimation(float);};
  }, [calm, float, index, out]);
  const style = useAnimatedStyle(() => ({opacity: Math.min(1, out.value * 1.6) * .7, transform: [{translateX: (width * (.5 - x)) * (1 - out.value)}, {translateY: height * (.62 - y) * (1 - out.value) - 7 * float.value}, {rotate: `${turn * out.value + 5 * float.value - 120 * (1 - out.value)}deg`}, {scale: .3 + .7 * out.value}]}));
  return <Animated.View style={[{position: 'absolute', left: width * x - size / 2, top: height * y - size / 2}, style]}><Doodle name={name} size={size} color="#FFE08A" accent="#FFC81E" weight={2.4}/></Animated.View>;
}
/** Sign-in screens. The curtain drops, the logo lands in a turning sunrise, and the form follows line by line. */
export function Stage({children, foot, scene = 'in'}: {children: ReactNode; foot?: ReactNode; scene?: 'in' | 'up'}) {
  const {top, bottom} = useSafeAreaInsets(), {width, height} = useScreen(), {top: colors} = useDye(), small = height < 700, logo = small ? 126 : 156, tall = Math.round(top + (small ? 58 : 80) + logo * .834 + 48);
  return <KeyboardAvoidingView style={{flex: 1, backgroundColor: '#fff'}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow: 1, paddingBottom: bottom + 20}} bounces={false}>
    <LinearGradient colors={colors} start={{x: 0, y: 0}} end={{x: .7, y: 1}} style={{height: tall, overflow: 'hidden'}}>
      <Animated.View entering={FadeIn.delay(260).duration(700)} style={StyleSheet.absoluteFill}><Rays width={width} height={tall} x={width / 2} y={top + (small ? 58 : 80) + logo * .42} count={18} color="#FFC233" strength={.34}/></Animated.View>
      {scenes[scene].map((item, index) => <Flyer key={item[0]} item={item} index={index} width={width} height={tall}/>)}
      <Animated.View entering={SlideInUp.duration(720).easing(Easing.out(Easing.back(1.1)))} style={{position: 'absolute', top: 0, left: 0}}><Valance solid={top + (small ? 14 : 30)}/></Animated.View>
      <Animated.View entering={ZoomIn.delay(260).springify().mass(1).damping(12).stiffness(120)} style={{alignItems: 'center', paddingTop: top + (small ? 58 : 80)}}><Image source={require('../../assets/logo.png')} style={{width: logo, height: logo * .834}} contentFit="contain" accessibilityLabel="Udayan Cinema"/></Animated.View>
      <View style={{position: 'absolute', left: 0, right: 0, bottom: -1}}><StageEdge/></View></LinearGradient>
    <View style={{paddingHorizontal: gutter + 4, paddingTop: 6, marginTop: -1, backgroundColor: '#fff', flex: 1, gap: 18}}>{Children.toArray(children).map((child, index) => <Animated.View key={isValidElement(child) ? child.key : index} entering={FadeInDown.delay(360 + index * 80).duration(420).easing(Easing.out(Easing.cubic))}>{child}</Animated.View>)}</View>{foot && <Animated.View entering={FadeIn.delay(900).duration(400)} style={{paddingHorizontal: gutter + 4, paddingTop: 22}}>{foot}</Animated.View>}
  </ScrollView></KeyboardAvoidingView>;
}
