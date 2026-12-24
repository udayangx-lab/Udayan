import * as ScreenOrientation from 'expo-screen-orientation';
import {StatusBar} from 'expo-status-bar';
import {Maximize, Minimize, VideoOff, X} from 'lucide-react-native';
import {useCallback, useEffect, useState} from 'react';
import {Modal, Platform, StyleSheet, useWindowDimensions, View} from 'react-native';
import Animated, {FadeIn, ZoomIn} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import {siteUrl} from '@/lib/api';
import {useCovering} from '@/lib/cover';
import {onTrailer} from '@/lib/trailer';
import {c} from '@/lib/theme';
import {Press, RoundButton, Spinner, T} from './ui';

const web = Platform.OS === 'web', settings = 'autoplay=1&playsinline=1&fs=0&rel=0&iv_load_policy=3&color=white';
/** YouTube's own player on a black page. It tells the app when it is ready, and when a video has been taken down. */
const page = (id: string) => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body,#p,iframe{margin:0;width:100%;height:100%;background:#000;border:0;overflow:hidden}</style><div id="p"></div><script>
const say=m=>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(m);
function onYouTubeIframeAPIReady(){new YT.Player('p',{videoId:'${id}',width:'100%',height:'100%',playerVars:{autoplay:1,playsinline:1,fs:0,rel:0,iv_load_policy:3,color:'white',origin:'${siteUrl}'},events:{onReady:e=>{say('ready');e.target.playVideo()},onError:()=>say('error')}})}
</script><script src="https://www.youtube.com/iframe_api" onerror="say('error')"></script>`;

/**
 * Chrome's phone preview on a computer draws videos from other sites too small, by the difference between the pretend
 * phone's pixels and the real screen's. A small hidden frame of the same kind says by how much. On a real phone it is 1.
 * It is 0 until known, so the video loads once, at its proper size.
 */
function usePreviewShrink(on: boolean) {
  const [shrink, setShrink] = useState(0);
  useEffect(() => {
    if (!web) return;
    if (!on) {setShrink(0); return;}
    const probe = document.createElement('iframe'); probe.setAttribute('sandbox', 'allow-scripts'); probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:10px;border:0;opacity:0;pointer-events:none';
    probe.srcdoc = '<script>const say=()=>parent.postMessage({wide:innerWidth},"*");onresize=say;setTimeout(say,250)</script>';
    const hear = (event: MessageEvent) => {if (event.source === probe.contentWindow && event.data?.wide > 30) setShrink(Math.min(1, event.data.wide / 300));};
    window.addEventListener('message', hear); document.body.append(probe);
    const giveUp = setTimeout(() => setShrink(now => now || 1), 1500);
    return () => {clearTimeout(giveUp); window.removeEventListener('message', hear); probe.remove();};
  }, [on]);
  return shrink;
}

/** Trailers play here, inside the app: the full width of the screen, and the whole of it, sideways, on "Full screen". */
export function TrailerPlayer() {
  const [film, setFilm] = useState<{id: string; title: string} | null>(null), [state, setState] = useState<'loading' | 'ready' | 'error'>('loading'), [full, setFull] = useState(false), {width, height} = useWindowDimensions(), {top, right} = useSafeAreaInsets(), shrink = usePreviewShrink(Boolean(film));
  useEffect(() => {onTrailer((id, title) => {setState('loading'); setFull(false); setFilm({id, title});}); return () => onTrailer(null);}, []);
  const playing = Boolean(film);
  useCovering(playing);
  // Turning the phone works too. The button turns the picture by itself, even when the phone's own rotation is locked.
  useEffect(() => {
    if (web || !playing) return;
    void ScreenOrientation.unlockAsync().catch(() => {});
    return () => {void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});};
  }, [playing]);
  const wide = width > height, sideways = wide || full, close = useCallback(() => {setFull(false); setFilm(null);}, []);
  const turn = (on: boolean) => {setFull(on); if (!web) void ScreenOrientation.lockAsync(on ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});};
  if (!film) return null;
  // The preview also leaves anything past 1.3 screens of its own small measure undrawn, so upright the picture stays inside that.
  const drawn = web && !sideways ? Math.min(100, 130 * shrink) : 100;
  // A browser can't turn the phone, so there the whole player is turned instead.
  const tilt = web && full && !wide, across = tilt ? height : width, down = tilt ? width : height, fit = sideways ? Math.min(across, (down * 16) / 9) : across, box = {width: fit, height: (fit * 9) / 16};
  return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" supportedOrientations={['portrait', 'landscape']} onRequestClose={() => sideways ? turn(false) : close()}>
    <StatusBar style="light" hidden={sideways}/>
    <Animated.View entering={FadeIn.duration(220)} accessibilityViewIsModal style={{flex: 1, backgroundColor: sideways ? '#000' : '#080305', overflow: 'hidden'}}>
      <View style={[{position: 'absolute', width: across, height: down, left: (width - across) / 2, top: (height - down) / 2, alignItems: 'center', justifyContent: 'center'}, tilt && {transform: [{rotate: '90deg'}]}]}>
        <Animated.View entering={ZoomIn.duration(280)} style={[box, {backgroundColor: '#000', overflow: 'hidden'}]}>
          {web ? shrink > 0 && <iframe title={`${film.title} trailer`} src={`https://www.youtube.com/embed/${film.id}?${settings}`} allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" onLoad={() => setState('ready')} style={{position: 'absolute', left: `${(100 - drawn) / 2}%`, top: `${(100 - drawn) / 2}%`, width: `${drawn / shrink}%`, height: `${drawn / shrink}%`, border: 0}}/>
            : state === 'error' ? null : <WebView source={{html: page(film.id), baseUrl: siteUrl}} style={{flex: 1, backgroundColor: '#000'}} originWhitelist={['https://*', 'http://*', 'about:*']} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} setSupportMultipleWindows={false} scrollEnabled={false} bounces={false}
              onMessage={event => setState(event.nativeEvent.data === 'error' ? 'error' : 'ready')} onError={() => setState('error')} onShouldStartLoadWithRequest={request => request.isTopFrame === false || request.url.startsWith(siteUrl) || request.url.startsWith('about:') || request.url.includes('/embed/')}/>}
          {state !== 'ready' && <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center', gap: 10, pointerEvents: 'none'}]}>{state === 'loading' ? <Spinner size={40} color={c.sun}/> : <><VideoOff size={34} color="#fff" strokeWidth={1.8}/><T as="h3" color="#fff">This trailer isn’t available</T><T as="small" color="rgba(255,255,255,.8)">It may have been taken down, or you may be offline.</T></>}</View>}</Animated.View>
        {!sideways && <View style={{position: 'absolute', left: 20, right: 20, top: down / 2 + box.height / 2 + 18, flexDirection: 'row', alignItems: 'center', gap: 14}}><View style={{flex: 1}}>{film.title ? <T as="h3" color="#fff" numberOfLines={2}>{film.title}</T> : null}<T as="small" color="rgba(255,255,255,.7)">Trailer</T></View>
          {state !== 'error' && <Press onPress={() => turn(true)} accessibilityLabel="Full screen" style={s.full}><Maximize size={18} color={c.ink} strokeWidth={2.5}/><T as="label">Full screen</T></Press>}</View>}
        {/* Sideways, the buttons sit in the black strip beside the picture, clear of YouTube's own. */}
        <View style={{position: 'absolute', top: (sideways ? 0 : top) + 14, right: (tilt ? 0 : right) + 16, gap: 12}}><RoundButton icon={X} label="Close trailer" glass size={48} onPress={close}/>{sideways && <RoundButton icon={Minimize} label="Leave full screen" glass size={48} onPress={() => turn(false)}/>}</View></View></Animated.View></Modal>;
}
const s = StyleSheet.create({full: {minHeight: 46, borderRadius: 23, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.sun}});
