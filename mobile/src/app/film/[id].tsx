import {restart} from '@/lib/links';
import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router, useLocalSearchParams} from 'expo-router';
import {ArrowLeft, Heart, Share2} from 'lucide-react-native';
import {useEffect, useMemo, useState} from 'react';
import {Share, StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Marquee} from '@/art/marquee';
import {DayStrip, ShowGroups} from '@/components/films';
import {StageEdge} from '@/components/stage';
import {Button, cheer, Chip, Empty, Photo, RoundButton, T} from '@/components/ui';
import {asset, siteUrl} from '@/lib/api';
import {filmsAt, findFilm, useApp} from '@/lib/app-state';
import {daysUntil, runtime, shortDate} from '@/lib/dates';
import {c, gutter} from '@/lib/theme';

export default function FilmScreen() {
  const {id} = useLocalSearchParams<{id: string}>(), {listings, start, cinema: home, saved, toggleSaved, track} = useApp(), {top, bottom} = useSafeAreaInsets(), {width} = useWindowDimensions();
  const {film, soon} = findFilm(listings, id), info = film || soon, y = useSharedValue(0);
  const venues = useMemo(() => (start?.cinemas || []).map(cinema => ({cinema, film: filmsAt(listings, cinema.id).find(item => item.id === id)})).filter(item => item.film), [id, listings, start]);
  const [venue, setVenue] = useState(home?.id || ''), here = venues.find(item => item.cinema.id === venue) || venues[0], dates = [...new Set(here?.film?.shows.map(show => show.date) || [])].sort();
  const [picked, setPicked] = useState(''), date = dates.includes(picked) ? picked : dates[0] || '';
  useEffect(() => {if (info) track('film', info.title);}, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const scroll = useAnimatedScrollHandler(event => {y.value = event.contentOffset.y;});
  const back = useAnimatedStyle(() => ({transform: [{translateY: interpolate(y.value, [-200, 0, 400], [0, 0, 90], Extrapolation.CLAMP)}, {scale: interpolate(y.value, [-200, 0], [1.4, 1], Extrapolation.CLAMP)}]}));
  const bar = useAnimatedStyle(() => ({opacity: interpolate(y.value, [250, 330], [0, 1], Extrapolation.CLAMP)}));
  if (!info) return <View style={{flex: 1, backgroundColor: '#fff', paddingTop: top + 90}}><Empty title="This film has left the screen" text="It isn’t in our listings any more." action="See what’s on" onPress={() => {restart('/movies');}}/></View>;
  const on = saved.some(item => item.id === info.id), art = Math.min(width * .6, 260), poster = art - 44, away = info.releaseDate ? daysUntil(info.releaseDate) : 0;
  const facts = [info.censor, runtime(info.duration), film ? film.formats.join(', ') : ''].filter(Boolean), languages = film ? film.languages.join(', ') : soon?.language;
  const store = async () => {if (await toggleSaved({id: info.id, title: info.title, poster: info.poster, releaseDate: info.releaseDate})) cheer();};
  return <View style={{flex: 1, backgroundColor: '#fff'}}><View style={{position: 'absolute', top: 0, left: 0, right: 0, height: 300, backgroundColor: c.night}}/>
    <Animated.ScrollView onScroll={scroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{flexGrow: 1}}>
      <View style={{backgroundColor: c.night}}><View style={[StyleSheet.absoluteFill, {overflow: 'hidden'}]}><Animated.View style={[StyleSheet.absoluteFill, back]}><Image source={{uri: asset(info.poster)}} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={38}/></Animated.View><LinearGradient colors={['rgba(26,5,8,.45)', 'rgba(26,5,8,.7)', c.night]} style={StyleSheet.absoluteFill}/></View>
      <View style={{paddingTop: top + 66, alignItems: 'center', gap: 6}}>
        <Marquee still width={art} height={art * 1.42}><View style={{marginTop: art * .16}}><Photo src={info.poster} alt={`${info.title} poster`} style={{width: poster, height: art * 1.42 - art * .3, borderRadius: 14}} fit="cover" tint="#3A2126"/></View></Marquee>
        <T as="hero" color="#fff" center style={{paddingHorizontal: gutter, marginTop: 20}}>{info.title}</T>
        {languages ? <T as="label" color={c.onDarkSoft} center>{languages}</T> : null}
        <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginTop: 10, paddingHorizontal: gutter}}>{facts.concat(info.genres.slice(0, 3)).map(fact => <Chip key={fact} label={fact} dark/>)}</View></View>
      <View style={{height: 30}}/><StageEdge/></View>
      <View style={{backgroundColor: '#fff', flex: 1, paddingTop: 10, paddingBottom: bottom + 40, gap: 22}}>
        {here?.film ? <>
          {venues.length > 1 && <View style={{flexDirection: 'row', gap: 8, paddingHorizontal: gutter}}>{venues.map(item => <Chip key={item.cinema.id} label={item.cinema.name} active={item.cinema.id === here.cinema.id} onPress={() => setVenue(item.cinema.id)}/>)}</View>}
          {venues.length === 1 && <T as="h3" style={{paddingHorizontal: gutter}}>Showing at Udayan {here.cinema.name}</T>}
          <DayStrip dates={dates} value={date} onChange={setPicked}/><View style={{paddingHorizontal: gutter}}><ShowGroups film={here.film} date={date} cinema={here.cinema}/></View></>
        : <View style={{paddingHorizontal: gutter, gap: 16}}>
            {info.releaseDate ? <View><T as="h2">{away > 0 ? `In cinemas ${shortDate(info.releaseDate)}` : 'Bookings open soon'}</T>{away > 0 && <T color={c.muted}>{away === 1 ? 'That’s tomorrow.' : `${away} days to go.`}</T>}</View> : <T as="h2">Release date to be announced</T>}
            <Button label={on ? 'Saved' : 'Save and remind me'} icon={Heart} kind={on ? 'ghost' : 'red'} onPress={() => void store()}/></View>}
        {soon?.description ? <View style={{paddingHorizontal: gutter, gap: 8}}><T as="h3">The story</T><T color={c.text}>{soon.description}</T></View> : null}
      </View>
    </Animated.ScrollView>
    <Animated.View style={[{position: 'absolute', top: 0, left: 0, right: 0, height: top + 62, backgroundColor: c.night}, bar]}/>
    <View style={{position: 'absolute', top: top + 8, left: gutter, right: gutter, flexDirection: 'row', alignItems: 'center', gap: 10}}><RoundButton icon={ArrowLeft} label="Back" dark onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/><Animated.View style={[{flex: 1}, bar]}><T as="h3" color="#fff" numberOfLines={1}>{info.title}</T></Animated.View>
      <RoundButton icon={Share2} label={`Share ${info.title}`} dark onPress={() => void Share.share({message: `${info.title} at Udayan Cinema: ${siteUrl}/movies`}).catch(() => {})}/><RoundButton icon={Heart} label={on ? 'Remove from saved' : 'Save film'} dark active={on} onPress={() => void store()}/></View>
  </View>;
}
