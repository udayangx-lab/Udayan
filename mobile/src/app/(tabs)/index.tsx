import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ChevronDown, Megaphone, MessageCircleMore, Ticket, WifiOff} from 'lucide-react-native';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {RefreshControl, StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Pelmet} from '@/art/curtains';
import {StageBackdrop} from '@/art/stage-light';
import {ArchPoster, filmLine, NextUp, openFilm, SoonCard, TimeTicket} from '@/components/films';
import {useBooking} from '@/components/booking';
import {StageEdge} from '@/components/stage';
import {Button, card, Empty, Photo, Press, RoundButton, SectionHead, Skeleton, SunText, T} from '@/components/ui';
import {api, asset, type Film, type PostCard} from '@/lib/api';
import {filmsAt, useApp} from '@/lib/app-state';
import {dayName, longDate} from '@/lib/dates';
import {follow} from '@/lib/links';
import {load, save} from '@/lib/storage';
import {c, gutter, radius, tabBarSpace} from '@/lib/theme';

/** One poster on the stage. The middle one stands forward; its neighbours lean back. */
function Poster({film, index, x, step, width}: {film: Film; index: number; x: SharedValue<number>; step: number; width: number}) {
  const style = useAnimatedStyle(() => {const at = x.value / step - index; return {transform: [{scale: interpolate(Math.abs(at), [0, 1], [1, .84], Extrapolation.CLAMP)}, {translateY: interpolate(Math.abs(at), [0, 1], [0, 16], Extrapolation.CLAMP)}, {rotate: `${interpolate(at, [-1, 0, 1], [4, 0, -4], Extrapolation.CLAMP)}deg`}], opacity: interpolate(Math.abs(at), [0, 1], [1, .62], Extrapolation.CLAMP)};});
  return <Animated.View style={[{width: step, alignItems: 'center'}, style]}><Press onPress={() => openFilm(film.id)} scale={.98} accessibilityLabel={`${film.title}, details`}><View style={{borderRadius: 24, overflow: 'hidden'}}><Photo src={film.poster} style={{width, height: width * 1.46, borderTopLeftRadius: width * .26, borderTopRightRadius: width * .26, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, borderWidth: 1.5, borderColor: 'rgba(255,200,30,.55)'}} tint="#3A2126"/></View></Press></Animated.View>;
}

