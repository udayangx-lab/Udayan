import {router} from 'expo-router';
import {View} from 'react-native';
import {HeroPage, Paragraphs} from '@/components/hero-page';
import {Band} from '@/components/stage';
import {Button, SectionHead, SinceYear, SunText, T} from '@/components/ui';
import {Usp} from '@/components/usp';
import {restart} from '@/lib/links';
import {useApp} from '@/lib/app-state';
import {c, gutter} from '@/lib/theme';

export default function Story() {
  const {start} = useApp(); if (!start) return null; const {about, experience} = start;
  return <HeroPage image={about.image} title={about.heading} name="Our story"><Paragraphs text={about.text}/>
    <Band tone="soft"><SectionHead title="Through the years"/><View style={{paddingHorizontal: gutter}}>{about.timeline.map((item, i) => <View key={item.id} style={{flexDirection: 'row', gap: 18}}><View style={{width: 18, alignItems: 'center'}}><View style={{width: 18, height: 18, borderRadius: 9, borderWidth: 4, borderColor: c.red, backgroundColor: c.sun, marginTop: 20}}/>{i < about.timeline.length - 1 && <View style={{flex: 1, width: 3, marginBottom: -20, backgroundColor: c.amber}}/>}</View><View style={{flex: 1, paddingBottom: 26}}>{item.year === '1946' ? <SinceYear year={item.year} size={42} line/> : <SunText size={52}>{item.year}</SunText>}<T as="h3" style={{marginTop: 4}}>{item.title}</T><T color={c.text}>{item.text}</T></View></View>)}</View></Band>
    <Usp experience={experience}/>
    <View style={{paddingHorizontal: gutter}}><Button label="See what’s showing" onPress={() => {restart('/movies');}}/></View></HeroPage>;
}
