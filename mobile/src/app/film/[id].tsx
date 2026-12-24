import {LinearGradient} from 'expo-linear-gradient';
import {router, useLocalSearchParams} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {ArrowLeft, Heart, Play, Share2, Star} from 'lucide-react-native';
import {useEffect, useMemo, useState} from 'react';
import {Share, StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {StageBackdrop} from '@/art/stage-light';
import {CafeCard, Critics, GettingThere, MoreFilms, People, RoomFinder, Section, Story, TrailerCard} from '@/components/film-sections';
import {ArchPoster, DayStrip, ShowGroups} from '@/components/films';
import {StageEdge} from '@/components/stage';
import {UspStrip} from '@/components/usp';
import {Button, cheer, Chip, Empty, Heading, Photo, Press, RoundButton, T} from '@/components/ui';
import {siteUrl, type Film} from '@/lib/api';
import {filmsAt, findFilm, soonFilms, useApp} from '@/lib/app-state';
import {daysUntil, runtime, shortDate} from '@/lib/dates';
import {follow, restart} from '@/lib/links';
import {c, gutter, lift, rubyGrad} from '@/lib/theme';

export default function FilmScreen() {
  const {id} = useLocalSearchParams<{id: string}>(), {listings, start, cinema: home, saved, toggleSaved, track} = useApp(), {top, bottom} = useSafeAreaInsets(), {width} = useWindowDimensions();
  const {film: found, soon} = findFilm(listings, id), info = found || soon, y = useSharedValue(0), [titleEnd, setTitleEnd] = useState(420);
  const venues = useMemo(() => (start?.cinemas || []).map(cinema => ({cinema, film: filmsAt(listings, cinema.id).find(item => item.id === id)})).filter((item): item is {cinema: typeof item.cinema; film: Film} => Boolean(item.film)), [id, listings, start]);
  const [venue, setVenue] = useState(home?.id || ''), here = venues.find(item => item.cinema.id === venue) || venues[0], dates = [...new Set(here?.film.shows.map(show => show.date) || [])].sort();
  const [picked, setPicked] = useState(''), date = dates.includes(picked) ? picked : dates[0] || '';
  useEffect(() => {if (info) track('film', info.title);}, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const scroll = useAnimatedScrollHandler(event => {y.value = event.contentOffset.y;});
  const coverHeight = Math.round(Math.max(width * 9 / 16 + top, 250)), stage = coverHeight + 46, posterWidth = Math.min(132, width * .33);
  const drift = useAnimatedStyle(() => ({transform: [{translateY: interpolate(y.value, [-200, 0, stage], [-100, 0, stage * .35], Extrapolation.CLAMP)}, {scale: interpolate(y.value, [-200, 0], [1.6, 1], Extrapolation.CLAMP)}]}));
  // The bar closes over the artwork just before the film's title reaches it; its own title follows once the big one has gone.
  const barBack = useAnimatedStyle(() => ({opacity: interpolate(y.value, [stage - top - 128, stage - top - 86], [0, 1], Extrapolation.CLAMP)}));
  const bar = useAnimatedStyle(() => ({opacity: interpolate(y.value, [titleEnd - top - 74, titleEnd - top - 44], [0, 1], Extrapolation.CLAMP)}));
  if (!info) return <View style={{flex: 1, backgroundColor: '#fff', paddingTop: top + 90}}><Empty title="This film has left the screen" text="It isn’t in our listings any more." action="See what’s on" onPress={() => restart('/movies')}/></View>;
  const on = saved.some(item => item.id === info.id), away = info.releaseDate ? daysUntil(info.releaseDate) : 0, details = listings?.details?.[info.id], story = details?.description || soon?.description || '';
  const cover = found?.cover || details?.cover || '', trailer = found?.trailer || details?.trailer || '';
  const playing = venues.map(item => item.film), all = (pick: (film: Film) => string[]) => [...new Set((playing.length ? playing : found ? [found] : []).flatMap(pick))];
  const languages = all(film => film.languages), formats = all(film => film.formats), spoken = found ? languages.join(', ') : soon?.language || '', best = found?.ratings?.[0];
  const facts = [info.censor, runtime(info.duration), ...formats, ...info.genres.slice(0, 3)].filter(Boolean);
  const shows = here?.film.shows.filter(show => show.date === date) || [];
  const others = [...new Map([...Object.values(listings?.venues || {}).flatMap(item => item.movies), ...soonFilms(listings)].filter(item => item.id !== info.id && item.poster).map(item => [item.id, item])).values()].slice(0, 10);
  const store = async () => {if (await toggleSaved({id: info.id, title: info.title, poster: info.poster, releaseDate: info.releaseDate})) cheer();};
  return <View style={{flex: 1, backgroundColor: '#fff'}}><StatusBar style="light"/>
    <Animated.ScrollView onScroll={scroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: bottom + 44}}>
      <View style={{height: stage, overflow: 'hidden', backgroundColor: c.wine}}>
        <Animated.View style={[StyleSheet.absoluteFill, drift]}>{cover ? <Photo src={cover} alt={`${info.title} artwork`} style={StyleSheet.absoluteFill} tint="#5C0714"/> : <StageBackdrop width={width} height={stage} focus={stage * .52}/>}</Animated.View>
        <LinearGradient colors={['rgba(20,4,8,.62)', 'rgba(20,4,8,0)', 'rgba(20,4,8,0)', 'rgba(20,4,8,.5)']} locations={[0, .38, .6, 1]} style={[StyleSheet.absoluteFill, {pointerEvents: 'none'}]}/>
        {trailer ? <View style={{position: 'absolute', right: gutter, bottom: 52}}><Press onPress={() => follow(trailer, info.title)} accessibilityLabel={`Watch the trailer of ${info.title}`} style={s.play}><View style={s.playDot}><View style={{marginLeft: 3}}><Play size={15} color={c.red} fill={c.red}/></View></View><T as="label" color="#fff" style={{paddingRight: 8}}>Watch trailer</T></Press></View> : null}
        <View style={{position: 'absolute', left: 0, right: 0, bottom: 0}}><StageEdge/></View></View>
      <View onLayout={event => setTitleEnd(event.nativeEvent.layout.y + event.nativeEvent.layout.height)} style={{flexDirection: 'row', gap: 18, paddingHorizontal: gutter, marginTop: -58}}>
        <View style={[{borderRadius: 18, backgroundColor: '#fff', padding: 5, alignSelf: 'flex-start'}, lift(1.5)]}><Photo src={info.poster} alt={`${info.title} poster`} style={{width: posterWidth, height: posterWidth * 1.46, borderRadius: 14}}/></View>
        <View style={{flex: 1, paddingTop: 74, gap: 6}}><T as="h1" style={{fontSize: 27, lineHeight: 34}}>{info.title}</T>{spoken ? <T as="label" color={c.muted}>{spoken}</T> : null}
          {best ? <View accessible accessibilityLabel={`${best.score} out of ${best.of}, ${best.by}`} style={{flexDirection: 'row', alignItems: 'center', gap: 6}}><Star size={17} color={c.amber} fill={c.amber}/><T as="label">{best.score}<T as="small" color={c.muted}> / {best.of} from critics</T></T></View> : null}</View></View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: gutter, marginTop: 20}}>{facts.map(fact => <Chip key={fact} label={fact}/>)}</View>
      <View style={{gap: 38, paddingTop: 30}}>
        {here ? <View style={{gap: 20}}><View style={{paddingHorizontal: gutter, gap: 14}}><Heading title="Showtimes"/>{venues.length > 1 ? <View style={s.switch} accessibilityRole="tablist">{venues.map(item => {const active = item.cinema.id === here.cinema.id; return <Press key={item.cinema.id} accessibilityRole="tab" accessibilityState={{selected: active}} onPress={() => setVenue(item.cinema.id)} style={[s.tab, active && {backgroundColor: c.red}]}><T as="label" color={active ? '#fff' : c.text}>{item.cinema.name}</T></Press>;})}</View> : <T as="label" color={c.muted}>Udayan {here.cinema.name}</T>}</View>
            <DayStrip dates={dates} value={date} onChange={setPicked}/><View style={{paddingHorizontal: gutter}}><ShowGroups film={here.film} date={date} cinema={here.cinema}/></View></View>
        : <View style={{paddingHorizontal: gutter, gap: 16}}>
            {info.releaseDate ? <View><T as="h2">{away > 0 ? `In cinemas ${shortDate(info.releaseDate)}` : 'Bookings open soon'}</T>{away > 0 && <T color={c.muted}>{away === 1 ? 'That’s tomorrow.' : `${away} days to go.`}</T>}</View> : <T as="h2">Release date to be announced</T>}
            <Button label={on ? 'Saved' : 'Save and remind me'} icon={Heart} kind={on ? 'ghost' : 'red'} onPress={() => void store()}/></View>}
        {here && <RoomFinder film={here.film} cinema={here.cinema} shows={shows} updatedAt={listings?.venues[here.cinema.id]?.updatedAt || null}/>}
        {here && start && <UspStrip features={start.experience.features}/>}
        {story ? <Story text={story}/> : null}
        {trailer ? <Section title="Trailer"><TrailerCard title={info.title} image={cover || info.poster} trailer={trailer}/></Section> : null}
        {details && <People details={details}/>}
        {found?.ratings?.length ? <Critics ratings={found.ratings}/> : null}
        {here && <GettingThere cinema={here.cinema} onUse={what => track(what, here.cinema.name)}/>}
        {here && start && <CafeCard image={start.cafe.photos[0]?.src || start.cafe.image}/>}
        <MoreFilms films={others}/>
      </View>
    </Animated.ScrollView>
    <Animated.View style={[{position: 'absolute', top: 0, left: 0, right: 0, height: top + 62, backgroundColor: c.redDeep, pointerEvents: 'none'}, barBack]}><LinearGradient colors={rubyGrad} start={{x: 0, y: 0}} end={{x: .9, y: 1}} style={StyleSheet.absoluteFill}/></Animated.View>
    <View style={{position: 'absolute', top: top + 8, left: gutter, right: gutter, flexDirection: 'row', alignItems: 'center', gap: 10, pointerEvents: 'box-none'}}><RoundButton icon={ArrowLeft} label="Back" glass onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/><Animated.View style={[{flex: 1, pointerEvents: 'none'}, bar]}><T as="h3" color="#fff" numberOfLines={1}>{info.title}</T></Animated.View>
      <RoundButton icon={Share2} label={`Share ${info.title}`} glass onPress={() => void Share.share({message: `${info.title} at Udayan Cinema: ${siteUrl}/movies`}).catch(() => {})}/><RoundButton icon={Heart} label={on ? 'Remove from saved' : 'Save film'} glass active={on} onPress={() => void store()}/></View>
  </View>;
}
const s = StyleSheet.create({
  play: {flexDirection: 'row', alignItems: 'center', gap: 10, padding: 5, borderRadius: 30, backgroundColor: 'rgba(20,4,8,.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)'}, playDot: {width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center'},
  switch: {flexDirection: 'row', padding: 4, borderRadius: 26, backgroundColor: c.soft, borderWidth: 1, borderColor: c.edge}, tab: {flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
});