export default function Home() {
  const app = useApp(), {start, listings, cinema, offline, user, chooseCinema} = app, {width} = useWindowDimensions(), {top} = useSafeAreaInsets(), book = useBooking();
  const [posts, setPosts] = useState<PostCard[]>([]), [pulling, setPulling] = useState(false), [page, setPage] = useState(0), [stage, setStage] = useState(0), x = useSharedValue(0), y = useSharedValue(0);
  const films = useMemo(() => filmsAt(listings, cinema?.id), [cinema?.id, listings]), soon = listings?.soon || [];
  const getPosts = useCallback(async () => {try {const result = await api<{posts: PostCard[]}>('/posts'); setPosts(result.posts); void save('posts', result.posts);} catch {const kept = await load<PostCard[]>('posts'); if (kept) setPosts(kept);}}, []);
  useEffect(() => {void getPosts();}, [getPosts]);
  useEffect(() => {setPage(0); x.value = 0;}, [cinema?.id, x]);
  const pull = async () => {setPulling(true); await Promise.all([app.refresh(), getPosts()]); setPulling(false);};
  const step = Math.min(width * .66, 290), poster = step * .9, side = (width - step) / 2, film = films[Math.min(page, films.length - 1)];
  const slide = useAnimatedScrollHandler(event => {x.value = event.contentOffset.x;}), scroll = useAnimatedScrollHandler(event => {y.value = event.contentOffset.y;});
  const drape = useAnimatedStyle(() => ({transform: [{translateY: interpolate(y.value, [-120, 0, 200], [34, 0, -70], Extrapolation.CLAMP)}, {scaleY: interpolate(y.value, [-120, 0], [1.35, 1], Extrapolation.CLAMP)}]}));
  if (!start || !cinema) return null;
  const {home} = start.settings, day = film?.shows[0]?.date, shows = film?.shows.filter(show => show.date === day).slice(0, 3) || [], other = start.cinemas.find(item => item.id !== cinema.id);
  return <View style={{flex: 1, backgroundColor: '#fff'}}><View style={{position: 'absolute', top: 0, left: 0, right: 0, height: 420, backgroundColor: '#4A0812'}}/>
    <Animated.ScrollView onScroll={scroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: tabBarSpace, backgroundColor: '#fff'}} refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void pull()} tintColor={c.sun} colors={[c.red]} progressViewOffset={top + 60}/>}>
      <View onLayout={event => setStage(event.nativeEvent.layout.height)}>{stage > 0 && <StageBackdrop width={width} height={stage} focus={top + 104 + poster * .73}/>}
        <Animated.View style={[{position: 'absolute', top: 0, left: 0, right: 0, height: top + 96, transformOrigin: 'top'}, drape]}><Pelmet/></Animated.View>
        <View style={{paddingTop: top + 12, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <Image source={require('../../../assets/logo.png')} style={{width: 58, height: 49}} contentFit="contain" accessibilityLabel="Udayan Cinema"/>
          <View style={{flex: 1, alignItems: 'flex-start'}}><Press onPress={() => router.push('/cinemas')} accessibilityLabel={`Your cinema is Udayan ${cinema.name}. Change cinema`} style={s.cinema}><T as="label" color="#fff" numberOfLines={1}>{cinema.name}</T><ChevronDown size={17} color="#fff" strokeWidth={2.5}/></Press></View>
          <RoundButton icon={MessageCircleMore} label="Ask Udayan" dark onPress={() => router.push('/chat')}/>
          <Press onPress={() => router.push('/you')} accessibilityLabel="Your profile" scale={.9} style={s.avatar}>{user?.avatar ? <Image source={{uri: asset(user.avatar)}} style={{width: 44, height: 44}} contentFit="cover"/> : <T as="h3" color={c.ink}>{user?.name[0]?.toUpperCase() || 'U'}</T>}</Press></View>
        <View style={{paddingTop: 48, minHeight: 200}}>
          {films.length ? <>
            <Animated.ScrollView key={cinema.id} horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" disableIntervalMomentum onScroll={slide} scrollEventThrottle={16} contentContainerStyle={{paddingHorizontal: side}}
              onMomentumScrollEnd={event => setPage(Math.round(event.nativeEvent.contentOffset.x / step))}>{films.map((item, index) => <Poster key={item.id} film={item} index={index} x={x} step={step} width={poster}/>)}</Animated.ScrollView>
            <View style={{paddingHorizontal: gutter, alignItems: 'center', gap: 5, marginTop: 24}}><T as="h1" color="#fff" center numberOfLines={2}>{film.title}</T><T as="small" color={c.onDarkSoft} center>{filmLine(film)}</T>
              <T as="label" color={c.sun} style={{marginTop: 14}}>{dayName(day!)}</T>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 9, marginTop: 6}}>{shows.map(show => <TimeTicket key={show.id} show={show} behind="#2A050B" detail={show.language} onPress={() => book({film, show, cinema})}/>)}</View>
              <Button label="All showtimes" kind="glass" icon={Ticket} onPress={() => openFilm(film.id)} style={{marginTop: 14, minHeight: 50}}/></View></>
          : listings ? <View style={{paddingHorizontal: gutter + 10, paddingVertical: 60, alignItems: 'center', gap: 10}}><T as="h1" color="#fff" center>The screens are resting.</T><T color={c.onDarkSoft} center>No shows are listed at {cinema.name} right now.</T>{other && filmsAt(listings, other.id).length > 0 && <Button label={`See ${other.name}`} kind="glass" onPress={() => chooseCinema(other.id)} style={{marginTop: 12}}/>}</View>
          : <View style={{alignItems: 'center', gap: 20}}><Skeleton style={{width: poster, height: poster * 1.46, borderRadius: 30, backgroundColor: '#5A2830'}}/><Skeleton style={{width: 200, height: 28, backgroundColor: '#5A2830'}}/></View>}
        </View><View style={{height: 26}}/><StageEdge/>
      </View>
      <View style={{gap: 40, paddingTop: 20}}>
        {(home.announcement || offline) && <View style={{paddingHorizontal: gutter, gap: 10}}>{offline && <View style={s.note}><WifiOff size={18} color={c.text}/><T as="small" color={c.text} style={{flex: 1}}>You’re offline. These are the last showtimes we saved.</T></View>}{home.announcement ? <View style={[s.note, {backgroundColor: c.cream}]}><Megaphone size={18} color={c.redDeep}/><T as="small" style={{flex: 1}}>{home.announcement}</T></View> : null}</View>}
        {films.length > 0 && <View><SectionHead title="Catch the next show" action="All" onPress={() => router.push('/movies')}/><NextUp films={films} cinema={cinema}/></View>}
        {home.banner.enabled && <View style={{paddingHorizontal: gutter}}><Press onPress={() => follow(home.banner.link)} scale={.985} style={{borderRadius: radius.lg, overflow: 'hidden', minHeight: 190, justifyContent: 'flex-end'}}>{home.banner.image ? <Photo src={home.banner.image} style={StyleSheet.absoluteFill}/> : <LinearGradient colors={['#FF2D46', '#B00C22']} style={StyleSheet.absoluteFill}/>}<LinearGradient colors={['rgba(18,4,7,0)', 'rgba(18,4,7,.82)']} style={StyleSheet.absoluteFill}/><View style={{padding: 20, gap: 4}}><T as="h2" color="#fff">{home.banner.title}</T>{home.banner.text ? <T color="rgba(255,255,255,.9)">{home.banner.text}</T> : null}</View></Press></View>}
        {home.sections.comingSoon && soon.length > 0 && <View><SectionHead title="Coming soon" action="See all" onPress={() => router.push('/movies?tab=soon')}/><Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 16}}>{soon.slice(0, 10).map(item => <SoonCard key={item.id} film={item} width={146}/>)}</Animated.ScrollView></View>}
        {home.sections.experience && <Press onPress={() => router.push('/story')} scale={.99}><Photo src={start.experience.image} alt="Inside Udayan" style={{width: '100%', height: 430}}/><LinearGradient colors={['rgba(18,4,7,0)', 'rgba(18,4,7,.92)']} locations={[.2, .86]} style={StyleSheet.absoluteFill}/><View style={{position: 'absolute', top: -1, left: 0, right: 0}}><StageEdge flip/></View>
          <View style={{position: 'absolute', left: gutter, right: gutter, bottom: 46, gap: 16}}><T as="h1" color="#fff">{start.experience.heading.replace(/\*/g, '')}</T><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{start.experience.features.slice(0, 4).map(item => <View key={item.id} style={s.feature}><T as="small" color="#fff">{item.label.toLowerCase().replace(/^./, letter => letter.toUpperCase()).replace('2k', '2K')}</T></View>)}</View></View><View style={{position: 'absolute', bottom: 0, left: 0, right: 0}}><StageEdge/></View></Press>}
        {home.sections.cafe && <View style={{paddingHorizontal: gutter}}><Press onPress={() => router.push('/cafe')} scale={.985} style={[card, {overflow: 'hidden'}]}><Photo src={start.cafe.photos[0]?.src || start.cafe.image} alt="DPD Lounge & Café" style={{width: '100%', height: 190}}/><View style={{padding: 20, gap: 5}}><T as="h2">DPD Lounge & Café</T><T color={c.muted}>A catch-up over coffee, a bite before the show.</T></View></Press></View>}
        {home.sections.blog && posts.length > 0 && <View><SectionHead title="From the blog" action="Read more" onPress={() => router.push('/blog')}/><Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 14, paddingBottom: 26}}>{posts.slice(0, 5).map(post => <Press key={post.slug} onPress={() => router.push(`/blog/${post.slug}`)} style={[card, {width: 262}]}><Photo src={post.cover} style={{height: 138, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg}}/><View style={{padding: 16, gap: 6}}><T as="h3" numberOfLines={3}>{post.title}</T><T as="small" color={c.muted}>{longDate(post.at)}</T></View></Press>)}</Animated.ScrollView></View>}
        {home.sections.heritage && <Press onPress={() => router.push('/story')} scale={.99} style={{paddingHorizontal: gutter, paddingBottom: 26}}><SunText size={112}>{start.heritage.year}</SunText><T as="h1" style={{marginTop: 8}}>{start.heritage.heading.replace(/\n/g, ' ')}</T><T color={c.muted} style={{marginTop: 8}}>{start.heritage.text}</T></Press>}
        {!listings && !offline && <Empty title="Fetching the shows" text="One moment while we get today’s listings."/>}
      </View>
    </Animated.ScrollView></View>;
}
const s = StyleSheet.create({
  cinema: {flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(26,5,8,.58)', borderWidth: 1, borderColor: c.onDarkLine},
  avatar: {width: 44, height: 44, borderRadius: 22, overflow: 'hidden', backgroundColor: c.sun, alignItems: 'center', justifyContent: 'center'}, note: {flexDirection: 'row', gap: 11, alignItems: 'center', padding: 14, borderRadius: radius.md, backgroundColor: c.soft},
  feature: {paddingHorizontal: 13, height: 34, borderRadius: 17, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.16)'},
});
