import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {ChevronDown, Megaphone, MessageCircleMore, Play, Star, Ticket, WifiOff} from 'lucide-react-native';
import {useIsFocused} from 'expo-router/react-navigation';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {RefreshControl, StyleSheet, Text, View} from 'react-native';
import Animated, {Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue} from 'react-native-reanimated';
import {Valance} from '@/art/curtains';
import {Badge} from '@/art/eighty';
import {StageBackdrop} from '@/art/stage-light';
import {NextUp, openFilm, SoonCard, TimeTicket} from '@/components/films';
import {useBooking} from '@/components/booking';
import {EightyStory} from '@/components/eighty-story';
import {Bunch} from '@/art/balloons';
import {fitted, gilt, Greeting, NextEighty} from '@/components/gala';
import {LegacyCard, legacyText} from '@/components/legacy-card';
import {ExitDialog, NowShowingPopup} from '@/components/popups';
import {SnapCarousel} from '@/components/snap-carousel';
import {StageEdge} from '@/components/stage';
import {LeadStory, StoryRow} from '@/components/stories';
import {Usp} from '@/components/usp';
import {Button, Empty, Photo, Press, SectionHead, SinceYear, Skeleton, T} from '@/components/ui';
import {api, asset, type Film, type PostCard} from '@/lib/api';
import {filmsAt, soonFilms, useApp} from '@/lib/app-state';
import {useBack, useFromTop} from '@/lib/back';
import {useParty} from '@/lib/party';
import {dayName, greeting, runtime} from '@/lib/dates';
import {follow} from '@/lib/links';
import {load, save} from '@/lib/storage';
import {useGlide} from '@/lib/motion';
import {useInsets, useScreen} from '@/lib/screen';
import {c, font, goldGrad, gutter, radius, tabBarSpace} from '@/lib/theme';

/** One poster on the stage, in a thin gold frame. The middle one stands forward; its neighbours lean back. */
function Poster({film, index, x, step, width}: {film: Film; index: number; x: SharedValue<number>; step: number; width: number}) {
  const style = useAnimatedStyle(() => {const at = x.value / step - index; return {transform: [{scale: interpolate(Math.abs(at), [0, 1], [1, .82], Extrapolation.CLAMP)}, {translateY: interpolate(Math.abs(at), [0, 1], [0, 18], Extrapolation.CLAMP)}, {rotate: `${interpolate(at, [-1, 0, 1], [5, 0, -5], Extrapolation.CLAMP)}deg`}], opacity: interpolate(Math.abs(at), [0, 1], [1, .66], Extrapolation.CLAMP)};});
  const top = width * .22, inner = width - 7;
  return <Animated.View style={[{width: step, alignItems: 'center'}, style]}><Press onPress={() => openFilm(film.id)} scale={.98} accessibilityLabel={`${film.title}, details`}>
    <LinearGradient colors={['#FFF3C4', '#FFC81E', '#B9770E', '#FFE48A']} locations={[0, .35, .72, 1]} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={{width, padding: 3.5, borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: 24, borderBottomRightRadius: 24}}><Photo src={film.poster} style={{width: inner, height: inner * 1.46, borderTopLeftRadius: top - 3, borderTopRightRadius: top - 3, borderBottomLeftRadius: 21, borderBottomRightRadius: 21}} tint="#3A2126"/></LinearGradient></Press></Animated.View>;
}
function Dot({index, x, step}: {index: number; x: SharedValue<number>; step: number}) {
  const style = useAnimatedStyle(() => {const near = interpolate(Math.abs(x.value / step - index), [0, 1], [1, 0], Extrapolation.CLAMP); return {width: 7 + 17 * near, opacity: .4 + .6 * near};});
  return <Animated.View style={[{height: 7, borderRadius: 4, backgroundColor: c.sun}, style]}/>;
}
const Tool = ({label, onPress, children, badge}: {label: string; onPress: () => void; children: React.ReactNode; badge?: boolean}) => <Press onPress={onPress} accessibilityLabel={label} scale={.9} style={[s.tool, badge && {borderWidth: 2, borderColor: '#FFE48A'}]}>{children}</Press>;

