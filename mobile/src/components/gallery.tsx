import {Image} from 'expo-image';
import {X} from 'lucide-react-native';
import {useState} from 'react';
import {FlatList, Modal, useWindowDimensions, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {asset, type Photo as PhotoType} from '@/lib/api';
import {c, gutter, radius} from '@/lib/theme';
import {Photo, Press, RoundButton, T} from './ui';

/** Photos in a rhythm of one wide, two square; tapping one opens it full screen, to swipe through. */
export function PhotoWall({photos}: {photos: PhotoType[]}) {
  const {width, height} = useWindowDimensions(), {top, bottom} = useSafeAreaInsets(), [open, setOpen] = useState(-1), [at, setAt] = useState(0), full = width - gutter * 2, half = (full - 10) / 2;
  return <><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: gutter}}>{photos.map((photo, i) => {const wide = i % 3 === 0; return <Press key={photo.id} onPress={() => {setAt(i); setOpen(i);}} accessibilityLabel={`${photo.alt}. Open photo`} style={{width: wide ? full : half}}><Photo src={photo.src} style={{width: '100%', height: wide ? full * .6 : half, borderRadius: radius.md}}/></Press>;})}</View>
    <Modal visible={open >= 0} transparent statusBarTranslucent animationType="fade" onRequestClose={() => setOpen(-1)}><View style={{flex: 1, backgroundColor: 'rgba(12,4,6,.97)'}}>
      {open >= 0 && <FlatList data={photos} horizontal pagingEnabled initialScrollIndex={open} getItemLayout={(_, i) => ({length: width, offset: width * i, index: i})} keyExtractor={item => item.id} showsHorizontalScrollIndicator={false} onMomentumScrollEnd={event => setAt(Math.round(event.nativeEvent.contentOffset.x / width))} renderItem={({item}) => <View style={{width, height, justifyContent: 'center'}}><Image source={{uri: asset(item.src)}} style={{width, height: height * .72}} contentFit="contain" accessibilityLabel={item.alt}/></View>}/>}
      <View style={{position: 'absolute', top: top + 10, right: gutter}}><RoundButton icon={X} label="Close photo" dark onPress={() => setOpen(-1)}/></View><View style={{position: 'absolute', bottom: bottom + 24, left: gutter, right: gutter}}><T as="label" color="#fff" center>{photos[at]?.alt}</T><T as="small" color={c.onDarkSoft} center>{at + 1} of {photos.length}</T></View></View></Modal></>;
}
