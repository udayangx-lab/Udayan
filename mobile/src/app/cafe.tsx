import {router} from 'expo-router';
import {Phone} from 'lucide-react-native';
import {View} from 'react-native';
import {PhotoWall} from '@/components/gallery';
import {HeroPage, Paragraphs} from '@/components/hero-page';
import {Button, Row, Rows, SectionHead} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {call} from '@/lib/links';
import {gutter} from '@/lib/theme';

export default function Cafe() {
  const {start} = useApp(); if (!start) return null;
  return <HeroPage image={start.cafe.image} title={start.cafe.heading} name="DPD Lounge & Café"><Paragraphs text={start.cafe.text}/><View style={{paddingHorizontal: gutter}}><Button label="Plan a visit" onPress={() => router.push('/form/cafe')}/></View><PhotoWall photos={start.cafe.photos}/>
    <View style={{marginBottom: -18}}><SectionHead title="Find DPD"/></View><View style={{paddingHorizontal: gutter}}><Rows>{start.cinemas.map(cinema => <Row key={cinema.id} icon={Phone} title={`DPD at ${cinema.name}`} text={`+91 ${cinema.phone}`} onPress={() => call(cinema.phone)}/>)}</Rows></View></HeroPage>;
}
