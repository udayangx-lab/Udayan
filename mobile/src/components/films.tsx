import {router} from 'expo-router';
import {Bell, BellRing} from 'lucide-react-native';
import {useMemo} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import type {Cinema, Film, Show, SoonFilm} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {dayName, dayNumber, daysUntil, month, runtime, shortDate, startsIn, weekday} from '@/lib/dates';
import {c, font, gutter, radius} from '@/lib/theme';
import {ArchMask} from '@/art/marquee';
import {useBooking} from './booking';
import {card, cheer, Photo, Press, T} from './ui';

export const openFilm = (id: string) => router.push(`/film/${encodeURIComponent(id)}`);

/** A poster under Udayan's arch. `behind` is the colour around it. */
export function ArchPoster({src, width, behind = '#fff', ratio = 1.46, stroke}: {src: string; width: number; behind?: string; ratio?: number; stroke?: string}) {
  const height = Math.round(width * ratio);
  return <View style={{width, height}}><Photo src={src} style={{width, height}} tint="#3A2126"/><ArchMask width={width} height={height} color={behind} stroke={stroke} corner={Math.min(22, width * .12)}/></View>;
}

export const screenName = (screen: string) => screen.toLowerCase().replace(/^./, letter => letter.toUpperCase());
/** How full a show was at the last update. Only worth saying when it is filling up. */
export function filling(show: Show) {
  const {left, total} = show.seats || {left: 0, total: 0}; if (!total) return '';
  return left === 0 ? 'Sold out' : left / total <= .15 ? 'Almost full' : left / total <= .45 ? 'Filling fast' : '';
}

/** One show as a little cream ticket with punched edges: the time first, then the screen. */
export function TimeTicket({show, onPress, behind = '#fff', detail}: {show: Show; onPress: () => void; behind?: string; detail?: string}) {
  const line = detail ?? screenName(show.screen);
  const full = filling(show);
  return <Press onPress={onPress} scale={.94} accessibilityLabel={`${full ? `${full}. ` : ''}${show.time}, ${dayName(show.date)}, ${show.language} ${show.format}, ${show.screen}`} style={s.time}>
    <T as="time">{show.time}</T><T as="small" color={c.muted} style={{fontSize: 12.5}} numberOfLines={1}>{line}</T>{full && detail !== show.language ? <T as="small" color={full === 'Filling fast' ? '#A35200' : c.redDeep} style={{fontSize: 12}} numberOfLines={1}>{full}</T> : null}<View style={[s.notch, {left: -8, backgroundColor: behind}]}/><View style={[s.notch, {right: -8, backgroundColor: behind}]}/></Press>;
}

/** The day picker: big dates, the chosen one lit in red. */
export function DayStrip({dates, value, onChange, dark}: {dates: string[]; value: string; onChange: (date: string) => void; dark?: boolean}) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 9}}>{dates.map(date => {
    const on = date === value, away = daysUntil(date), color = on || dark ? '#fff' : c.ink;
    return <Press key={date} onPress={() => onChange(date)} accessibilityLabel={dayName(date)} accessibilityState={{selected: on}} scale={.93} style={[s.day, {backgroundColor: on ? c.red : dark ? 'rgba(255,255,255,.1)' : c.soft, borderColor: on ? c.red : dark ? c.onDarkLine : c.edge}]}>
      <T as="small" color={color} style={{opacity: on ? 1 : .75, fontSize: 12.5}}>{away === 0 ? 'Today' : away === 1 ? 'Tmrw' : weekday(date)}</T><T color={color} style={{fontFamily: font.heavy, fontSize: 22, lineHeight: 27, letterSpacing: -.6}}>{dayNumber(date)}</T><T as="small" color={color} style={{opacity: on ? 1 : .75, fontSize: 12.5}}>{month(date)}</T></Press>;
  })}</ScrollView>;
}

