import * as Location from 'expo-location';
import {LinearGradient} from 'expo-linear-gradient';
import {Check} from 'lucide-react-native';
import {StyleSheet, View} from 'react-native';
import type {Cinema} from '@/lib/api';
import {c, radius} from '@/lib/theme';
import {Photo, Press, T} from './ui';

const rad = (degrees: number) => degrees * Math.PI / 180;
export function kilometres(from: {latitude: number; longitude: number}, to: {latitude: number; longitude: number}) {
  const a = Math.sin(rad(to.latitude - from.latitude) / 2) ** 2 + Math.cos(rad(from.latitude)) * Math.cos(rad(to.latitude)) * Math.sin(rad(to.longitude - from.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
/** Where the phone is, or null if the person says no. The position is used on the phone and not sent anywhere. */
export async function whereAmI() {
  try {
    if (!(await Location.requestForegroundPermissionsAsync()).granted) return null;
    const known = await Location.getLastKnownPositionAsync({maxAge: 10 * 6e4});
    return (known || await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.Low})).coords;
  } catch {return null;}
}
export const distanceText = (km: number) => km < 1 ? 'Under 1 km away' : km < 100 ? `${Math.round(km)} km away` : '';

/** A cinema shown as its own building, so people recognise it before reading. */
export function CinemaCard({cinema, chosen, note, onPress, height = 200}: {cinema: Cinema; chosen?: boolean; note?: string; onPress: () => void; height?: number}) {
  return <Press onPress={onPress} scale={.98} accessibilityLabel={`Udayan ${cinema.name}, ${cinema.tagline}${note ? `, ${note}` : ''}`} accessibilityState={{selected: chosen}} style={{borderRadius: radius.lg, overflow: 'hidden', height, borderWidth: 3, borderColor: chosen ? c.sun : 'transparent'}}>
    <Photo src={cinema.image} style={StyleSheet.absoluteFill} tint="#3A2126"/><LinearGradient colors={['rgba(18,4,7,0)', 'rgba(18,4,7,.86)']} locations={[.25, 1]} style={StyleSheet.absoluteFill}/>
    {chosen && <View style={{position: 'absolute', top: 14, right: 14, width: 34, height: 34, borderRadius: 17, backgroundColor: c.sun, alignItems: 'center', justifyContent: 'center'}}><Check size={20} color={c.ink} strokeWidth={3}/></View>}
    <View style={{flex: 1, justifyContent: 'flex-end', padding: 18}}><T as="h2" color="#fff">Udayan {cinema.name}</T><T as="small" color="rgba(255,255,255,.88)">{[cinema.tagline, note].filter(Boolean).join(' · ')}</T></View></Press>;
}
