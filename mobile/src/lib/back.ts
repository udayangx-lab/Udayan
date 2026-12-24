import {useFocusEffect} from 'expo-router';
import {useIsFocused} from 'expo-router/react-navigation';
import {useCallback, useEffect, useRef} from 'react';
import {BackHandler, Platform, type ScrollViewInstance} from 'react-native';
import {useAnimatedRef} from 'react-native-reanimated';

/** For a tab's main scroll view: the tab starts from the top each time someone comes to it from another screen. */
export function useFromTop() {
  const view = useAnimatedRef<ScrollViewInstance>();
  useFocusEffect(useCallback(() => {view.current?.scrollTo({y: 0, animated: false});}, [view]));
  return view;
}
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
