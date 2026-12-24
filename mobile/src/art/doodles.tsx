import {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {G, Path} from 'react-native-svg';

// Hand-drawn cinema doodles: single pen strokes on a 48 × 48 grid, slightly uneven on purpose. They mark each section
// and drift across the coloured backgrounds. The second stroke, where there is one, is the gold accent.
const drawings = {
  popcorn: ['M12 20 C13 30 14 37 16 43 C21 44.500 28 44.400 32.500 43 C34 36 35.500 28 36 20 M10 20 C19 21.500 29 21.300 38 19.800 M20.500 22 L22 42.500 M28 22 L27 42.500', 'M13 18 C8 14 13 8 18 11 C19 4.500 28 4 30 10 C36 7 41 13 35 18'],
  reel: ['M24 6 C35 5.500 43 14 42.500 24 C42 35 34 42.500 24 42.500 C13 42.500 5.800 34 6 24 C6.200 13.500 14 6.300 24 6 M24 42.500 C32 45 39 45 45 42', 'M24 11.500 a4 4 0 1 0 .1 0 M34 20 a4 4 0 1 0 .1 0 M30 31 a4 4 0 1 0 .1 0 M18 31 a4 4 0 1 0 .1 0 M14 20 a4 4 0 1 0 .1 0'],
  ticket: ['M6 16 C18 14.500 30 14.300 42 15.500 C42.300 18 42 19.500 42 20.500 C38.500 21 38.500 27 42 27.500 C42.200 30 42 32 42 33.500 C30 34.500 18 34.500 6 33.500 C5.800 31 6 29 6 27.500 C9.500 27 9.500 21 6 20.500 C5.800 19 5.900 17 6 16 M31 17.500 V20 M31 23.500 V26 M31 29.500 V32', 'M18 20 L19.600 23.300 L23.200 23.700 L20.500 26 L21.300 29.600 L18 27.700 L14.800 29.600 L15.600 26 L12.900 23.700 L16.400 23.300 Z'],
  clapper: ['M7 21 C18 20 30 20 41 20.700 C41.500 28 41.300 35 40.500 41.500 C29 42.700 18 42.600 7.500 41.800 C6.700 35 6.700 28 7 21 M7 20.500 L5.500 13.500 C16 10.300 27 7.500 38.500 5.500 L40 12 C29 14.500 18 17.500 7 20.500', 'M13 11.500 L17.500 17 M22 9 L26.500 14.700 M31 7 L35 12.600 M21 27 L29 31.300 L21.300 35.500 Z'],
  glasses: ['M5 18 C10 16.500 17 16.500 21.500 18 C22 24 21 30.500 15.500 31.500 C8.500 32.500 5 27 5 18 M27 18 C32 16.500 38.500 16.500 43 18 C43.200 27 39.500 32.500 32.500 31.500 C27.500 30.500 26.500 24 27 18 M21.500 20 C23 18.800 25.300 18.800 27 20 M5 18 L9 12 M43 18 L39 12', 'M9.500 21 L13 20.500 M31.500 21 L35 20.500'],
  cup: ['M13 17 C14 26 15 35 16.500 43 C21.500 44.200 27 44.200 32 43 C33.300 35 34.500 26 35 17 M10.500 16.800 C19 17.800 29 17.800 37.500 16.600 M12 12.500 C20 11.500 28.500 11.500 36 12.300 L37.500 16.600 M10.500 16.800 L12 12.500', 'M25 11.500 L27.500 4.500 L33.500 3.500 M15 27 C21 28.500 27.500 28.500 33.500 27'],
  coffee: ['M9 20 C9 31 12 40 22 40 C32 40 34.500 31 34.500 20 C26 21 17.500 21 9 20 M34.500 23 C42 21.500 42.500 33 32.500 33 M6 43.500 C17 45 28 45 38 43.300', 'M16 15 C14 12 18 10 16 6 M22.500 15 C20.500 12 24.500 10 22.500 6 M29 15 C27 12 31 10 29 6'],
  star: ['M24 6 L29 18 L42 19 L32 27.500 L35.300 40.500 L24 33.500 L12.800 40.500 L16 27.500 L6 19 L19 18 Z', ''],
  spark: ['M24 7 C25 18 30 23 41 24 C30 25 25 30 24 41 C23 30 18 25 7 24 C18 23 23 18 24 7 Z', ''],
  seat: ['M13 26 C12 18 12.300 12 14 7.500 C20 6 28 6 34 7.500 C35.700 12 36 18 35 26 M8 21 C5 21 4.500 25 6.500 27 L8.500 38.500 C18 39.700 30 39.700 39.500 38.500 L41.500 27 C43.500 25 43 21 40 21 C37.500 21 36.500 23 36 27.500 C28 28.800 20 28.800 12 27.500 C11.500 23 10.500 21 8 21 M12 39 V43 M36 39 V43', 'M19 13 C22 12.300 26 12.300 29 13'],
  pin: ['M24 43 C17 33 10 27 10 18.500 C10 10.500 16 5.500 24 5.500 C32 5.500 38 10.500 38 18.500 C38 27 31 33 24 43 Z', 'M24 13 a5.500 5.500 0 1 0 .1 0'],
  pen: ['M9 39 L12 29.500 L33 8 C36 5.500 42 11 39.500 14.500 L18.500 36 Z M29.500 11.800 L36 18', 'M22 42 C28 40 32 44.500 39 41.500'],
  note: ['M17 36 C17 41 7.500 42.500 7.500 37 C7.500 32.500 15 31.500 17 35 V11 C24 10.500 32 8.500 38.500 6 V30 C38.500 35.500 29 37 29 31.500 C29 27 36.500 26 38.500 29.500', 'M17 18 C24 17.300 32 15.500 38.500 13'],
  camera: ['M6 21 C14 20 24 20 31 20.800 C32 27 32 34 31 40 C23 41 14 41 6.500 40 C5.500 34 5.300 27 6 21 M31.500 28 L42 22 V39 L31.500 33.500', 'M13 7 a6 6 0 1 0 .1 0 M25.500 8.500 a5.300 5.300 0 1 0 .1 0'],
  film: ['M5 14 C16 20 30 8 43 14 V34 C30 28 16 40 5 34 Z', 'M10 19 V22 M17.500 19.500 V22.500 M25 17.500 V20.500 M32.500 16 V19 M39 17 V20 M10 30 V33 M17.500 32.500 V35.500 M25 29.500 V32.500 M32.500 27.500 V30.500 M39 28 V31'],
  heart: ['M24 41 C12 32 5.500 25 6 17 C6.500 9 18 6.500 24 15.500 C30 6.500 41.500 9 42 17 C42.500 25 36 32 24 41 Z', ''],
  swirl: ['M5 28 C10 17 18 18 18 26 C18 33 9.500 32 12 24 C15 14.500 28 15 28.500 24 C29 31 20.500 31 23 23.500 C26 14.500 38 14 43 21', ''],
} as const;
export type DoodleName = keyof typeof drawings;

export function Doodle({name, size = 30, color, accent, weight = 2.6}: {name: DoodleName; size?: number; color: string; accent?: string; weight?: number}) {
  const [main, extra] = drawings[name];
  return <Svg width={size} height={size} viewBox="0 0 48 48"><Path d={main} fill="none" stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round"/>{extra ? <Path d={extra} fill="none" stroke={accent || color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round"/> : null}</Svg>;
}

