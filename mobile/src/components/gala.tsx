import {LinearGradient} from 'expo-linear-gradient';
import {usePathname} from 'expo-router';
import {ArrowRight} from 'lucide-react-native';
import {useCallback, useEffect, useId, useRef, useState, type ReactNode} from 'react';
import {BackHandler, Keyboard, PixelRatio, ScrollView, StyleSheet, Text, View} from 'react-native';
import Animated, {cancelAnimation, Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Defs, LinearGradient as Shade, Rect, Stop} from 'react-native-svg';
import {Valance} from '@/art/curtains';
import {box, Eighty} from '@/art/eighty';
import {Spotlight} from '@/art/stage-light';
import {useApp} from '@/lib/app-state';
import {useCovered} from '@/lib/cover';
import {useCalm} from '@/lib/motion';
import {useParty, type Act} from '@/lib/party';
import {font, foilGrad} from '@/lib/theme';
import {Opening} from './opening';
import {Button, cheer, T} from './ui';

/** The admin's words: *these* in gold, and a new line stays a new line. */
export const gilt = (text: string) => text.split(/\*([^*]+)\*/).map((part, i) => i % 2 ? <Text key={i} style={{color: '#FFD979'}}>{part}</Text> : part);
const bengali = (text: string) => /[\u0980-\u09ff]/.test(text);
/** The largest size, up to `size`, that keeps the words on one line of this room. Long words wrap instead of shrinking away. */
export function fitted(text: string, size: number, room: number) {
  const letters = Math.max(1, ...text.replace(/\*/g, '').split('\n').map(line => line.length)), one = Math.floor(2 * room / (letters * .53 * Math.min(PixelRatio.getFontScale(), 1.15))) / 2;
  return one >= 17 ? Math.min(size, one) : Math.min(size, 20);
}
/** The Bengali line, or whatever the admin has put in its place. */
export const Greeting = ({text, size = 24}: {text: string; size?: number}) => <Text maxFontSizeMultiplier={1.15} style={{fontFamily: bengali(text) ? font.bengali : font.heavy, fontSize: size, lineHeight: Math.round(size * 1.48), color: '#FFD979', textAlign: 'center'}}>{text}</Text>;

