'use client';

import {useLayoutEffect, useRef, useState, type CSSProperties} from 'react';
import {MapPin} from 'lucide-react';
import {districtBox, hooghly, neighbours, project, rivers} from '@/lib/hooghly-map';
import type {Cinema} from '@/lib/data';
import type {Position} from './use-cinema-location';

// Orientation labels. Towns close to a cinema (Serampore, Chandannagar, Singur, Haripal) are left out so the pins stay readable.
// `wide` labels only appear when the map is at least 500 px wide; on phones they would crowd the pins or be cut off.
const places: {name: string; lat: number; lon: number; kind?: 'region' | 'city' | 'district' | 'river'; angle?: number; wide?: boolean}[] = [
  {name: 'HOOGHLY', lat: 23.03, lon: 88.13, kind: 'district', wide: true},
  {name: 'PURBA BARDHAMAN', lat: 23.33, lon: 87.98, kind: 'region'}, {name: 'NADIA', lat: 23.34, lon: 88.48, kind: 'region'},
  {name: 'HOWRAH', lat: 22.5, lon: 88.02, kind: 'region'},
  {name: 'Chinsurah', lat: 22.9006, lon: 88.3925, wide: true}, {name: 'Pandua', lat: 23.0803, lon: 88.2794, wide: true}, {name: 'Arambagh', lat: 22.8833, lon: 87.7833},
  {name: 'Khanakul', lat: 22.7131, lon: 87.8536}, {name: 'Kolkata', lat: 22.5726, lon: 88.3639, wide: true},
  {name: 'Hooghly River', lat: 23.03, lon: 88.47, kind: 'river', angle: 76, wide: true},
];

/** Fits the district into a box of `width`×`height` pixels, returning the transform from map units to pixels. */
function fit(width: number, height: number, padding: number) {
  const {x1, y1, x2, y2} = districtBox;
  const scale = Math.min((width - padding * 2) / (x2 - x1), (height - padding * 2) / (y2 - y1));
  return {scale, x: (width - (x2 - x1) * scale) / 2 - x1 * scale, y: (height - (y2 - y1) * scale) / 2 - y1 * scale};
}

/**
 * Hooghly district, drawn from simplified OpenStreetMap boundaries, with Udayan's two cinemas as buttons. Shapes scale
 * with a CSS transform; pins and labels are positioned with the same transform so they stay sharp and readable.
 */
export default function HooghlyMap({cinemas, selected, onPick, position}: {
  cinemas: Cinema[]; selected: number | null; onPick: (index: number) => void; position: Position | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({width: 0, height: 0});
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const update = () => setSize({width: element.clientWidth, height: element.clientHeight});
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const ready = size.width > 0;
  const t = ready ? fit(size.width, size.height, size.width < 500 ? 22 : 40) : {scale: 1, x: 0, y: 0};
  const pixel = (lat: number, lon: number) => { const [x, y] = project(lat, lon); return [x * t.scale + t.x, y * t.scale + t.y]; };
  const at = (lat: number, lon: number, angle?: number): CSSProperties => {
    const [x, y] = pixel(lat, lon);
    return {transform: `translate3d(${x}px, ${y}px, 0)`, ...(angle ? {'--angle': `${angle}deg`} as CSSProperties : {})};
  };
  const [yx, yy] = position ? pixel(position.latitude, position.longitude) : [-1, -1];
  const youInView = position && yx > 0 && yy > 0 && yx < size.width && yy < size.height;

  return <div className="dmap" ref={box} data-ready={ready}>
    <svg className="dmap-shapes" width={size.width} height={size.height} aria-hidden="true">
      <defs>
        <linearGradient id="dmap-fill" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#FFF5F6"/><stop offset="1" stopColor="#FFDDE2"/></linearGradient>
      </defs>
      <g style={{transform: `translate(${t.x}px, ${t.y}px) scale(${t.scale})`}}>
        {neighbours.map(shape => <path key={shape.name} d={shape.d} className="dmap-neighbour" vectorEffect="non-scaling-stroke"/>)}
        <path d={hooghly} className="dmap-district" fill="url(#dmap-fill)" vectorEffect="non-scaling-stroke"/>
        {rivers.map(river => <path key={river.name} d={river.d} className={river.name === 'Hooghly' ? 'dmap-river main' : 'dmap-river'} vectorEffect="non-scaling-stroke"/>)}
      </g>
    </svg>
    <div className="dmap-layer">
      {places.filter(place => !place.wide || size.width >= 500).map(place => <span key={place.name} className={`dmap-place ${place.kind || 'city'}`} style={at(place.lat, place.lon, place.angle)} aria-hidden="true">
        {!place.kind && <i/>}<span>{place.name}</span>
      </span>)}
      {youInView && <span className="dmap-you" style={at(position.latitude, position.longitude)}><i/><span>You</span></span>}
      {cinemas.map((cinema, index) => {
        const [x, y] = pixel(cinema.coordinates.latitude, cinema.coordinates.longitude);
        // Two pins close together label outwards (the northern one above, the southern one below) so labels never cover
        // the other pin; otherwise a label sits beside its pin, on the left near the right edge so it isn't cut off.
        const near = cinemas.some((other, i) => { const [ox, oy] = pixel(other.coordinates.latitude, other.coordinates.longitude); return i !== index && Math.abs(ox - x) < 170 && Math.abs(oy - y) < 90; });
        const north = cinemas.every(other => other.coordinates.latitude <= cinema.coordinates.latitude);
        const side = near ? (north ? 'above' : 'below') : x > size.width - 150 ? 'left' : 'right';
        return <button key={cinema.id} type="button" className="dmap-pin" data-selected={selected === index} data-side={side}
          aria-pressed={selected === index} style={at(cinema.coordinates.latitude, cinema.coordinates.longitude)} onClick={() => onPick(index)}
          aria-label={`Udayan ${cinema.name}: see its next shows`}>
          <span className="dmap-pin-dot"><MapPin size={16} aria-hidden="true"/></span>
          <span className="dmap-pin-label"><small>UDAYAN</small>{cinema.name}</span>
        </button>;
      })}
    </div>
    <a className="dmap-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
  </div>;
}
