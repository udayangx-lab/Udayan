import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowLeft} from 'lucide-react-native';
import type {ReactNode} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useDye} from '@/lib/party';
import {gutter} from '@/lib/theme';
import {StageEdge} from './stage';
import {Photo, RoundButton, T} from './ui';

/** Over a tall photo there is only a back button; once the photo has scrolled away it becomes a ruby bar with the page's name. */
export function PhotoBar({y, height, title}: {y: SharedValue<number>; height: number; title: string}) {
  const {top} = useSafeAreaInsets(), {bar} = useDye(), end = height - top - 90, shown = useAnimatedStyle(() => ({opacity: interpolate(y.value, [end - 40, end], [0, 1], Extrapolation.CLAMP)}));
  return <><Animated.View style={[{position: 'absolute', top: 0, left: 0, right: 0, height: top + 62, pointerEvents: 'none'}, shown]}><LinearGradient colors={bar} start={{x: 0, y: 0}} end={{x: .9, y: 1}} style={StyleSheet.absoluteFill}/></Animated.View>
    <View style={{position: 'absolute', top: top + 8, left: gutter, right: gutter, flexDirection: 'row', alignItems: 'center', gap: 12, pointerEvents: 'box-none'}}><RoundButton icon={ArrowLeft} label="Back" glass onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/><Animated.View style={[{flex: 1, pointerEvents: 'none'}, shown]}><T as="h3" color="#fff" numberOfLines={1}>{title}</T></Animated.View></View></>;
}
export function usePhotoScroll() {const y = useSharedValue(0), onScroll = useAnimatedScrollHandler(event => {y.value = event.contentOffset.y;}); return {y, onScroll};}

/** A story page: a tall photo with its title, then the white floor. */
export function HeroPage({image, title, name, children}: {image: string; title: string; /** Short name for the bar. */ name: string; children: ReactNode}) {
  const {top, bottom} = useSafeAreaInsets(), {y, onScroll} = usePhotoScroll();
  return <View style={{flex: 1, backgroundColor: '#fff'}}><Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: bottom + 40}}><View style={{minHeight: 420, justifyContent: 'flex-end'}}><Photo src={image} style={StyleSheet.absoluteFill} tint="#3A2126"/><LinearGradient colors={['rgba(18,4,7,.5)', 'rgba(18,4,7,0)', 'rgba(18,4,7,.9)']} locations={[0, .36, .92]} style={StyleSheet.absoluteFill}/><T as="hero" color="#fff" style={{paddingHorizontal: gutter, paddingTop: top + 90, paddingBottom: 16}}>{title.replace(/\*/g, '').replace(/\n/g, ' ')}</T><StageEdge/></View><View style={{gap: 34, paddingTop: 6}}>{children}</View></Animated.ScrollView>
    <PhotoBar y={y} height={420} title={name}/></View>;
}
export const Paragraphs = ({text}: {text: string}) => <View style={{gap: 14, paddingHorizontal: gutter}}>{text.split(/\n{2,}/).map((part, i) => <T key={i}>{part}</T>)}</View>;