/** Velvet in five folds, darker where it hangs from the rail and where it meets the floor. */
function Cloth() {
  const id = useId().replace(/\W/g, '');
  return <><Svg width="100%" height="100%" viewBox="0 0 500 1000" preserveAspectRatio="none"><Defs>
      <Shade id={`v${id}`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#33040D"/><Stop offset="0.28" stopColor="#7C0C1E"/><Stop offset="0.5" stopColor="#A8142B"/><Stop offset="0.7" stopColor="#6E0A1A"/><Stop offset="1" stopColor="#33040D"/></Shade>
      <Shade id={`d${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1E0207" stopOpacity=".5"/><Stop offset="0.3" stopColor="#1E0207" stopOpacity=".12"/><Stop offset="0.62" stopColor="#1E0207" stopOpacity=".3"/><Stop offset="1" stopColor="#1E0207" stopOpacity=".78"/></Shade></Defs>
      {[0, 1, 2, 3, 4].map(i => <Rect key={i} x={i * 100} y={0} width={101} height={1000} fill={`url(#v${id})`}/>)}<Rect width={500} height={1000} fill={`url(#d${id})`}/></Svg>
    <LinearGradient colors={foilGrad} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{position: 'absolute', left: 0, right: 0, bottom: 34, height: 5}}/><LinearGradient colors={foilGrad} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{position: 'absolute', left: 0, right: 0, bottom: 27, height: 1.5}}/></>;
}
/** One line of the welcome, rising after the one above it. */
function Line({say, order, children}: {say: SharedValue<number>; order: number; children: ReactNode}) {
  const style = useAnimatedStyle(() => {const at = interpolate(say.value, [order * .16, order * .16 + .36], [0, 1], 'clamp'); return {opacity: at, transform: [{translateY: 18 * (1 - at)}]};});
  return <Animated.View style={[{alignItems: 'center'}, style]}>{children}</Animated.View>;
}

/**
 * Udayan's stage curtain with the anniversary emblem on it. At the opening the white arch of the phone's splash screen
 * turns to gold, ৮০ rises in it like the sun, and the curtain parts on the app; the first time, once the welcome is read.
 */
function Curtain({act, onShut, onOpen}: {act: Act; onShut: () => void; onOpen: (greeted: boolean) => void}) {
  const {ready} = useApp(), {due, settle, greet, welcome, words} = useParty(), {top, bottom} = useSafeAreaInsets(), calm = useCalm(), [hello] = useState(act !== 'end' && greet);
  const [size, setSize] = useState({width: 0, height: 0}), [below, setBelow] = useState(0), [shut, setShut] = useState(false), [scene, setScene] = useState<'mark' | 'welcome' | 'leaving'>('mark'), [entered, setEntered] = useState(false), [rested, setRested] = useState(false);
  const cover = useSharedValue(act === 'open' || calm ? 0 : 1), cloth = useSharedValue(act === 'open' || calm ? 1 : 0), mark = useSharedValue(0), sun = useSharedValue(0), say = useSharedValue(0), gone = useSharedValue(0);
  const snug = size.height - top - bottom < 700, width = Math.min(size.width * (hello ? .7 : .76), 340, size.height * (hello && snug ? .36 : .44)), height = width * box.height / box.width, first = 148 / (width * 440 / box.width || 1);

  // Where the emblem rests: emblem and words together stand in the middle, between the rail and the hem.
  const head = top + (snug ? 64 : 72), foot = bottom + (snug ? 46 : 52), y = head + Math.max(0, (size.height - head - foot - height - below) / 2);

  const closed = useCallback(() => setShut(true), []);
  useEffect(() => {
    const end = (done?: boolean) => {'worklet'; if (done) runOnJS(closed)();};
    if (act === 'open' || calm) cover.value = withTiming(1, {duration: 280}, end); else cloth.value = withTiming(1, {duration: 640, easing: Easing.bezier(.35, 0, .2, 1)}, end);
    // Once only: this curtain closes one time and opens one time.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {if (shut) onShut();}, [onShut, shut]);
  // Behind the closed curtain the app follows the clock at once.
  useEffect(() => {if (shut) settle();}, [settle, shut]);

  const drawn = size.width > 0 && below > 0 && (shut || act === 'open');
  useEffect(() => {
    if (!drawn) return;
    if (calm) {mark.value = withTiming(1, {duration: 1}); sun.value = 1;}
    else {mark.value = withTiming(1, {duration: 760, easing: Easing.out(Easing.back(1.25))}); sun.value = withDelay(380, withTiming(1, {duration: 980, easing: Easing.out(Easing.cubic)}));}
    say.value = withDelay(calm ? 0 : hello ? 1150 : 560, withTiming(1, {duration: calm ? 200 : hello ? 1300 : 800, easing: Easing.out(Easing.quad)}));
    const rest = setTimeout(() => setRested(true), calm ? 900 : act === 'end' ? 2500 : hello ? 1150 : 1900);
    return () => clearTimeout(rest);
  }, [act, calm, drawn, hello, mark, say, sun]);

  const leave = useCallback(() => setScene('leaving'), []);
  useEffect(() => {
    if (!rested || !shut || scene === 'leaving') return;
    // The day ended while the welcome was still waiting: it simply opens.
    if (hello && due && !entered) {setScene('welcome'); return;}
    if (ready) leave();
  }, [due, entered, hello, leave, ready, rested, scene, shut]);
  const latest = useRef(onOpen);
  useEffect(() => {latest.current = onOpen;});
  useEffect(() => {
    if (scene !== 'leaving') return;
    const done = () => latest.current(entered), end = (over?: boolean) => {'worklet'; if (over) runOnJS(done)();};
    gone.value = withTiming(1, {duration: 260, easing: Easing.in(Easing.quad)});
    if (calm) cover.value = withDelay(160, withTiming(0, {duration: 260}, end)); else cloth.value = withDelay(170, withTiming(0, {duration: 980, easing: Easing.bezier(.6, 0, .2, 1)}, end));
  }, [calm, cloth, cover, entered, gone, scene]);

  const enter = useCallback(() => {if (entered) return; cheer(); welcome(); setEntered(true);}, [entered, welcome]);
  // Back does what the button does; before that there is nothing to go back to.
  useEffect(() => {const back = BackHandler.addEventListener('hardwareBackPress', () => {if (scene === 'welcome') enter(); return true;}); return () => back.remove();}, [enter, scene]);

  const from = act === 'open' && size.height ? size.height / 2 - (y + height / 2) + height * .037 * first : 26, small = act === 'open' ? first : .82;
  const whole = useAnimatedStyle(() => ({opacity: cover.value}));
  const left = useAnimatedStyle(() => ({transform: [{translateX: -size.width * .1 * (1 - cloth.value)}, {scaleX: .14 + .86 * cloth.value}]})), right = useAnimatedStyle(() => ({transform: [{translateX: size.width * .1 * (1 - cloth.value)}, {scaleX: .14 + .86 * cloth.value}]}));
  const rail = useAnimatedStyle(() => ({transform: [{translateY: -(top + 90) * (1 - cloth.value)}]})), light = useAnimatedStyle(() => ({opacity: .8 * sun.value * (1 - gone.value)}));
  const emblem = useAnimatedStyle(() => ({opacity: act === 'open' ? 1 : Math.min(1, mark.value * 2), transform: [{translateY: from * (1 - mark.value)}, {scale: small + (1 - small) * mark.value}]})), content = useAnimatedStyle(() => ({opacity: 1 - gone.value, transform: [{scale: 1 + .07 * gone.value}]}));
  return <Animated.View accessibilityViewIsModal onLayout={event => {const {width: w, height: h} = event.nativeEvent.layout; setSize({width: w, height: h});}} style={[StyleSheet.absoluteFill, {zIndex: 60, overflow: 'hidden'}, whole]}>
    <Animated.View style={[{position: 'absolute', left: 0, top: 0, bottom: 0, width: '50.3%', transformOrigin: 'left'}, left]}><Cloth/></Animated.View><Animated.View style={[{position: 'absolute', right: 0, top: 0, bottom: 0, width: '50.3%', transformOrigin: 'right'}, right]}><Cloth/></Animated.View>
    {size.width > 0 && <Animated.View style={[StyleSheet.absoluteFill, {pointerEvents: 'none'}, light]}><Spotlight left={0} width={size.width * .8} height={size.height * .74} side={1} delay={0}/><Spotlight left={size.width} width={size.width * .8} height={size.height * .74} side={-1} delay={1500}/></Animated.View>}
    <Animated.View style={[{position: 'absolute', top: 0, left: 0, pointerEvents: 'none'}, rail]}><Valance solid={top + 16} gala/></Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, content]}><ScrollView showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={{flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingTop: head, paddingBottom: foot, paddingHorizontal: 26}}>
      <View style={{width, height}}>{drawn && <Animated.View style={emblem}><Eighty width={width} up={sun}/></Animated.View>}</View>
      {hello ? <View onLayout={event => setBelow(event.nativeEvent.layout.height)} style={{alignSelf: 'stretch', alignItems: 'center', paddingTop: snug ? 14 : 22, pointerEvents: scene === 'welcome' ? 'auto' : 'none'}} accessibilityElementsHidden={scene !== 'welcome'} importantForAccessibility={scene === 'welcome' ? 'auto' : 'no-hide-descendants'}>
          <Line say={say} order={0}><Greeting text={words.bengali} size={fitted(words.bengali, 24, size.width - 52)}/></Line><Line say={say} order={1}><T as="hero" color="#fff" center maxFontSizeMultiplier={1.12} style={{fontSize: snug ? 28 : 32, lineHeight: snug ? 35 : 40, marginTop: snug ? 0 : 4}}>{gilt(words.welcomeHeading)}</T></Line>
          {words.welcomeText ? <Line say={say} order={2}><T color="rgba(255,240,214,.9)" center maxFontSizeMultiplier={1.2} style={[{marginTop: snug ? 8 : 12, maxWidth: 340}, snug && {fontSize: 14.5, lineHeight: 21}]}>{words.welcomeText}</T></Line> : null}
          <Line say={say} order={3}><Button label={words.welcomeButton} kind="gold" icon={ArrowRight} trailing busy={entered && !ready} onPress={enter} style={{marginTop: snug ? 16 : 24, minWidth: 236}}/></Line></View>
        : <View onLayout={event => setBelow(event.nativeEvent.layout.height)} style={{alignItems: 'center', paddingTop: 26}} accessibilityLiveRegion="polite"><Line say={say} order={0}><T as="h2" color="#fff" center maxFontSizeMultiplier={1.12}>{act === 'end' ? 'Thank you for\ncelebrating with us.' : 'Eighty years.\nThe show goes on.'}</T></Line><Line say={say} order={2}><T as="small" color="#F3CC72" center maxFontSizeMultiplier={1.12} style={{marginTop: 6}}>Since 27 December 1946</T></Line></View>}
    </ScrollView></Animated.View>
  </Animated.View>;
}

const leaf = ['#F3CC72', '#FFF1C2', '#D99A2B', '#F8DC96', '#C8162E', '#FFFFFF'], between = (a: number, b: number) => a + Math.random() * (b - a);
function Piece({index, clock, width, height}: {index: number; clock: SharedValue<number>; width: number; height: number}) {
  const [p] = useState(() => ({x: between(-20, width), w: between(6, 10), h: between(10, 17), wait: between(0, .42), lasts: between(.42, .58), sway: between(5, 11), turn: between(0, 6.2), spin: between(-300, 300), flip: between(9, 20)}));
  const style = useAnimatedStyle(() => {const t = Math.min(1, Math.max(0, (clock.value - p.wait) / p.lasts)); return {opacity: t <= 0 || t >= 1 ? 0 : Math.min(1, (1 - t) * 7), transform: [{translateX: p.x + 24 * Math.sin(p.turn + t * p.sway)}, {translateY: -40 + (height + 60) * Math.pow(t, 1.25)}, {rotate: `${p.turn * 57 + t * p.spin}deg`}, {scaleY: Math.cos(p.turn + t * p.flip)}]};});
  return <Animated.View style={[{position: 'absolute', left: 0, top: 0, width: p.w, height: p.h, borderRadius: 1.5, backgroundColor: leaf[index % leaf.length]}, style]}/>;
}
/** Gold leaf over the app for a few seconds after the welcome, then nothing. */
function GoldLeaf({onDone}: {onDone: () => void}) {
  const clock = useSharedValue(0), calm = useCalm(), [size, setSize] = useState({width: 0, height: 0});
  useEffect(() => {
    if (calm) {onDone(); return;}
    clock.value = withTiming(1, {duration: 6200, easing: Easing.linear}, done => {'worklet'; if (done) runOnJS(onDone)();});
    return () => cancelAnimation(clock);
  }, [calm, clock, onDone]);
  return <View onLayout={event => {const {width, height} = event.nativeEvent.layout; setSize({width, height});}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, {zIndex: 70, overflow: 'hidden', pointerEvents: 'none'}]}>{size.width > 0 && Array.from({length: 38}, (_, i) => <Piece key={i} index={i} clock={clock} {...size}/>)}</View>;
}

