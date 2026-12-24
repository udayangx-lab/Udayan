import {useId} from 'react';
import {useWindowDimensions} from 'react-native';
import Svg, {Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop} from 'react-native-svg';

const swags = 5, drop = 30;
/**
 * Udayan's velvet valance. Pleats fall from the rail and melt into soft drapes that hang from tassel to tassel, ending in
 * a gold hem, all as one piece of cloth. `solid` is how far down it is unbroken, so buttons can sit on it.
 */
export function Valance({solid}: {solid: number}) {
  const {width} = useWindowDimensions(), id = useId().replace(/\W/g, ''), w = width / swags, height = solid + drop + 16, pleats = 15, pleat = width / pleats;
  /** The hem's curve, moved up by `lift` and flattened by `ease`: every drape line is a copy of it. */
  const line = (lift = 0, ease = 1, start = true) => `${start ? `M0 ${solid - lift} ` : `V${solid - lift} `}${Array.from({length: swags}, (_, i) => `Q${(i + .5) * w} ${solid - lift + drop * 2 * ease} ${(i + 1) * w} ${solid - lift}`).join(' ')}`;
  const cloth = `M0 0 ${line(0, 1, false)} V0 Z`;
  return <Svg width={width} height={height}><Defs><ClipPath id={`c${id}`}><Path d={cloth}/></ClipPath>
      <LinearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#8A0A1B"/><Stop offset=".5" stopColor="#B80E24"/><Stop offset="1" stopColor="#DA142D"/></LinearGradient>
      <LinearGradient id={`p${id}`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#4A040F" stopOpacity=".55"/><Stop offset=".32" stopColor="#8A0A1B" stopOpacity="0"/><Stop offset=".56" stopColor="#FF5B6E" stopOpacity=".34"/><Stop offset=".78" stopColor="#8A0A1B" stopOpacity="0"/><Stop offset="1" stopColor="#4A040F" stopOpacity=".55"/></LinearGradient>
      <LinearGradient id={`m${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#B80E24" stopOpacity="0"/><Stop offset=".5" stopColor="#BE1026" stopOpacity=".28"/><Stop offset=".86" stopColor="#C61128" stopOpacity="1"/><Stop offset="1" stopColor="#D2132B" stopOpacity="1"/></LinearGradient>
      <LinearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="0">{[0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map((at, i) => <Stop key={at} offset={at} stopColor={i % 2 ? '#FFE99A' : '#E99A1C'}/>)}</LinearGradient></Defs>
    <Path d={`M0 0 V6 ${line(-7, 1, false)} V0 Z`} fill="#1A0205" opacity={.24}/>
    <G clipPath={`url(#c${id})`}><Rect width={width} height={height} fill={`url(#b${id})`}/>
      {Array.from({length: pleats}, (_, i) => <Rect key={i} x={i * pleat} y={0} width={pleat + .5} height={height} fill={`url(#p${id})`}/>)}
      <Rect width={width} height={solid + 4} fill={`url(#m${id})`}/><Rect y={solid + 3.5} width={width} height={drop + 14} fill="#D2132B"/>
      {[[30, .16], [23, .34], [15.5, .55], [8, .78]].map(([lift, ease]) => <G key={lift}><Path d={line(lift, ease)} fill="none" stroke="#6E0716" strokeOpacity={.2 + ease * .3} strokeWidth={5}/><Path d={line(lift - 4, ease)} fill="none" stroke="#FF7485" strokeOpacity={.12 + ease * .24} strokeWidth={2.4}/></G>)}
      {Array.from({length: swags + 1}, (_, i) => <Path key={i} d={`M${i * w - 15} ${solid - 34} Q${i * w - 2} ${solid - 12} ${i * w} ${solid + 2} Q${i * w + 2} ${solid - 12} ${i * w + 15} ${solid - 34} Z`} fill="#5C0613" opacity={.3}/>)}</G>
    <Path d={line(1.5)} fill="none" stroke={`url(#g${id})`} strokeWidth={4}/><Path d={line(.4)} fill="none" stroke="#FFF3C4" strokeOpacity={.65} strokeWidth={.9}/>
    {Array.from({length: swags - 1}, (_, i) => <G key={i} transform={`translate(${(i + 1) * w} ${solid - 1})`}><Path d="M-3.200 4 L-5.500 18 Q0 20.500 5.500 18 L3.200 4 Z" fill="#E99A1C"/><Path d="M-2 6 L-3.300 17.500 M0 6 V18.500 M2 6 L3.300 17.500" stroke="#FFEBA6" strokeWidth={.9}/><Rect x={-4} y={3.500} width={8} height={2.600} rx={1.300} fill="#FFF0B8"/><Circle r={5} fill="#F6B72C"/><Circle cx={-1.500} cy={-1.500} r={1.800} fill="#FFF6D2"/></G>)}</Svg>;
}
