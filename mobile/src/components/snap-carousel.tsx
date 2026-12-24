import {useCallback, useEffect, useRef, type ReactNode} from 'react';
import {Platform, type ScrollViewInstance, type ViewStyle} from 'react-native';
import Animated, {runOnJS, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, type SharedValue} from 'react-native-reanimated';
import {useGlide} from '@/lib/motion';

const web = Platform.OS === 'web';
/**
 * A row that always comes to rest with one item in the middle. The phone does the snapping; a short check after every
 * drag moves it the rest of the way if it ever stops in between. `page` follows the finger, so titles change in step.
 */
export function SnapCarousel<Item>({items, step, width, x, onPage, keyOf, render}: {items: Item[]; step: number; width: number; x: SharedValue<number>; onPage: (page: number) => void; keyOf: (item: Item) => string; render: (item: Item, index: number) => ReactNode}) {
  const row = useAnimatedRef<ScrollViewInstance>(), {go, stop} = useGlide(row, true), rest = useRef<ReturnType<typeof setTimeout> | null>(null), held = useRef(false), last = items.length - 1;
  const onScroll = useAnimatedScrollHandler(event => {x.value = event.contentOffset.x;});
  const settle = useCallback(() => {
    if (rest.current) clearTimeout(rest.current);
    const seen = x.value;
    rest.current = setTimeout(() => {
      if (held.current) return;
      if (Math.abs(x.value - seen) > 1) {settle(); return;} // still gliding
      const target = Math.max(0, Math.min(last, Math.round(x.value / step))) * step;
      if (Math.abs(target - x.value) > 1) go(x.value, target);
    }, 140);
  }, [go, last, step, x]);
  useAnimatedReaction(() => Math.max(0, Math.min(last, Math.round(x.value / step))), (page, before) => {if (page !== before) runOnJS(onPage)(page);}, [last, step]);
  useEffect(() => () => {if (rest.current) clearTimeout(rest.current);}, []);
  return <Animated.ScrollView ref={row as never} horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} snapToAlignment="start" decelerationRate="fast" disableIntervalMomentum onScroll={onScroll} scrollEventThrottle={16}
    onScrollBeginDrag={() => {held.current = true; stop();}} onScrollEndDrag={() => {held.current = false; settle();}} onMomentumScrollEnd={settle} onTouchEnd={() => {held.current = false; settle();}}
    style={web ? {scrollSnapType: 'x mandatory'} as unknown as ViewStyle : undefined} contentContainerStyle={{paddingHorizontal: (width - step) / 2}}>
    {items.map((item, index) => <Animated.View key={keyOf(item)} style={[{width: step, alignItems: 'center'}, web && {scrollSnapAlign: 'center', scrollSnapStop: 'always'} as unknown as ViewStyle]}>{render(item, index)}</Animated.View>)}</Animated.ScrollView>;
}
