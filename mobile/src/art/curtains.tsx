import {useId} from 'react';
import Svg, {Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop} from 'react-native-svg';
import {useParty} from '@/lib/party';
import {useScreen} from '@/lib/screen';

const swags = 5, drop = 30;
/** The cloth: its shade from the rail down, the shadow and light in each pleat, where the pleats melt, the drapes, and the gold of the hem. */
const ruby = {fall: ['#8A0A1B', '#B80E24', '#DA142D'], shadow: '#4A040F', side: '#8A0A1B', light: '#FF5B6E', shine: .34, melt: ['#B80E24', '#BE1026', '#C61128', '#D2132B'], fold: '#6E0716', edge: '#FF7485', hem: ['#E99A1C', '#FFE99A']};
/** For the 80th anniversary. */
const night: typeof ruby = {fall: ['#33040D', '#5E0A18', '#8A1024'], shadow: '#1A0206', side: '#4A0812', light: '#F08A6E', shine: .24, melt: ['#5E0A18', '#650B1A', '#6E0C1C', '#7A0E20'], fold: '#2A0308', edge: '#E8877A', hem: ['#B97B1D', '#FFF3C9']};
/**
 * Udayan's velvet valance. Pleats fall from the rail and melt into soft drapes that hang from tassel to tassel, ending in
 * a gold hem, all as one piece of cloth. `solid` is how far down it is unbroken, so buttons can sit on it.
 */
export function Valance({solid, gala}: {solid: number; /** In the anniversary's velvet whatever the day. */ gala?: boolean}) {
  const {on} = useParty(), dye = gala || on ? night : ruby;
  const {width} = useScreen(), id = useId().replace(/\W/g, ''), w = width / swags, height = solid + drop + 16, pleats = 15, pleat = width / pleats;
  /** The hem's curve, moved up by `lift` and flattened by `ease`: every drape line is a copy of it. */
  const line = (lift = 0, ease = 1, start = true) => `${start ? `M0 ${solid - lift} ` : `V${solid - lift} `}${Array.from({length: swags}, (_, i) => `Q${(i + .5) * w} ${solid - lift + drop * 2 * ease} ${(i + 1) * w} ${solid - lift}`).join(' ')}`;
  const cloth = `M0 0 ${line(0, 1, false)} V0 Z`;
  return <Svg width={width} height={height}><Defs><ClipPath id={`c${id}`}><Path d={cloth}/></ClipPath>
      <LinearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={dye.fall[0]}/><Stop offset="0.5" stopColor={dye.fall[1]}/><Stop offset="1" stopColor={dye.fall[2]}/></LinearGradient>
      <LinearGradient id={`p${id}`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={dye.shadow} stopOpacity=".55"/><Stop offset="0.32" stopColor={dye.side} stopOpacity="0"/><Stop offset="0.56" stopColor={dye.light} stopOpacity={dye.shine}/><Stop offset="0.78" stopColor={dye.side} stopOpacity="0"/><Stop offset="1" stopColor={dye.shadow} stopOpacity=".55"/></LinearGradient>
      <LinearGradient id={`m${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={dye.melt[0]} stopOpacity="0"/><Stop offset="0.5" stopColor={dye.melt[1]} stopOpacity=".28"/><Stop offset="0.86" stopColor={dye.melt[2]} stopOpacity="1"/><Stop offset="1" stopColor={dye.melt[3]} stopOpacity="1"/></LinearGradient>
      <LinearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="0">{[0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map((at, i) => <Stop key={at} offset={at} stopColor={dye.hem[i % 2]}/>)}</LinearGradient></Defs>
    <Path d={`M0 0 V6 ${line(-7, 1, false)} V0 Z`} fill="#1A0205" opacity={.24}/>
    <G clipPath={`url(#c${id})`}><Rect width={width} height={height} fill={`url(#b${id})`}/>
      {Array.from({length: pleats}, (_, i) => <Rect key={i} x={i * pleat} y={0} width={pleat + .5} height={height} fill={`url(#p${id})`}/>)}
      <Rect width={width} height={solid + 4} fill={`url(#m${id})`}/><Rect y={solid + 3.5} width={width} height={drop + 14} fill={dye.melt[3]}/>
      {[[30, .16], [23, .34], [15.5, .55], [8, .78]].map(([lift, ease]) => <G key={lift}><Path d={line(lift, ease)} fill="none" stroke={dye.fold} strokeOpacity={.2 + ease * .3} strokeWidth={5}/><Path d={line(lift - 4, ease)} fill="none" stroke={dye.edge} strokeOpacity={.12 + ease * .24} strokeWidth={2.4}/></G>)}
      {Array.from({length: swags + 1}, (_, i) => <Path key={i} d={`M${i * w - 15} ${solid - 34} Q${i * w - 2} ${solid - 12} ${i * w} ${solid + 2} Q${i * w + 2} ${solid - 12} ${i * w + 15} ${solid - 34} Z`} fill="#5C0613" opacity={.3}/>)}</G>
    <Path d={line(1.5)} fill="none" stroke={`url(#g${id})`} strokeWidth={4}/><Path d={line(.4)} fill="none" stroke="#FFF3C4" strokeOpacity={.65} strokeWidth={.9}/>
    {Array.from({length: swags - 1}, (_, i) => <G key={i} transform={`translate(${(i + 1) * w} ${solid - 1})`}><Path d="M-3.200 4 L-5.500 18 Q0 20.500 5.500 18 L3.200 4 Z" fill="#E99A1C"/><Path d="M-2 6 L-3.300 17.500 M0 6 V18.500 M2 6 L3.300 17.500" stroke="#FFEBA6" strokeWidth={.9}/><Rect x={-4} y={3.500} width={8} height={2.600} rx={1.300} fill="#FFF0B8"/><Circle r={5} fill="#F6B72C"/><Circle cx={-1.500} cy={-1.500} r={1.800} fill="#FFF6D2"/></G>)}</Svg>;
}
