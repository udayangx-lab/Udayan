import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import {Platform} from 'react-native';

const web = Platform.OS === 'web';
if (!web) Notifications.setNotificationHandler({handleNotification: async () => ({shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false})});

export async function prepareChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('reminders', {name: 'Show reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#E3122D'});
  await Notifications.setNotificationChannelAsync('news', {name: 'Film news and offers', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#E3122D'});
}
export async function notificationsAllowed() {return !web && (await Notifications.getPermissionsAsync()).granted;}
/** Asks once; if the person said no earlier, the phone answers no without showing anything. */
export async function askNotifications() {
  if (web) return false;
  const now = await Notifications.getPermissionsAsync();
  return now.granted || (now.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
}
/** Android 14 and newer hold alarms back to save battery unless the person allows exact ones for this app. */
export async function exactAllowed() {return Platform.OS !== 'android' || (await Notifications.getExactAlarmPermissionsAsync().catch(() => null))?.granted !== false;}
/** Opens the phone's "Alarms & reminders" page for Udayan and waits for the person to come back. */
export async function askExact() {return Platform.OS !== 'android' || (await Notifications.requestExactAlarmPermissionsAsync().catch(() => null))?.granted === true;}
/** The reminders the phone itself is holding, which can differ from the app's list after a restart, an update or a battery saver. */
export async function scheduledIds() {return web ? [] : (await Notifications.getAllScheduledNotificationsAsync()).map(item => item.identifier);}
/** Reminders live on the phone itself, so they work offline and need no server. Returns null if they can't be set. Setting one again under the same `id` replaces it. */
export async function schedule(title: string, body: string, when: Date, link: string, id?: string) {
  if (web || when.getTime() < Date.now() + 3000) return null;
  try {
    await prepareChannels();
    return await Notifications.scheduleNotificationAsync({identifier: id, content: {title, body, sound: 'default', priority: Notifications.AndroidNotificationPriority.HIGH, color: '#E3122D', data: {link}},
      trigger: {type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'reminders'}});
  } catch {return null;}
}
export async function cancel(id: string) {if (!web && id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});}
/** This phone's address for messages sent from the admin. Needs the Expo project ID, added when store builds are set up. */
export async function pushAddress() {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (web || !projectId) return '';
  try {return (await Notifications.getExpoPushTokenAsync({projectId})).data;} catch {return '';}
}
export function onNotificationTap(open: (link: string) => void) {
  if (web) return () => {};
  const read = (response: Notifications.NotificationResponse | null) => {const link = response?.notification.request.content.data?.link; if (typeof link === 'string' && link) open(link);};
  void Notifications.getLastNotificationResponseAsync().then(read).catch(() => {});
  const listener = Notifications.addNotificationResponseReceivedListener(read);
  return () => listener.remove();
}
