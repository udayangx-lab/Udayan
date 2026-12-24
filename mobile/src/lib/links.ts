import {router} from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {Linking, Platform} from 'react-native';
import type {Cinema} from './api';
import {siteUrl} from './api';
import {playTrailer} from './trailer';

const screens: Record<string, string> = {'/movies': '/movies', '/dpd-cafe': '/cafe', '/contact': '/form/contact', '/gallery': '/gallery', '/about': '/story', '/career': '/form/career', '/patron-feedback': '/form/feedback', '/advertisement': '/form/advertising', '/blog': '/blog', '/experience': '/story', '/': '/'};
/** Opens a link from a banner, notification, blog post or chat: in the app when it has that screen, else in the browser. Trailers play in the app. */
export function follow(link: string, title = '') {
  if (!link || playTrailer(link, title)) return;
  if (/^(tel:|mailto:)/.test(link)) {void Linking.openURL(link); return;}
  const path = link.startsWith(siteUrl) ? link.slice(siteUrl.length) || '/' : link;
  if (path.startsWith('/')) {
    const bare = path.split(/[?#]/)[0], screen = screens[bare] || (/^\/(film|blog|cinema|form)\/[\w-]+$|^\/(cinemas|cafe|story|chat|movies)$/.test(bare) ? path : '');
    if (screen) router.push((screen === '/movies' ? path : screen) as '/'); else void WebBrowser.openBrowserAsync(siteUrl + path);
  } else if (/^https:\/\/(www|link)\.district\.in\//.test(path)) void Linking.openURL(path);
  else if (/^https?:/.test(path)) void WebBrowser.openBrowserAsync(path);
}
export const call = (phone: string) => void Linking.openURL(`tel:+91${phone}`);
export function directions({name, coordinates: {latitude, longitude}}: Cinema) {
  const label = encodeURIComponent(`Udayan Cinema ${name}`);
  void Linking.openURL(Platform.OS === 'ios' ? `https://maps.apple.com/?daddr=${latitude},${longitude}&q=${label}` : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`);
}
/** Starts again at a screen, with nothing left behind the back button. */
export function restart(path: string) {if (router.canDismiss()) router.dismissAll(); router.replace(path as '/');}
