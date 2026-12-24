import {LinearGradient as Fill} from 'expo-linear-gradient';
import {Redirect} from 'expo-router';
import {Tabs, type BottomTabBarProps} from 'expo-router/js-tabs';
import {Clapperboard, House, MapPin, UserRound} from 'lucide-react-native';
import {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSpring} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Defs, LinearGradient, Path, Stop} from 'react-native-svg';
import {Press, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {useDye} from '@/lib/party';
import {c, lift} from '@/lib/theme';

const tabs = {index: {label: 'Home', icon: House}, movies: {label: 'Movies', icon: Clapperboard}, cinemas: {label: 'Cinemas', icon: MapPin}, you: {label: 'You', icon: UserRound}} as const;

/** The bar is a little stage: a spotlight slides across and lights the tab you're on. */
function StageBar({state, emitter, navigateToTab}: BottomTabBarProps) {
  const {bottom} = useSafeAreaInsets(), {on: party, bar} = useDye(), lit = party ? '#FFD979' : '#fff', [width, setWidth] = useState(0), slot = width / state.routes.length, x = useSharedValue(0);
  useEffect(() => {x.value = withSpring(state.index * slot, {mass: 1, damping: 18, stiffness: 180});}, [slot, state.index, x]);
  const spot = useAnimatedStyle(() => ({transform: [{translateX: x.value}]}));
  return <View style={[s.bar, lift(1.6), {bottom: Math.max(bottom, 12)}, party && {borderWidth: 1, borderColor: 'rgba(243,204,114,.55)'}]} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <Fill colors={bar} start={{x: 0, y: 0}} end={{x: .9, y: 1}} style={StyleSheet.absoluteFill}/>
    {width > 0 && <Animated.View style={[{position: 'absolute', top: 0, width: slot, height: 66, alignItems: 'center'}, spot]}><Svg width={78} height={66} viewBox="0 0 78 66"><Defs><LinearGradient id="spot" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFC81E" stopOpacity=".5"/><Stop offset="1" stopColor="#FFC81E" stopOpacity="0"/></LinearGradient></Defs><Path d="M29 0 H49 L74 66 H4 Z" fill="url(#spot)"/></Svg><View style={s.lamp}/></Animated.View>}
    {state.routes.map((route, index) => {const tab = tabs[route.name as keyof typeof tabs], on = state.index === index; if (!tab) return null;
      return <Press key={route.key} scale={.9} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{selected: on}} style={s.tab} onPress={() => {const event = emitter.emit({type: 'tabPress', target: route.key, canPreventDefault: true}); if (!on && !event.defaultPrevented) navigateToTab(route.key);}}>
        <View><tab.icon size={22} color={on ? lit : 'rgba(255,255,255,.88)'} strokeWidth={on ? 2.5 : 2}/></View><T as="small" color={on ? lit : 'rgba(255,255,255,.88)'} style={{fontSize: 11.5, lineHeight: 15}} maxFontSizeMultiplier={1.15}>{tab.label}</T></Press>;})}
  </View>;
}
export default function TabsLayout() {
  const {start, prefs, user} = useApp(), {intro, accounts} = start!.settings;
  if (!user && !prefs.introSeen && intro.enabled) return <Redirect href="/intro"/>;
  if (!prefs.asked) return <Redirect href="/permissions"/>;
  if (!user && (!prefs.welcomed || !accounts.guests)) return <Redirect href="/welcome"/>;
  if (!prefs.cinema) return <Redirect href="/pick-cinema"/>;
  return <Tabs backBehavior="initialRoute" screenOptions={{headerShown: false, sceneStyle: {backgroundColor: '#fff'}}} tabBar={props => <StageBar {...props}/>}><Tabs.Screen name="index"/><Tabs.Screen name="movies"/><Tabs.Screen name="cinemas"/><Tabs.Screen name="you"/></Tabs>;
}
const s = StyleSheet.create({
  bar: {position: 'absolute', left: 18, right: 18, height: 66, borderRadius: 24, backgroundColor: c.redDeep, flexDirection: 'row', overflow: 'hidden', maxWidth: 480, marginHorizontal: 'auto'},
  tab: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3}, lamp: {position: 'absolute', top: 0, width: 24, height: 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: c.sun},
});
