import {Image} from 'expo-image';
import {X} from 'lucide-react-native';
import {useState} from 'react';
import {FlatList, Modal, View} from 'react-native';
import Animated, {FadeIn, FadeOut} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {asset, type Photo as PhotoType} from '@/lib/api';
import {useCovering} from '@/lib/cover';
import {pagesOf, useLeave} from '@/lib/motion';
import {useScreen} from '@/lib/screen';
import {c, gutter, radius} from '@/lib/theme';
import {Photo, Press, RoundButton, T} from './ui';

/** One photo at a time, full screen, to swipe through. */
function Lightbox({photos, first, onClose}: {photos: PhotoType[]; first: number; onClose: () => void}) {
  const {width, height} = useScreen(), {top, bottom} = useSafeAreaInsets(), [at, setAt] = useState(first), {shown, leave} = useLeave(onClose);
  useCovering();
  return <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={leave}>{shown && <Animated.View entering={FadeIn.duration(240)} exiting={FadeOut.duration(200)} accessibilityViewIsModal style={{flex: 1, backgroundColor: 'rgba(12,4,6,.97)'}}>
    <FlatList data={photos} horizontal {...pagesOf(width)} initialScrollIndex={first} getItemLayout={(_, i) => ({length: width, offset: width * i, index: i})} keyExtractor={item => item.id} showsHorizontalScrollIndicator={false} onMomentumScrollEnd={event => setAt(Math.round(event.nativeEvent.contentOffset.x / width))} renderItem={({item}) => <View style={{width, height, justifyContent: 'center'}}><Image source={{uri: asset(item.src)}} style={{width, height: height * .72}} contentFit="contain" accessibilityLabel={item.alt}/></View>}/>
    <View style={{position: 'absolute', top: top + 10, right: gutter}}><RoundButton icon={X} label="Close photo" dark onPress={leave}/></View><View style={{position: 'absolute', bottom: bottom + 24, left: gutter, right: gutter}}><T as="label" color="#fff" center>{photos[at]?.alt}</T><T as="small" color={c.onDarkSoft} center>{at + 1} of {photos.length}</T></View></Animated.View>}</Modal>;
}

/** Photos in a rhythm of one wide, two square; tapping one opens it full screen. */
export function PhotoWall({photos}: {photos: PhotoType[]}) {
  const {width} = useScreen(), [open, setOpen] = useState(-1), full = width - gutter * 2, half = (full - 10) / 2;
  return <><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: gutter}}>{photos.map((photo, i) => {const wide = i % 3 === 0; return <Press key={photo.id} onPress={() => setOpen(i)} accessibilityLabel={`${photo.alt}. Open photo`} style={{width: wide ? full : half}}><Photo src={photo.src} style={{width: '100%', height: wide ? full * .6 : half, borderRadius: radius.md}}/></Press>;})}</View>
    {open >= 0 && <Lightbox photos={photos} first={open} onClose={() => setOpen(-1)}/>}</>;
}
