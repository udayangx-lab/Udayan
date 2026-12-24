import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {Bell, BellRing} from 'lucide-react-native';
import {useMemo} from 'react';
import {ScrollView, StyleSheet, useWindowDimensions, View} from 'react-native';
import Svg, {Defs, LinearGradient as Shade, Path, Stop} from 'react-native-svg';
import type {Cinema, Film, Show, SoonFilm} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {dayName, dayNumber, daysUntil, month, runtime, shortDate, startsIn, weekday} from '@/lib/dates';
import {c, font, goldGrad, gutter, lift, radius} from '@/lib/theme';
import {ArchMask} from '@/art/marquee';
import {useBooking} from './booking';
import {card, cheer, Photo, Press, T} from './ui';

export const openFilm = (id: string) => router.push(`/film/${encodeURIComponent(id)}`);

/** A poster under Udayan's arch. `behind` is the colour around it. */
export function ArchPoster({src, width, behind = '#fff', ratio = 1.46, stroke}: {src: string; width: number; behind?: string; ratio?: number; stroke?: string}) {
  const height = Math.round(width * ratio);
  return <View style={{width, height}}><Photo src={src} style={{width: width - 1, height: height - 1.5, marginTop: 1.5, marginLeft: .5}} tint={behind}/><ArchMask width={width} height={height} color={behind} stroke={stroke} corner={Math.min(22, width * .12)}/></View>;
}

export const screenName = (screen: string) => screen.toLowerCase().replace(/^./, letter => letter.toUpperCase());
/** How full a show was at the last update. Only worth saying when it is filling up. */
export function filling(show: Show) {
  const {left, total} = show.seats || {left: 0, total: 0}; if (!total) return '';
  return left === 0 ? 'Sold out' : left / total <= .15 ? 'Almost full' : left / total <= .45 ? 'Filling fast' : '';
}

