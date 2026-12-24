import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {Armchair, Car, ChevronRight, MapPin, Phone, Play, Star, StarHalf} from 'lucide-react-native';
import {useState, type ReactNode} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {asset, type Cinema, type Film, type FilmDetails, type Show} from '@/lib/api';
import {call, directions, follow} from '@/lib/links';
import {c, font, gutter, radius} from '@/lib/theme';
import {clockTime} from '@/lib/dates';
import {useBooking} from './booking';
import {ArchPoster, filling, openFilm, screenName} from './films';
import {Band} from './stage';
import {Photo, Press, SectionHead, T, Tile} from './ui';

export const Section = ({title, children, wide}: {title: string; children: ReactNode; /** Content scrolls to the screen's edges. */ wide?: boolean}) => <View><SectionHead title={title}/><View style={wide ? undefined : {paddingHorizontal: gutter}}>{children}</View></View>;

export function TrailerCard({title, image, trailer}: {title: string; image: string; trailer: string}) {
  return <Press onPress={() => follow(trailer, title)} scale={.985} accessibilityLabel={`Watch the trailer of ${title}`} style={{borderRadius: radius.lg, overflow: 'hidden'}}><Photo src={image} style={{width: '100%', aspectRatio: 16 / 9}} tint="#3A2126"/><LinearGradient colors={['rgba(18,4,7,.1)', 'rgba(18,4,7,.62)']} style={StyleSheet.absoluteFill}/>
    <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center'}]}><View style={{width: 66, height: 66, borderRadius: 33, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center'}}><View style={{marginLeft: 4}}><Play size={27} color={c.red} fill={c.red}/></View></View></View></Press>;
}

/** Ten little seats: gold ones are free. */
const Meter = ({free}: {free: number}) => <View style={{flexDirection: 'row', gap: 4}}>{Array.from({length: 10}, (_, i) => <View key={i} style={{width: 13, height: 13, borderTopLeftRadius: 5, borderTopRightRadius: 5, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: i < free ? c.sun : 'rgba(255,255,255,.24)'}}/>)}</View>;
/**
 * Every show of the day with how much room it has. Prices are not shown anywhere: they change from show to show, and
 * District has the real one.
 */
export function RoomFinder({film, cinema, shows, updatedAt}: {film: Film; cinema: Cinema; shows: Show[]; updatedAt: string | null}) {
  const book = useBooking(), counted = shows.filter(show => show.seats?.total), types = [...new Set(shows.flatMap(show => show.seatTypes || []))];
  if (!counted.length) return null;
  return <Band tone="red"><SectionHead title="Find a show with room" dark/><View style={{paddingHorizontal: gutter, gap: 10}}>
    <View style={{flexDirection: 'row', gap: 16, marginTop: -6, marginBottom: 4}} accessibilityElementsHidden>{[['Free', c.sun], ['Taken', 'rgba(255,255,255,.34)']].map(([label, color]) => <View key={label} style={{flexDirection: 'row', gap: 7, alignItems: 'center'}}><View style={{width: 12, height: 12, borderRadius: 4, backgroundColor: color}}/><T as="small" color="rgba(255,255,255,.88)">{label}</T></View>)}</View>
    {counted.map(show => {const {left, total} = show.seats!, share = left / total, note = filling(show) || 'Plenty of seats'; return <Press key={show.id} onPress={() => book({film, show, cinema})} scale={.985} accessibilityLabel={`${show.time}, ${show.language}, ${screenName(show.screen)}. ${note}`} style={s.show}>
      <View style={{width: 92}}><T as="time" color="#fff" style={{fontSize: 18.5}}>{show.time}</T><T as="small" color="rgba(255,255,255,.8)" numberOfLines={1}>{show.language}</T></View>
      <View style={{flex: 1, gap: 7}}><Meter free={left ? Math.max(1, Math.round(share * 10)) : 0}/><T as="small" color={share <= .45 ? c.sun : '#fff'}>{note}</T></View><ChevronRight size={20} color="rgba(255,255,255,.8)"/></Press>;})}
    {updatedAt ? <T as="small" color="rgba(255,255,255,.82)" style={{marginTop: 4}}>Seats as of {clockTime(updatedAt)}. District shows live seats and prices.</T> : null}
    {types.length > 0 && <View style={{marginTop: 12, gap: 10}}><T as="h3" color="#fff">Seats to choose from</T><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{types.map(name => <View key={name} style={s.type}><Armchair size={16} color={c.sun} strokeWidth={2.2}/><T as="small" color="#fff">{name}</T></View>)}</View></View>}</View></Band>;
}

export function Story({text}: {text: string}) {
  const [open, setOpen] = useState(false), long = text.length > 230;
  return <Section title="The story"><T color={c.text} numberOfLines={long && !open ? 4 : undefined} style={{fontSize: 16, lineHeight: 26}}>{text}</T>{long && <Press onPress={() => setOpen(!open)} hitSlop={10} style={{alignSelf: 'flex-start', paddingVertical: 8}}><T as="label" color={c.red}>{open ? 'Show less' : 'Read more'}</T></Press>}</Section>;
}

