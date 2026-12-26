import * as Haptics from 'expo-haptics';
import {Image, type ImageProps} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowLeft, ArrowRight, ChevronRight} from 'lucide-react-native';
import {Children, useEffect, useId, useState, type ComponentType, type ReactNode} from 'react';
import {Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle} from 'react-native';
import Animated, {cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Defs, LinearGradient as SvgGradient, Stop, Text as SvgText} from 'react-native-svg';
import {asset} from '@/lib/api';
import {Numerals} from '@/art/eighty';
import {useCalm} from '@/lib/motion';
import {useDye} from '@/lib/party';
import {since, untilToday} from '@/lib/since';
import {c, foilGrad, font, gutter, goldGrad, lift, radius, redGrad, sunGrad, type, type TypeName} from '@/lib/theme';

export const tap = () => {if (Platform.OS !== 'web') void Haptics.selectionAsync();};
export const thud = () => {if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);};
export const cheer = () => {if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);};
export type Icon = ComponentType<{size?: number; color?: string; strokeWidth?: number; fill?: string}>;

/** All text. Grows with the phone's text size up to 1.35×, beyond which times and prices would no longer fit. */
export function T({as = 'body', color = c.ink, center, style, ...rest}: {as?: TypeName; color?: string; center?: boolean} & TextProps) {
  return <Text maxFontSizeMultiplier={1.35} {...(as === 'hero' || as === 'h1' || as === 'h2' ? {accessibilityRole: 'header' as const} : {})} style={[type[as], {color}, center && {textAlign: 'center'}, style]} {...rest}/>;
}