const hole = 8, tear = 34;
/** The outline of a cinema ticket: rounded, with a half-circle punched out of each side where the stub tears off. */
const outline = (w: number, h: number, inset = 0) => {const l = inset, r = w - inset, t = inset, b = h - inset, y = h - tear, q = 13 - inset, n = hole + inset * .6; return `M${l + q} ${t} H${r - q} Q${r} ${t} ${r} ${t + q} V${y - n} A${n} ${n} 0 0 0 ${r} ${y + n} V${b - q} Q${r} ${b} ${r - q} ${b} H${l + q} Q${l} ${b} ${l} ${b - q} V${y + n} A${n} ${n} 0 0 0 ${l} ${y - n} V${t + q} Q${l} ${t} ${l + q} ${t} Z`;};
/** One show as a printed ticket: the time on the ticket, the screen or language on its stub. */
export function TimeTicket({show, onPress, width, stub, gold}: {show: Show; onPress: () => void; width: number; /** What the stub says; the screen unless given. */ stub?: string; /** On the stage: foil gold instead of cream. */ gold?: boolean}) {
  const full = filling(show), height = 82, id = `${gold ? 'g' : 'c'}${show.id}`.replace(/\W/g, ''), [clock, half] = show.time.split(' ');
  return <Press onPress={onPress} scale={.93} accessibilityLabel={`${full ? `${full}. ` : ''}${show.time}, ${dayName(show.date)}, ${show.language} ${show.format}, ${show.screen}`} style={{width, height}}>
    <View style={{width, height}}><Svg width={width} height={height} style={StyleSheet.absoluteFill}><Defs><Shade id={`t${id}`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={gold ? '#FFFBEF' : '#FFF9EC'}/><Stop offset=".55" stopColor={gold ? '#FFEFC2' : '#FFF1D6'}/><Stop offset="1" stopColor={gold ? '#FFD869' : '#FFE6B5'}/></Shade></Defs>
        <Path d={outline(width, height)} fill={`url(#t${id})`} stroke={gold ? '#FFC81E' : '#F0CF8E'} strokeWidth={1}/><Path d={outline(width, height, 4)} fill="none" stroke={c.red} strokeOpacity={.28} strokeWidth={1}/><Path d={`M${hole + 7} ${height - tear} H${width - hole - 6}`} stroke={c.red} strokeOpacity={.5} strokeWidth={1.6} strokeDasharray="1 5" strokeLinecap="round"/></Svg>
      <View style={{height: height - tear, alignItems: 'flex-end', justifyContent: 'center', flexDirection: 'row', gap: 3, paddingBottom: 4}}><T style={{fontFamily: font.heavy, fontSize: 22, lineHeight: 28, letterSpacing: -.8, fontVariant: ['tabular-nums']}} maxFontSizeMultiplier={1.1}>{clock}</T><T as="small" color={c.redDeep} style={{fontSize: 12, lineHeight: 21}} maxFontSizeMultiplier={1.1}>{half}</T></View>
      <View style={{height: tear, alignItems: 'center', justifyContent: 'center', paddingBottom: 3}}><T as="small" color={c.text} numberOfLines={1} style={{fontSize: 12.5}} maxFontSizeMultiplier={1.15}>{stub ?? screenName(show.screen)}</T></View></View>
    {full ? <View style={{position: 'absolute', top: -9, left: 0, right: 0, alignItems: 'center'}}><View style={{height: 18, borderRadius: 9, paddingHorizontal: 8, justifyContent: 'center', backgroundColor: full === 'Filling fast' ? '#C25A00' : c.redDeep}}><T style={{fontFamily: font.bold, fontSize: 10.5, lineHeight: 14}} color="#fff" maxFontSizeMultiplier={1.05}>{full}</T></View></View> : null}</Press>;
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
export function ShowGroups({film, date, cinema, inset = 0}: {film: Film; date: string; cinema: Cinema; /** Space the card around it takes from each side. */ inset?: number}) {
  const book = useBooking(), {width} = useWindowDimensions(), ticket = Math.floor((width - (gutter + inset) * 2 - 18) / 3);
  const groups = useMemo(() => {const map = new Map<string, Show[]>(); for (const show of film.shows) if (show.date === date) {const key = [show.language, show.format].filter(Boolean).join(' · '); map.set(key, [...(map.get(key) || []), show]);} return [...map];}, [date, film.shows]);
  return <View style={{gap: 16}}>{groups.map(([name, shows]) => <View key={name} style={{gap: 9}}><T as="small" color={c.muted}>{name}</T>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', columnGap: 9, rowGap: 17, marginTop: 4}}>{shows.map(show => <TimeTicket key={show.id} show={show} width={ticket} onPress={() => book({film, show, cinema})}/>)}</View></View>)}</View>;
}
export function FilmRow({film, date, cinema}: {film: Film; date: string; cinema: Cinema}) {
  return <View style={[card, {padding: 16, gap: 16}]}><Press onPress={() => openFilm(film.id)} scale={.985} accessibilityLabel={`${film.title}, details`} style={{flexDirection: 'row', gap: 15, alignItems: 'center'}}><ArchPoster src={film.poster} width={84}/>
    <View style={{flex: 1, gap: 4}}><T as="h2" numberOfLines={3}>{film.title}</T><T as="small" color={c.muted}>{filmLine(film)}</T>{film.genres.length > 0 && <T as="small" color={c.redDeep} numberOfLines={1}>{film.genres.slice(0, 2).join(', ')}</T>}</View></Press>
    <ShowGroups film={film} date={date} cinema={cinema} inset={16}/></View>;
}

/** Coming soon: how long to wait, and a bell that saves it. */
export function SoonCard({film, width}: {film: SoonFilm; width: number}) {
  const {saved, toggleSaved} = useApp(), on = saved.some(item => item.id === film.id), away = film.releaseDate ? daysUntil(film.releaseDate) : -1;
  return <View style={{width}}><Press onPress={() => openFilm(film.id)} scale={.98} accessibilityLabel={`${film.title}${film.releaseDate ? `, releases ${shortDate(film.releaseDate)}` : ''}`}><ArchPoster src={film.poster} width={width}/>
    <T as="h3" numberOfLines={2} style={{marginTop: 11}}>{film.title}</T>
    <T as="small" color={c.muted} style={{marginTop: 2}}>{[film.language.split(',')[0], away > 1 && away <= 7 ? `in ${away} days` : ''].filter(Boolean).join(' · ') || 'Coming soon'}</T>
      <LinearGradient colors={goldGrad} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={{position: 'absolute', left: 10, top: width * 1.46 - 42, height: 32, borderRadius: 16, paddingHorizontal: 12, justifyContent: 'center'}}><T as="small">{away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : film.releaseDate ? shortDate(film.releaseDate) : 'Soon'}</T></LinearGradient></Press>
    <Press onPress={() => void toggleSaved(film).then(added => {if (added) cheer();})} accessibilityLabel={on ? `Remove ${film.title} from saved` : `Save ${film.title} and remind me`} accessibilityState={{selected: on}} scale={.85} hitSlop={8} style={[s.bell, {backgroundColor: on ? c.red : '#fff', top: width * 1.46 - 50}]}>{on ? <BellRing size={18} color="#fff" strokeWidth={2.3}/> : <Bell size={18} color={c.ink} strokeWidth={2.3}/>}</Press></View>;
}

/** Each film's next show as a printed ticket, soonest first: the quickest answer to "what can we catch now?" */
export function NextUp({films, cinema}: {films: Film[]; cinema: Cinema}) {
  const book = useBooking(), next = films.map(film => ({film, show: film.shows[0]})).filter(item => item.show).sort((a, b) => a.show.at.localeCompare(b.show.at));
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 14, paddingBottom: 22, paddingTop: 2}}>{next.map(({film, show}) => {const soon = daysUntil(show.date) === 0 ? startsIn(show.at) : '', more = film.shows.filter(item => item.date === show.date).length - 1;
    return <Press key={film.id} onPress={() => book({film, show, cinema})} accessibilityLabel={`${film.title}, ${show.time}, ${dayName(show.date)}`} style={[lift(1.2), {borderRadius: 22}]}><View style={s.next}><Photo src={film.poster} style={{width: 92, height: 134}} tint="#3A2126"/>
      <View style={{flex: 1, justifyContent: 'center', gap: 3, paddingLeft: 16, paddingRight: 16}}><View style={{alignSelf: 'flex-start', paddingHorizontal: 9, height: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: soon ? c.red : c.soft}}><T as="small" color={soon ? '#fff' : c.text} style={{fontSize: 12}}>{soon ? soon.replace(/^./, letter => letter.toUpperCase()) : dayName(show.date)}</T></View>
        <T style={{fontFamily: font.heavy, fontSize: 25, lineHeight: 31, letterSpacing: -.8}}>{show.time}</T><T as="label" numberOfLines={1}>{film.title}</T><T as="small" color={c.muted} numberOfLines={1}>{show.language}{more > 0 ? ` · ${more} more ${more === 1 ? 'show' : 'shows'}` : ''}</T></View></View></Press>;})}</ScrollView>;
}
const s = StyleSheet.create({
  day: {width: 66, paddingVertical: 11, borderRadius: radius.md, borderWidth: 1, alignItems: 'center'}, bell: {position: 'absolute', right: 10, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center'}, next: {width: 288, height: 134, borderRadius: 22, flexDirection: 'row', overflow: 'hidden', backgroundColor: '#fff'},
});
