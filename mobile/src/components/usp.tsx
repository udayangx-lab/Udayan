import {router} from 'expo-router';
import {Armchair, ArrowRight, Clapperboard, Coffee, Projector, Volume2} from 'lucide-react-native';
import {Text, View} from 'react-native';
import type {Feature, Start} from '@/lib/api';
import {c, gutter, radius} from '@/lib/theme';
import {type Icon, Photo, Press, SunText, T} from './ui';

const icons: Record<string, Icon> = {projector: Projector, sound: Volume2, seat: Armchair, coffee: Coffee};
const sentence = (text: string) => text.toLowerCase().trim().replace(/\s+/g, ' ').replace(/^./, letter => letter.toUpperCase()).replace(/\bdpd\b/g, 'DPD');
/** "DOLBY 7.1 SURROUND" → the figure to show large, and the words that go with it. */
function parts(feature: Feature) {
  const figure = feature.label.match(/\d+(?:\.\d+)?K?/i)?.[0]?.toUpperCase() || '';
  return {figure, words: sentence(feature.label.replace(new RegExp(figure || '^$', 'i'), ''))};
}
/** Text from the admin, where *stars* mark the words in the sunrise colour. */
export const Starred = ({text}: {text: string}) => <T as="hero">{text.split(/(\*[^*]+\*)/).map((part, i) => part.startsWith('*') ? <Text key={i} style={{color: c.flame}}>{part.replace(/\*/g, '')}</Text> : part)}</T>;

/** What makes Udayan's screens worth the trip: laser projection, Dolby sound, seats and the café. The words are the website's. */
export function Usp({experience, link}: {experience: Start['experience']; link?: boolean}) {
  return <View style={{paddingHorizontal: gutter, gap: 22}}><Starred text={experience.heading}/>
    <Photo src={experience.image} alt="Inside an Udayan auditorium" style={{height: 218, borderRadius: radius.lg}}/>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderColor: c.line}}>{experience.features.slice(0, 4).map((feature, i) => {const {figure, words} = parts(feature), IconView = icons[feature.icon] || Clapperboard; return <View key={feature.id} style={{width: '50%', paddingVertical: 20, paddingRight: i % 2 ? 0 : 16, paddingLeft: i % 2 ? 18 : 0, borderBottomWidth: 1, borderColor: c.line, borderLeftWidth: i % 2 ? 1 : 0}}>
      <View style={{height: 46, justifyContent: 'center'}}>{figure ? <SunText size={46}>{figure}</SunText> : <IconView size={36} color={c.red} strokeWidth={1.7}/>}</View>
      <T as="h3" style={{marginTop: 10}}>{words}</T><T as="small" color={c.muted} style={{marginTop: 4, lineHeight: 19}}>{feature.text}</T></View>;})}</View>
    {link && <Press onPress={() => router.push('/story')} hitSlop={10} style={{flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 32}}><T as="label" color={c.red}>The Udayan experience</T><ArrowRight size={16} color={c.red} strokeWidth={2.4}/></Press>}</View>;
}
/** The same four, in one line: for a film's page and a cinema's page. */
export function UspStrip({features}: {features: Feature[]}) {
  return <View style={{flexDirection: 'row', marginHorizontal: gutter, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line}}>{features.slice(0, 4).map((feature, i) => {const {figure, words} = parts(feature), IconView = icons[feature.icon] || Clapperboard, first = words.split(' ')[0];
    const name = feature.icon === 'coffee' ? 'DPD Café' : figure ? feature.label.toUpperCase().startsWith(figure) ? `${figure} ${first.toLowerCase()}` : `${first} ${figure}` : words;
    return <View key={feature.id} style={{flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 4, borderLeftWidth: i ? 1 : 0, borderColor: c.line}}><IconView size={23} color={c.red} strokeWidth={1.8}/><T as="small" center style={{fontSize: 12.5, lineHeight: 16}}>{name}</T></View>;})}</View>;
}
