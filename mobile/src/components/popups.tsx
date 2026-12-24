import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {Ticket, X} from 'lucide-react-native';
import {useEffect, useId, useState} from 'react';
import {BackHandler, Modal, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import Animated, {Extrapolation, FadeIn, FadeInDown, FadeInUp, FadeOut, interpolate, useAnimatedStyle, useSharedValue, ZoomIn, type SharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {ClipPath, Defs, G, Image as SvgImage, LinearGradient as Shade, Path, Rect, Stop} from 'react-native-svg';
import {Doodle, DoodleField} from '@/art/doodles';
import {asset, type Cinema, type Film} from '@/lib/api';
import {dayName, runtime} from '@/lib/dates';
import {useCovering} from '@/lib/cover';
import {useLeave} from '@/lib/motion';
import {useScreen} from '@/lib/screen';
import {useDye} from '@/lib/party';
import {c, font, lift, radius} from '@/lib/theme';
import {openFilm} from './films';
import {SnapCarousel} from './snap-carousel';
import {Button, Press, T} from './ui';

const cut = 62, panelHeight = 194;
/** The card's outline: a corner cut away for the close button, and a ticket's notch on each side above the details. */
function outline(w: number, h: number, notch: number) {
  const r = 32, a = 22, b = 26, n = 10;
  return `M${r} 0 H${w - cut - a} Q${w - cut} 0 ${w - cut} ${a} V${cut - b} Q${w - cut} ${cut} ${w - cut + b} ${cut} H${w - a} Q${w} ${cut} ${w} ${cut + a} V${notch - n} A${n} ${n} 0 0 0 ${w} ${notch + n} V${h - r} Q${w} ${h} ${w - r} ${h} H${r} Q0 ${h} 0 ${h - r} V${notch + n} A${n} ${n} 0 0 0 0 ${notch - n} V${r} Q0 0 ${r} 0 Z`;
}
/** One film, its artwork filling the whole card, with the details on frosted glass. */
function Banner({film, index, x, step, width, height, onOpen, onClose}: {film: Film; index: number; x: SharedValue<number>; step: number; width: number; height: number; onOpen: () => void; onClose: () => void}) {
  const id = useId().replace(/\W/g, ''), day = film.shows[0].date, shows = film.shows.filter(item => item.date === day), fit = width < 335 ? 2 : 3, notch = height - panelHeight - 30, path = outline(width, height, notch);
  const style = useAnimatedStyle(() => {const far = Math.abs(x.value / step - index); return {opacity: interpolate(far, [0, 1], [1, .5], Extrapolation.CLAMP), transform: [{scale: interpolate(far, [0, 1], [1, .92], Extrapolation.CLAMP)}]};});
  return <Animated.View style={[{width, height}, style]}>
    <Svg width={width} height={height}><Defs><ClipPath id={`cut${id}`}><Path d={path}/></ClipPath><Shade id={`dim${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset={(notch - 110) / height} stopColor="#1A060C" stopOpacity="0"/><Stop offset={(notch + 22) / height} stopColor="#1A060C" stopOpacity=".9"/><Stop offset="1" stopColor="#1A060C" stopOpacity=".96"/></Shade><Shade id={`rim${id}`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity=".7"/><Stop offset="0.5" stopColor="#fff" stopOpacity=".16"/><Stop offset="1" stopColor="#FFE08A" stopOpacity=".6"/></Shade></Defs>
      <G clipPath={`url(#cut${id})`}><Rect width={width} height={height} fill="#3A2126"/><SvgImage href={{uri: asset(film.poster)}} width={width} height={height} preserveAspectRatio="xMidYMid slice"/><Rect width={width} height={height} fill={`url(#dim${id})`}/></G>
      <Path d={path} fill="none" stroke={`url(#rim${id})`} strokeWidth={1.4}/><Path d={`M18 ${notch} H${width - 18}`} stroke="#fff" strokeOpacity={.6} strokeWidth={1.6} strokeDasharray="1.5 7" strokeLinecap="round"/></Svg>
    <Press onPress={onOpen} scale={1} accessibilityLabel={`${film.title}, details`} style={{position: 'absolute', left: 0, right: cut, top: 0, height: notch}}>{null}</Press>
    <View style={{position: 'absolute', left: 12, right: 12, bottom: 12, height: panelHeight, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.26)'}}><Image source={{uri: asset(film.poster)}} style={{position: 'absolute', left: -13, bottom: -13, width, height}} contentFit="cover" blurRadius={28}/><View style={[StyleSheet.absoluteFill, {backgroundColor: 'rgba(24,6,11,.34)'}]}/>
      <View style={{flex: 1, padding: 16, justifyContent: 'space-between'}}><View><T as="h1" color="#fff" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.7} maxFontSizeMultiplier={1.1} style={{fontSize: 26, lineHeight: 33}}>{film.title}</T><T as="small" color="rgba(255,255,255,.88)" numberOfLines={1} maxFontSizeMultiplier={1.1}>{[film.languages.join(', '), film.censor, runtime(film.duration)].filter(Boolean).join(' · ')}</T></View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><T as="label" color={c.sun} maxFontSizeMultiplier={1.1}>{dayName(day)}</T><T as="label" color="#fff" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{flex: 1}}>{shows.slice(0, fit).map(show => show.time).join(' · ')}{shows.length > fit ? ` · +${shows.length - fit}` : ''}</T></View>
        <Button label="Book tickets" kind="gold" icon={Ticket} onPress={onOpen} style={{minHeight: 50}}/></View></View>
    <Press onPress={onClose} accessibilityLabel="Close" scale={.88} hitSlop={6} style={s.close}><X size={22} color={c.ink} strokeWidth={2.4}/></Press></Animated.View>;
}
/** The film in front, blurred until only its colours are left, fills the screen behind the card. */
function Glow({film, index, x, step}: {film: Film; index: number; x: SharedValue<number>; step: number}) {
  const style = useAnimatedStyle(() => ({opacity: interpolate(Math.abs(x.value / step - index), [0, 1], [1, 0], Extrapolation.CLAMP)}));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}><Image source={{uri: asset(film.cover || film.poster)}} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={50}/></Animated.View>;
}
function Mark({index, x, step}: {index: number; x: SharedValue<number>; step: number}) {
  const style = useAnimatedStyle(() => {const near = interpolate(Math.abs(x.value / step - index), [0, 1], [1, 0], Extrapolation.CLAMP); return {width: 7 + 17 * near, opacity: .45 + .55 * near};});
  return <Animated.View style={[{height: 7, borderRadius: 4, backgroundColor: '#fff'}, style]}/>;
}
/** What is on, the moment the app opens: every film now showing, to swipe through and book. */
export function NowShowingPopup({films, cinema, away, onClose}: {films: Film[]; cinema: Cinema; /** Something else needs the screen: it closes by itself. */ away?: boolean; onClose: () => void}) {
  const {width, height} = useScreen(), {top, bottom} = useSafeAreaInsets(), x = useSharedValue(0), [page, setPage] = useState(0), card = Math.min(width - 48, 400), tall = Math.min(card * 1.66, height - top - bottom - 178), step = card + 14;
  const {shown, leave} = useLeave(onClose), book = (id: string) => {leave(); openFilm(id);};
  useCovering();
  useEffect(() => {if (away) leave();}, [away, leave]);
  return <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={leave}>{shown && <Animated.View entering={FadeIn.duration(260)} exiting={FadeOut.duration(200)} style={{flex: 1, backgroundColor: 'rgba(26,5,10,.94)'}}>
    {films.map((film, index) => Math.abs(index - page) < 2 ? <Glow key={film.id} film={film} index={index} x={x} step={step}/> : null)}<LinearGradient colors={['rgba(20,4,9,.62)', 'rgba(20,4,9,.34)', 'rgba(20,4,9,.66)']} style={StyleSheet.absoluteFill}/><Pressable style={StyleSheet.absoluteFill} onPress={leave} accessibilityElementsHidden importantForAccessibility="no"/>
    <View style={{flex: 1, paddingTop: top + 12, paddingBottom: bottom + 12, justifyContent: 'center', gap: 18, pointerEvents: 'box-none'}}>
      <Animated.View entering={FadeInDown.delay(120).duration(420)} style={{alignItems: 'center', pointerEvents: 'none'}}><Text maxFontSizeMultiplier={1.15} style={{fontFamily: font.bengali, fontSize: 29, lineHeight: 42, color: '#fff'}}>এখন চলছে</Text><T as="label" color="rgba(255,255,255,.9)">Now showing at Udayan {cinema.name}</T></Animated.View>
      <Animated.View entering={FadeInUp.delay(80).springify().mass(1).damping(17).stiffness(120)}><SnapCarousel items={films} step={step} width={width} x={x} onPage={setPage} keyOf={item => item.id} render={(item, index) => <Banner film={item} index={index} x={x} step={step} width={card} height={tall} onOpen={() => book(item.id)} onClose={leave}/>}/></Animated.View>
      {films.length > 1 && <View style={{flexDirection: 'row', gap: 6, justifyContent: 'center', height: 7}} accessible accessibilityLabel={`Film ${page + 1} of ${films.length}`}>{films.map((item, index) => <Mark key={item.id} index={index} x={x} step={step}/>)}</View>}</View></Animated.View>}</Modal>;
}

/** Asked before the app closes from the back button. */
export function ExitDialog({onStay}: {onStay: () => void}) {
  const {shown, leave} = useLeave(onStay, 160), {bar} = useDye();
  useCovering();
  return <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={leave}>{shown && <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(160)} style={{flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: 'rgba(26,2,6,.72)'}}><Pressable style={StyleSheet.absoluteFill} onPress={leave} accessibilityLabel="Stay in the app"/>
    <Animated.View entering={ZoomIn.springify().mass(1).damping(17).stiffness(190)} accessibilityViewIsModal style={[{width: '100%', maxWidth: 360, borderRadius: radius.lg + 4, backgroundColor: '#fff', overflow: 'hidden'}, lift(2)]}><LinearGradient colors={bar} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={{height: 118, alignItems: 'center', justifyContent: 'center'}}><DoodleField items={[['spark', .16, .3, 22, 0], ['ticket', .14, .72, 44, -14], ['star', .84, .26, 24, 12], ['reel', .88, .74, 46, 10]]} color="#FFD34D" opacity={.5}/><Doodle name="popcorn" size={66} color="#fff" accent={c.sun} weight={2.3}/></LinearGradient>
      <View style={{padding: 22, gap: 8}}><T as="h2" center>Leaving already?</T><T color={c.muted} center>The next show is only a tap away.</T><Button label="Stay" onPress={leave} style={{marginTop: 10}}/><Button label="Exit app" kind="ghost" onPress={() => {onStay(); if (Platform.OS === 'android') BackHandler.exitApp();}}/></View></Animated.View></Animated.View>}</Modal>;
}
const s = StyleSheet.create({close: {position: 'absolute', top: 0, right: 0, width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff'}});
