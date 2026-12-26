import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowRight} from 'lucide-react-native';
import {StyleSheet, View} from 'react-native';
import Animated from 'react-native-reanimated';
import type {Start} from '@/lib/api';
import {c, gutter} from '@/lib/theme';
import {Bunch} from '@/art/balloons';
import {gilt} from './gala';
import {StageEdge} from './stage';
import {Photo, Press, T} from './ui';

// The cinema's own photographs, the same as on the website; the same building then and now.
const photos: Record<string, {src: string; alt: string}> = {
  1946: {src: '/images/venues/udayan-sheoraphuli-1946.webp', alt: 'The original Udayan building in Sheoraphuli, cream walls under a red roof'},
  2016: {src: '/images/venues/udayan-sheoraphuli-audi-1.webp', alt: 'Audi 1 in Sheoraphuli'},
  2025: {src: '/images/venues/udayan-tarakeswar-silvision-mall.webp', alt: 'Udayan at Silvision Mall, Tarakeswar'},
  2026: {src: '/images/venues/udayan-sheoraphuli-2026.webp', alt: 'Udayan Cinema in Sheoraphuli today, lit up at night'},
};
const frame = 262, holes = Array.from({length: 11});
const Holes = () => <View style={{flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 3}}>{holes.map((_, i) => <View key={i} style={{width: 11, height: 8, borderRadius: 2.5, backgroundColor: 'rgba(255,233,176,.82)'}}/>)}</View>;

/** Eighty years on one strip of film: the milestones from Our story, and today. It hangs straight under Home's stage, in the same velvet. */
export function EightyStory({timeline}: {timeline: Start['about']['timeline']}) {
  const frames = [...timeline.filter(item => item.year !== '2026').slice(0, 5), {id: 'today', year: '2026', title: 'Eighty years young.', text: 'And every seat you ever filled is part of the story.'}];
  return <View><LinearGradient colors={['#2A0509', '#6E0A1A', '#3A0610']} start={{x: 0, y: 0}} end={{x: 0, y: 1}} style={StyleSheet.absoluteFill}/>
    <Bunch height={132} style={{right: 6, top: -6}}/>
    <View style={{paddingTop: 22, paddingBottom: 18, gap: 20}}>
      <View style={{paddingHorizontal: gutter, gap: 4}}><T as="small" color="#F3CC72">Entertaining since 1946</T><T as="h1" color="#fff">{gilt('Eighty years,\n*frame by frame.*')}</T></View>
      <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={frame} decelerationRate="fast" contentContainerStyle={{paddingHorizontal: gutter}}>{frames.map(({id, year, title, text}, i) => {const photo = photos[year]; return <View key={id} style={{width: frame}}>
        <View style={{backgroundColor: '#120206', paddingVertical: 9, gap: 9, borderTopLeftRadius: i ? 0 : 12, borderBottomLeftRadius: i ? 0 : 12, borderTopRightRadius: i === frames.length - 1 ? 12 : 0, borderBottomRightRadius: i === frames.length - 1 ? 12 : 0}}><Holes/>
          <View style={{height: 158, marginHorizontal: 5, borderRadius: 8, overflow: 'hidden', backgroundColor: '#3A0610', justifyContent: 'flex-end'}}>{photo ? <Photo src={photo.src} alt={photo.alt} tint="#3A0610" style={StyleSheet.absoluteFill}/> : null}<LinearGradient colors={['rgba(18,2,6,0)', 'rgba(18,2,6,.82)']} locations={[.35, 1]} style={StyleSheet.absoluteFill}/>{year === '1946' ? <T as="small" color="#FFD979" maxFontSizeMultiplier={1.1} style={{paddingHorizontal: 15}}>Entertaining since</T> : null}<T as="hero" color="#FFD979" maxFontSizeMultiplier={1.1} style={{paddingHorizontal: 14, paddingBottom: 4}}>{year}</T></View><Holes/></View>
        <View style={{paddingTop: 14, paddingRight: 22, paddingLeft: 4, gap: 4}}><T as="h3" color="#fff">{title}</T><T color="rgba(255,240,214,.86)" style={{fontSize: 14.5, lineHeight: 22}}>{text}</T></View></View>;})}</Animated.ScrollView>
      <Press onPress={() => router.push('/story')} hitSlop={8} style={{flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginLeft: gutter, minHeight: 44}}><T as="label" color={c.sun}>Our story</T><ArrowRight size={18} color={c.sun} strokeWidth={2.5}/></Press>
    </View><StageEdge height={28}/></View>;
}
