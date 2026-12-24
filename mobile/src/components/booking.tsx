import {createContext, use, useCallback, useRef, useState, type ReactNode} from 'react';
import {BellOff, BellRing, ExternalLink, X} from 'lucide-react-native';
import {Linking, Modal, Platform, Pressable, StyleSheet, View} from 'react-native';
import Animated, {Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {Cinema, Film, Show} from '@/lib/api';
import {reminderLead, useApp} from '@/lib/app-state';
import {useCovering} from '@/lib/cover';
import {dayName, runtime} from '@/lib/dates';
import {askExact, exactAllowed} from '@/lib/notify';
import {c, font, gutter, lift, radius} from '@/lib/theme';
import {Banner, Button, cheer, Photo, Press, RoundButton, T, thud} from './ui';

type Picked = {film: Film; show: Show; cinema: Cinema};
const Context = createContext<(picked: Picked) => void>(() => {});
/** Opens the ticket for one show, from anywhere in the app. */
export const useBooking = () => use(Context);

/** Opens District's app at this exact show. Without that app, the same link opens the seat page in the browser. */
export async function openShow(show: Pick<Show, 'app' | 'web'>) {
  try {await Linking.openURL(show.app || show.web);} catch {await Linking.openURL(show.web);}
}

export function BookingProvider({children}: {children: ReactNode}) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const open = useCallback((next: Picked) => {thud(); setPicked(next);}, []);
  return <Context value={open}>{children}{picked && <Ticket {...picked} onClose={() => setPicked(null)}/>}</Context>;
}

const Label = ({name, value, wide}: {name: string; value: string; wide?: boolean}) => <View style={{width: wide ? '100%' : '50%', paddingRight: 10}}><T as="small" color={c.muted}>{name}</T><T as="h3" numberOfLines={2}>{value}</T></View>;

function Ticket({film, show, cinema, onClose}: Picked & {onClose: () => void}) {
  const {bottom} = useSafeAreaInsets(), {remindShow, reminders, track} = useApp();
  const [note, setNote] = useState<{text: string; tone: 'good' | 'bad' | 'plain'} | null>(null), [busy, setBusy] = useState(false), closing = useRef(false), [shown, setShown] = useState(true);
  const mine = reminders.find(item => item.key === `show:${show.id}`), set = !!mine, sent = !!mine?.alert && Date.parse(mine.alert.when) <= Date.now(); // sent: it has already gone off
  const [lead, setLead] = useState(() => reminderLead(show.at)), words = (minutes: number) => minutes === 60 ? 'an hour' : '15 minutes', [fix, setFix] = useState<{label: string; go: () => void} | null>(null);
  useCovering();
  const close = () => {if (closing.current) return; closing.current = true; setShown(false); setTimeout(onClose, 220);};
  const book = async () => {setBusy(true); track('book', film.title); try {await openShow(show);} catch {setNote({text: 'District could not be opened. Please try again.', tone: 'bad'});} setBusy(false);};
  const remind = async () => {
    // The ticket may have been open for a while, so the time left is measured again.
    const left = reminderLead(show.at), before = words(left); setLead(left);
    const result = await remindShow(film, show, cinema);
    if (result === 'set') cheer();
    const exact = result !== 'set' || await exactAllowed();
    setFix(result === 'blocked' && Platform.OS !== 'web' ? {label: 'Open phone settings', go: () => void Linking.openSettings()} : exact ? null : {label: 'Allow on-time reminders', go: () => void askExact().then(ok => {if (!ok) return; setFix(null); setNote({text: `All set. Your reminder will come on time, ${before} before the show.`, tone: 'good'});})});
    setNote({set: {text: exact ? `Done. We’ll remind you ${before} before the show.` : 'Reminder set, but your phone may deliver it late to save battery. Allow “Alarms & reminders” for Udayan so it comes on time.', tone: 'good' as const}, removed: {text: 'Reminder removed.', tone: 'plain' as const}, late: {text: 'This show is about to start.', tone: 'plain' as const},
      blocked: {text: Platform.OS === 'web' ? 'Reminders work in the installed app.' : 'Notifications are off for Udayan. Switch them on in your phone’s settings to get reminders.', tone: 'bad' as const}}[result]);
  };
  return <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={close}>
    {shown && <><Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, {backgroundColor: 'rgba(18,4,7,.66)'}]}><Pressable style={{flex: 1}} onPress={close} accessibilityLabel="Close" accessibilityRole="button"/></Animated.View>
    {/* It glides and stops, with no bounce: the buttons must never move under a finger. */}
    <Animated.View entering={SlideInDown.duration(300).easing(Easing.out(Easing.cubic))} exiting={SlideOutDown.duration(200)} style={{position: 'absolute', left: 12, right: 12, bottom: bottom + 12}} accessibilityViewIsModal>
      <View style={[s.top, lift(2)]}>
        <View style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}><Photo src={film.poster} style={{width: 62, height: 88, borderRadius: 12}}/>
          <View style={{flex: 1, gap: 3}}><T as="h2" numberOfLines={2}>{film.title}</T><T as="small" color={c.muted} numberOfLines={1}>{[show.language, show.format, film.censor, runtime(film.duration)].filter(Boolean).join(' · ')}</T></View>
          <View style={{alignSelf: 'flex-start'}}><RoundButton icon={X} label="Close" size={38} onPress={close}/></View></View>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, marginTop: 20}}><Label name="Day" value={dayName(show.date)}/><Label name="Time" value={show.time}/><Label name="Cinema" value={`Udayan ${cinema.name}`}/><Label name="Screen" value={show.screen.toLowerCase().replace(/^./, letter => letter.toUpperCase())}/></View>
      </View>
      {/* The tear line: two punched holes and a row of dots, like the stub of a printed ticket. */}
      <View style={s.tear}><View style={[s.hole, {left: -11}]}/><View style={s.dots}>{Array.from({length: 24}, (_, i) => <View key={i} style={s.dot}/>)}</View><View style={[s.hole, {right: -11}]}/></View>
      <View style={s.stub}>
        {note && <Banner {...note}/>}{fix && <Button label={fix.label} kind="ghost" icon={BellRing} onPress={fix.go}/>}
        <Button label="Choose seats on District" icon={ExternalLink} busy={busy} onPress={() => void book()}/>
        {sent ? <View style={s.remind}><BellRing size={18} color={c.muted}/><T as="label" color={c.muted}>Reminder sent. See you soon!</T></View> : (lead > 0 || set) && <Press onPress={() => void remind()} style={s.remind}>{set ? <BellOff size={18} color={c.ink}/> : <BellRing size={18} color={c.ink}/>}<T as="label">{set ? 'Remove reminder' : `Remind me ${words(lead)} before`}</T></Press>}
        <T as="small" color={c.muted} center>Live prices, seats and payment are on District.</T>
      </View>
    </Animated.View></>}
  </Modal>;
}
const s = StyleSheet.create({
  top: {backgroundColor: '#fff', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: gutter, paddingBottom: 16},
  tear: {height: 23, marginTop: -1, backgroundColor: '#fff', justifyContent: 'center', overflow: 'hidden'}, hole: {position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: '#50343A'},
  dots: {flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 24}, dot: {width: 5, height: 5, borderRadius: 3, backgroundColor: '#DAD5DA'},
  stub: {marginTop: -1, backgroundColor: '#fff', borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, padding: gutter, paddingTop: 10, gap: 12}, remind: {minHeight: 48, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center'},
});
