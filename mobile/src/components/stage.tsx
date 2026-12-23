import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import type {ReactNode} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {Pelmet} from '@/art/curtains';
import {c, gutter} from '@/lib/theme';
import {T} from './ui';

/** The white floor under a dark stage: a wide, shallow curve, the same one as on the website. */
export function StageEdge({color = '#fff', height = 34, flip}: {color?: string; height?: number; flip?: boolean}) {
  return <View style={{height, marginBottom: flip ? 0 : -1, marginTop: flip ? -1 : 0}}><Svg width="100%" height={height} viewBox="0 0 400 34" preserveAspectRatio="none"><Path fill={color} d={flip ? 'M0 0 H400 V4 Q200 62 0 4 Z' : 'M0 34 V30 Q200 -28 400 30 V34 Z'}/></Svg></View>;
}
/** The top of a tab: curtain, title, anything that belongs with it, then the white floor. */
export function TabTop({title, text, children}: {title: string; text?: string; children?: ReactNode}) {
  const {top} = useSafeAreaInsets();
  return <LinearGradient colors={['#7D0A1B', '#B00C22', '#D9132D']} start={{x: 0, y: 0}} end={{x: .7, y: 1}}><View style={[StyleSheet.absoluteFill, {height: top + 62}]}><Pelmet/></View><View style={{paddingTop: top + 74, paddingHorizontal: gutter, gap: 16, paddingBottom: 14}}><View style={{gap: 2}}><T as="hero" color="#fff">{title}</T>{text ? <T color="rgba(255,255,255,.92)">{text}</T> : null}</View>{children}</View><StageEdge height={26}/></LinearGradient>;
}
/** A full-width strip of brand colour with curved edges, for the section that matters most on a page. */
export function Band({tone, children}: {tone: 'red' | 'cream'; children: ReactNode}) {
  return <View><LinearGradient colors={tone === 'red' ? ['#8F0A1C', '#B00C22', '#7D0A1B'] : ['#FFF5E4', '#FFECCB', '#FFF5E4']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={StyleSheet.absoluteFill}/><StageEdge height={28} flip/><View style={{paddingVertical: 24}}>{children}</View><StageEdge height={28}/></View>;
}
/** Sign-in screens: the pelmet and logo above, the form on the white floor below. */
export function Stage({children, foot}: {children: ReactNode; foot?: ReactNode}) {
  const {top, bottom} = useSafeAreaInsets(), {height} = useWindowDimensions(), small = height < 700;
  return <KeyboardAvoidingView style={{flex: 1, backgroundColor: '#fff'}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow: 1, paddingBottom: bottom + 20}} bounces={false}>
    <LinearGradient colors={['#7D0A1B', '#B00C22', '#D9132D']} start={{x: 0, y: 0}} end={{x: .7, y: 1}} style={{paddingTop: top + (small ? 58 : 78)}}><View style={[StyleSheet.absoluteFill, {height: top + 74}]}><Pelmet/></View>
      <View style={{alignItems: 'center', paddingBottom: 8}}><Image source={require('../../assets/logo.png')} style={{width: small ? 126 : 156, height: small ? 105 : 130}} contentFit="contain" accessibilityLabel="Udayan Cinema"/></View><StageEdge/></LinearGradient>
    <View style={{paddingHorizontal: gutter + 4, flex: 1, gap: 18}}>{children}</View>{foot && <View style={{paddingHorizontal: gutter + 4, paddingTop: 22}}>{foot}</View>}
  </ScrollView></KeyboardAvoidingView>;
}
