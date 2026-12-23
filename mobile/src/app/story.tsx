import {router} from 'expo-router';
import {ScrollView, View} from 'react-native';
import {HeroPage, Paragraphs} from '@/components/hero-page';
import {Band} from '@/components/stage';
import {Button, Photo, SectionHead, SunText, T} from '@/components/ui';
import {restart} from '@/lib/links';
import {useApp} from '@/lib/app-state';
import {c, gutter, radius} from '@/lib/theme';

export default function Story() {
  const {start} = useApp(); if (!start) return null; const {about, experience} = start;
  return <HeroPage image={about.image} title={about.heading}><Paragraphs text={about.text}/>
    <Band tone="cream"><SectionHead title="Through the years"/><View style={{paddingHorizontal: gutter}}>{about.timeline.map((item, i) => <View key={item.id} style={{flexDirection: 'row', gap: 18}}><View style={{width: 18, alignItems: 'center'}}><View style={{width: 18, height: 18, borderRadius: 9, borderWidth: 4, borderColor: c.red, backgroundColor: c.sun, marginTop: 20}}/>{i < about.timeline.length - 1 && <View style={{flex: 1, width: 3, marginBottom: -20, backgroundColor: c.amber}}/>}</View><View style={{flex: 1, paddingBottom: 26}}><SunText size={52}>{item.year}</SunText><T as="h3" style={{marginTop: 4}}>{item.title}</T><T color={c.text}>{item.text}</T></View></View>)}</View></Band>
    <View style={{gap: 16}}><SectionHead title={start.copy.experience?.heading || 'The experience'}/><Photo src={experience.image} alt="Inside an Udayan auditorium" style={{height: 230, marginHorizontal: gutter, borderRadius: radius.lg}}/><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 12}}>{experience.features.map(item => <View key={item.id} style={{width: 236, padding: 20, borderRadius: radius.lg, backgroundColor: c.soft, borderWidth: 1, borderColor: c.edge, gap: 6}}><T as="h3">{item.title}</T><T as="small" color={c.muted}>{item.text}</T></View>)}</ScrollView></View>
    <View style={{paddingHorizontal: gutter}}><Button label="See what’s showing" onPress={() => {restart('/movies');}}/></View></HeroPage>;
}
