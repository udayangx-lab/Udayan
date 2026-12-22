import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {Platform} from 'react-native';

export async function load<T>(key: string): Promise<T | null> {
  try {const raw = await AsyncStorage.getItem(`udayan.${key}`); return raw ? JSON.parse(raw) as T : null;} catch {return null;}
}
export async function save(key: string, value: unknown) {
  try {if (value === null) await AsyncStorage.removeItem(`udayan.${key}`); else await AsyncStorage.setItem(`udayan.${key}`, JSON.stringify(value));} catch {}
}
// The sign-in token goes in the phone's secure storage (Keychain / Keystore). The browser preview has none.
const web = Platform.OS === 'web';
export const loadToken = async () => {try {return (web ? await load<string>('token') : await SecureStore.getItemAsync('udayan-token')) || '';} catch {return '';}};
export const saveToken = async (value: string) => {
  try {
    if (web) await save('token', value || null);
    else if (value) await SecureStore.setItemAsync('udayan-token', value, {keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK});
    else await SecureStore.deleteItemAsync('udayan-token');
  } catch {}
};
