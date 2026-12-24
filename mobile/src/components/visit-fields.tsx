import {Check, ChevronDown, Clapperboard, PencilLine} from 'lucide-react-native';
import {useEffect, useMemo, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, View} from 'react-native';
import Animated, {Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {PopcornMood} from '@/art/moods';
import {api} from '@/lib/api';
import {dayName} from '@/lib/dates';
import {useScreen} from '@/lib/screen';
import {c, gutter} from '@/lib/theme';
import {Chip, Field, Photo, Press, Spinner, T} from './ui';

type PastShow = {at: string; date: string; time: string; language: string; format: string; screen: string};
export type PastFilm = {id: string; title: string; poster: string; shows: PastShow[]};
/** What played at each cinema in the last two weeks. Null while it is on its way; empty when it can't be had. */
export function useRecentShows(wanted: boolean) {
  const [recent, setRecent] = useState<Record<string, PastFilm[]> | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let on = true;
    void api<{venues: Record<string, PastFilm[]>}>('/recent').then(result => {if (on) setRecent(result.venues);}).catch(() => {if (on) setRecent({});});
    return () => {on = false;};
  }, [wanted]);
  return recent;
}
/** The films that played on a day. When nothing is known about that day, every recent film at the cinema. */
export function filmsOn(films: PastFilm[], date: string) {
  const that = date ? films.map(film => ({...film, shows: film.shows.filter(show => show.date === date)})).filter(film => film.shows.length) : [];
  return {films: that.length ? that : films, exact: that.length > 0};
}
const partsOfDay = ['Morning show', 'Afternoon show', 'Evening show', 'Night show'];
const screenOf = (show: PastShow) => show.screen.toLowerCase().replace(/^./, letter => letter.toUpperCase());
/** The same words the website sends, so both read alike in the cinema's inbox. */
const showLabel = (show: PastShow) => [show.time, [show.language, show.format].filter(Boolean).join(' '), screenOf(show)].filter(Boolean).join(' · ');

/** "Film you watched": a drop-down of what really played there, with posters, and a box for anything else. */
export function FilmPicker({label, films, date, waiting, value, onChange, error, placeholder}: {label: string; films: PastFilm[]; date: string; waiting: boolean; value: string; onChange: (title: string) => void; error?: string; placeholder?: string}) {
  const {height} = useScreen(), {bottom} = useSafeAreaInsets(), [open, setOpen] = useState(false), [shown, setShown] = useState(false), [other, setOther] = useState(false);
  const list = filmsOn(films, date), chosen = films.find(film => film.title === value), typing = other || Boolean(value && !waiting && !chosen);
  const close = () => {setShown(false); setTimeout(() => setOpen(false), 210);}, choose = (title: string, own = false) => {setOther(own); onChange(title); close();};
  return <View style={{gap: 10}}><T as="label" color={c.text}>{label}</T>
    <Press onPress={() => {setOpen(true); setShown(true);}} accessibilityLabel={`${label}. ${chosen?.title || (typing ? 'Another film' : 'Not chosen')}. Opens a list`} scale={.985} style={[s.box, error ? {borderColor: c.red} : null]}>
      {chosen ? <Photo src={chosen.poster} style={{width: 36, height: 50, borderRadius: 8}}/> : <View style={s.blank}>{typing ? <PencilLine size={18} color={c.red}/> : <Clapperboard size={18} color={c.red}/>}</View>}
      <T as="label" color={chosen || typing ? c.ink : '#8D899A'} numberOfLines={2} style={{flex: 1, fontSize: 16}}>{chosen?.title || (typing ? 'Another film' : 'Choose the film')}</T>{waiting ? <Spinner size={20} color={c.red}/> : <ChevronDown size={20} color={c.ink} strokeWidth={2.4}/>}</Press>
    {typing && <Field label="Name of the film" value={value} onChangeText={onChange} placeholder={placeholder} maxLength={120} autoFocus={other && !value}/>}{error ? <T as="small" color={c.redDeep}>{error}</T> : null}
    {open && <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={close}>{shown && <>
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, {backgroundColor: 'rgba(18,4,7,.6)'}]}><Pressable style={{flex: 1}} onPress={close} accessibilityRole="button" accessibilityLabel="Close the list"/></Animated.View>
      <Animated.View entering={SlideInDown.duration(300).easing(Easing.out(Easing.cubic))} exiting={SlideOutDown.duration(200)} accessibilityViewIsModal style={[s.sheet, {maxHeight: height * .74, paddingBottom: bottom + 10}]}><View style={s.grip}/>
        <View style={{paddingHorizontal: gutter, paddingBottom: 10}}><T as="h2">Which film did you watch?</T><T as="small" color={c.muted}>{list.exact ? `Played ${dayName(date) === 'Today' ? 'today' : `on ${dayName(date)}`}` : 'Films from the last two weeks'}</T></View>
        <ScrollView contentContainerStyle={{paddingHorizontal: gutter, paddingBottom: 8}}>{list.films.map(film => {const on = film.title === value, count = film.shows.length; return <Press key={film.id} onPress={() => choose(film.title)} accessibilityState={{selected: on}} scale={.985} style={s.film}><Photo src={film.poster} style={{width: 48, height: 68, borderRadius: 10}}/><View style={{flex: 1}}><T as="h3" numberOfLines={2}>{film.title}</T><T as="small" color={c.muted}>{[[...new Set(film.shows.map(show => show.language))].join(', '), list.exact ? `${count} ${count === 1 ? 'show' : 'shows'}` : ''].filter(Boolean).join(' · ') || 'Now showing'}</T></View>{on && <Check size={22} color={c.red} strokeWidth={2.8}/>}</Press>;})}
          <Press onPress={() => choose('', true)} scale={.985} style={s.film}><View style={[s.blank, {width: 48, height: 48}]}><PencilLine size={20} color={c.red}/></View><View style={{flex: 1}}><T as="h3">Another film</T><T as="small" color={c.muted}>Type its name</T></View></Press></ScrollView></Animated.View></>}</Modal>}</View>;
}

