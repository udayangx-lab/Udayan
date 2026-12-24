import {useEffect, useRef, type ReactNode} from 'react';
import {View} from 'react-native';
import Animated, {cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue} from 'react-native-reanimated';
import Svg, {Circle, ClipPath, Defs, Ellipse, G, Path, Rect} from 'react-native-svg';
import {useCalm} from '@/lib/motion';

// How was it? Five popcorn tubs, from an empty one in tears to an overflowing one in 3D glasses, on a 72 × 84 grid.
const ink = '#1B1216', red = '#E3122D', deep = '#B00C22', gold = '#FFC81E', butter = '#FFE9A8', cream = '#FFF9E8', tear = '#3BA4E8';
const tub = 'M9 34 H63 L57.500 75 Q56.800 80 52 80 H20 Q15.200 80 14.500 75 Z';
const Corn = ({at, r = 7}: {at: [number, number][]; r?: number}) => <>{at.map(([x, y], i) => <G key={i}><Circle cx={x} cy={y} r={r} fill={i % 3 === 1 ? butter : cream} stroke={gold} strokeWidth={2.2}/><Path d={`M${x - r * .4} ${y + 1} q${r * .4} ${-r * .5} ${r * .8} 0`} stroke={gold} strokeWidth={1.5} strokeLinecap="round" fill="none"/></G>)}</>;
const Eye = ({x, y = 52, r = 3.6}: {x: number; y?: number; r?: number}) => <G><Circle cx={x} cy={y} r={r} fill={ink}/><Circle cx={x + 1.2} cy={y - 1.3} r={1.15} fill="#fff"/></G>;
const Line = ({d, w = 3, color = ink}: {d: string; w?: number; color?: string}) => <Path d={d} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none"/>;

