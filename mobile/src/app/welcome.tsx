import {router} from 'expo-router';
import {StyleSheet, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text} from 'react-native';
import {Photo, Button, Press, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {useScreen} from '@/lib/screen';
import {c, font, gutter} from '@/lib/theme';

export default function Welcome() {
  const {start, setPrefs, listings} = useApp(), {bottom, top} = useSafeAreaInsets(), {width, height} = useScreen(), {guests = true, signUp = true} = start?.settings.accounts || {};
  const films = [...new Map([...Object.values(listings?.venues || {}).flatMap(venue => venue.movies), ...(listings?.soon || [])].filter(film => film.poster).map(film => [film.id, film.poster])).values()].slice(0, 6);
  const enter = () => {setPrefs({introSeen: true, welcomed: true}); router.replace('/pick-cinema');}, w = width * .4;
  return <View style={{flex: 1, backgroundColor: c.night, overflow: 'hidden'}}>
    {/* This week's real posters, tilted like a wall outside the cinema. */}
    <View style={{position: 'absolute', top: top - 30, left: -width * .22, width: width * 1.5, height: height * .62, flexDirection: 'row', flexWrap: 'wrap', gap: 12, transform: [{rotate: '-9deg'}]}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {(films.length ? [...films, ...films, ...films].slice(0, 9) : []).map((poster, i) => <Animated.View key={i} entering={FadeInDown.delay(i * 70).duration(500)} style={{marginTop: i % 3 === 1 ? 26 : 0}}><Photo src={poster} style={{width: w, height: w * 1.42, borderRadius: 18}} tint="#3A2126"/></Animated.View>)}</View>
    <LinearGradient colors={['rgba(26,5,8,.2)', 'rgba(26,5,8,.72)', c.night]} locations={[0, .42, .64]} style={StyleSheet.absoluteFill}/>
    <View style={{flex: 1, justifyContent: 'flex-end', paddingHorizontal: gutter + 4, paddingBottom: bottom + 18, gap: 12}}>
      <Animated.View entering={FadeInDown.delay(420).duration(520)}><Text maxFontSizeMultiplier={1.2} style={{fontFamily: font.bengali, fontSize: 34, lineHeight: 44, color: c.sun}}>স্বাগতম</Text><T as="hero" color="#fff">Your seat is waiting.</T></Animated.View>
      <Animated.View entering={FadeInDown.delay(540).duration(520)}><T color={c.onDarkSoft} style={{marginBottom: 14}}>Create an account to keep your saved films and your cinema with you on any phone.</T></Animated.View><Animated.View entering={FadeInDown.delay(660).duration(520)} style={{gap: 12}}>
      {signUp && <Button label="Create account" onPress={() => router.push('/sign-up')}/>}<Button label="Sign in" kind="glass" onPress={() => router.push('/sign-in')}/>
      {guests && <Press onPress={enter} style={{minHeight: 48, alignItems: 'center', justifyContent: 'center'}}><T as="label" color="#fff">Look around first</T></Press>}</Animated.View>
    </View></View>;
}
