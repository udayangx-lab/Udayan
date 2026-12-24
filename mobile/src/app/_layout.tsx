import {AnekBangla_500Medium, AnekBangla_700Bold} from '@expo-google-fonts/anek-bangla';
import {PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts} from '@expo-google-fonts/plus-jakarta-sans';
import {Stack} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {StatusBar} from 'expo-status-bar';
import {Download, RefreshCw} from 'lucide-react-native';
import {useCallback, useEffect, useRef, useState} from 'react';
import {Linking, Platform, View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {Projector} from '@/art/projector';
import {Marquee} from '@/art/marquee';
import {BookingProvider} from '@/components/booking';
import {Opening} from '@/components/opening';
import {TrailerPlayer} from '@/components/trailer-player';
import {Button, T} from '@/components/ui';
import {AppProvider, outdated, useApp} from '@/lib/app-state';
import {follow} from '@/lib/links';
import {onNotificationTap, prepareChannels} from '@/lib/notify';
import {MotionRule, PageIn} from '@/lib/motion';
import {c} from '@/lib/theme';

void SplashScreen.preventAutoHideAsync();
/** A screen opened from a notification or link still has the home screen behind it. */
export const unstable_settings = {anchor: '(tabs)'};

export default function Layout() {
  const [fonts, fontError] = useFonts({PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, AnekBangla_500Medium, AnekBangla_700Bold});
  useEffect(() => {if (fonts || fontError) void SplashScreen.hideAsync();}, [fonts, fontError]);
  useEffect(() => {void prepareChannels();}, []);
  // The motion rule comes first and stays, so nothing on the first screen starts before it.
  return <><MotionRule/>{(fonts || fontError) && <GestureHandlerRootView style={{flex: 1, backgroundColor: c.red}}><SafeAreaProvider><AppProvider><BookingProvider><Shell/></BookingProvider></AppProvider></SafeAreaProvider></GestureHandlerRootView>}</>;
}

function Shell() {
  const {ready, start, refresh, opened, setOpened} = useApp(), [busy, setBusy] = useState(false), pending = useRef('');
  const settled = opened && ready, settledRef = useRef(false);
  useEffect(() => onNotificationTap(link => {if (settledRef.current) follow(link); else pending.current = link;}), []);
  useEffect(() => {settledRef.current = settled; if (settled && pending.current) {follow(pending.current); pending.current = '';}}, [settled]);
  const retry = async () => {setBusy(true); await refresh(); setBusy(false);};
  const status = start?.settings.status, store = Platform.OS === 'ios' ? status?.iosUrl : status?.androidUrl, old = status ? outdated(status.minVersion) : false;
  const done = useCallback(() => setOpened(true), [setOpened]);
  return <View style={{flex: 1}}><StatusBar style="light"/>
    {ready && (!start ? <Stop title="No connection" text="We couldn’t reach Udayan. Check your internet and try again." action="Try again" icon={RefreshCw} onPress={() => void retry()} busy={busy}/>
      : status?.maintenance ? <Stop title="Back in a moment" text={status.message} action="Check again" icon={RefreshCw} onPress={() => void retry()} busy={busy}/>
      : old ? <Stop title="Time for an update" text="This version of the app is no longer supported. Update to keep booking." action={store ? 'Update the app' : undefined} icon={Download} onPress={() => {if (store) void Linking.openURL(store);}}/>
      : <Stack screenOptions={{headerShown: false, contentStyle: {backgroundColor: '#fff'}, animation: 'slide_from_right'}} screenLayout={({children, route}) => <PageIn up={route.name === 'film/[id]' || route.name === 'chat'}>{children}</PageIn>}>
          <Stack.Screen name="(tabs)" options={{animation: 'fade'}}/><Stack.Screen name="intro" options={{animation: 'fade', gestureEnabled: false}}/><Stack.Screen name="permissions" options={{animation: 'fade', gestureEnabled: false}}/><Stack.Screen name="welcome" options={{animation: 'fade'}}/><Stack.Screen name="pick-cinema" options={{animation: 'fade'}}/>
          <Stack.Screen name="film/[id]" options={{animation: 'slide_from_bottom', contentStyle: {backgroundColor: c.night}}}/><Stack.Screen name="chat" options={{animation: 'slide_from_bottom'}}/></Stack>)}
    <TrailerPlayer/>{!opened && <Opening ready={ready} onDone={done}/>}
  </View>;
}
function Stop({title, text, action, icon, onPress, busy}: {title: string; text: string; action?: string; icon: typeof RefreshCw; onPress: () => void; busy?: boolean}) {
  return <View style={{flex: 1, backgroundColor: c.night, alignItems: 'center', justifyContent: 'center', padding: 32}}><Marquee width={250} height={228}><View style={{marginLeft: 48, marginTop: 34}}><Projector size={150}/></View></Marquee>
    <T as="h1" color="#fff" center style={{marginTop: 34}}>{title}</T><T color={c.onDarkSoft} center style={{marginTop: 10, marginBottom: 26}}>{text}</T>{action && <Button label={action} icon={icon} onPress={onPress} busy={busy} style={{alignSelf: 'stretch'}}/>}</View>;
}