/** Name, then where it sits (0 to 1 across and down), its size and its tilt. */
export type Placed = [DoodleName, number, number, number, number];
export const scatter: Record<'wide' | 'edges' | 'card' | 'top', Placed[]> = {
  wide: [['popcorn', .9, .1, 50, 14], ['spark', .72, .05, 20, 0], ['reel', .05, .3, 46, -12], ['star', .95, .42, 26, 18], ['ticket', .04, .66, 48, 20], ['glasses', .93, .74, 50, -14], ['spark', .1, .9, 22, 10], ['clapper', .66, .95, 44, 10]],
  edges: [['film', .93, .08, 52, 12], ['spark', .06, .14, 20, 0], ['note', .03, .55, 34, -10], ['star', .96, .62, 24, 12], ['cup', .9, .96, 42, 10]],
  card: [['reel', .84, .13, 66, 10], ['spark', .64, .09, 22, 0], ['popcorn', .9, .33, 50, 14], ['star', .68, .24, 22, 10], ['clapper', .87, .885, 56, 8], ['spark', .7, .92, 18, 0], ['ticket', .55, .9, 44, -14]],
  top: [['clapper', .76, .45, 44, 12], ['spark', .62, .37, 20, 0], ['popcorn', .92, .5, 48, -10], ['star', .85, .35, 20, 14]],
};
/** Doodles spread over whatever box they are put in, drawn in one go so they cost almost nothing. */
export function DoodleField({items, color, opacity = .2}: {items: Placed[]; color: string; opacity?: number}) {
  const [box, setBox] = useState({width: 0, height: 0});
  return <View onLayout={event => {const {width, height} = event.nativeEvent.layout; setBox({width, height});}} style={[StyleSheet.absoluteFill, {opacity, overflow: 'hidden', pointerEvents: 'none'}]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {box.width > 0 && <Svg width={box.width} height={box.height}>{items.map(([name, x, y, size, tilt], i) => <G key={i} transform={`translate(${x * box.width - size / 2} ${y * box.height - size / 2}) scale(${size / 48}) rotate(${tilt} 24 24)`}><Path d={drawings[name].join(' ')} fill="none" stroke={color} strokeWidth={size > 40 ? 2 : 2.6} strokeLinecap="round" strokeLinejoin="round"/></G>)}</Svg>}</View>;
}
/** A quick brush line under a title. */
export const Underline = ({width = 74, color}: {width?: number; color: string}) => <Svg width={width} height={9} viewBox="0 0 74 9"><Path d="M2 6 C14 2.500 27 2 39 3.400 C50 4.700 62 4.400 72 2.200" fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round"/></Svg>;