const heaps: ReactNode[] = [
  <Corn key="corn0" at={[[61, 77]]} r={5.5}/>,
  <Corn key="corn1" at={[[27, 32], [44, 33]]} r={6.5}/>,
  <Corn key="corn2" at={[[18, 31], [31, 28], [44, 28], [55, 31]]}/>,
  <Corn key="corn3" at={[[25, 21], [38, 18], [49, 22], [16, 30], [30, 29], [43, 29], [56, 30]]}/>,
  <Corn key="corn4" at={[[29, 12], [43, 12], [20, 20], [36, 19], [52, 20], [13, 29], [28, 28], [43, 28], [59, 29]]}/>,
];
const faces: ReactNode[] = [
  // Poor: eyes screwed shut, crying
  <G key="face0"><Line d="M20.500 50 L28.500 45.500"/><Line d="M51.500 50 L43.500 45.500"/><Line d="M22 54 Q26 57.500 30 54"/><Line d="M42 54 Q46 57.500 50 54"/><Line d="M28 70 Q36 61.500 44 70"/><Path d="M25 58 Q21.500 64 25 66.500 Q28.500 64 25 58 Z M47 58 Q43.500 64 47 66.500 Q50.500 64 47 58 Z" fill={tear}/></G>,
  // Fair: worried, a small frown
  <G key="face1"><Line d="M21 47.500 L29 45"/><Line d="M51 47.500 L43 45"/><Eye x={26} y={54}/><Eye x={46} y={54}/><Line d="M30 68 Q36 63.500 42 68"/></G>,
  // Good: calm, the start of a smile
  <G key="face2"><Eye x={26}/><Eye x={46}/><Line d="M29 65 Q36 68.500 43 65"/></G>,
  // Very good: a proper smile and rosy cheeks
  <G key="face3"><Ellipse cx={20.500} cy={61} rx={4} ry={2.600} fill="#FF8FA0"/><Ellipse cx={51.500} cy={61} rx={4} ry={2.600} fill="#FF8FA0"/><Eye x={26} r={4}/><Eye x={46} r={4}/><Line d="M27 62 Q36 73 45 62"/></G>,
  // Excellent: 3D glasses and a great laugh
  <G key="face4"><Path d="M15.500 45 H56.500 L55.500 55.500 Q55 59 51.500 59 H43.500 Q40 59 39 55.500 Q36 51.500 33 55.500 Q32 59 28.500 59 H20.500 Q17 59 16.500 55.500 Z" fill={ink}/><Rect x={19.500} y={48.500} width={12} height={7} rx={2} fill="#FF4D63"/><Rect x={40.500} y={48.500} width={12} height={7} rx={2} fill="#35B8F2"/><Path d="M26.500 62.500 H45.500 Q45 74 36 74 Q27 74 26.500 62.500 Z" fill={ink}/><Path d="M30 70.500 Q36 66.500 42 70.500 Q39.500 74 36 74 Q32.500 74 30 70.500 Z" fill="#FF5468"/></G>,
];
function Tub({mood}: {mood: number}) {
  return <Svg width="100%" height="100%" viewBox="0 0 72 84"><Defs><ClipPath id={`tub${mood}`}><Path d={tub}/></ClipPath></Defs>
    {mood > 0 && heaps[mood]}<Path d={tub} fill="#fff"/><G clipPath={`url(#tub${mood})`}><Path d="M4 30 H15 L20 82 H10 Z M68 30 H57 L52 82 H62 Z" fill={red}/><Path d="M22.500 30 H28 L29.500 42 H24 Z M49.500 30 H44 L42.500 42 H48 Z M33.500 30 H38.500 V42 H33.500 Z" fill={red}/><Rect x={5} y={33} width={62} height={3.500} fill={deep} opacity={.22}/></G><Path d={tub} fill="none" stroke={deep} strokeWidth={2.4} strokeLinejoin="round"/>{mood === 0 && heaps[0]}{faces[mood]}</Svg>;
}
/** A kernel that jumps out of the happiest tub. */
function Kernel({index, pop, size}: {index: number; pop: SharedValue<number>; size: number}) {
  const side = [-1, 1, -.35, .5][index], high = [.62, .7, .95, .85][index];
  const style = useAnimatedStyle(() => ({opacity: pop.value > 0 && pop.value < 1 ? 1 - pop.value ** 3 : 0, transform: [{translateX: side * size * .72 * pop.value}, {translateY: -size * high * Math.sin(pop.value * Math.PI * .72)}, {rotate: `${side * 220 * pop.value}deg`}]}));
  return <Animated.View style={[{position: 'absolute', left: size / 2 - 5, top: size * .18, width: 10, height: 10, borderRadius: 5, backgroundColor: cream, borderWidth: 2, borderColor: gold}, style]}/>;
}
/** One mood. When it is chosen it acts the part: the sad ones droop and shake, the happy ones jump. */
export function PopcornMood({mood, on, quiet, size}: {/** 0 sad to 4 delighted. */ mood: number; on: boolean; /** Another one is chosen. */ quiet: boolean; size: number}) {
  const calm = useCalm(), was = useRef(on), up = useSharedValue(0), lean = useSharedValue(0), grow = useSharedValue(on ? 1 : 0), pop = useSharedValue(0), dim = useSharedValue(quiet ? .42 : 1);
  useEffect(() => {dim.value = withTiming(quiet ? .42 : 1, {duration: 200});}, [dim, quiet]);
  useEffect(() => {
    if (was.current === on) return;
    was.current = on; grow.value = withSpring(on ? 1 : 0, {mass: 1, damping: 12, stiffness: 200});
    if (!on || calm) return;
    const to = (value: number, duration: number) => withTiming(value, {duration, easing: Easing.inOut(Easing.sin)});
    if (mood < 2) {up.value = withSequence(to(3, 160), withDelay(420, to(0, 260))); lean.value = withSequence(to(-7, 120), to(7, 130), to(-5, 120), to(5, 120), to(0, 140));}
    else if (mood === 2) lean.value = withSequence(to(-6, 170), to(6, 230), to(0, 190));
    else {
      const jump = (height: number) => [withTiming(-height, {duration: 170, easing: Easing.out(Easing.quad)}), withTiming(0, {duration: 170, easing: Easing.in(Easing.quad)})];
      up.value = withSequence(...jump(size * .24), ...(mood === 4 ? jump(size * .13) : [])); lean.value = withSequence(to(-8, 150), to(8, 190), to(0, 170));
      if (mood === 4) {pop.value = 0; pop.value = withDelay(120, withTiming(1, {duration: 820, easing: Easing.out(Easing.quad)}));}
    }
  }, [calm, grow, lean, mood, on, pop, size, up]);
  useEffect(() => () => {for (const value of [up, lean, grow, pop, dim]) cancelAnimation(value);}, [dim, grow, lean, pop, up]);
  const style = useAnimatedStyle(() => ({opacity: dim.value, transform: [{translateY: up.value}, {rotate: `${lean.value}deg`}, {scale: .9 + .16 * grow.value}]}));
  return <View style={{width: size, height: size * 84 / 72}}>{mood === 4 && [0, 1, 2, 3].map(i => <Kernel key={i} index={i} pop={pop} size={size}/>)}<Animated.View style={[{flex: 1, transformOrigin: 'center bottom'}, style]}><Tub mood={mood}/></Animated.View></View>;
}
