import {LinearGradient} from 'expo-linear-gradient';
import {router, useLocalSearchParams} from 'expo-router';
import {Car, Check, MapPin, Navigation, Phone} from 'lucide-react-native';
import {ScrollView, StyleSheet, View} from 'react-native';
import Animated from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NextUp} from '@/components/films';
import {PhotoBar, usePhotoScroll} from '@/components/hero-page';
import {StageEdge} from '@/components/stage';
import {UspStrip} from '@/components/usp';
import {Button, cheer, Empty, Photo, Row, Rows, SectionHead, T} from '@/components/ui';
import {filmsAt, useApp} from '@/lib/app-state';
import {since} from '@/lib/since';
import {call, directions, restart} from '@/lib/links';
import {c, gutter, radius} from '@/lib/theme';

export default function CinemaScreen() {
  const {y, onScroll} = usePhotoScroll(), {id} = useLocalSearchParams<{id: string}>(), {start, listings, prefs, chooseCinema, track} = useApp(), {top, bottom} = useSafeAreaInsets(), cinema = start?.cinemas.find(item => item.id === id), films = filmsAt(listings, id);
  if (!cinema) return <View style={{flex: 1, paddingTop: top + 80}}><Empty title="Cinema not found" text="Please choose one from the list." action="Our cinemas" onPress={() => router.replace('/cinemas')}/></View>;
  const mine = prefs.cinema === id, photos = [...(start?.gallery || []), ...(start?.cafe.photos || [])].filter(photo => new RegExp(cinema.name, 'i').test(photo.src + photo.alt)).filter((photo, i, all) => all.findIndex(item => item.src === photo.src) === i).slice(0, 12);
  return <View style={{flex: 1, backgroundColor: '#fff'}}><Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: bottom + 36}}>
    <View style={{height: 390}}><Photo src={cinema.image} alt={`Udayan ${cinema.name}`} style={StyleSheet.absoluteFill}/><LinearGradient colors={['rgba(18,4,7,.5)', 'rgba(18,4,7,0)', 'rgba(18,4,7,.88)']} locations={[0, .4, .9]} style={StyleSheet.absoluteFill}/><View style={{position: 'absolute', left: gutter, right: gutter, bottom: 46}}><T as="hero" color="#fff">Udayan {cinema.name}</T><T color="rgba(255,255,255,.88)">{cinema.tagline} · {since(cinema.since)}</T></View><View style={{position: 'absolute', bottom: 0, left: 0, right: 0}}><StageEdge/></View></View>
    <View style={{gap: 28}}><View style={{paddingHorizontal: gutter, gap: 10}}><View style={{flexDirection: 'row', gap: 10}}><Button label="Directions" icon={Navigation} style={{flex: 1, paddingHorizontal: 12}} onPress={() => {track('directions', cinema.name); directions(cinema);}}/><Button label="Call" icon={Phone} kind="ghost" style={{flex: 1, paddingHorizontal: 12}} onPress={() => {track('call', cinema.name); call(cinema.phone);}}/></View>
        <Rows><Row icon={MapPin} title={cinema.address}/><Row icon={Car} title={cinema.parking}/><Row icon={Phone} title={`+91 ${cinema.phone}`}/></Rows>
        {mine ? <Rows><Row icon={Check} title="This is your cinema"/></Rows> : <Button label="Make this my cinema" kind="dark" onPress={() => {chooseCinema(cinema.id); cheer();}}/>}</View>
      {start && <UspStrip features={start.experience.features}/>}
      {films.length > 0 && <View><SectionHead title="Next shows" action="All" onPress={() => {chooseCinema(cinema.id); restart('/movies');}}/><NextUp films={films} cinema={cinema}/></View>}
      {photos.length > 0 && <View><SectionHead title="Take a look inside" action="Gallery" onPress={() => router.push('/gallery')}/><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 12}}>{photos.map(photo => <Photo key={photo.id} src={photo.src} alt={photo.alt} style={{width: 250, height: 178, borderRadius: radius.md}}/>)}</ScrollView></View>}
      <T as="small" color={c.muted} center style={{paddingHorizontal: gutter}}>Seats and tickets are handled by District.</T></View></Animated.ScrollView>
    <PhotoBar y={y} height={390} title={`Udayan ${cinema.name}`}/></View>;
}