/** A turning ring for short waits. Android's own spinner stands still when the phone's animations are off. */
export function Spinner({size = 24, color = '#fff'}: {size?: number; color?: string}) {
  const turn = useSharedValue(0), style = useAnimatedStyle(() => ({transform: [{rotate: `${turn.value}deg`}]})), width = Math.max(2.5, size * .1), r = (size - width) / 2, round = 2 * Math.PI * r;
  useEffect(() => {turn.value = withRepeat(withTiming(360, {duration: 850, easing: Easing.linear}), -1); return () => cancelAnimation(turn);}, [turn]);
  return <Animated.View accessibilityRole="progressbar" accessibilityLabel="Please wait" style={[{width: size, height: size}, style]}><Svg width={size} height={size}><Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={.25} strokeWidth={width}/><Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${round * .28} ${round}`}/></Svg></Animated.View>;
}

const Touch = Animated.createAnimatedComponent(Pressable);
/** Anything that can be pressed: it gives a little under the finger. */
export function Press({children, style, scale = .97, onPress, quiet, ...rest}: Omit<PressableProps, 'style' | 'children'> & {children: ReactNode; style?: StyleProp<ViewStyle>; scale?: number; quiet?: boolean}) {
  const down = useSharedValue(1), animated = useAnimatedStyle(() => ({transform: [{scale: down.value}]}));
  return <Touch accessibilityRole="button" {...rest} onPressIn={() => {down.value = withTiming(scale, {duration: 90});}} onPressOut={() => {down.value = withSpring(1, {mass: 1, damping: 14, stiffness: 260});}}
    onPress={event => {if (!quiet) tap(); onPress?.(event);}} style={[style, animated]}>{children}</Touch>;
}

export function Button({label, onPress, kind = 'red', icon: IconView, trailing, busy, disabled, style}: {/** Puts the icon after the words, for arrows that point onwards. */ trailing?: boolean; label: string; onPress: () => void; kind?: 'red' | 'gold' | 'dark' | 'light' | 'ghost' | 'glass'; icon?: Icon; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>}) {
  const ink = kind === 'light' || kind === 'ghost' || kind === 'gold' ? c.ink : '#fff', off = busy || disabled;
  const box = {red: {}, gold: {}, dark: {backgroundColor: c.wine}, light: {backgroundColor: '#fff'}, ghost: {backgroundColor: '#fff', borderWidth: 1.5, borderColor: c.line}, glass: {backgroundColor: 'rgba(255,255,255,.13)', borderWidth: 1, borderColor: c.onDarkLine}}[kind];
  return <Press onPress={onPress} disabled={off} accessibilityState={{disabled: off, busy}} style={[s.button, box, disabled && {opacity: .5}, style]}>
    {(kind === 'red' || kind === 'gold') && <LinearGradient colors={kind === 'red' ? redGrad : goldGrad} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={[StyleSheet.absoluteFill, {borderRadius: radius.full}]}/>}
    {busy ? <Spinner color={ink}/> : <View style={{flexDirection: trailing ? 'row-reverse' : 'row', alignItems: 'center', gap: 9}}>{IconView && <View><IconView size={19} color={ink} strokeWidth={2.2}/></View>}<T as="label" color={ink} style={{fontSize: 16}} numberOfLines={1}>{label}</T></View>}
  </Press>;
}
export function RoundButton({icon: IconView, label, onPress, dark: onDark, glass, active, size = 44}: {icon: Icon; label: string; onPress: () => void; dark?: boolean; /** Over a photo, where the picture behind may be bright. */ glass?: boolean; active?: boolean; size?: number}) {
  const dark = onDark || glass;
  return <Press onPress={onPress} accessibilityLabel={label} accessibilityState={active === undefined ? undefined : {selected: active}} scale={.9} hitSlop={4}
    style={{width: size, height: size, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.red : glass ? 'rgba(20,4,8,.55)' : dark ? 'rgba(255,255,255,.14)' : '#fff', borderWidth: 1, borderColor: active ? c.red : dark ? c.onDarkLine : c.line}}>
    <IconView size={size * .45} color={active || dark ? '#fff' : c.ink} strokeWidth={2.1} fill={active ? '#fff' : 'none'}/></Press>;
}
export function Chip({label, active, onPress, dark}: {label: string; active?: boolean; onPress?: () => void; dark?: boolean}) {
  const body = <T as="small" color={active ? (dark ? c.ink : '#fff') : dark ? '#fff' : c.text}>{label}</T>;
  const style: ViewStyle = {paddingHorizontal: onPress ? 16 : 10, height: onPress ? 40 : 27, justifyContent: 'center', borderRadius: radius.full, backgroundColor: active ? (dark ? '#fff' : c.red) : dark ? 'rgba(255,255,255,.12)' : onPress ? '#fff' : c.soft, borderWidth: active ? 0 : 1, borderColor: dark ? c.onDarkLine : onPress ? c.line : c.edge};
  return onPress ? <Press onPress={onPress} accessibilityState={{selected: active}} style={style}>{body}</Press> : <View style={style}>{body}</View>;
}

/**
 * A picture that fades in once. The fade is the app's own: the image library's swaps two layers each time a picture changes
 * size, and turning the phone in the middle of that could leave neither showing.
 */
export function Fade({style, transition: _own, ...image}: ImageProps) {
  const shown = useSharedValue(0), look = useAnimatedStyle(() => ({opacity: shown.value})), show = () => {if (!shown.value) shown.value = withTiming(1, {duration: 280});};
  return <Animated.View style={[{overflow: 'hidden'}, style as ViewStyle, look]}><Image {...image} style={StyleSheet.absoluteFill} onDisplay={show} onLoad={show}/></Animated.View>;
}
/** Photos fade in over a soft tint, and stay on the phone once loaded. */
export function Photo({src, alt = '', style, fit = 'cover', tint = '#EBE6E8'}: {src: string; alt?: string; style?: StyleProp<ViewStyle>; fit?: 'cover' | 'contain'; tint?: string}) {
  return <View style={[{overflow: 'hidden', backgroundColor: tint}, style]}>{src ? <Fade source={{uri: asset(src)}} style={StyleSheet.absoluteFill} contentFit={fit} cachePolicy="memory-disk" recyclingKey={src} accessibilityLabel={alt || undefined} accessible={Boolean(alt)}/> : null}</View>;
}
/** Big years in the brand's sunrise colours, yellow into red. */
export function SunText({children, size}: {children: string; size: number}) {
  const id = useId().replace(/\W/g, '');
  return <View accessible accessibilityLabel={children} style={{marginLeft: -size * .04}}><Svg width={size * children.length * .64} height={size * .86}><Defs><SvgGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFB700"/><Stop offset="0.45" stopColor="#F4511E"/><Stop offset="1" stopColor="#C20D25"/></SvgGradient></Defs>
    <SvgText x={0} y={size * .78} fontFamily={font.heavy} fontSize={size} letterSpacing={-size * .055} fill={`url(#${id})`}>{children}</SvgText></Svg></View>;
}
/** The year Udayan began, with "Since" before it and "– 2026" after it. `line` keeps the years side by side. */
export function SinceYear({year, size, line}: {year: string; size: number; line?: boolean}) {
  return <View accessible accessibilityLabel={since(year)}><T as="label" color={c.red} style={{letterSpacing: 2, marginBottom: 4}}>SINCE</T>{line ? <SunText size={size}>{`${year} ${untilToday(year)}`.trim()}</SunText> : <><SunText size={size}>{year}</SunText>{untilToday(year) ? <SunText size={size * .46}>{untilToday(year)}</SunText> : null}</>}</View>;
}
export const SunLine = ({width = 44}: {width?: number}) => <LinearGradient colors={sunGrad} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{width, height: 5, borderRadius: 5}}/>;

