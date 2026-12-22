import {router} from 'expo-router';
import {ArrowRight} from 'lucide-react-native';
import {useRef, useState} from 'react';
import {useWindowDimensions, View, type ScrollViewInstance} from 'react-native';
import Animated, {Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {IntroArt} from '@/art/scenes';
import {Button, Press, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {c, gutter} from '@/lib/theme';

function Copy({index, x, width, title, text}: {index: number; x: SharedValue<number>; width: number; title: string; text: string}) {
  // Words travel a little faster than the picture, so each page settles in two beats.
  const style = useAnimatedStyle(() => {const at = x.value / width - index; return {opacity: interpolate(Math.abs(at), [0, .55], [1, 0], Extrapolation.CLAMP), transform: [{translateX: -at * 70}]};});
  return <Animated.View style={[{paddingHorizontal: gutter + 6, gap: 12, minHeight: 176}, style]}><T as="hero" color="#fff">{title}</T><T color={c.onDarkSoft} style={{fontSize: 16.5, lineHeight: 25}}>{text}</T></Animated.View>;
}
/** Progress as a strip of film: the frame being shown is wide and lit. */
function Frame({index, x, width}: {index: number; x: SharedValue<number>; width: number}) {
  const style = useAnimatedStyle(() => {const near = interpolate(Math.abs(x.value / width - index), [0, 1], [1, 0], Extrapolation.CLAMP); return {width: 12 + 26 * near, opacity: .32 + .68 * near};});
  return <Animated.View style={[{height: 12, borderRadius: 4, backgroundColor: c.sun}, style]}/>;
}
export default function Intro() {
  const {start, setPrefs} = useApp(), {width, height} = useWindowDimensions(), {top, bottom} = useSafeAreaInsets(), slides = start?.settings.intro.slides || [];
  const x = useSharedValue(0), [page, setPage] = useState(0), pages = useRef<ScrollViewInstance>(null), last = page >= slides.length - 1;
  const onScroll = useAnimatedScrollHandler(event => {x.value = event.contentOffset.x;});
  const finish = () => {setPrefs({introSeen: true}); router.replace('/welcome');};
  const artWidth = Math.min(width - gutter * 2, 420), artHeight = Math.min(artWidth * 1.08, height * (height < 720 ? .37 : .47)), gap = height < 720 ? 20 : 34;
  return <View style={{flex: 1, backgroundColor: c.night, paddingTop: top + 10, paddingBottom: bottom + 18}}>
    <View style={{height: 44, paddingHorizontal: gutter, alignItems: 'flex-end', justifyContent: 'center'}}>{!last && <Press onPress={finish} hitSlop={12} style={{padding: 8}}><T as="label" color={c.onDarkSoft}>Skip</T></Press>}</View>
    <Animated.ScrollView ref={pages as never} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll} onMomentumScrollEnd={event => setPage(Math.round(event.nativeEvent.contentOffset.x / width))} contentContainerStyle={{alignItems: 'center'}}>
      {slides.map((slide, i) => <View key={i} style={{width, gap}} accessibilityLabel={`${slide.title} ${slide.text}`}><View style={{alignItems: 'center'}}><IntroArt scene={slide.scene} width={artWidth} height={artHeight} active={page === i}/></View><Copy index={i} x={x} width={width} title={slide.title} text={slide.text}/></View>)}
    </Animated.ScrollView>
    <View style={{paddingHorizontal: gutter, gap: 22, marginTop: 10}}><View style={{flexDirection: 'row', gap: 6, paddingLeft: 6}} accessible accessibilityLabel={`Page ${page + 1} of ${slides.length}`}>{slides.map((_, i) => <Frame key={i} index={i} x={x} width={width}/>)}</View>
      <Button label={last ? 'Let’s go' : 'Next'} icon={ArrowRight} trailing onPress={() => {if (last) finish(); else {pages.current?.scrollTo({x: (page + 1) * width, animated: true}); setPage(page + 1);}}}/></View>
  </View>;
}
