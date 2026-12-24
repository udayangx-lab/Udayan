import {useIsFocused} from 'expo-router/react-navigation';
import {useEffect, useRef} from 'react';
import {BackHandler, Platform} from 'react-native';

/** Android's back button or gesture, while this screen is the one in front. In the browser preview, Escape does the same. */
export function useBack(handler: () => boolean) {
  const focused = useIsFocused(), latest = useRef(handler);
  useEffect(() => {latest.current = handler;});
  useEffect(() => {
    if (!focused) return;
    if (Platform.OS === 'web') {const key = (event: KeyboardEvent) => {if (event.key === 'Escape') latest.current();}; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);}
    const listener = BackHandler.addEventListener('hardwareBackPress', () => latest.current());
    return () => listener.remove();
  }, [focused]);
}
