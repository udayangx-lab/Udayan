import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowUp, ArrowUpRight, ChevronRight, LocateFixed, X} from 'lucide-react-native';
import {useEffect, useRef, useState} from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance} from 'react-native';
import Animated, {FadeIn, FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {openShow} from '@/components/booking';
import {whereAmI} from '@/components/cinemas';
import {Thinking, Typed} from '@/components/typing';
import {Chip, Photo, Press, RoundButton, T} from '@/components/ui';
import {api} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {useDye} from '@/lib/party';
import {follow} from '@/lib/links';
import {c, foilGrad, font, gutter, sunGrad} from '@/lib/theme';

type ShowCard = {title: string; poster?: string; cinema: string; day: string; time: string; screen?: string; format?: string; language?: string; room?: string; url: string; appUrl?: string};
type FilmCard = {title: string; poster?: string; facts: string; note: string; times: string[]; send: string};
type Reply = {reply: string; shows: ShowCard[]; films?: FilmCard[]; chips: {label: string; send: string}[]; links: {label: string; href: string}[]; state: Record<string, unknown>; askLocation?: boolean};
type Message = {role: 'user' | 'assistant'; content: string; extra?: Reply};
const rise = (order: number) => FadeInDown.delay(order * 70).duration(320);
const panel = {borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: '#fff', overflow: 'hidden' as const};

/** Shows of one film at one cinema on one day: a heading, then every time as a button that opens District. */
function Times({shows, onBook}: {shows: ShowCard[]; onBook: (show: ShowCard) => void}) {
  const [first] = shows;
  return <View style={[panel, {padding: 14, gap: 14}]}><View style={{flexDirection: 'row', gap: 13, alignItems: 'center'}}><Photo src={first.poster || ''} style={{width: 48, height: 68, borderRadius: 11}}/><View style={{flex: 1, gap: 1}}><T as="h3" numberOfLines={2}>{first.title}</T><T as="small" color={c.muted}>{first.cinema} · {first.day}</T></View></View>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{shows.map((show, i) => <Press key={show.url + i} onPress={() => onBook(show)} accessibilityLabel={`${show.title}, ${show.day} ${show.time}${show.room ? `, ${show.room}` : ''}, book on District`} style={{flexGrow: 1, flexBasis: '30%', minHeight: 56, paddingHorizontal: 8, paddingVertical: 9, borderRadius: 15, borderWidth: 1.5, borderColor: 'rgba(227,18,45,.28)', alignItems: 'center', justifyContent: 'center'}}><T as="label" color={c.redDeep} style={{fontSize: 15}} numberOfLines={1}>{show.time}</T><T as="small" color={show.room ? '#B45309' : c.muted} style={{fontSize: 12, lineHeight: 16}} numberOfLines={1}>{show.room || [show.language, show.format].filter(Boolean).join(' · ')}</T></Press>)}</View></View>;
}
function Films({films, onPick}: {films: FilmCard[]; onPick: (send: string) => void}) {
  return <View style={panel}>{films.map((film, i) => <Animated.View key={film.title} entering={rise(i)}><Press onPress={() => onPick(film.send)} scale={.985} accessibilityLabel={[film.title, film.facts, film.note, ...film.times].filter(Boolean).join(', ')} style={{flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13, borderTopWidth: i ? 1 : 0, borderColor: c.line}}><Photo src={film.poster || ''} style={{width: 52, height: 74, borderRadius: 12}}/>
    <View style={{flex: 1, gap: 2}}><T as="h3" numberOfLines={1}>{film.title}</T><T as="small" color={c.muted} numberOfLines={1}>{film.facts}</T>{film.note || film.times.length ? <T as="small" color={c.redDeep} numberOfLines={2} style={{marginTop: 2}}>{[film.note, film.times.map(time => time.replace(/ /g, '\u00A0')).join(' · ')].filter(Boolean).join('  ·  ')}</T> : null}</View><ChevronRight size={18} color={c.muted}/></Press></Animated.View>)}</View>;
}
/** One answer: it types itself out, then its films, times and links follow. */
function Answer({message, live, onDone, onPick, onShare}: {message: Message; live: boolean; onDone: () => void; onPick: (send: string) => void; onShare: () => void}) {
  const {track} = useApp(), [done, setDone] = useState(!live), [skip, setSkip] = useState(false), {extra} = message, groups = new Map<string, ShowCard[]>();
  for (const show of extra?.shows || []) {const key = [show.title, show.cinema, show.day].join('|'); groups.set(key, [...(groups.get(key) || []), show]);}
  const book = (show: ShowCard) => {track('book', show.title); void openShow({app: show.appUrl || '', web: show.url});};
  return <View style={{gap: 12}}><Animated.View entering={FadeIn.duration(180)} style={{alignSelf: 'flex-start', maxWidth: '94%'}}><Pressable onPress={() => setSkip(true)} disabled={done} style={{backgroundColor: c.soft, borderRadius: 22, borderBottomLeftRadius: 6, paddingHorizontal: 17, paddingVertical: 13}}>{live ? <Typed text={message.content} skip={skip} onDone={() => {if (!done) {setDone(true); onDone();}}}/> : <T>{message.content}</T>}</Pressable></Animated.View>
    {done && [...groups.values()].map((shows, i) => <Animated.View key={i} entering={rise(i)}><Times shows={shows} onBook={book}/></Animated.View>)}
    {done && extra?.films?.length ? <Films films={extra.films} onPick={onPick}/> : null}
    {done && (extra?.askLocation || extra?.links?.length) ? <Animated.View entering={rise(1)} style={{flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 4}}>{extra.askLocation && <Press onPress={onShare} style={{flexDirection: 'row', gap: 7, alignItems: 'center', minHeight: 40}}><LocateFixed size={17} color={c.red}/><T as="label" color={c.red}>Use my location</T></Press>}{extra.links?.map(link => <Press key={link.href + link.label} onPress={() => follow(link.href)} style={{flexDirection: 'row', gap: 4, alignItems: 'center', minHeight: 40}}><T as="label" color={c.red}>{link.label}</T><ArrowUpRight size={16} color={c.red} strokeWidth={2.3}/></Press>)}</Animated.View> : null}</View>;
}

export default function Chat() {
  const {prefs, track} = useApp(), {on: party, bar} = useDye(), {top, bottom} = useSafeAreaInsets(), [messages, setMessages] = useState<Message[]>([]), [chips, setChips] = useState<Reply['chips']>([]), [text, setText] = useState(''), [stage, setStage] = useState<'idle' | 'thinking' | 'typing'>('idle'), state = useRef<Record<string, unknown>>({}), where = useRef<{lat: number; lng: number} | null>(null), list = useRef<ScrollViewInstance>(null);
  useEffect(() => {track('chat'); void api<{en: string[]}>('/assistant').then(result => setChips(result.en.map(line => ({label: line, send: line})))).catch(() => {});}, [track]);
  const send = async (content: string) => {
    const words = content.trim(); if (!words || stage === 'thinking') return;
    const next: Message[] = [...messages, {role: 'user', content: words}]; setMessages(next); setText(''); setStage('thinking');
    const [answer] = await Promise.allSettled([api<Reply>('/assistant', {method: 'POST', body: {messages: next.slice(-11).map(item => ({role: item.role, content: item.content.slice(0, 1200)})).filter((_, i, all) => i || all[0].content), state: state.current, hints: {...(prefs.cinema ? {cinemaId: prefs.cinema} : {}), ...(where.current || {})}}}), new Promise(resolve => setTimeout(resolve, 520))]); // the dots are seen even when the answer is instant
    if (answer.status === 'fulfilled') {const reply = answer.value; state.current = reply.state || {}; setMessages([...next, {role: 'assistant', content: reply.reply.trim(), extra: reply}]); setChips(reply.chips || []);}
    else setMessages([...next, {role: 'assistant', content: (answer.reason as Error).message}]);
    setStage('typing');
  };
  const share = async () => {const here = await whereAmI(); if (here) {where.current = {lat: here.latitude, lng: here.longitude}; void send('Which cinema is nearest to me?');}};
  return <KeyboardAvoidingView style={{flex: 1, backgroundColor: '#fff'}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <LinearGradient colors={bar} start={{x: 0, y: 0}} end={{x: .9, y: 1}} style={{paddingTop: top + 10, paddingBottom: 13, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: 12}}><Image source={require('../../assets/logo.png')} style={{width: 46, height: 39}} contentFit="contain" accessibilityElementsHidden/><View style={{flex: 1}}><T as="h3" color="#fff" style={{fontSize: 19}}>Ask Udayan</T><T as="small" color="rgba(255,255,255,.9)">In English, বাংলা or हिन्दी</T></View><RoundButton icon={X} label="Close" glass onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/></LinearGradient><LinearGradient colors={party ? foilGrad : sunGrad} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{height: 3}}/>
    <ScrollView ref={list} style={{flex: 1}} contentContainerStyle={{padding: gutter, gap: 18, flexGrow: 1, justifyContent: messages.length ? 'flex-start' : 'center'}} keyboardShouldPersistTaps="handled" onContentSizeChange={() => {if (messages.length) list.current?.scrollToEnd({animated: true});}}>
      {!messages.length && <View style={{gap: 10, paddingBottom: 30}}>{party && <Animated.View entering={rise(0)}><T as="label" color={c.redDeep}>Welcome to Udayan’s 80th anniversary!</T></Animated.View>}<Animated.View entering={rise(1)}><T as="hero">What would you like to watch?</T></Animated.View><Animated.View entering={rise(3)}><T color={c.muted}>Ask about a film, its cast or story, a show time, or the cinema. Try “Who is in King?” or “Doomsday tomorrow evening”.</T></Animated.View></View>}
      {messages.map((message, i) => message.role === 'user' ? <Animated.View key={i} entering={FadeInDown.springify().mass(1).damping(18).stiffness(200)} style={{alignSelf: 'flex-end', maxWidth: '84%', backgroundColor: c.red, borderRadius: 22, borderBottomRightRadius: 6, paddingHorizontal: 17, paddingVertical: 12}}><T color="#fff">{message.content}</T></Animated.View>
        : <Answer key={i} message={message} live={i === messages.length - 1} onDone={() => setStage('idle')} onPick={words => void send(words)} onShare={() => void share()}/>)}
      {stage === 'thinking' && <Thinking/>}
    </ScrollView>
    {chips.length > 0 && stage === 'idle' && <Animated.View entering={FadeInDown.duration(260)}><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow: 0}} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal: gutter, gap: 8, paddingBottom: 12}}>{chips.map(chip => <Chip key={chip.label} label={chip.label} onPress={() => void send(chip.send)}/>)}</ScrollView></Animated.View>}
    <View style={{flexDirection: 'row', gap: 10, alignItems: 'flex-end', paddingHorizontal: gutter, paddingBottom: bottom + 12}}><TextInput value={text} onChangeText={setText} placeholder="Ask about films or shows" placeholderTextColor="#77737F" accessibilityLabel="Your question" multiline numberOfLines={1} maxLength={600} submitBehavior="submit" returnKeyType="send" onSubmitEditing={() => void send(text)} style={{flex: 1, fontFamily: font.semi, fontSize: 16, color: c.ink, minHeight: 52, maxHeight: 120, borderRadius: 26, backgroundColor: c.soft, paddingHorizontal: 20, paddingTop: 15, paddingBottom: 14}}/><RoundButton icon={ArrowUp} label="Send" size={52} active onPress={() => void send(text)}/></View>
  </KeyboardAvoidingView>;
}
