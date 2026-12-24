import * as ScreenOrientation from 'expo-screen-orientation';
import {VideoOff, X} from 'lucide-react-native';
import {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Modal, Platform, StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {FadeIn, ZoomIn} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import {siteUrl} from '@/lib/api';
import {onTrailer} from '@/lib/trailer';
import {c} from '@/lib/theme';
import {RoundButton, T} from './ui';

const web = Platform.OS === 'web', settings = 'autoplay=1&playsinline=1&rel=0&iv_load_policy=3&color=white';
/** YouTube's own player on a black page. It tells the app when it is ready, and when a video has been taken down. */
const page = (id: string) => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body,#p,iframe{margin:0;width:100%;height:100%;background:#000;border:0;overflow:hidden}</style><div id="p"></div><script>
const say=m=>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(m);
function onYouTubeIframeAPIReady(){new YT.Player('p',{videoId:'${id}',width:'100%',height:'100%',playerVars:{autoplay:1,playsinline:1,rel:0,iv_load_policy:3,color:'white',origin:'${siteUrl}'},events:{onReady:e=>{say('ready');e.target.playVideo()},onError:()=>say('error')}})}
</script><script src="https://www.youtube.com/iframe_api" onerror="say('error')"></script>`;

/** Trailers play here, inside the app. Turning the phone sideways fills the screen. */
export function TrailerPlayer() {
  const [film, setFilm] = useState<{id: string; title: string} | null>(null), [state, setState] = useState<'loading' | 'ready' | 'error'>('loading'), {width, height} = useWindowDimensions(), {top, bottom, left, right} = useSafeAreaInsets(), wide = width > height;
  useEffect(() => {onTrailer((id, title) => {setState('loading'); setFilm({id, title});}); return () => onTrailer(null);}, []);
  const playing = Boolean(film);
  useEffect(() => {
    if (web || !playing) return;
    void ScreenOrientation.unlockAsync().catch(() => {});
    return () => {void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});};
  }, [playing]);
  const close = useCallback(() => setFilm(null), []);
  if (!film) return null;
  const box = wide ? {width: Math.min(width - left - right, (height * 16) / 9), height: Math.min(height, ((width - left - right) * 9) / 16)} : {width, height: (width * 9) / 16};
  return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" supportedOrientations={['portrait', 'landscape']} onRequestClose={close}>
    <Animated.View entering={FadeIn.duration(220)} accessibilityViewIsModal style={{flex: 1, backgroundColor: '#080305', alignItems: 'center', justifyContent: 'center'}}>
      <Animated.View entering={ZoomIn.duration(280)} style={[box, {backgroundColor: '#000'}]}>
        {web ? <iframe title={`${film.title} trailer`} src={`https://www.youtube.com/embed/${film.id}?${settings}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={() => setState('ready')} style={{width: '100%', height: '100%', border: 0}}/>
          : state === 'error' ? null : <WebView source={{html: page(film.id), baseUrl: siteUrl}} style={{flex: 1, backgroundColor: '#000'}} originWhitelist={['https://*', 'http://*', 'about:*']} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} allowsFullscreenVideo setSupportMultipleWindows={false} scrollEnabled={false} bounces={false}
            onMessage={event => setState(event.nativeEvent.data === 'error' ? 'error' : 'ready')} onError={() => setState('error')} onShouldStartLoadWithRequest={request => request.isTopFrame === false || request.url.startsWith(siteUrl) || request.url.startsWith('about:') || request.url.includes('/embed/')}/>}
        {state !== 'ready' && <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center', gap: 10, pointerEvents: 'none'}]}>{state === 'loading' ? <ActivityIndicator size="large" color={c.sun}/> : <><VideoOff size={34} color="#fff" strokeWidth={1.8}/><T as="h3" color="#fff">This trailer isn’t available</T><T as="small" color="rgba(255,255,255,.8)">It may have been taken down, or you may be offline.</T></>}</View>}</Animated.View>
      {!wide && <View style={{position: 'absolute', left: 20, right: 20, bottom: bottom + 34, alignItems: 'center', gap: 3}}>{film.title ? <T as="h2" color="#fff" center numberOfLines={2}>{film.title}</T> : null}{!web && <T as="small" color="rgba(255,255,255,.75)" center>Turn your phone sideways to fill the screen.</T>}</View>}
      <View style={{position: 'absolute', top: top + 12, right: right + 16}}><RoundButton icon={X} label="Close trailer" glass size={48} onPress={close}/></View></Animated.View></Modal>;
}
