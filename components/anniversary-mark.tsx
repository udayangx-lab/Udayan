import {useId} from 'react';
import {arch, bulbs, drape, eight, folds, rays, sun, years, zero} from '@/lib/anniversary-art';

const dots = (turn: number) => bulbs.filter((_, index) => index % 2 === turn).map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6"/>);

/**
 * Udayan's anniversary emblem: the logo's arch in gold, with ৮০ rising where the projector stands.
 * `draw` traces the numerals in gold thread before they fill, for the welcome.
 */
export default function AnniversaryMark({className = '', draw = false, label}: {className?: string; draw?: boolean; label?: string}) {
  const id = useId().replace(/\W/g, ''), url = (name: string) => `url(#${name}${id})`;
  const numerals = <><path d={eight}/><path d={zero}/></>;
  const curtain = <><path d={drape} fill={url('cloth')} stroke={url('foil')} strokeWidth="2.4"/><path d={folds} fill="none" stroke="#5C0613" strokeOpacity=".55" strokeWidth="3"/></>;
  const box = '-6 -4 452 350';
  // Built in layers, so the turning rays and the winking bulbs move as finished pictures and nothing is drawn again for them.
  // The shadow belongs to the still layer at the back, which has the emblem's whole outline.
  return <span className={`anniv-mark ${className}`} data-draw={draw || undefined} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <svg className="anniv-mark-back" viewBox={box}>
      <defs>
        <linearGradient id={'foil' + id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9A6414"/><stop offset=".16" stopColor="#F3CC72"/><stop offset=".3" stopColor="#FFF6D6"/><stop offset=".46" stopColor="#E7B24A"/><stop offset=".6" stopColor="#B97B1D"/><stop offset=".78" stopColor="#FCE6A4"/><stop offset="1" stopColor="#C48628"/></linearGradient>
        <radialGradient id={'glow' + id} gradientUnits="userSpaceOnUse" cx={sun.x} cy={sun.y - 60} r="260"><stop offset="0" stopColor="#E2402B"/><stop offset=".45" stopColor="#9E0E22"/><stop offset="1" stopColor="#4A0610"/></radialGradient>
        <clipPath id={'sky' + id} clipPathUnits="objectBoundingBox"><path transform={`scale(${1 / 452} ${1 / 350}) translate(6 4)`} d={arch(22, 32)}/></clipPath>
      </defs>
      <path d={arch(30)} fill="#2A0509" stroke={url('foil')} strokeWidth="7"/><path d={arch(22, 32)} fill={url('glow')}/><rect x="62" y="278" width="316" height="62" rx="14" fill="#2A0509" stroke="#2A0509" strokeWidth="5"/>
    </svg>
    <span className="anniv-mark-sky" style={{clipPath: url('sky')}}><svg className="anniv-mark-rays" viewBox={`${sun.x - 420} ${sun.y - 420} 840 840`}><defs><radialGradient id={'ray' + id} gradientUnits="userSpaceOnUse" cx={sun.x} cy={sun.y} r="330"><stop offset="0" stopColor="#FFE9A8" stopOpacity=".95"/><stop offset=".55" stopColor="#FFC850" stopOpacity=".5"/><stop offset="1" stopColor="#FFC850" stopOpacity=".12"/></radialGradient></defs><path d={rays} fill={url('ray')}/></svg></span>
    <svg viewBox={box}>
      <defs>
        <linearGradient id={'face' + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF8DC"/><stop offset=".38" stopColor="#FFD979"/><stop offset=".52" stopColor="#E0A038"/><stop offset=".6" stopColor="#F6CB6C"/><stop offset="1" stopColor="#B06F17"/></linearGradient>
        <linearGradient id={'cloth' + id} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7A0917"/><stop offset=".5" stopColor="#C6162C"/><stop offset="1" stopColor="#8E0B1C"/></linearGradient>
        <clipPath id={'in' + id}><path d={arch(22, 32)}/></clipPath><clipPath id={'num' + id}>{numerals}</clipPath>
      </defs>
      <g clipPath={url('in')}>{curtain}<g transform="translate(440 0) scale(-1 1)">{curtain}</g></g>
      <path d={arch(22, 32)} fill="none" stroke={url('foil')} strokeWidth="3"/>
      <g transform="translate(88 104) scale(.648)">
        <g className="anniv-mark-shade" transform="translate(0 7)" fill="#2A0408" opacity=".55">{numerals}</g>
        <g className="anniv-mark-face"><g fill={url('face')} stroke="#FFF3C9" strokeWidth="2">{numerals}</g>
          <g clipPath={url('num')} fill="none"><g stroke="#8A5312" strokeOpacity=".7" strokeWidth="13">{numerals}</g><g stroke="#FFEFC0" strokeWidth="9">{numerals}</g></g></g>
        {draw && <g className="anniv-mark-thread" fill="none" stroke="#FFE9A8" strokeWidth="4" strokeLinejoin="round"><path d={eight} pathLength="1"/><path d={zero} pathLength="1"/></g>}
      </g>
      <rect x="62" y="278" width="316" height="62" rx="14" fill="#2A0509" stroke={url('foil')} strokeWidth="5"/><rect x="70" y="286" width="300" height="46" rx="9" fill={url('foil')}/>
      <path d={years} transform={`translate(${sun.x} 316.2)`} fill="#3A0610"/>
    </svg>
    <svg className="anniv-mark-bulbs" viewBox={box} fill="#FFF3C9">{dots(0)}</svg><svg className="anniv-mark-bulbs late" viewBox={box} fill="#FFF3C9">{dots(1)}</svg>
  </span>;
}
