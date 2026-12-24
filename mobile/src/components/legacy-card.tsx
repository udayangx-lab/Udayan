import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowRight} from 'lucide-react-native';
import {StyleSheet, Text, View} from 'react-native';
import Svg, {Defs, LinearGradient as Fill, Path, Stop, Text as SvgText} from 'react-native-svg';
import {DoodleField, scatter, Underline} from '@/art/doodles';
import {c, font, gutter, lift, radius} from '@/lib/theme';
import {Press, T} from './ui';

export const legacyText = {enabled: true, number: '৮০', heading: 'আপনার সিনেমার ঠিকানা', text: '৮০ বছরের ঐতিহ্য, আধুনিক সিনেমার অভিজ্ঞতা', english: 'A legacy of 80 years. A whole new world of cinema.'};
const Corner = ({at}: {at: object}) => <Svg width={26} height={26} viewBox="0 0 26 26" style={[{position: 'absolute'}, at]}><Path d="M2 25 V12 Q2 2 12 2 H25 M8 25 V15 Q8 8 15 8 H25" fill="none" stroke="#FFD34D" strokeWidth={1.6} strokeLinecap="round"/></Svg>;

/** Eighty years of Udayan, told like a printed premiere invitation: velvet, a gold frame and hand-drawn doodles. */
export function LegacyCard({number, heading, text, english}: typeof legacyText) {
  return <View style={[{marginHorizontal: gutter, borderRadius: radius.lg + 4}, lift(1.2)]}><Press onPress={() => router.push('/story')} scale={.985} accessibilityLabel={`${heading}. ${english} Read our story`} style={{borderRadius: radius.lg + 4, overflow: 'hidden'}}>
    <LinearGradient colors={['#C40F27', '#8F0A1C', '#4A040F']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={StyleSheet.absoluteFill}/><DoodleField items={scatter.card} color="#FFD34D" opacity={.2}/>
    <View style={s.frame}/><Corner at={{top: 10, left: 10}}/><Corner at={{top: 10, right: 10, transform: [{rotate: '90deg'}]}}/><Corner at={{bottom: 10, right: 10, transform: [{rotate: '180deg'}]}}/><Corner at={{bottom: 10, left: 10, transform: [{rotate: '270deg'}]}}/>
    <View style={{paddingHorizontal: 32, paddingTop: 30, paddingBottom: 32}}>
      {number ? <Svg width={190} height={104} style={{marginLeft: -4}}><Defs><Fill id="eighty" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF3C4"/><Stop offset="0.5" stopColor="#FFC81E"/><Stop offset="1" stopColor="#FF9A1A"/></Fill></Defs><SvgText x={0} y={86} fontFamily={font.bengali} fontSize={118} fill="url(#eighty)">{number}</SvgText></Svg> : null}
      <Text maxFontSizeMultiplier={1.25} style={{fontFamily: font.bengali, fontSize: 30, lineHeight: 44, color: '#fff'}}>{heading}</Text>
      {text ? <Text maxFontSizeMultiplier={1.25} style={{fontFamily: font.bengaliText, fontSize: 17.5, lineHeight: 28, color: '#FFE9B0', marginTop: 2}}>{text}</Text> : null}
      <View style={{marginVertical: 14}}><Underline color="#FFC81E" width={86}/></View>
      {english ? <T as="label" color="rgba(255,255,255,.94)" style={{fontSize: 15.5, lineHeight: 23}}>{english}</T> : null}
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18}}><T as="label" color={c.sun}>Our story</T><ArrowRight size={18} color={c.sun} strokeWidth={2.5}/></View>
    </View></Press></View>;
}
const s = StyleSheet.create({frame: {position: 'absolute', top: 16, left: 16, right: 16, bottom: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,211,77,.38)', pointerEvents: 'none'}});
