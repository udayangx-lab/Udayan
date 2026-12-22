import * as Haptics from 'expo-haptics';
import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowLeft} from 'lucide-react-native';
import {useEffect, useId, useState, type ComponentType, type ReactNode} from 'react';
import {ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle} from 'react-native';
import Animated, {FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Defs, LinearGradient as SvgGradient, Stop, Text as SvgText} from 'react-native-svg';
import {asset} from '@/lib/api';
import {c, font, gutter, lift, radius, redGrad, sunGrad, type, type TypeName} from '@/lib/theme';

export const tap = () => {if (Platform.OS !== 'web') void Haptics.selectionAsync();};
export const thud = () => {if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);};
export const cheer = () => {if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);};
export type Icon = ComponentType<{size?: number; color?: string; strokeWidth?: number; fill?: string}>;

/** All text. Grows with the phone's text size up to 1.35×, beyond which times and prices would no longer fit. */
export function T({as = 'body', color = c.ink, center, style, ...rest}: {as?: TypeName; color?: string; center?: boolean} & TextProps) {
  return <Text maxFontSizeMultiplier={1.35} {...(as === 'hero' || as === 'h1' || as === 'h2' ? {accessibilityRole: 'header' as const} : {})} style={[type[as], {color}, center && {textAlign: 'center'}, style]} {...rest}/>;
}

const Touch = Animated.createAnimatedComponent(Pressable);
/** Anything that can be pressed: it gives a little under the finger. */
export function Press({children, style, scale = .97, onPress, quiet, ...rest}: Omit<PressableProps, 'style' | 'children'> & {children: ReactNode; style?: StyleProp<ViewStyle>; scale?: number; quiet?: boolean}) {
  const down = useSharedValue(1), animated = useAnimatedStyle(() => ({transform: [{scale: down.value}]}));
  return <Touch accessibilityRole="button" {...rest} onPressIn={() => {down.value = withTiming(scale, {duration: 90});}} onPressOut={() => {down.value = withSpring(1, {damping: 14, stiffness: 260});}}
    onPress={event => {if (!quiet) tap(); onPress?.(event);}} style={[style, animated]}>{children}</Touch>;
}

export function Button({label, onPress, kind = 'red', icon: IconView, trailing, busy, disabled, style}: {/** Puts the icon after the words, for arrows that point onwards. */ trailing?: boolean; label: string; onPress: () => void; kind?: 'red' | 'dark' | 'light' | 'ghost' | 'glass'; icon?: Icon; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>}) {
  const ink = kind === 'light' || kind === 'ghost' ? c.ink : '#fff', off = busy || disabled;
  const box = {red: {}, dark: {backgroundColor: c.ink}, light: {backgroundColor: '#fff'}, ghost: {backgroundColor: '#fff', borderWidth: 1.5, borderColor: c.line}, glass: {backgroundColor: 'rgba(255,255,255,.13)', borderWidth: 1, borderColor: c.onDarkLine}}[kind];
  return <Press onPress={onPress} disabled={off} accessibilityState={{disabled: off, busy}} style={[s.button, box, disabled && {opacity: .5}, style]}>
    {kind === 'red' && <LinearGradient colors={redGrad} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={[StyleSheet.absoluteFill, {borderRadius: radius.full}]}/>}
    {busy ? <ActivityIndicator color={ink}/> : <View style={{flexDirection: trailing ? 'row-reverse' : 'row', alignItems: 'center', gap: 9}}>{IconView && <View><IconView size={19} color={ink} strokeWidth={2.2}/></View>}<T as="label" color={ink} style={{fontSize: 16}} numberOfLines={1}>{label}</T></View>}
  </Press>;
}
export function RoundButton({icon: IconView, label, onPress, dark, active, size = 44}: {icon: Icon; label: string; onPress: () => void; dark?: boolean; active?: boolean; size?: number}) {
  return <Press onPress={onPress} accessibilityLabel={label} accessibilityState={active === undefined ? undefined : {selected: active}} scale={.9} hitSlop={4}
    style={{width: size, height: size, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.red : dark ? 'rgba(255,255,255,.14)' : '#fff', borderWidth: 1, borderColor: active ? c.red : dark ? c.onDarkLine : c.line}}>
    <IconView size={size * .45} color={active || dark ? '#fff' : c.ink} strokeWidth={2.1} fill={active ? '#fff' : 'none'}/></Press>;
}
export function Chip({label, active, onPress, dark}: {label: string; active?: boolean; onPress?: () => void; dark?: boolean}) {
  const body = <T as="small" color={active ? (dark ? c.ink : '#fff') : dark ? '#fff' : c.text}>{label}</T>;
  const style: ViewStyle = {paddingHorizontal: onPress ? 16 : 10, height: onPress ? 40 : 27, justifyContent: 'center', borderRadius: radius.full, backgroundColor: active ? (dark ? '#fff' : c.ink) : dark ? 'rgba(255,255,255,.12)' : onPress ? '#fff' : c.soft, borderWidth: onPress && !active ? 1 : 0, borderColor: dark ? c.onDarkLine : c.line};
  return onPress ? <Press onPress={onPress} accessibilityState={{selected: active}} style={style}>{body}</Press> : <View style={style}>{body}</View>;
}

