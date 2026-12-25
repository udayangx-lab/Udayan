import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {LogOut, Pencil, ShieldCheck, Sparkles, Star, Trash2, UserRound} from 'lucide-react-native';
import {ScrollView, StyleSheet, Switch, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Valance} from '@/art/curtains';
import {DoodleField} from '@/art/doodles';
import {ArchPoster, openFilm} from '@/components/films';
import {StageEdge, TabScroll, Watermark} from '@/components/stage';
import {Button, card, Go, Heading, Photo, Press, RoundButton, Row, Rows, SectionHead, T, Tile} from '@/components/ui';
import {Alerts, GalleryCard, MyCinema, PickCinema, RateCard, StoryCard, TouchTrio, VisitPair} from '@/components/you-cards';
import {asset, siteUrl, version} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {useFromTop} from '@/lib/back';
import {confirm} from '@/lib/confirm';
import {dayName, today} from '@/lib/dates';
import {useCalm} from '@/lib/motion';
import {NextEighty} from '@/components/gala';
import {useDye} from '@/lib/party';
import {c, font, gutter} from '@/lib/theme';

const Title = ({text}: {text: string}) => <View style={{marginBottom: 4}}><Heading title={text}/></View>;
export default function You() {
  const view = useFromTop();
  const {user, start, cinema, saved, reminders, dropReminder, signOut, setPrefs} = useApp(), calm = useCalm(), {top} = useSafeAreaInsets(), {on, top: colors} = useDye();
  const day = (iso: string) => dayName(today(Date.parse(iso)));
  return <TabScroll ref={view as never}>
    <LinearGradient colors={colors} start={{x: 0, y: 0}} end={{x: .7, y: 1}}>{on ? <Watermark top={top + 84}/> : <DoodleField items={[['star', .94, .36, 24, 12], ['spark', .8, .29, 20, 0], ['cup', .9, .92, 40, 10]]} color="#FFD34D" opacity={.14}/>}<View style={StyleSheet.absoluteFill}><Valance solid={top + 34}/></View>
      <View style={{paddingTop: top + 98, paddingHorizontal: gutter, paddingBottom: 18}}>{user ? <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
          <Press onPress={() => router.push('/account')} accessibilityLabel="Edit your profile" style={s.photo}>{user.avatar ? <Image source={{uri: asset(user.avatar)}} style={{width: 82, height: 82, borderRadius: 41}} contentFit="cover"/> : <T style={{fontFamily: font.heavy, fontSize: 34, lineHeight: 42}}>{user.name[0]?.toUpperCase()}</T>}</Press>
          <View style={{flex: 1}}><T as="h1" color="#fff" numberOfLines={2}>{user.name}</T><T as="small" color="rgba(255,255,255,.9)" numberOfLines={1}>{user.email}</T></View><RoundButton icon={Pencil} label="Edit profile" dark onPress={() => router.push('/account')}/></View>
        : <View style={{gap: 8}}><T as="h1" color="#fff">Make it yours</T><T color="rgba(255,255,255,.9)">With an account, your saved films and cinema follow you to any phone.</T><View style={{flexDirection: 'row', gap: 10, marginTop: 12}}><Button label="Create account" kind="light" onPress={() => router.push('/sign-up')} style={{flex: 1, paddingHorizontal: 10}}/><Button label="Sign in" kind="glass" onPress={() => router.push('/sign-in')} style={{flex: .7, paddingHorizontal: 10}}/></View></View>}</View><StageEdge/></LinearGradient>
    <View style={{gap: 38, paddingTop: 12}}>
      <View><SectionHead title="Saved films"/>{saved.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 14}}>{saved.map(film => <Press key={film.id} onPress={() => openFilm(film.id)} accessibilityLabel={film.title} style={{width: 112}}><ArchPoster src={film.poster} width={112}/><T as="small" numberOfLines={2} style={{marginTop: 8}}>{film.title}</T></Press>)}</ScrollView>
        : <Press onPress={() => router.push('/movies?tab=soon')} style={[card, s.empty]}><Tile><Star size={20} color={c.red}/></Tile><View style={{flex: 1}}><T as="label">Nothing saved yet</T><T as="small" color={c.muted}>Tap the bell on a coming film and we’ll remind you on release day.</T></View><Go/></Press>}</View>
      {reminders.length > 0 && <View style={{paddingHorizontal: gutter, gap: 10}}><Title text="Reminders"/>{reminders.map(item => <View key={item.key} style={{flexDirection: 'row', gap: 13, alignItems: 'center'}}><Photo src={item.poster} style={{width: 46, height: 64, borderRadius: 10}}/><View style={{flex: 1}}><T as="label" numberOfLines={1}>{item.title}</T><T as="small" color={c.muted}>{day(item.at)} · {item.text}</T></View><RoundButton icon={Trash2} label={`Remove the reminder for ${item.title}`} size={40} onPress={() => void dropReminder(item.key)}/></View>)}</View>}
      <View style={s.part}><Title text="Your visit"/>{cinema ? <MyCinema cinema={cinema}/> : <PickCinema/>}{start && <VisitPair cafe={start.cafe}/>}<Alerts/></View>
      <View style={s.part}><Title text="Get in touch"/><RateCard/><TouchTrio/></View>
      {start && <View style={s.part}><Title text="About Udayan"/><StoryCard about={start.about} year={start.heritage.year}/>{start.gallery.length > 4 && <GalleryCard photos={start.gallery}/>}</View>}
      <View style={{paddingHorizontal: gutter}}><Rows>{user && <Row icon={UserRound} title="Account" text="Name, photo, password, delete account" onPress={() => router.push('/account')}/>}<Row icon={ShieldCheck} title="Privacy policy" onPress={() => void WebBrowser.openBrowserAsync(siteUrl + '/privacy')}/>
        <Row icon={Sparkles} title="Animations" text={calm ? 'Off. Udayan keeps still' : 'On'} right={<Switch value={!calm} onValueChange={motion => setPrefs({motion})} trackColor={{true: c.red, false: '#D8CDBE'}} thumbColor="#fff" accessibilityLabel="Animations"/>}/>
        {user && <Row icon={LogOut} title="Sign out" danger onPress={() => confirm('Sign out?', 'Your saved films stay with your account.', 'Sign out', () => void signOut())}/>}</Rows></View>
      {on && <NextEighty/>}
      <T as="small" color={c.muted} center>Udayan Cinema {version}</T></View></TabScroll>;
}
const s = StyleSheet.create({part: {paddingHorizontal: gutter, gap: 12}, photo: {width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: c.sun, backgroundColor: c.sun, alignItems: 'center', justifyContent: 'center'}, empty: {marginHorizontal: gutter, padding: 18, flexDirection: 'row', gap: 14, alignItems: 'center'}});