/** Screens where someone is typing, chatting or setting the app up. */
const occupied = /^\/(chat|form|sign-in|sign-up|forgot|account|permissions|intro|welcome|pick-cinema)\b/;
/** What stands between launching and the app: Udayan's opening or, on the anniversary, its curtain. The curtain also closes over an open app when the day starts or ends, and opens on the new look. */
export function Entrance() {
  const {ready, opened, setOpened} = useApp(), {read, known, due, on, settle, act, setAct} = useParty(), path = usePathname(), busy = useCovered(), [covered, setCovered] = useState(false), [leafing, setLeafing] = useState(false);
  useEffect(() => {
    if (act || !read) return;
    if (!opened) {if (due) setAct('open'); return;}
    if (due === on) return;
    // Nobody is interrupted. Round someone who is typing the colours change, and the welcome waits for the next opening; a ticket, trailer or photo is looked at first, and the curtain comes when it closes.
    if (occupied.test(path) || Keyboard.isVisible()) settle(); else if (!busy) setAct(due ? 'start' : 'end');
  }, [act, busy, due, on, opened, path, read, setAct, settle]);
  const open = useCallback(() => setOpened(true), [setOpened]), shut = useCallback(() => setCovered(true), []), swept = useCallback(() => setLeafing(false), []);
  return <>{!opened && !covered && <Opening rolling={read && !act} ready={ready && known && !due} onDone={open}/>}
    {act && <Curtain act={act} onShut={shut} onOpen={greeted => {setAct(null); open(); if (greeted) setLeafing(true);}}/>}{leafing && <GoldLeaf onDone={swept}/>}</>;
}
