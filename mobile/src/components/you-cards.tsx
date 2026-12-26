import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router, useFocusEffect} from 'expo-router';
import {AlarmClock, ArrowUpRight, BellRing, CalendarDays, MapPin, Navigation, Phone, Star} from 'lucide-react-native';
import {useCallback, useState, type ReactNode} from 'react';
import {Alert, AppState, Linking, Platform, StyleSheet, Switch, View, type StyleProp, type ViewStyle} from 'react-native';
import {Doodle, DoodleField, type DoodleName} from '@/art/doodles';
import {asset, type Cinema, type Photo, type Start} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {untilToday} from '@/lib/since';
import {call, directions} from '@/lib/links';
import {askExact, askNotifications, exactAllowed, notificationsAllowed, schedule} from '@/lib/notify';
import {c, font, goldGrad, lift, radius} from '@/lib/theme';
import {Button, Fade, Press, T, type Icon} from './ui';

const round = radius.lg, gap = 12;
/** A tappable card whose corners clip what is inside, while its shadow stays outside. */
const Card = ({children, onPress, label, style}: {children: ReactNode; onPress: () => void; label: string; style?: StyleProp<ViewStyle>}) =>
  <View style={[{borderRadius: round, backgroundColor: '#fff'}, lift(.8), style]}><Press onPress={onPress} scale={.975} accessibilityLabel={label} style={{flex: 1, borderRadius: round, overflow: 'hidden'}}>{children}</Press></View>;
const Cover = ({src, shade = ['rgba(26,5,8,.05)', 'rgba(26,5,8,.86)']}: {src: string; shade?: [string, string]}) => <><Fade source={{uri: asset(src)}} style={StyleSheet.absoluteFill} contentFit="cover"/><LinearGradient colors={shade} style={StyleSheet.absoluteFill}/></>;
const Corner = ({color = '#fff', back = 'rgba(255,255,255,.18)'}: {color?: string; back?: string}) => <View style={{position: 'absolute', top: 14, right: 14, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: back}}><ArrowUpRight size={18} color={color} strokeWidth={2.4}/></View>;

/** Their cinema: the building itself, with the three things people come here to do. */
export function MyCinema({cinema}: {cinema: Cinema}) {
  const {track} = useApp();
  const act = (icon: Icon, label: string, onPress: () => void) => {const IconView = icon; return <Press key={label} onPress={onPress} accessibilityLabel={`${label}, Udayan ${cinema.name}`} style={{flex: 1, minHeight: 74, alignItems: 'center', justifyContent: 'center', gap: 7}}><IconView size={21} color={c.red} strokeWidth={2.1}/><T as="small" numberOfLines={1}>{label}</T></Press>;};
  return <View style={[{borderRadius: round, backgroundColor: '#fff'}, lift()]}>
    <Press onPress={() => router.push(`/cinema/${cinema.id}`)} scale={.985} accessibilityLabel={`Udayan ${cinema.name}, your cinema`} style={{height: 208, borderTopLeftRadius: round, borderTopRightRadius: round, overflow: 'hidden', justifyContent: 'flex-end'}}><Cover src={cinema.image}/>
      <View style={{padding: 18, gap: 4}}><T as="small" color={c.sun}>Your cinema</T><T as="h1" color="#fff" numberOfLines={1}>{`Udayan ${cinema.name}`}</T><T as="small" color="rgba(255,255,255,.88)" numberOfLines={2}>{cinema.address}</T></View></Press>
    <Press onPress={() => router.push('/cinemas')} accessibilityLabel="Change your cinema" hitSlop={8} style={{position: 'absolute', top: 14, right: 14, minHeight: 36, borderRadius: 18, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: 'rgba(26,5,8,.62)', borderWidth: 1, borderColor: 'rgba(255,255,255,.3)'}}><T as="small" color="#fff">Change</T></Press>
    <View style={{flexDirection: 'row'}}>{act(CalendarDays, 'Showtimes', () => router.push('/movies'))}<View style={s.split}/>{act(Navigation, 'Directions', () => directions(cinema))}<View style={s.split}/>{act(Phone, 'Call', () => {track('call', cinema.name); call(cinema.phone);})}</View></View>;
}
export const PickCinema = () => <Button label="Choose your cinema" icon={MapPin} onPress={() => router.push('/cinemas')}/>;

