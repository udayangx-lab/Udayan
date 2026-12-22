import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {PhotoWall} from '@/components/gallery';
import {Header, T} from '@/components/ui';
import {useApp} from '@/lib/app-state';
import {gutter} from '@/lib/theme';

export default function Gallery() {
  const {start} = useApp(), {bottom} = useSafeAreaInsets();
  return <View style={{flex: 1, backgroundColor: '#fff'}}><Header title="Gallery"/><ScrollView contentContainerStyle={{paddingBottom: bottom + 30, gap: 18}}><T as="hero" style={{paddingHorizontal: gutter, paddingTop: 8}}>{start?.copy.gallery?.heading}</T><PhotoWall photos={start?.gallery || []}/></ScrollView></View>;
}