const initials = (name: string) => name.split(/\s+/).map(word => word[0]).slice(0, 2).join('');
export function People({details}: {details: FilmDetails}) {
  const people = [...details.cast.map(person => ({...person, role: 'Cast'})), ...details.directors.map(name => ({name, photo: details.cast.find(person => person.name === name)?.photo || '', role: 'Director'}))];
  if (!people.length) return null;
  return <Band tone="soft"><SectionHead title="Cast and crew"/><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 16}}>{people.map(person => <View key={person.role + person.name} accessible accessibilityLabel={`${person.name}, ${person.role}`} style={{width: 92, alignItems: 'center', gap: 2}}><View style={s.face}>{person.photo ? <Image source={{uri: asset(person.photo)}} style={{width: 92, height: 92}} contentFit="cover" transition={200}/> : <T style={{fontFamily: font.heavy, fontSize: 25, lineHeight: 32}} color={c.redDeep}>{initials(person.name)}</T>}</View><T as="small" center numberOfLines={2} style={{marginTop: 7}}>{person.name}</T><T as="small" center color={c.muted} style={{fontSize: 12.5}}>{person.role}</T></View>)}</ScrollView></Band>;
}

export function Critics({ratings}: {ratings: NonNullable<Film['ratings']>}) {
  return <Section title="What critics say"><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>{ratings.map(item => <View key={item.by} accessible accessibilityLabel={`${item.by}: ${item.score} out of ${item.of}`} style={[s.box, {flexGrow: 1, flexBasis: '46%', gap: 6}]}><View style={{flexDirection: 'row', alignItems: 'baseline'}}><T style={{fontFamily: font.heavy, fontSize: 31, lineHeight: 37, letterSpacing: -1}}>{item.score}</T><T as="label" color={c.muted}> / {item.of}</T></View>
    <View style={{flexDirection: 'row', gap: 3}}>{Array.from({length: 5}, (_, i) => {const at = item.score / item.of * 5 - i; return <View key={i}><Star size={16} color={c.amber} fill={at >= .75 ? c.amber : 'none'} strokeWidth={2}/>{at >= .25 && at < .75 ? <View style={{position: 'absolute'}}><StarHalf size={16} color={c.amber} fill={c.amber} strokeWidth={2}/></View> : null}</View>;})}</View><T as="small" color={c.text}>{item.by}</T></View>)}</View></Section>;
}

export function GettingThere({cinema, onUse}: {cinema: Cinema; onUse: (what: 'directions' | 'call') => void}) {
  return <Section title={`Getting to ${cinema.name}`}><View style={{borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.soft, borderWidth: 1, borderColor: c.edge}}><Press onPress={() => router.push(`/cinema/${cinema.id}`)} scale={.99} accessibilityLabel={`Udayan ${cinema.name}, more about this cinema`}><Photo src={cinema.image} style={{width: '100%', height: 158}}/></Press>
    <View style={{padding: 18, gap: 12}}><View style={s.line}><Tile size={40}><MapPin size={19} color={c.red}/></Tile><T as="label" style={{flex: 1}}>{cinema.address}</T></View><View style={s.line}><Tile size={40}><Car size={19} color={c.red}/></Tile><T as="label" style={{flex: 1}}>{cinema.parking}</T></View>
      <View style={{flexDirection: 'row', gap: 10, marginTop: 4}}>{([['Directions', MapPin, () => {onUse('directions'); directions(cinema);}], ['Call', Phone, () => {onUse('call'); call(cinema.phone);}]] as const).map(([label, Icon, run]) => <Press key={label} onPress={run} style={s.action}><Icon size={17} color={c.red} strokeWidth={2.3}/><T as="label">{label}</T></Press>)}</View></View></View></Section>;
}

export function CafeCard({image}: {image: string}) {
  return <View style={{paddingHorizontal: gutter}}><Press onPress={() => router.push('/cafe')} scale={.985} style={{borderRadius: radius.lg, overflow: 'hidden', minHeight: 178, justifyContent: 'flex-end'}}><Photo src={image} style={StyleSheet.absoluteFill}/><LinearGradient colors={['rgba(18,4,7,.05)', 'rgba(18,4,7,.85)']} style={StyleSheet.absoluteFill}/><View style={{padding: 20, gap: 2}}><T as="h2" color="#fff">Hungry before the show?</T><T color="rgba(255,255,255,.9)">Coffee, snacks and meals at DPD Café.</T></View></Press></View>;
}

export function MoreFilms({films}: {films: Pick<Film, 'id' | 'title' | 'poster'>[]}) {
  return films.length ? <Section title="More at Udayan" wide><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 14}}>{films.map(film => <Press key={film.id} onPress={() => openFilm(film.id)} accessibilityLabel={film.title} style={{width: 128}}><ArchPoster src={film.poster} width={128}/><T as="label" numberOfLines={2} style={{marginTop: 9}}>{film.title}</T></Press>)}</ScrollView></Section> : null;
}
const s = StyleSheet.create({
  box: {padding: 18, borderRadius: radius.lg, backgroundColor: c.soft, borderWidth: 1, borderColor: c.edge},
  show: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 13, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)'}, type: {flexDirection: 'row', gap: 7, alignItems: 'center', height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.12)'},
  face: {width: 92, height: 92, borderRadius: 46, overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center'}, line: {flexDirection: 'row', gap: 13, alignItems: 'center'},
  action: {flex: 1, height: 48, borderRadius: 24, backgroundColor: '#fff', borderWidth: 1, borderColor: c.edge, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center'},
});