/** The café and the chat, side by side. */
export const VisitPair = ({cafe}: {cafe: Start['cafe']}) => <View style={{flexDirection: 'row', gap}}>
  <Card onPress={() => router.push('/cafe')} label="DPD Lounge and Café" style={s.half}><Cover src={cafe.photos[0]?.src || cafe.image} shade={['rgba(26,5,8,0)', 'rgba(26,5,8,.95)']}/><Corner/><View style={s.foot}><T as="h3" color="#fff">DPD Lounge & Café</T><T as="small" color="rgba(255,255,255,.88)">Coffee before the show</T></View></Card>
  <Card onPress={() => router.push('/chat')} label="Ask Udayan" style={s.half}><LinearGradient colors={['#E3122D', '#B00C22', '#7D0A1B']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={StyleSheet.absoluteFill}/><Corner/>
    <View style={{position: 'absolute', top: 20, left: 16, gap: 7}}><View style={[s.bubble, {borderBottomLeftRadius: 4}]}><T as="small">Hello!</T></View><View style={[s.bubble, {backgroundColor: c.sun, borderBottomRightRadius: 4, marginLeft: 22}]}><T as="small" style={{fontFamily: font.bengaliText}}>নমস্কার!</T></View></View>
    <View style={s.foot}><T as="h3" color="#fff">Ask Udayan</T><T as="small" color="rgba(255,255,255,.88)">Shows, parking and more</T></View></Card></View>;

/** Show reminders and news on one warm panel. The reminder line says whether they will really reach this phone on time, and one tap puts it right or shows a sample. */
export function Alerts() {
  const {prefs, setNews} = useApp(), [busy, setBusy] = useState(false), [state, setState] = useState<'ok' | 'late' | 'off'>('ok'), [sent, setSent] = useState(false);
  const check = useCallback(async () => {if (Platform.OS !== 'web') setState(!await notificationsAllowed() ? 'off' : await exactAllowed() ? 'ok' : 'late');}, []);
  useFocusEffect(useCallback(() => {void check(); const listener = AppState.addEventListener('change', now => {if (now === 'active') void check();}); return () => listener.remove();}, [check]));
  const toggle = async (on: boolean) => {setBusy(true); if (!await setNews(on)) {if (Platform.OS === 'web') window.alert('Notifications work in the installed app.'); else Alert.alert('Notifications are off', 'Allow notifications for Udayan in your phone’s settings.', [{text: 'Not now', style: 'cancel'}, {text: 'Open settings', onPress: () => void Linking.openSettings()}]);} setBusy(false); void check();};
  const press = async () => {
    if (state === 'off') {if (!await askNotifications()) await Linking.openSettings();}
    else if (state === 'late') await askExact();
    else if (await schedule('Your reminders are working', 'This is how a show reminder from Udayan will look.', new Date(Date.now() + 5000), '/movies')) {setSent(true); setTimeout(() => setSent(false), 7000);}
    await check();
  };
  const web = Platform.OS === 'web', line = web ? 'Work in the installed app' : sent ? 'A sample arrives in 5 seconds' : {ok: 'On. We’ll remind you in time', late: 'May come late on this phone', off: 'Off on this phone'}[state];
  return <View style={{borderRadius: round, backgroundColor: c.cream, padding: 18, gap: 16, overflow: 'hidden'}}>
    <View style={s.line}><AlarmClock size={24} color={c.red} strokeWidth={2}/><View style={{flex: 1}}><T as="h3">Show reminders</T><T as="small" color={c.text}>{line}</T></View>
      {!web && <Press onPress={() => void press()} disabled={sent} accessibilityLabel={{ok: 'Send a sample reminder', late: 'Allow on-time reminders', off: 'Turn on reminders'}[state]} hitSlop={6} style={[s.pill, state !== 'ok' && {backgroundColor: c.red}]}><T as="small" color={state === 'ok' ? c.ink : '#fff'}>{{ok: 'Try it', late: 'Fix', off: 'Turn on'}[state]}</T></Press>}</View>
    <View style={{height: 1, backgroundColor: 'rgba(92,7,20,.1)'}}/>
    <View style={s.line}><BellRing size={24} color={c.red} strokeWidth={2}/><View style={{flex: 1}}><T as="h3">News and offers</T><T as="small" color={c.text}>New films and special shows</T></View><Switch value={prefs.news} disabled={busy} onValueChange={on => void toggle(on)} trackColor={{true: c.red, false: '#D8CDBE'}} thumbColor="#fff" accessibilityLabel="News and offers notifications"/></View></View>;
}

/** The one thing we would most like people to do, in gold. */
export const RateCard = () => <Card onPress={() => router.push('/form/feedback')} label="How was your visit? Rate it"><LinearGradient colors={goldGrad} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={StyleSheet.absoluteFill}/><DoodleField items={[['popcorn', .87, .52, 84, 12], ['spark', .68, .2, 20, 0], ['spark', .72, .82, 14, 0]]} color="#8F0A1C" opacity={.28}/>
  <View style={{padding: 20, paddingRight: 118, gap: 8}}><View style={{flexDirection: 'row', gap: 4}}>{[0, 1, 2, 3, 4].map(n => <Star key={n} size={21} color={c.redDeep} fill={c.redDeep}/>)}</View><T as="h2">How was your visit?</T><T as="small" color="#4A2A06">Your rating goes straight to the cinema team.</T></View></Card>;

const Small = ({doodle, title, tint, ink, to}: {doodle: DoodleName; title: string; tint: string; ink: string; to: '/form/contact' | '/form/advertising' | '/form/career'}) => <Press onPress={() => router.push(to)} accessibilityLabel={title} style={{flex: 1, minHeight: 124, borderRadius: 22, backgroundColor: tint, padding: 14, justifyContent: 'space-between'}}><Doodle name={doodle} size={36} color={ink} weight={2.8}/><T as="label" color={ink}>{title}</T></Press>;
export const TouchTrio = () => <View style={{flexDirection: 'row', gap: 10}}><Small doodle="pen" title="Contact us" tint="#FFE9EC" ink={c.redDeep} to="/form/contact"/><Small doodle="film" title="Advertise with us" tint="#FFF0CC" ink="#7A4300" to="/form/advertising"/><Small doodle="star" title="Work at Udayan" tint={c.wine} ink="#FFE3A0" to="/form/career"/></View>;

/** Our story, with the year the doors opened. */
export const StoryCard = ({about, year}: {about: Start['about']; year: string}) => <Card onPress={() => router.push('/story')} label="Our story" style={{height: 190}}><Cover src={about.image} shade={['rgba(92,7,20,.25)', 'rgba(43,3,9,.92)']}/><Corner/>
  <View style={[s.foot, {padding: 20}]}><T color={c.sun} maxFontSizeMultiplier={1.2} style={{fontSize: 13, letterSpacing: 2, fontFamily: font.heavy}}>SINCE</T><T color={c.sun} maxFontSizeMultiplier={1.15} style={{fontSize: 42, lineHeight: 48, letterSpacing: -1.8, fontFamily: font.heavy}}>{`${year} ${untilToday(year)}`.trim()}</T><T as="h3" color="#fff">Where our story began</T></View></Card>;
/** The gallery as a strip of its own pictures. */
export const GalleryCard = ({photos}: {photos: Photo[]}) => <Card onPress={() => router.push('/gallery')} label={`Gallery, ${photos.length} photos`}><View style={{flexDirection: 'row', height: 118, gap: 3}}>{photos.slice(2, 5).map((photo, i) => <Fade key={photo.id} source={{uri: asset(photo.src)}} style={{flex: i ? 1 : 1.5}} contentFit="cover"/>)}</View>
  <View style={[s.line, {paddingHorizontal: 18, paddingVertical: 14}]}><T as="h3" style={{flex: 1}}>Gallery</T><T as="small" color={c.muted}>{`${photos.length} photos`}</T><ArrowUpRight size={18} color={c.red} strokeWidth={2.4}/></View></Card>;

const s = StyleSheet.create({
  half: {flex: 1, height: 186}, foot: {position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, gap: 2}, line: {flexDirection: 'row', alignItems: 'center', gap: 14}, split: {width: 1, marginVertical: 18, backgroundColor: c.line},
  bubble: {alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 6}, pill: {minHeight: 38, borderRadius: 19, paddingHorizontal: 17, justifyContent: 'center', backgroundColor: '#fff'},
});