/** "Show time": the real shows of that film that day, or the part of the day when those aren't known. */
export function ShowPicker({label, films, movie, date, value, onChange}: {label: string; films: PastFilm[]; movie: string; date: string; value: string; onChange: (value: string) => void}) {
  const shows = useMemo(() => films.find(film => film.title === movie)?.shows.filter(show => show.date === date) || [], [date, films, movie]);
  if (!movie) return null;
  return <Animated.View entering={FadeIn.duration(260)} style={{gap: 10}}><T as="label" color={c.text}>{label}</T>
    {!date ? <T as="small" color={c.muted}>Choose your date of visit above to see that day’s show times.</T>
      : <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{shows.length ? shows.map(show => {const text = showLabel(show), on = value === text; return <Press key={text} onPress={() => onChange(on ? '' : text)} accessibilityState={{selected: on}} accessibilityLabel={text} scale={.95} style={[s.show, on && {backgroundColor: c.red, borderColor: c.red}]}><T as="time" color={on ? '#fff' : c.ink}>{show.time}</T><T as="small" color={on ? 'rgba(255,255,255,.9)' : c.muted} style={{fontSize: 12}}>{[show.language, screenOf(show)].filter(Boolean).join(' · ')}</T></Press>;})
        : partsOfDay.map(part => <Chip key={part} label={part} active={value === part} onPress={() => onChange(value === part ? '' : part)}/>)}</View>}</Animated.View>;
}

const words = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'], tones = ['#5B6B8C', '#8A5A1C', '#7A5B00', '#B8430A', c.red];
/** A rating as five popcorn tubs, from tears to 3D glasses. */
export function MoodRating({label, value, onChange}: {label: string; value: number; onChange: (value: number) => void}) {
  const {width} = useScreen(), size = Math.min(54, (width - gutter * 2 - 28 - 4 * 8) / 5);
  return <View style={s.rating}><View style={{flexDirection: 'row', alignItems: 'baseline', gap: 10}}><T as="h3" style={{flex: 1}}>{label}</T>{value ? <Animated.View key={value} entering={FadeIn.duration(220)}><T as="label" color={tones[value - 1]}>{words[value - 1]}</T></Animated.View> : <T as="small" color={c.muted}>Tap one</T>}</View>
    <View style={{flexDirection: 'row', justifyContent: 'space-between'}} accessibilityRole="radiogroup">{words.map((word, i) => <Press key={word} onPress={() => onChange(value === i + 1 ? 0 : i + 1)} accessibilityRole="radio" accessibilityState={{checked: value === i + 1}} accessibilityLabel={`${label}: ${word}`} scale={.92} hitSlop={4}><PopcornMood mood={i} on={value === i + 1} quiet={value > 0 && value !== i + 1} size={size}/></Press>)}</View></View>;
}
const s = StyleSheet.create({
  box: {minHeight: 64, borderRadius: 16, borderWidth: 1.5, borderColor: '#E9E4DF', backgroundColor: c.field, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 12}, blank: {width: 36, height: 36, borderRadius: 11, backgroundColor: '#FDF1F2', alignItems: 'center', justifyContent: 'center'},
  sheet: {position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30}, grip: {width: 42, height: 5, borderRadius: 3, backgroundColor: '#DDD6D1', alignSelf: 'center', marginTop: 10, marginBottom: 16},
  film: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9}, show: {minWidth: 98, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16, borderWidth: 1.5, borderColor: c.edge, backgroundColor: c.soft, alignItems: 'center'},
  rating: {gap: 12, padding: 14, borderRadius: 22, backgroundColor: c.soft, borderWidth: 1, borderColor: c.edge},
});
