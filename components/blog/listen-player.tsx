'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
import {Headphones, Pause, Play, RotateCcw, RotateCw} from 'lucide-react';

const speeds = [1, 1.25, 1.5, 2, 0.75];
const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** "Listen to this story": the spoken version of a post. */
export default function ListenPlayer({src, durationMs, title, image}: {src: string; durationMs: number; title: string; image?: string}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(durationMs / 1000);
  const [speed, setSpeed] = useState(1);
  const key = `udayan-listen:${src.split('?')[0]}`;

  // A waveform drawn from the address, so each story has its own shape.
  const bars = useMemo(() => {
    let seed = 0; for (const c of src) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    return Array.from({length: 56}, (_, i) => {
      seed = (seed * 1103515245 + 12345) >>> 0;
      const wave = Math.sin(i / 3.2) * .22 + Math.sin(i / 1.7) * .12;
      return Math.round((.38 + wave + (seed % 1000) / 1000 * .4) * 100);
    });
  }, [src]);

  useEffect(() => {
    const saved = Number(localStorage.getItem(key));
    if (saved > 5 && saved < durationMs / 1000 - 10) setTime(saved);
  }, [key, durationMs]);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const tick = () => { setTime(el.currentTime); if (Math.round(el.currentTime) % 5 === 0) localStorage.setItem(key, String(el.currentTime)); };
    const ended = () => { setPlaying(false); localStorage.removeItem(key); };
    const events: [string, () => void][] = [['timeupdate', tick], ['play', () => setPlaying(true)], ['pause', () => setPlaying(false)], ['ended', ended],
      ['waiting', () => setLoading(true)], ['playing', () => setLoading(false)], ['canplay', () => setLoading(false)],
      ['loadedmetadata', () => { if (Number.isFinite(el.duration)) setDuration(el.duration); }]];
    events.forEach(([name, fn]) => el.addEventListener(name, fn));
    return () => events.forEach(([name, fn]) => el.removeEventListener(name, fn));
  }, [key]);

  const seek = (to: number) => {
    const el = audio.current; if (!el) return;
    const next = Math.min(Math.max(0, to), duration);
    el.currentTime = next; setTime(next);
  };
  const toggle = async () => {
    const el = audio.current; if (!el) return;
    if (!el.paused) return el.pause();
    if (el.currentTime === 0 && time > 0) el.currentTime = time;
    el.playbackRate = speed;
    setLoading(true);
    try { await el.play(); } catch { setLoading(false); }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({title, artist: 'Udayan Cinema', album: 'The Udayan blog', artwork: image ? [{src: image, sizes: '1200x630', type: 'image/png'}] : []});
      navigator.mediaSession.setActionHandler('seekbackward', () => seek(el.currentTime - 15));
      navigator.mediaSession.setActionHandler('seekforward', () => seek(el.currentTime + 15));
    }
  };
  const nextSpeed = () => {
    const value = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    setSpeed(value);
    if (audio.current) audio.current.playbackRate = value;
  };

  const progress = duration ? Math.min(100, time / duration * 100) : 0;
  return <section className={`listen${playing ? ' playing' : ''}`} aria-label="Listen to this story">
    <button type="button" className="listen-play" onClick={toggle} aria-label={playing ? 'Pause' : time > 0 ? 'Resume listening' : 'Play the audio version'}>
      {playing ? <Pause size={24} fill="currentColor"/> : <Play size={24} fill="currentColor"/>}
      {loading && <span className="listen-spinner" aria-hidden="true"/>}
    </button>
    <div className="listen-main">
      <div className="listen-head">
        <span className="listen-eyebrow"><Headphones size={15}/>Listen to this story</span>
        <span className="listen-meta">{Math.max(1, Math.round(duration / 60))} min · read by an AI voice</span>
      </div>
      <div className="listen-wave" style={{'--p': `${progress}%`} as React.CSSProperties}>
        <div className="listen-bars" aria-hidden="true">{bars.map((height, i) => <i key={i} style={{height: `${height}%`, animationDelay: `${(i % 7) * -.13}s`}} className={i / bars.length * 100 < progress ? 'done' : ''}/>)}</div>
        <input type="range" min={0} max={Math.max(1, Math.round(duration))} step={1} value={Math.round(time)} onChange={event => seek(Number(event.target.value))}
          aria-label="Position" aria-valuetext={`${clock(time)} of ${clock(duration)}`}/>
      </div>
      <div className="listen-controls">
        <time>{clock(time)}</time>
        <div>
          <button type="button" onClick={() => seek(time - 15)} aria-label="Back 15 seconds"><RotateCcw size={17}/><small>15</small></button>
          <button type="button" className="listen-speed" onClick={nextSpeed} aria-label={`Playback speed ${speed} times. Change speed`}>{speed}×</button>
          <button type="button" onClick={() => seek(time + 15)} aria-label="Forward 15 seconds"><RotateCw size={17}/><small>15</small></button>
        </div>
        <time>{clock(duration)}</time>
      </div>
    </div>
    <audio ref={audio} src={src} preload="none"/>
  </section>;
}
