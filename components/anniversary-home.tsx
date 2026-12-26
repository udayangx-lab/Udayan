import {ArrowRight} from 'lucide-react';
import type {Milestone} from '@/lib/data';
import type {AnniversaryWords} from '@/lib/anniversary';
import AnniversaryMark from './anniversary-mark';
import {Bunch} from './anniversary-balloons';
import FoilWords from './foil-words';
import {Lines} from './rich-text';
import {MotionLink as Link} from './site-motion';

const bengali = (text: string) => /[ঀ-৿]/.test(text);

/** The home page's opening words for the day, in the same places as the usual ones. */
export function AnniversaryIntro({words}: {words: AnniversaryWords}) {
  return <>
    <div className="anniv-hero-mark"><Bunch className="left"/><Bunch className="right"/><AnniversaryMark label="80 years of Udayan Cinema, entertaining since 1946"/></div>
    <p className={bengali(words.bengali) ? 'hero-accent bengali' : 'hero-accent'} lang={bengali(words.bengali) ? 'bn' : undefined}>{words.bengali}<span aria-hidden="true"/></p>
    <FoilWords><Lines text={words.heroHeading}/></FoilWords>
    <p className={bengali(words.heroText) ? 'hero-lede bengali' : 'hero-lede'} lang={bengali(words.heroText) ? 'bn' : undefined}><Lines text={words.heroText}/></p>
  </>;
}

// The cinema's own photographs; the same building then and now.
const photos: Record<string, {src: string; alt: string}> = {
  1946: {src: '/images/venues/udayan-sheoraphuli-1946.webp', alt: 'The original Udayan building in Sheoraphuli, cream walls under a red roof'},
  2016: {src: '/images/venues/udayan-sheoraphuli-audi-1.webp', alt: 'Audi 1 in Sheoraphuli'},
  2025: {src: '/images/venues/udayan-tarakeswar-silvision-mall.webp', alt: 'Udayan at Silvision Mall, Tarakeswar'},
  2026: {src: '/images/venues/udayan-sheoraphuli-2026.webp', alt: 'Udayan Cinema in Sheoraphuli today, lit up at night'},
};

/** Eighty years on one strip of film: the milestones from Our story, and today. */
export function AnniversaryStory({timeline}: {timeline: Milestone[]}) {
  const frames = [...timeline.filter(item => item.year !== '2026').slice(0, 5), {id: 'today', year: '2026', title: 'Eighty years young.', text: 'And every seat you ever filled is part of the story.'}];
  return <section className="anniv-story" aria-labelledby="anniv-story">
    <span className="anniv-lights" aria-hidden="true"/>
    <div className="container anniv-story-head"><div><span className="eyebrow light">ENTERTAINING SINCE 1946</span><h2 id="anniv-story">Eighty years, <em>frame by frame.</em></h2></div>
      <Link className="text-link on-dark" href="/about">Our story<ArrowRight size={18}/></Link></div>
    <ol className="anniv-film" tabIndex={0} aria-label="Udayan through the years">{frames.map(({id, year, title, text}) => {const photo = photos[year]; return <li key={id}>
      <div className="anniv-frame">{photo && <img src={photo.src} alt={photo.alt} loading="lazy"/>}<b>{year === '1946' && <small>Entertaining since</small>}{year}</b></div>
      <h3>{title}</h3><p>{text}</p></li>;})}</ol>
  </section>;
}
