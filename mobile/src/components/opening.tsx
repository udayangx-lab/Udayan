import {Image} from 'expo-image';
import {useEffect, useState} from 'react';
import {StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {Easing, FadeIn, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming} from 'react-native-reanimated';
import {Curtains} from '@/art/curtains';
import {Marquee} from '@/art/marquee';
import {Projector} from '@/art/projector';
import {c, font} from '@/lib/theme';
import {T} from './ui';

const letters = 'UDAYAN'.split('');
function Letter({char, index, go}: {char: string; index: number; go: boolean}) {
  const t = useSharedValue(0);
  useEffect(() => {if (go) t.value = withDelay(120 + index * 70, withSpring(1, {damping: 12, stiffness: 150}));}, [go, index, t]);
  const style = useAnimatedStyle(() => ({opacity: Math.min(1, t.value * 1.6), transform: [{translateY: 34 * (1 - t.value)}, {rotate: `${8 * (1 - t.value)}deg`}]}));
  return <Animated.Text maxFontSizeMultiplier={1} style={[{fontFamily: font.heavy, fontSize: 52, lineHeight: 58, letterSpacing: 1, color: '#fff'}, style]}>{char}</Animated.Text>;
}

/**
 * The show begins. First visit: the curtain parts on the lit marquee, the projector starts, the name lands, and then the
 * intro follows. Later visits: the curtain simply opens on the app, in under a second.
 */
export function Opening({full, ready, onDone}: {full: boolean; ready: boolean; onDone: () => void}) {
  const {width} = useWindowDimensions(), calm = useReducedMotion(), open = useSharedValue(0), leave = useSharedValue(1), [lit, setLit] = useState(false), art = Math.min(width * .8, 330);
  useEffect(() => {
    if (!ready) return;
    if (calm) {leave.value = withDelay(full ? 1300 : 250, withTiming(0, {duration: 300}, done => {if (done) runOnJS(onDone)();})); open.value = 1; setLit(true); return;}
    if (!full) {open.value = withDelay(220, withTiming(1, {duration: 900, easing: Easing.inOut(Easing.cubic)}, done => {if (done) runOnJS(onDone)();})); return;}
    open.value = withDelay(450, withTiming(1, {duration: 1500, easing: Easing.inOut(Easing.cubic)}));
    const show = setTimeout(() => setLit(true), 1000);
    leave.value = withDelay(4300, withTiming(0, {duration: 420}, done => {if (done) runOnJS(onDone)();}));
    return () => clearTimeout(show);
  }, [calm, full, leave, onDone, open, ready]);
  const fade = useAnimatedStyle(() => ({opacity: leave.value})), badge = useAnimatedStyle(() => ({opacity: 1 - Math.min(1, open.value * 5)}));
  return <Animated.View style={[StyleSheet.absoluteFill, {zIndex: 50}, fade]} accessibilityLabel="Udayan Cinema" accessible>
    {full && <View style={[StyleSheet.absoluteFill, {backgroundColor: c.night, alignItems: 'center', justifyContent: 'center'}]}>
      <Marquee width={art} height={art * .92}><View style={{marginLeft: art * .2, marginTop: art * .15}}><Projector size={art * .6} beam={lit}/></View></Marquee>
      <View style={{flexDirection: 'row', marginTop: 38, marginBottom: 12}} accessibilityElementsHidden>{letters.map((char, i) => <Letter key={i} char={char} index={i} go={lit}/>)}</View>
      {lit && <Animated.View entering={FadeIn.delay(800).duration(500)} style={{alignItems: 'center'}}><T as="h3" color={c.sun}>Entertaining since 1946</T></Animated.View>}
    </View>}
    <Curtains open={open}/>
    <Animated.View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center', pointerEvents: 'none'}, badge]}><Image source={require('../../assets/logo.png')} style={{width: 210, height: 178}} contentFit="contain"/></Animated.View>
  </Animated.View>;
}