/** The popup belongs to opening the app, not to coming back to this tab. */
let greeted = false;
export default function Home() {
  const app = useApp(), {start, listings, cinema, offline, user, chooseCinema, opened} = app, {on, due, words, act, welcomed} = useParty(), {width} = useScreen(), {top} = useInsets(), book = useBooking(), focused = useIsFocused();
  const [posts, setPosts] = useState<PostCard[]>([]), [pulling, setPulling] = useState(false), [page, setPage] = useState(0), [stage, setStage] = useState(0), [popup, setPopup] = useState(false), [exit, setExit] = useState(false), page_ = useFromTop(), top_ = useGlide(page_), x = useSharedValue(0), y = useSharedValue(0);
  const films = useMemo(() => filmsAt(listings, cinema?.id), [cinema?.id, listings]), soon = useMemo(() => soonFilms(listings), [listings]);
  const getPosts = useCallback(async () => {try {const result = await api<{posts: PostCard[]}>('/posts'); setPosts(result.posts); void save('posts', result.posts);} catch {const kept = await load<PostCard[]>('posts'); if (kept) setPosts(kept);}}, []);
  useEffect(() => {void getPosts();}, [getPosts]);
  useEffect(() => {setPage(0); x.value = 0;}, [cinema?.id, x]);
  const pull = async () => {setPulling(true); await Promise.all([app.refresh(), getPosts()]); setPulling(false);};
  const step = Math.min(width * .525, 236), poster = step * .92, film = films[Math.min(page, films.length - 1)], bar = top + 66;
  const scroll = useAnimatedScrollHandler(event => {y.value = event.contentOffset.y;});
  // The header stays at the top; its curtain lifts a little as the page moves, and stretches when it is pulled.
  const drape = useAnimatedStyle(() => ({transform: [{translateY: interpolate(y.value, [0, 260], [0, -5], Extrapolation.CLAMP)}, {scaleY: interpolate(y.value, [-140, 0], [1.3, 1], Extrapolation.CLAMP)}]}));
  // Back on this screen: to the top first, then a question before leaving. Every other tab comes back here by itself.
  useBack(() => {if (popup) {setPopup(false); return true;} if (exit) {setExit(false); return true;} if (y.value > 60) top_.go(y.value, 0); else setExit(true); return true;});
  // The films now showing, once each time the app is opened.
  useEffect(() => {
    if (greeted || !opened || act || !focused || !films.length || start?.settings.home.popup === false) return;
    // Someone who has just had the anniversary's welcome isn't stopped a second time.
    if (welcomed) {greeted = true; return;}
    const wait = setTimeout(() => {greeted = true; setPopup(true);}, 500); return () => clearTimeout(wait);
  }, [act, films.length, focused, opened, start, welcomed]);
  if (!start || !cinema) return null;
  const eighty = words.heroHeading.replace(/\n/g, ' '), large = fitted(eighty, 23, width - gutter * 2);
  const {home} = start.settings, legacy = home.legacy || legacyText, day = film?.shows[0]?.date, shows = film?.shows.filter(show => show.date === day).slice(0, 3) || [], other = start.cinemas.find(item => item.id !== cinema.id), rating = film?.ratings?.[0];
  return <View style={{flex: 1, backgroundColor: '#fff'}}><View style={{position: 'absolute', top: 0, left: 0, right: 0, height: 420, backgroundColor: on ? '#3A0610' : '#7D0A1B'}}/>
    {popup && films.length > 0 && <NowShowingPopup films={films} cinema={cinema} away={due !== on} onClose={() => setPopup(false)}/>}{exit && <ExitDialog onStay={() => setExit(false)}/>}
    <Animated.ScrollView ref={page_ as never} onScroll={scroll} onScrollBeginDrag={top_.stop} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: tabBarSpace, backgroundColor: '#fff'}} refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void pull()} tintColor={c.sun} colors={[c.red]} progressViewOffset={bar + 40}/>}>
      <View onLayout={event => setStage(event.nativeEvent.layout.height)}>{stage > 0 && <StageBackdrop width={width} height={stage} focus={bar + 106 + poster * .73} mood={film?.cover || film?.poster}/>}{on && <><Bunch height={120} style={{left: -55, top: bar + 26}}/><Bunch height={120} style={{right: -55, top: bar + 26}}/></>}
        <View style={{paddingTop: bar + 42, paddingHorizontal: gutter, alignItems: 'center'}}>{on ? <><Greeting text={words.bengali} size={fitted(words.bengali, 22, width - gutter * 2)}/><T as="h2" color="#fff" center maxFontSizeMultiplier={1.15} style={{fontSize: large, lineHeight: large * 1.3}}>{gilt(eighty)}</T></> : <><Text maxFontSizeMultiplier={1.2} style={{fontFamily: font.bengali, fontSize: 25, lineHeight: 36, color: '#FFE08A'}}>{greeting()}{user ? `, ${user.name.split(' ')[0]}` : ''}</Text><T as="small" color="rgba(255,255,255,.88)">What are we watching?</T></>}</View>
        <View style={{paddingTop: 12, minHeight: 200}}>
          {films.length ? <>
            <SnapCarousel key={cinema.id} items={films} step={step} width={width} x={x} onPage={setPage} keyOf={item => item.id} render={(item, index) => <Poster film={item} index={index} x={x} step={step} width={poster}/>}/>
            <View style={{flexDirection: 'row', gap: 5, justifyContent: 'center', marginTop: 15, height: 7}} accessibilityElementsHidden>{films.map((item, index) => <Dot key={item.id} index={index} x={x} step={step}/>)}</View>
            <View style={{paddingHorizontal: gutter, alignItems: 'center', marginTop: 9}}><T as={film.title.length > 12 ? 'h1' : 'hero'} color="#fff" center numberOfLines={2} style={film.title.length > 12 ? {fontSize: 28, lineHeight: 40} : undefined}>{film.title}</T>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 9}}>{rating ? <View accessible accessibilityLabel={`${rating.score} out of ${rating.of} from critics`} style={[s.fact, {backgroundColor: c.sun}]}><Star size={13} color={c.ink} fill={c.ink}/><T as="small">{rating.score}</T></View> : null}{[film.censor, runtime(film.duration), film.languages.join(', ')].filter(Boolean).map(fact => <View key={fact} style={s.fact}><T as="small" color="#fff">{fact}</T></View>)}</View>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14}}><View style={s.rule}/><T as="label" color="#FFE08A">{dayName(day!)}</T><View style={s.rule}/></View>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8, rowGap: 16, marginTop: 15}}>{shows.map(show => <TimeTicket key={show.id} show={show} gold width={Math.floor((width - gutter * 2 - 16) / 3)} stub={show.language} onPress={() => book({film, show, cinema})}/>)}</View>
              <View style={{flexDirection: 'row', gap: 10, marginTop: 14, alignSelf: 'stretch', paddingHorizontal: 6}}><Button label="Book tickets" kind="gold" icon={Ticket} onPress={() => openFilm(film.id)} style={{flex: 1}}/>{film.trailer ? <Press onPress={() => follow(film.trailer!, film.title)} accessibilityLabel={`Watch the trailer of ${film.title}`} scale={.92} style={s.play}><Play size={20} color="#fff" fill="#fff"/></Press> : null}</View></View></>
          : listings ? <View style={{paddingHorizontal: gutter + 10, paddingVertical: 60, alignItems: 'center', gap: 10}}><T as="h1" color="#fff" center>The screens are resting.</T><T color={c.onDarkSoft} center>No shows are listed at {cinema.name} right now.</T>{other && filmsAt(listings, other.id).length > 0 && <Button label={`See ${other.name}`} kind="gold" onPress={() => chooseCinema(other.id)} style={{marginTop: 12}}/>}</View>
          : <View style={{alignItems: 'center', gap: 20}}><Skeleton style={{width: poster, height: poster * 1.46, borderRadius: 30, backgroundColor: '#5A2830'}}/><Skeleton style={{width: 200, height: 28, backgroundColor: '#5A2830'}}/></View>}
        </View><View style={{height: on ? 18 : 30}}/>{!on && <StageEdge/>}</View>
      <View style={{gap: 52, paddingTop: on ? 0 : 22}}>
        {on && <EightyStory timeline={start.about.timeline}/>}
        {(home.announcement || offline) && <View style={{paddingHorizontal: gutter, gap: 10}}>{offline && <View style={s.note}><WifiOff size={18} color={c.text}/><T as="small" color={c.text} style={{flex: 1}}>You’re offline. These are the last showtimes we saved.</T></View>}{home.announcement ? <View style={s.note}><Megaphone size={18} color={c.redDeep}/><T as="small" style={{flex: 1}}>{home.announcement}</T></View> : null}</View>}
        {films.length > 0 && <View style={{marginBottom: -14}}><SectionHead title="Up next" action="See all" onPress={() => router.push('/movies')}/><NextUp films={films} cinema={cinema}/></View>}
        {home.sections.experience && <Usp experience={start.experience} link/>}
        {legacy.enabled && !on && <LegacyCard {...legacy}/>}
        {home.banner.enabled && <View style={{paddingHorizontal: gutter}}><Press onPress={() => follow(home.banner.link)} scale={.985} style={{borderRadius: radius.lg, overflow: 'hidden', minHeight: 190, justifyContent: 'flex-end'}}>{home.banner.image ? <Photo src={home.banner.image} style={StyleSheet.absoluteFill}/> : <LinearGradient colors={['#FF2D46', '#B00C22']} style={StyleSheet.absoluteFill}/>}<LinearGradient colors={['rgba(18,4,7,0)', 'rgba(18,4,7,.82)']} style={StyleSheet.absoluteFill}/><View style={{padding: 20, gap: 4}}><T as="h2" color="#fff">{home.banner.title}</T>{home.banner.text ? <T color="rgba(255,255,255,.9)">{home.banner.text}</T> : null}</View></Press></View>}
        {home.sections.comingSoon && soon.length > 0 && <View><SectionHead title="Coming soon" action="See all" onPress={() => router.push('/movies?tab=soon')}/><Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 16}}>{soon.slice(0, 10).map(item => <SoonCard key={item.id} film={item} width={158}/>)}</Animated.ScrollView></View>}
        {home.sections.cafe && <View><SectionHead title="DPD Lounge & Café" action="Visit" onPress={() => router.push('/cafe')}/><View style={{paddingHorizontal: gutter}}><Press onPress={() => router.push('/cafe')} scale={.985} accessibilityLabel="DPD Lounge and Café" style={{borderRadius: radius.lg, overflow: 'hidden', height: 232, justifyContent: 'flex-end'}}><Photo src={start.cafe.photos[0]?.src || start.cafe.image} alt="DPD Lounge & Café" style={StyleSheet.absoluteFill}/><LinearGradient colors={['rgba(18,4,7,0)', 'rgba(18,4,7,.86)']} locations={[.3, 1]} style={StyleSheet.absoluteFill}/><T as="h3" color="#fff" style={{padding: 20}}>A catch-up over coffee, a bite before the show.</T></Press></View></View>}
        {home.sections.blog && posts.length > 0 && <View><SectionHead title="Film stories" action="Read all" onPress={() => router.push('/blog')}/><T color={c.muted} style={{paddingHorizontal: gutter, marginTop: -8, marginBottom: 16}}>News, guides and what to watch at Udayan.</T><View style={{paddingHorizontal: gutter, gap: 12}}><LeadStory post={posts[0]}/>{posts.slice(1, 4).map(post => <StoryRow key={post.slug} post={post}/>)}</View></View>}
        {on && <NextEighty/>}
        {home.sections.heritage && <Press onPress={() => router.push('/story')} scale={.99} style={{paddingHorizontal: gutter, paddingBottom: 26}}><SinceYear year={start.heritage.year} size={112}/><View style={{marginTop: 10}}><T as="h1">{start.heritage.heading.replace(/\n/g, ' ')}</T></View><T color={c.muted} style={{marginTop: 8}}>{start.heritage.text}</T></Press>}
        {!listings && !offline && <Empty title="Fetching the shows" text="One moment while we get today’s listings."/>}
      </View>
    </Animated.ScrollView>
    <View style={{position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'box-none'}}><Animated.View style={[{position: 'absolute', top: 0, left: 0, transformOrigin: 'top', pointerEvents: 'none'}, drape]}><Valance solid={bar}/></Animated.View>
      <View style={{paddingTop: top + 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10}}>{on ? <Badge width={62}/> : <Image source={require('../../../assets/logo.png')} style={{width: 60, height: 50}} contentFit="contain" accessibilityLabel="Udayan Cinema"/>}
        <Press onPress={() => router.push('/cinemas')} accessibilityLabel={`Your cinema is Udayan ${cinema.name}. Change cinema`} style={{flex: 1, paddingLeft: 4}}><T as="small" color="#FFE08A" style={{fontSize: 12, lineHeight: 16}}>Your cinema</T><View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}><T as="h3" color="#fff" numberOfLines={1} maxFontSizeMultiplier={width < 380 ? 1 : 1.15} style={{fontSize: width < 380 ? 15.5 : 18.5}}>{cinema.name}</T><ChevronDown size={18} color="#FFE08A" strokeWidth={2.8}/></View></Press>
        <Tool label="Ask Udayan" onPress={() => router.push('/chat')}><MessageCircleMore size={21} color="#fff" strokeWidth={2.1}/></Tool>
        <Tool label="Your profile" badge onPress={() => router.push('/you')}>{user?.avatar ? <Image source={{uri: asset(user.avatar)}} style={{width: 42, height: 42, borderRadius: 21}} contentFit="cover"/> : <LinearGradient colors={goldGrad} style={{width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center'}}><T as="h3">{user?.name[0]?.toUpperCase() || 'U'}</T></LinearGradient>}</Tool></View></View></View>;
}
const s = StyleSheet.create({
  tool: {width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: 'rgba(43,3,9,.45)', borderWidth: 1, borderColor: 'rgba(255,228,138,.35)'}, fact: {flexDirection: 'row', gap: 5, alignItems: 'center', height: 28, paddingHorizontal: 11, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.17)'},
  rule: {width: 46, height: 1.5, backgroundColor: 'rgba(255,224,138,.5)'}, play: {width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1.5, borderColor: 'rgba(255,228,138,.6)'},
  note: {flexDirection: 'row', gap: 11, alignItems: 'center', padding: 14, borderRadius: radius.md, backgroundColor: c.soft, borderWidth: 1, borderColor: c.edge},
});