export const filmLine = (film: Pick<Film, 'languages' | 'censor' | 'duration'>) => [film.languages.join(', '), film.censor, runtime(film.duration)].filter(Boolean).join(' · ');
/** A film's shows for one day, split by language and format when it plays in more than one. */
export function ShowGroups({film, date, cinema, behind = '#fff'}: {film: Film; date: string; cinema: Cinema; behind?: string}) {
  const book = useBooking();
  const groups = useMemo(() => {const map = new Map<string, Show[]>(); for (const show of film.shows) if (show.date === date) {const key = [show.language, show.format].filter(Boolean).join(' · '); map.set(key, [...(map.get(key) || []), show]);} return [...map];}, [date, film.shows]);
  return <View style={{gap: 16}}>{groups.map(([name, shows]) => <View key={name} style={{gap: 9}}><T as="small" color={c.muted}>{name}</T>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 9}}>{shows.map(show => <TimeTicket key={show.id} show={show} behind={behind} onPress={() => book({film, show, cinema})}/>)}</View></View>)}</View>;
}
export function FilmRow({film, date, cinema}: {film: Film; date: string; cinema: Cinema}) {
  return <View style={[card, {padding: 16, gap: 16}]}><Press onPress={() => openFilm(film.id)} scale={.985} accessibilityLabel={`${film.title}, details`} style={{flexDirection: 'row', gap: 15, alignItems: 'center'}}><ArchPoster src={film.poster} width={84}/>
    <View style={{flex: 1, gap: 4}}><T as="h2" numberOfLines={3}>{film.title}</T><T as="small" color={c.muted}>{filmLine(film)}</T>{film.genres.length > 0 && <T as="small" color={c.redDeep} numberOfLines={1}>{film.genres.slice(0, 2).join(', ')}</T>}</View></Press>
    <ShowGroups film={film} date={date} cinema={cinema}/></View>;
}

/** Coming soon: how long to wait, and a bell that saves it. */
export function SoonCard({film, width}: {film: SoonFilm; width: number}) {
  const {saved, toggleSaved} = useApp(), on = saved.some(item => item.id === film.id), away = film.releaseDate ? daysUntil(film.releaseDate) : -1;
  return <View style={{width}}><Press onPress={() => openFilm(film.id)} scale={.98} accessibilityLabel={`${film.title}${film.releaseDate ? `, releases ${shortDate(film.releaseDate)}` : ''}`}><ArchPoster src={film.poster} width={width}/>
    <T as="h3" numberOfLines={2} style={{marginTop: 11}}>{film.title}</T>
    <T as="small" color={away >= 0 && away <= 7 ? c.redDeep : c.muted} style={{marginTop: 2}}>{away === 0 ? 'Out today' : away === 1 ? 'Out tomorrow' : away > 1 && away <= 7 ? `In ${away} days` : film.releaseDate ? shortDate(film.releaseDate) : 'Date to be announced'}{film.language ? ` · ${film.language.split(',')[0]}` : ''}</T></Press>
    <Press onPress={() => void toggleSaved(film).then(added => {if (added) cheer();})} accessibilityLabel={on ? `Remove ${film.title} from saved` : `Save ${film.title} and remind me`} accessibilityState={{selected: on}} scale={.85} hitSlop={8} style={[s.bell, {backgroundColor: on ? c.red : '#fff', top: width * 1.46 - 50}]}>{on ? <BellRing size={18} color="#fff" strokeWidth={2.3}/> : <Bell size={18} color={c.ink} strokeWidth={2.3}/>}</Press></View>;
}

/** The next shows across every film, soonest first: the quickest answer to "what can we catch now?" */
export function NextUp({films, cinema}: {films: Film[]; cinema: Cinema}) {
  const book = useBooking(), next = films.flatMap(film => film.shows.map(show => ({film, show}))).sort((a, b) => a.show.at.localeCompare(b.show.at)).slice(0, 8);
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 12, paddingBottom: 26, paddingTop: 2}}>{next.map(({film, show}) => {const soon = daysUntil(show.date) === 0 ? startsIn(show.at) : '';
    return <Press key={show.id} onPress={() => book({film, show, cinema})} accessibilityLabel={`${film.title}, ${show.time}, ${dayName(show.date)}`} style={[card, s.next]}><Photo src={film.poster} style={{width: 66, height: 94, borderRadius: 13}}/>
      <View style={{flex: 1, justifyContent: 'center', gap: 2}}><T style={{fontFamily: font.heavy, fontSize: 23, lineHeight: 28, letterSpacing: -.7}}>{show.time}</T><T as="small" numberOfLines={1}>{film.title}</T><T as="small" color={soon ? c.redDeep : c.muted} numberOfLines={1}>{soon ? soon.replace(/^./, letter => letter.toUpperCase()) : dayName(show.date)} · {show.language}</T></View></Press>;})}</ScrollView>;
}
const s = StyleSheet.create({
  time: {minWidth: 100, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 14, backgroundColor: '#FFEFD0', overflow: 'hidden', gap: 1}, notch: {position: 'absolute', top: '50%', marginTop: -8, width: 16, height: 16, borderRadius: 8},
  day: {width: 66, paddingVertical: 11, borderRadius: radius.md, borderWidth: 1, alignItems: 'center'}, bell: {position: 'absolute', right: 10, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center'}, next: {width: 252, padding: 11, borderRadius: 22, flexDirection: 'row', gap: 13},
});