/** A quiet square behind an icon, for rows. */
export const Tile = ({children, size = 44}: {children: ReactNode; size?: number}) => <View style={{width: size, height: size, borderRadius: size * .32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDF1F2'}}>{children}</View>;
export const Heading = ({title, dark}: {title: string; dark?: boolean}) => <T as="h2" color={dark ? '#fff' : c.ink} style={{fontSize: 25, lineHeight: 32, letterSpacing: -.8, flexShrink: 1}}>{title}</T>;
export function SectionHead({title, action, onPress, dark}: {title: string; action?: string; onPress?: () => void; dark?: boolean}) {
  return <View style={s.head}><View style={{flex: 1}}><Heading title={title} dark={dark}/></View>{action && onPress && <Press onPress={onPress} hitSlop={14} accessibilityLabel={`${action}: ${title}`} style={{flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32}}><T as="label" color={dark ? c.sun : c.red}>{action}</T><ArrowRight size={16} color={dark ? c.sun : c.red} strokeWidth={2.4}/></Press>}</View>;
}

/** Inner pages: a ruby bar with a gold hem, a back button and the title. */
export function Header({title, right}: {title: string; right?: ReactNode}) {
  const {top} = useSafeAreaInsets(), {on, bar} = useDye();
  return <View style={{zIndex: 2}}><LinearGradient colors={bar} start={{x: 0, y: 0}} end={{x: .9, y: 1}} style={{paddingTop: top + 8, paddingHorizontal: gutter, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12}}>
    <RoundButton icon={ArrowLeft} label="Back" glass onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/><T as="h3" color="#fff" numberOfLines={1} style={{flex: 1}}>{title}</T>{right ?? (on ? <View accessible accessibilityLabel="80 years"><Numerals width={50}/></View> : null)}</LinearGradient><LinearGradient colors={on ? foilGrad : sunGrad} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{height: 4}}/></View>;
}
export function Field({label, error, hint, style, ...input}: {label: string; error?: string; hint?: string} & TextInputProps) {
  const [focus, setFocus] = useState(false);
  return <View style={{gap: 7}}><T as="label" color={c.text}>{label}</T>
    <TextInput accessibilityLabel={label} placeholderTextColor="#8D899A" maxFontSizeMultiplier={1.35} {...input} onFocus={event => {setFocus(true); input.onFocus?.(event);}} onBlur={event => {setFocus(false); input.onBlur?.(event);}}
      style={[s.input, input.multiline && {minHeight: 112, paddingTop: 15, textAlignVertical: 'top'}, focus && {borderColor: c.red, backgroundColor: '#fff'}, error && {borderColor: c.red}, style]}/>
    {error ? <T as="small" color={c.redDeep} accessibilityLiveRegion="polite">{error}</T> : hint ? <T as="small" color={c.muted}>{hint}</T> : null}</View>;
}
export function Banner({text, tone = 'bad'}: {text: string; tone?: 'bad' | 'good' | 'plain'}) {
  return <Animated.View entering={FadeIn} accessibilityLiveRegion="polite" style={{padding: 14, borderRadius: radius.md, backgroundColor: tone === 'bad' ? c.blush : tone === 'good' ? '#E9F6EF' : c.soft}}><T as="small" color={tone === 'bad' ? c.redDeep : tone === 'good' ? c.green : c.text}>{text}</T></Animated.View>;
}
export function Skeleton({style}: {style?: StyleProp<ViewStyle>}) {
  const glow = useSharedValue(.5), calm = useCalm();
  useEffect(() => {if (!calm) glow.value = withRepeat(withTiming(1, {duration: 800}), -1, true);}, [calm, glow]);
  const animated = useAnimatedStyle(() => ({opacity: glow.value}));
  return <Animated.View style={[{backgroundColor: '#F0ECE8', borderRadius: radius.md}, style, animated]}/>;
}
export function Empty({title, text, action, onPress}: {title: string; text: string; action?: string; onPress?: () => void}) {
  return <View style={{alignItems: 'center', paddingVertical: 44, paddingHorizontal: 28, gap: 8}}><SunLine/><T as="h3" center style={{marginTop: 8}}>{title}</T><T color={c.muted} center>{text}</T>{action && onPress && <Button label={action} kind="ghost" onPress={onPress} style={{marginTop: 12}}/>}</View>;
}
export function Row({icon: IconView, title, text, onPress, right, danger}: {icon: Icon; title: string; text?: string; onPress?: () => void; right?: ReactNode; danger?: boolean}) {
  const inside = <>{danger ? <View style={s.rowIcon}><IconView size={20} color={c.red} strokeWidth={2.2}/></View> : <Tile><IconView size={20} color={c.red} strokeWidth={2}/></Tile>}<View style={{flex: 1}}><T as="label" color={danger ? c.redDeep : c.ink} style={{fontSize: 15.5}}>{title}</T>{text ? <T as="small" color={c.muted}>{text}</T> : null}</View>{right ?? (onPress && !danger ? <Go/> : null)}</>;
  return onPress ? <Press onPress={onPress} scale={.985} style={s.row}>{inside}</Press> : <View style={s.row}>{inside}</View>;
}
/** The small arrow at the end of a row that leads somewhere. */
export const Go = () => <ChevronRight size={19} color="#A29EAB" strokeWidth={2.2}/>;
/** Rows that belong together, on one card with fine lines between them. */
export function Rows({children, style}: {children: ReactNode; style?: StyleProp<ViewStyle>}) {
  const items = Children.toArray(children);
  return <View style={[{borderRadius: radius.lg, backgroundColor: '#fff', borderWidth: 1, borderColor: c.line, paddingHorizontal: 16, paddingVertical: 4}, style]}>{items.map((item, i) => <View key={i} style={i ? {borderTopWidth: 1, borderColor: c.line} : undefined}>{item}</View>)}</View>;
}
export const card: ViewStyle = {backgroundColor: '#fff', borderRadius: radius.lg, ...lift()};
const s = StyleSheet.create({
  button: {minHeight: 54, borderRadius: radius.full, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9},
  head: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: gutter, marginBottom: 16},
  input: {fontFamily: font.semi, fontSize: 16, color: c.ink, minHeight: 54, borderRadius: 16, borderWidth: 1.5, borderColor: '#E9E4DF', backgroundColor: c.field, paddingHorizontal: 16, paddingVertical: 12},
  row: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, minHeight: 60},
  rowIcon: {width: 44, height: 44, borderRadius: 14, backgroundColor: '#FDF1F2', alignItems: 'center', justifyContent: 'center'},
});
