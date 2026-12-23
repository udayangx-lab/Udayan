import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ArrowLeft} from 'lucide-react-native';
import type {ReactNode} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {gutter} from '@/lib/theme';
import {StageEdge} from './stage';
import {Photo, RoundButton, T} from './ui';

/** A story page: a tall photo with its title, then the white floor. */
export function HeroPage({image, title, children}: {image: string; title: string; children: ReactNode}) {
  const {top, bottom} = useSafeAreaInsets();
  return <View style={{flex: 1, backgroundColor: '#fff'}}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: bottom + 40}}><View style={{minHeight: 420, justifyContent: 'flex-end'}}><Photo src={image} style={StyleSheet.absoluteFill} tint="#3A2126"/><LinearGradient colors={['rgba(18,4,7,.5)', 'rgba(18,4,7,0)', 'rgba(18,4,7,.9)']} locations={[0, .36, .92]} style={StyleSheet.absoluteFill}/><T as="hero" color="#fff" style={{paddingHorizontal: gutter, paddingTop: top + 90, paddingBottom: 16}}>{title.replace(/\*/g, '').replace(/\n/g, ' ')}</T><StageEdge/></View><View style={{gap: 34, paddingTop: 6}}>{children}</View></ScrollView>
    <View style={{position: 'absolute', top: top + 8, left: gutter}}><RoundButton icon={ArrowLeft} label="Back" glass onPress={() => router.canGoBack() ? router.back() : router.replace('/')}/></View></View>;
}
export const Paragraphs = ({text}: {text: string}) => <View style={{gap: 14, paddingHorizontal: gutter}}>{text.split(/\n{2,}/).map((part, i) => <T key={i}>{part}</T>)}</View>;
