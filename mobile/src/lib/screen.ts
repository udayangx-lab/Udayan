import {useState} from 'react';
import {useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const sideways = ({width, height}: {width: number; height: number}) => width > height && height < 600;
/** Keeps the last answer from before a phone was turned. Only trailers turn, and the page behind them shouldn't be laid out again for it. */
function useUpright<Value>(now: Value, turned: boolean, same: (a: Value, b: Value) => boolean) {
  const [held, setHeld] = useState(now);
  if (!turned && !same(held, now)) {setHeld(now); return now;}
  return held;
}
export const useScreen = () => {const now = useWindowDimensions(); return useUpright(now, sideways(now), (a, b) => a.width === b.width && a.height === b.height);};
export const useInsets = () => {const now = useSafeAreaInsets(), size = useWindowDimensions(); return useUpright(now, sideways(size), (a, b) => a.top === b.top && a.bottom === b.bottom && a.left === b.left && a.right === b.right);};
