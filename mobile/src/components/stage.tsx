import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import type {ReactNode} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {Pelmet} from '@/art/curtains';
import {c, gutter} from '@/lib/theme';

/** The white floor under a dark stage: a wide, shallow curve, the same one as on the website. */
export function StageEdge({color = '#fff', height = 34, flip}: {color?: string; height?: number; flip?: boolean}) {
  return <View style={{height, marginBottom: flip ? 0 : -1, marginTop: flip ? -1 : 0}}><Svg width="100%" height={height} viewBox="0 0 400 34" preserveAspectRatio="none"><Path fill={color} d={flip ? 'M0 0 H400 V4 Q200 62 0 4 Z' : 'M0 34 V30 Q200 -28 400 30 V34 Z'}/></Svg></View>;
}
/** Sign-in screens: the pelmet and logo above, the form on the white floor below. */
export function Stage({children, foot}: {children: ReactNode; foot?: ReactNode}) {
  const {top, bottom} = useSafeAreaInsets(), {height} = useWindowDimensions(), small = height < 700;
  return <KeyboardAvoidingView style={{flex: 1, backgroundColor: '#fff'}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow: 1, paddingBottom: bottom + 20}} bounces={false}>
    <LinearGradient colors={['#5C0714', c.velvet, c.night]} style={{paddingTop: top + (small ? 58 : 78)}}><View style={[StyleSheet.absoluteFill, {height: top + 74}]}><Pelmet/></View>
      <View style={{alignItems: 'center', paddingBottom: 8}}><Image source={require('../../assets/logo.png')} style={{width: small ? 126 : 156, height: small ? 105 : 130}} contentFit="contain" accessibilityLabel="Udayan Cinema"/></View><StageEdge/></LinearGradient>
    <View style={{paddingHorizontal: gutter + 4, flex: 1, gap: 18}}>{children}</View>{foot && <View style={{paddingHorizontal: gutter + 4, paddingTop: 22}}>{foot}</View>}
  </ScrollView></KeyboardAvoidingView>;
}
