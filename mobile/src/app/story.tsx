import {router} from 'expo-router';
import {ScrollView, View} from 'react-native';
import {HeroPage, Paragraphs} from '@/components/hero-page';
import {Button, Photo, SunText, T} from '@/components/ui';
import {restart} from '@/lib/links';
import {useApp} from '@/lib/app-state';
import {c, gutter, radius} from '@/lib/theme';

export default function Story() {
  const {start} = useApp(); if (!start) return null; const {about, experience} = start;
  return <HeroPage image={about.image} title={about.heading}><Paragraphs text={about.text}/>
    <View style={{paddingHorizontal: gutter, gap: 26}}>{about.timeline.map(item => <View key={item.id}><SunText size={58}>{item.year}</SunText><T as="h2" style={{marginTop: 6}}>{item.title}</T><T color={c.muted}>{item.text}</T></View>)}</View>
    <View style={{gap: 16}}><T as="h1" style={{paddingHorizontal: gutter}}>{start.copy.experience?.heading}</T><Photo src={experience.image} alt="Inside an Udayan auditorium" style={{height: 230, marginHorizontal: gutter, borderRadius: radius.lg}}/><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 12}}>{experience.features.map(item => <View key={item.id} style={{width: 236, padding: 20, borderRadius: radius.lg, backgroundColor: c.soft, gap: 6}}><T as="h3">{item.title}</T><T as="small" color={c.muted}>{item.text}</T></View>)}</ScrollView></View>
    <View style={{paddingHorizontal: gutter}}><Button label="See what’s showing" onPress={() => {restart('/movies');}}/></View></HeroPage>;
}
