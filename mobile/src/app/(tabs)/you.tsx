import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {BellRing, BookOpen, BriefcaseBusiness, Coffee, Images, LogOut, MapPin, Megaphone, MessageCircleMore, MessageSquareText, Pencil, ShieldCheck, Sparkles, Star, Trash2, UserRound} from 'lucide-react-native';
import {useState} from 'react';
import {Alert, Linking, Platform, ScrollView, StyleSheet, Switch, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Valance} from '@/art/curtains';
import {DoodleField} from '@/art/doodles';
import {ArchPoster, openFilm} from '@/components/films';
import {StageEdge} from '@/components/stage';
import {Button, card, Go, Heading, Photo, Press, RoundButton, Row, Rows, SectionHead, T, Tile} from '@/components/ui';
import {asset, siteUrl, version} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {confirm} from '@/lib/confirm';
import {dayName, today} from '@/lib/dates';
import {c, font, gutter, tabBarSpace} from '@/lib/theme';

const Title = ({text}: {text: string}) => <View style={{marginBottom: 12}}><Heading title={text}/></View>;
export default function You() {
  const {user, cinema, saved, reminders, dropReminder, prefs, setNews, signOut} = useApp(), {top} = useSafeAreaInsets(), [news, setNewsBusy] = useState(false);
  const toggle = async (on: boolean) => {setNewsBusy(true); if (!await setNews(on)) {if (Platform.OS === 'web') window.alert('Notifications work in the installed app.'); else Alert.alert('Notifications are off', 'Allow notifications for Udayan in your phone’s settings.', [{text: 'Not now', style: 'cancel'}, {text: 'Open settings', onPress: () => void Linking.openSettings()}]);} setNewsBusy(false);};
  const day = (iso: string) => dayName(today(Date.parse(iso)));
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: tabBarSpace}}>
    <LinearGradient colors={['#7D0A1B', '#B00C22', '#D9132D']} start={{x: 0, y: 0}} end={{x: .7, y: 1}}><DoodleField items={[['star', .94, .36, 24, 12], ['spark', .8, .29, 20, 0], ['cup', .9, .92, 40, 10]]} color="#FFD34D" opacity={.14}/><View style={StyleSheet.absoluteFill}><Valance solid={top + 34}/></View>
      <View style={{paddingTop: top + 98, paddingHorizontal: gutter, paddingBottom: 18}}>{user ? <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
          <Press onPress={() => router.push('/account')} accessibilityLabel="Edit your profile" style={s.photo}>{user.avatar ? <Image source={{uri: asset(user.avatar)}} style={{width: 82, height: 82, borderRadius: 41}} contentFit="cover"/> : <T style={{fontFamily: font.heavy, fontSize: 34, lineHeight: 42}}>{user.name[0]?.toUpperCase()}</T>}</Press>
          <View style={{flex: 1}}><T as="h1" color="#fff" numberOfLines={2}>{user.name}</T><T as="small" color="rgba(255,255,255,.9)" numberOfLines={1}>{user.email}</T></View><RoundButton icon={Pencil} label="Edit profile" dark onPress={() => router.push('/account')}/></View>
        : <View style={{gap: 8}}><T as="h1" color="#fff">Make it yours</T><T color="rgba(255,255,255,.9)">With an account, your saved films and cinema follow you to any phone.</T><View style={{flexDirection: 'row', gap: 10, marginTop: 12}}><Button label="Create account" kind="light" onPress={() => router.push('/sign-up')} style={{flex: 1, paddingHorizontal: 10}}/><Button label="Sign in" kind="glass" onPress={() => router.push('/sign-in')} style={{flex: .7, paddingHorizontal: 10}}/></View></View>}</View><StageEdge/></LinearGradient>
    <View style={{gap: 30, paddingTop: 12}}>
      <View><SectionHead title="Saved films"/>{saved.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: gutter, gap: 14}}>{saved.map(film => <Press key={film.id} onPress={() => openFilm(film.id)} accessibilityLabel={film.title} style={{width: 112}}><ArchPoster src={film.poster} width={112}/><T as="small" numberOfLines={2} style={{marginTop: 8}}>{film.title}</T></Press>)}</ScrollView>
        : <Press onPress={() => router.push('/movies?tab=soon')} style={[card, s.empty]}><Tile><Star size={20} color={c.red}/></Tile><View style={{flex: 1}}><T as="label">Nothing saved yet</T><T as="small" color={c.muted}>Tap the bell on a coming film and we’ll remind you on release day.</T></View><Go/></Press>}</View>
      {reminders.length > 0 && <View style={{paddingHorizontal: gutter, gap: 10}}><Title text="Reminders"/>{reminders.map(item => <View key={item.key} style={{flexDirection: 'row', gap: 13, alignItems: 'center'}}><Photo src={item.poster} style={{width: 46, height: 64, borderRadius: 10}}/><View style={{flex: 1}}><T as="label" numberOfLines={1}>{item.title}</T><T as="small" color={c.muted}>{day(item.at)} · {item.text}</T></View><RoundButton icon={Trash2} label={`Remove the reminder for ${item.title}`} size={40} onPress={() => void dropReminder(item.key)}/></View>)}</View>}
      <View style={{paddingHorizontal: gutter}}><Title text="Your visit"/><Rows><Row icon={MapPin} title={cinema ? `Udayan ${cinema.name}` : 'Choose a cinema'} text="Your cinema" onPress={() => router.push('/cinemas')}/>
        <Row icon={BellRing} title="News and offers" text="New films, special shows and offers" right={<Switch value={prefs.news} disabled={news} onValueChange={on => void toggle(on)} trackColor={{true: c.red, false: '#CFCBD6'}} thumbColor="#fff" accessibilityLabel="News and offers notifications"/>}/>
        <Row icon={Coffee} title="DPD Lounge & Café" onPress={() => router.push('/cafe')}/><Row icon={MessageCircleMore} title="Ask Udayan" text="Shows, parking, facilities and more" onPress={() => router.push('/chat')}/></Rows></View>
      <View style={{paddingHorizontal: gutter}}><Title text="Get in touch"/><Rows><Row icon={Sparkles} title="Rate your visit" onPress={() => router.push('/form/feedback')}/><Row icon={MessageSquareText} title="Contact us" onPress={() => router.push('/form/contact')}/><Row icon={Megaphone} title="Advertise with us" onPress={() => router.push('/form/advertising')}/><Row icon={BriefcaseBusiness} title="Work at Udayan" onPress={() => router.push('/form/career')}/></Rows></View>
      <View style={{paddingHorizontal: gutter}}><Title text="About Udayan"/><Rows><Row icon={BookOpen} title="Our story" onPress={() => router.push('/story')}/><Row icon={Images} title="Gallery" onPress={() => router.push('/gallery')}/><Row icon={ShieldCheck} title="Privacy policy" onPress={() => void WebBrowser.openBrowserAsync(siteUrl + '/privacy')}/>
        {user && <Row icon={UserRound} title="Account" text="Name, photo, password, delete account" onPress={() => router.push('/account')}/>}{user && <Row icon={LogOut} title="Sign out" danger onPress={() => confirm('Sign out?', 'Your saved films stay with your account.', 'Sign out', () => void signOut())}/>}</Rows></View>
      <T as="small" color={c.muted} center>Udayan Cinema {version}</T></View></ScrollView>;
}
const s = StyleSheet.create({photo: {width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: c.sun, backgroundColor: c.sun, alignItems: 'center', justifyContent: 'center'}, empty: {marginHorizontal: gutter, padding: 18, flexDirection: 'row', gap: 14, alignItems: 'center'}});
