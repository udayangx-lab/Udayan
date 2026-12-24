import * as Location from 'expo-location';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {ArrowRight, Check} from 'lucide-react-native';
import {useCallback, useEffect, useRef, useState} from 'react';
import {Platform, ScrollView, StyleSheet, View} from 'react-native';
import Animated, {FadeInDown, ZoomIn} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Valance} from '@/art/curtains';
import {Doodle, DoodleField, type DoodleName} from '@/art/doodles';
import {Button, cheer, Press, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {askExact, askNotifications, exactAllowed, notificationsAllowed} from '@/lib/notify';
import {useScreen} from '@/lib/screen';
import {c, gutter, radius} from '@/lib/theme';

type Name = 'alerts' | 'place' | 'exact';
type State = 'ask' | 'yes' | 'no';
const items: Record<Name, {doodle: DoodleName; tint: string; ink: string; title: string; text: string; no: string}> = {
  alerts: {doodle: 'ticket', tint: '#FFE9EC', ink: c.redDeep, title: 'Notifications', text: 'A reminder before your show, and on release day for films you save.', no: 'Off. You can switch it on later in You.'},
  place: {doodle: 'pin', tint: '#FFF0CC', ink: '#7A4300', title: 'Location', text: 'Finds the Udayan nearest to you. Only while you use the app.', no: 'Off. You can choose your cinema yourself.'},
  exact: {doodle: 'reel', tint: '#F3E4E6', ink: c.wine, title: 'On-time reminders', text: 'Stops your phone holding a reminder back to save battery.', no: 'Off. Reminders may come a little late.'},
};
const allowed: Record<Name, () => Promise<boolean>> = {alerts: notificationsAllowed, place: async () => (await Location.getForegroundPermissionsAsync()).granted, exact: exactAllowed};
const request: Record<Name, () => Promise<boolean>> = {alerts: askNotifications, place: async () => (await Location.requestForegroundPermissionsAsync()).granted, exact: askExact};
const safely = (check: () => Promise<boolean>) => check().catch(() => false);

/** After the intro: everything the app would like to use, why, and one button that asks for it. Shown once, and never needed to go on. */
export default function Permissions() {
  const {user, prefs, setPrefs} = useApp(), {top, bottom} = useSafeAreaInsets(), {height} = useScreen(), short = height < 720;
  const [names, setNames] = useState<Name[] | null>(null), [state, setState] = useState<Record<Name, State>>({alerts: 'ask', place: 'ask', exact: 'ask'}), [busy, setBusy] = useState(false), left = useRef(false);
  const finish = useCallback(() => {if (left.current) return; left.current = true; setPrefs({asked: true}); router.replace(user || prefs.welcomed ? '/' : '/welcome');}, [prefs.welcomed, setPrefs, user]);
  const put = (name: Name, ok: boolean) => setState(current => ({...current, [name]: ok ? 'yes' : 'no'}));
  useEffect(() => {void (async () => {
    // Only Android 12 and newer have the third one, and phones that already allow it are not asked.
    const [alerts, place, exact] = await Promise.all([safely(allowed.alerts), safely(allowed.place), safely(allowed.exact)]);
    if (alerts && place && exact) {finish(); return;}
    setState({alerts: alerts ? 'yes' : 'ask', place: place ? 'yes' : 'ask', exact: exact ? 'yes' : 'ask'}); setNames(exact || Platform.OS !== 'android' ? ['alerts', 'place'] : ['alerts', 'place', 'exact']);
  })();
  // Once, when the screen opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!names) return <View style={{flex: 1, backgroundColor: c.redDeep}}/>;
  const first = names.filter(name => name !== 'exact' && state[name] === 'ask'), last = !first.length && names.includes('exact') && state.exact === 'ask' && state.alerts === 'yes';
  const ask = async (list: Name[]) => {
    setBusy(true); let all = true;
    for (const name of list) {const ok = await safely(request[name]); put(name, ok); all &&= ok;}
    setBusy(false); if (all && list.length) cheer(); return all;
  };
  const go = async () => {
    if (last) {await ask(['exact']); setTimeout(finish, 500); return;}
    if (!first.length) {finish(); return;}
    await ask(first);
    // The alarm step opens the phone's settings, so it waits for its own tap; without it there is nothing left to ask.
    if (!(names.includes('exact') && state.exact === 'ask' && await safely(allowed.alerts))) setTimeout(finish, 700);
  };
  return <View style={{flex: 1, backgroundColor: c.redDeep}}><StatusBar style="light"/><LinearGradient colors={['#8F0A1C', '#C40F27', '#7D0A1B']} start={{x: 0, y: 0}} end={{x: .8, y: 1}} style={StyleSheet.absoluteFill}/>
    <DoodleField items={[['popcorn', .88, .2, 58, 14], ['star', .72, .15, 22, 10], ['spark', .1, .9, 22, 0], ['glasses', .88, .93, 50, -12]]} color="#FFD34D" opacity={.18}/><View style={StyleSheet.absoluteFill}><Valance solid={top + 26}/></View>
    <ScrollView contentContainerStyle={{flexGrow: 1, paddingTop: top + (short ? 84 : 118), paddingHorizontal: gutter, paddingBottom: 20, gap: 12}} showsVerticalScrollIndicator={false}>
      <View style={{gap: 8, marginBottom: short ? 6 : 14, paddingHorizontal: 4, paddingRight: 70}}><T as="hero" color="#fff">Never miss a show</T><T color="rgba(255,255,255,.92)">{`Allow these ${names.length === 3 ? 'three' : 'two'} and Udayan will look after the rest.`}</T></View>
      {names.map((name, i) => {const item = items[name], now = state[name], lit = last && name === 'exact';
        return <Animated.View key={name} entering={FadeInDown.delay(120 + i * 90).duration(420)}><Press disabled={busy || now === 'yes'} onPress={() => void ask([name])} scale={.98} accessibilityLabel={`${item.title}. ${item.text} ${now === 'yes' ? 'Allowed' : 'Tap to allow'}`} style={[s.card, lit && {borderColor: c.sun}]}>
          <View style={[s.art, {backgroundColor: item.tint}]}><Doodle name={item.doodle} size={34} color={item.ink} weight={2.8}/></View><View style={{flex: 1, gap: 2}}><T as="h3">{item.title}</T><T as="small" color={c.muted}>{now === 'no' ? item.no : item.text}</T></View>
          {now === 'yes' ? <Animated.View entering={ZoomIn.springify().mass(1).damping(12).stiffness(160)} style={[s.dot, {backgroundColor: c.green, borderColor: c.green}]}><Check size={17} color="#fff" strokeWidth={3.2}/></Animated.View> : <View style={s.dot}/>}</Press></Animated.View>;})}
      {last && <Animated.View entering={FadeInDown.duration(300)}><T as="small" color="#FFE9B0" center style={{paddingHorizontal: 12, paddingTop: 4}}>Your phone’s settings will open. Switch on Udayan Cinema, then press Back.</T></Animated.View>}
    </ScrollView>
    <View style={{paddingHorizontal: gutter, paddingBottom: bottom + 14, gap: 4}}><Button label={last ? 'Allow on-time reminders' : first.length ? 'Allow and continue' : 'Continue'} kind="gold" icon={ArrowRight} trailing busy={busy} onPress={() => void go()}/>
      {/* Apple wants its own question to follow a screen like this, so iPhones have no way round it here. */}
      {Platform.OS !== 'ios' && (first.length > 0 || last) ? <Press onPress={finish} disabled={busy} style={{minHeight: 48, alignItems: 'center', justifyContent: 'center'}}><T as="label" color="#fff">Not now</T></Press> : <View style={{height: 10}}/>}</View></View>;
}
const s = StyleSheet.create({
  card: {flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.lg, backgroundColor: '#fff', borderWidth: 3, borderColor: 'transparent'}, art: {width: 60, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center'},
  dot: {width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#D9D3DA', alignItems: 'center', justifyContent: 'center'},
});