/** Photos fade in over a soft tint, and stay on the phone once loaded. */
export function Photo({src, alt = '', style, fit = 'cover', tint = '#EBE6E8'}: {src: string; alt?: string; style?: StyleProp<ViewStyle>; fit?: 'cover' | 'contain'; tint?: string}) {
  return <View style={[{overflow: 'hidden', backgroundColor: tint}, style]}>{src ? <Image source={{uri: asset(src)}} style={StyleSheet.absoluteFill} contentFit={fit} transition={260} cachePolicy="memory-disk" recyclingKey={src} accessibilityLabel={alt || undefined} accessible={Boolean(alt)}/> : null}</View>;
}
/** Big years in the brand's sunrise colours, yellow into red. */
export function SunText({children, size}: {children: string; size: number}) {
  const id = useId().replace(/\W/g, '');
  return <View accessible accessibilityLabel={children} style={{marginLeft: -size * .04}}><Svg width={size * children.length * .64} height={size * .86}><Defs><SvgGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFB700"/><Stop offset=".45" stopColor="#F4511E"/><Stop offset="1" stopColor="#C20D25"/></SvgGradient></Defs>
    <SvgText x={0} y={size * .78} fontFamily={font.heavy} fontSize={size} letterSpacing={-size * .055} fill={`url(#${id})`}>{children}</SvgText></Svg></View>;
}
export const SunLine = ({width = 44}: {width?: number}) => <LinearGradient colors={sunGrad} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{width, height: 5, borderRadius: 5}}/>;

export function SectionHead({title, action, onPress, dark}: {title: string; action?: string; onPress?: () => void; dark?: boolean}) {
  return <View style={s.head}><T as="h2" color={dark ? '#fff' : c.ink} style={{flex: 1}}>{title}</T>{action && onPress && <Press onPress={onPress} hitSlop={12} style={{paddingVertical: 6}}><T as="label" color={dark ? c.sun : c.red}>{action}</T></Press>}</View>;
}

/** The plain page: a back button, a title that stays, and whatever follows. */
export function Header({title, right, dark}: {title: string; right?: ReactNode; dark?: boolean}) {
  const {top} = useSafeAreaInsets();
  return <View style={{paddingTop: top + 8, paddingHorizontal: gutter, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: dark ? 'transparent' : '#fff'}}>
    <RoundButton icon={ArrowLeft} label="Back" dark={dark} onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/><T as="h3" color={dark ? '#fff' : c.ink} numberOfLines={1} style={{flex: 1}}>{title}</T>{right}</View>;
}
export function Field({label, error, hint, style, ...input}: {label: string; error?: string; hint?: string} & TextInputProps) {
  const [focus, setFocus] = useState(false);
  return <View style={{gap: 7}}><T as="label" color={c.text}>{label}</T>
    <TextInput accessibilityLabel={label} placeholderTextColor="#8D899A" maxFontSizeMultiplier={1.35} {...input} onFocus={event => {setFocus(true); input.onFocus?.(event);}} onBlur={event => {setFocus(false); input.onBlur?.(event);}}
      style={[s.input, input.multiline && {minHeight: 112, paddingTop: 15, textAlignVertical: 'top'}, focus && {borderColor: c.ink, backgroundColor: '#fff'}, error && {borderColor: c.red}, style]}/>
    {error ? <T as="small" color={c.redDeep} accessibilityLiveRegion="polite">{error}</T> : hint ? <T as="small" color={c.muted}>{hint}</T> : null}</View>;
}
export function Banner({text, tone = 'bad'}: {text: string; tone?: 'bad' | 'good' | 'plain'}) {
  return <Animated.View entering={FadeIn} accessibilityLiveRegion="polite" style={{padding: 14, borderRadius: radius.md, backgroundColor: tone === 'bad' ? c.blush : tone === 'good' ? '#E9F6EF' : c.soft}}><T as="small" color={tone === 'bad' ? c.redDeep : tone === 'good' ? c.green : c.text}>{text}</T></Animated.View>;
}
export function Skeleton({style}: {style?: StyleProp<ViewStyle>}) {
  const glow = useSharedValue(.5), calm = useReducedMotion();
  useEffect(() => {if (!calm) glow.value = withRepeat(withTiming(1, {duration: 800}), -1, true);}, [calm, glow]);
  const animated = useAnimatedStyle(() => ({opacity: glow.value}));
  return <Animated.View style={[{backgroundColor: '#ECEAF0', borderRadius: radius.md}, style, animated]}/>;
}
export function Empty({title, text, action, onPress}: {title: string; text: string; action?: string; onPress?: () => void}) {
  return <View style={{alignItems: 'center', paddingVertical: 44, paddingHorizontal: 28, gap: 8}}><SunLine/><T as="h3" center style={{marginTop: 8}}>{title}</T><T color={c.muted} center>{text}</T>{action && onPress && <Button label={action} kind="ghost" onPress={onPress} style={{marginTop: 12}}/>}</View>;
}
export function Row({icon: IconView, title, text, onPress, right, danger}: {icon: Icon; title: string; text?: string; onPress?: () => void; right?: ReactNode; danger?: boolean}) {
  const inside = <><View style={[s.rowIcon, danger && {backgroundColor: c.blush}]}><IconView size={20} color={danger ? c.red : c.ink} strokeWidth={2}/></View><View style={{flex: 1}}><T as="label" color={danger ? c.redDeep : c.ink} style={{fontSize: 15.5}}>{title}</T>{text ? <T as="small" color={c.muted}>{text}</T> : null}</View>{right}</>;
  return onPress ? <Press onPress={onPress} scale={.985} style={s.row}>{inside}</Press> : <View style={s.row}>{inside}</View>;
}
export const card: ViewStyle = {backgroundColor: '#fff', borderRadius: radius.lg, ...lift()};
const s = StyleSheet.create({
  button: {minHeight: 54, borderRadius: radius.full, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9},
  head: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: gutter, marginBottom: 14},
  input: {fontFamily: font.semi, fontSize: 16, color: c.ink, minHeight: 54, borderRadius: 16, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: c.soft, paddingHorizontal: 16, paddingVertical: 12},
  row: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, minHeight: 60},
  rowIcon: {width: 42, height: 42, borderRadius: 14, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center'},
});
