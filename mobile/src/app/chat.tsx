import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowUp, LocateFixed, X} from 'lucide-react-native';
import {useEffect, useRef, useState} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type ScrollViewInstance} from 'react-native';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {openShow} from '@/components/booking';
import {RollLoader} from '@/components/opening';
import {whereAmI} from '@/components/cinemas';
import {Chip, Photo, Press, RoundButton, T} from '@/components/ui';
import {api} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {follow} from '@/lib/links';
import {c, font, gutter, rubyGrad, sunGrad} from '@/lib/theme';

type ShowCard = {title: string; poster?: string; cinema: string; day: string; time: string; screen?: string; format?: string; url: string; appUrl?: string};
type Reply = {reply: string; shows: ShowCard[]; chips: {label: string; send: string}[]; links: {label: string; href: string}[]; state: Record<string, unknown>; askLocation?: boolean};
type Message = {role: 'user' | 'assistant'; content: string; extra?: Reply};
export default function Chat() {
  const {prefs, track} = useApp(), {top, bottom} = useSafeAreaInsets(), [messages, setMessages] = useState<Message[]>([]), [chips, setChips] = useState<Reply['chips']>([]), [text, setText] = useState(''), [busy, setBusy] = useState(false), state = useRef<Record<string, unknown>>({}), where = useRef<{lat: number; lng: number} | null>(null), list = useRef<ScrollViewInstance>(null);
  useEffect(() => {track('chat'); void api<{en: string[]}>('/assistant').then(result => setChips(result.en.map(line => ({label: line, send: line})))).catch(() => {});}, [track]);
  const send = async (content: string) => {
    const words = content.trim(); if (!words || busy) return;
    const next: Message[] = [...messages, {role: 'user', content: words}]; setMessages(next); setText(''); setBusy(true);
    try {
      const reply = await api<Reply>('/assistant', {method: 'POST', body: {messages: next.slice(-11).map(item => ({role: item.role, content: item.content.slice(0, 1200)})).filter((_, i, all) => i || all[0].content), state: state.current, hints: {...(prefs.cinema ? {cinemaId: prefs.cinema} : {}), ...(where.current || {})}}});
      state.current = reply.state || {}; setMessages([...next, {role: 'assistant', content: reply.reply, extra: reply}]); setChips(reply.chips || []);
    } catch (reason) {setMessages([...next, {role: 'assistant', content: (reason as Error).message}]);} finally {setBusy(false);}
  };
  const share = async () => {const here = await whereAmI(); if (here) {where.current = {lat: here.latitude, lng: here.longitude}; void send('Which cinema is nearest to me?');}};
  return <KeyboardAvoidingView style={{flex: 1, backgroundColor: '#fff'}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <LinearGradient colors={rubyGrad} start={{x: 0, y: 0}} end={{x: .9, y: 1}} style={{paddingTop: top + 10, paddingBottom: 13, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: 12}}><View style={{flex: 1}}><T as="h2" color="#fff">Ask Udayan</T><T as="small" color="rgba(255,255,255,.9)">In English, বাংলা or हिन्दी</T></View><RoundButton icon={X} label="Close" glass onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/></LinearGradient><LinearGradient colors={sunGrad} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{height: 4}}/>
    <ScrollView ref={list} style={{flex: 1}} contentContainerStyle={{padding: gutter, gap: 14, flexGrow: 1, justifyContent: messages.length ? 'flex-start' : 'center'}} keyboardShouldPersistTaps="handled" onContentSizeChange={() => list.current?.scrollToEnd({animated: true})}>
      {!messages.length && <View style={{gap: 8, paddingBottom: 30}}><T as="hero">What would you like to watch?</T><T color={c.muted}>Ask for a film, a time or the nearest cinema. Try “Doomsday tonight after 8”.</T></View>}
      {messages.map((message, i) => <Animated.View key={i} entering={FadeInDown.duration(240)} style={{alignSelf: message.role === 'user' ? 'flex-end' : 'stretch', maxWidth: message.role === 'user' ? '84%' : '100%', gap: 10}}>
        <View style={message.role === 'user' ? {backgroundColor: c.red, borderRadius: 20, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 11} : {alignSelf: 'flex-start', maxWidth: '92%', backgroundColor: c.soft, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 16, paddingVertical: 12}}><T color={message.role === 'user' ? '#fff' : c.ink}>{message.content}</T></View>
        {message.extra?.shows.map((show, k) => <Press key={k} onPress={() => {track('book', show.title); void openShow({app: show.appUrl || '', web: show.url});}} accessibilityLabel={`${show.title}, ${show.day} ${show.time}, book on District`} style={{flexDirection: 'row', gap: 13, alignItems: 'center', padding: 11, borderRadius: 20, borderWidth: 1.5, borderColor: c.line}}><Photo src={show.poster || ''} style={{width: 50, height: 70, borderRadius: 11}}/><View style={{flex: 1}}><T as="h3">{show.time} · {show.day}</T><T as="small" numberOfLines={1}>{show.title}</T><T as="small" color={c.muted} numberOfLines={1}>{[show.cinema, show.screen, show.format].filter(Boolean).join(' · ')}</T></View><T as="label" color={c.red}>Book</T></Press>)}
        {message.extra?.askLocation && <Press onPress={() => void share()} style={{flexDirection: 'row', gap: 9, alignItems: 'center', minHeight: 44}}><LocateFixed size={18} color={c.red}/><T as="label" color={c.red}>Use my location</T></Press>}
        {Boolean(message.extra?.links?.length) && <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 14}}>{message.extra!.links.map(link => <Press key={link.href + link.label} onPress={() => follow(link.href)} hitSlop={8} style={{paddingVertical: 4}}><T as="label" color={c.red}>{link.label}</T></Press>)}</View>}
      </Animated.View>)}{busy && <View style={{alignSelf: 'flex-start', marginLeft: 4}}><RollLoader width={36}/></View>}
    </ScrollView>
    {chips.length > 0 && !busy && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow: 0}} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal: gutter, gap: 8, paddingBottom: 12}}>{chips.map(chip => <Chip key={chip.label} label={chip.label} onPress={() => void send(chip.send)}/>)}</ScrollView>}
    <View style={{flexDirection: 'row', gap: 10, alignItems: 'flex-end', paddingHorizontal: gutter, paddingBottom: bottom + 12}}><TextInput value={text} onChangeText={setText} placeholder="Ask about shows, parking, café…" placeholderTextColor="#8D899A" accessibilityLabel="Your question" multiline maxLength={600} submitBehavior="submit" returnKeyType="send" onSubmitEditing={() => void send(text)} style={{flex: 1, fontFamily: font.semi, fontSize: 16, color: c.ink, minHeight: 52, maxHeight: 120, borderRadius: 26, backgroundColor: c.soft, paddingHorizontal: 20, paddingTop: 15, paddingBottom: 14}}/><RoundButton icon={ArrowUp} label="Send" size={52} active onPress={() => void send(text)}/></View>
  </KeyboardAvoidingView>;
}
