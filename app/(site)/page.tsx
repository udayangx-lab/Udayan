import type {Metadata} from 'next';
import YearCounter, {SinceYear} from '@/components/year-counter';
import {since, untilToday} from '@/lib/since';
import {MotionLink as Link} from '@/components/site-motion';
import {ArrowUpRight, ArrowRight, MapPin} from 'lucide-react';
import {BookingLink} from '@/components/site-shell';
import {MovieBrowser} from '@/components/movie-browser';
import HeroBooking from '@/components/hero-booking';
import ContentIcon from '@/components/content-icon';
import ShapeDivider from '@/components/shape-divider';
import {Lines} from '@/components/rich-text';
import JsonLd from '@/components/json-ld';
import {OnAnniversary} from '@/components/anniversary';
import {Air, SectionBalloons} from '@/components/anniversary-balloons';
import {AnniversaryIntro, AnniversaryStory} from '@/components/anniversary-home';
import {anniversaryAhead} from '@/lib/anniversary';
import {siteAnniversary} from '@/lib/server/anniversary';
import {getSiteContent} from '@/lib/server/content';
import {builtinMetadata} from '@/lib/server/page-seo';
import {assistantData} from '@/lib/assistant/data';
import {screenings} from '@/lib/structured-data';

export async function generateMetadata(): Promise<Metadata> {
  return builtinMetadata('home');
}

export default async function Home() {
  const [content, {plan, words, now}] = await Promise.all([getSiteContent(), siteAnniversary()]);
  const {cinemas, home: h} = content, party = anniversaryAhead(plan, now);
  const shows = screenings(await assistantData(), content, 30);
  // A Bengali greeting is shown large; an English small heading as a label.
  const isBengali = (text: string) => /[ঀ-৿]/.test(text), bengali = isBengali(h.heroEyebrow);
  const usual = <>
    <p className={bengali ? 'hero-accent bengali' : 'hero-accent'} lang={bengali ? 'bn' : undefined}>{h.heroEyebrow}<span aria-hidden="true"/></p>
    <h1><Lines text={h.heroHeading}/></h1>
    <p className={isBengali(h.heroText) ? 'hero-lede bengali' : 'hero-lede'} lang={isBengali(h.heroText) ? 'bn' : undefined}><Lines text={h.heroText}/></p>
  </>;
  const intro = <OnAnniversary party={party && <AnniversaryIntro words={words}/>}>{usual}</OnAnniversary>;
  const stats = [
    {value: <SinceYear year={Number(h.heritageYear) || 1946}/>, label: 'Entertaining Hooghly'},
    {value: cinemas.length, label: cinemas.length === 1 ? 'Cinema' : 'Cinemas'},
    {value: h.statValue, label: h.statLabel},
  ];
  // The ticker repeats its items so the loop never shows a gap; the copies are hidden from assistive technology.
  const ticker = (hidden: boolean) => <ul className="ticker-list" aria-hidden={hidden || undefined}>
    {[...h.strip, ...h.strip].map((item, i) => <li key={item.id + i}><ContentIcon name={item.icon} aria-hidden="true"/>{item.text}</li>)}
  </ul>;
  const goldWords = ['Now showing', 'Book on District', ...cinemas.map(c => 'Udayan ' + c.name), since(h.heritageYear || '1946')];
  const ribbon = (list: string[]) => <ul className="ticker-list">{[...list, ...list].map((word, i) => <li key={i}>{word}</li>)}</ul>;
  const gold = <OnAnniversary party={party && ribbon(['80 years of Udayan', '৮০ বছর পূর্তি', since(1946), 'Thank you, Hooghly', ...cinemas.map(c => c.name)])}>{ribbon(goldWords)}</OnAnniversary>;
  return <>
    <JsonLd data={shows}/>
    <section className="hero">
      <div className="hero-decor" aria-hidden="true"><span className="hero-orb one"/><span className="hero-orb two"/><span className="hero-grid"/><Air where="hero"/></div>
      <div className="container"><HeroBooking intro={intro} stats={stats}/></div>
    </section>

    <div className="ribbons">
      <div className="ribbon-gold" aria-hidden="true"><div className="ticker-track">{gold}{gold}</div></div>
      <section className="ticker" aria-label="Highlights">
        <div className="ticker-track">{ticker(false)}{ticker(true)}</div>
      </section>
    </div>

    {party && <OnAnniversary party={<AnniversaryStory timeline={content.about.timeline}/>}/>}

    <section className="band band-soft movies-band">
      <ShapeDivider shape="wave" side="top"/>
      <div className="container section movies-section">
        <div className="section-head"><div><span className="eyebrow">{h.moviesEyebrow}</span><h2>{h.moviesHeading}</h2></div><SectionBalloons className="anniv-movies-bunch"/>
          <Link className="text-link" href="/movies">All movies<ArrowUpRight size={18}/></Link></div>
        <MovieBrowser compact/>
      </div>
      <ShapeDivider shape="curve" side="bottom"/>
    </section>

    <section className="experience-feature container">
      <div className="feature-photo"><img src={h.featureImage} alt={h.featureImageAlt} loading="lazy"/>{h.featureNote && <span className="image-note glass">{h.featureNote}</span>}</div>
      <div className="feature-copy glass"><span className="eyebrow">{h.featureEyebrow}</span><h2><Lines text={h.featureHeading}/></h2><p>{h.featureText}</p>
        <Link className="button dark" href="/experience">{h.featureButton}<ArrowUpRight size={18}/></Link></div>
    </section>

    <section className="band band-red venues-band">
      <ShapeDivider shape="arch" side="top"/>
      <span className="band-rings" aria-hidden="true"/>
      <div className="section container">
        <div className="section-head"><div><span className="eyebrow light">{h.venuesEyebrow}</span><h2>{h.venuesHeading}</h2></div>
          <Link className="text-link on-dark" href="/contact">Plan your visit<ArrowUpRight size={18}/></Link></div>
        <div className="venue-grid">{cinemas.map((c, i) => <article className="venue-card" key={c.id}>
          <div className="venue-image"><img src={c.image} alt={'Udayan Cinema ' + c.name} loading="lazy"/><span className="venue-since glass">SINCE <YearCounter year={Number(c.since)}/>{untilToday(c.since)}</span></div>
          <div className="venue-info glass">
            <div><span className="eyebrow">UDAYAN CINEMA</span><h3>{c.name}</h3><p><MapPin size={16}/>{c.address}</p></div>
            <BookingLink className="circle-link" cinemaIndex={i} aria-label={'Book tickets at ' + c.name + ' on District'}><span className="sr-only">Book tickets</span></BookingLink>
          </div>
        </article>)}</div>
      </div>
      <ShapeDivider shape="wave" side="bottom"/>
    </section>

    <section className="cafe-banner container">
      <img src={h.cafeImage} alt="" loading="lazy"/>
      <div className="cafe-panel glass"><span className="eyebrow">{h.cafeEyebrow}</span><h2><Lines text={h.cafeHeading}/></h2><p><Lines text={h.cafeText}/></p>
        <Link className="button red" href="/dpd-cafe">{h.cafeButton}<ArrowUpRight size={18}/></Link></div>
    </section>

    <section className="band band-blush heritage-band">
      <ShapeDivider shape="tilt" side="top"/>
      <div className="heritage container"><SectionBalloons className="anniv-heritage-bunch"/>
        <span className="heritage-year"><SinceYear year={Number(h.heritageYear)}/><span className="heritage-caption">{h.heritageCaption}</span></span>
        <div><span className="eyebrow">{h.heritageEyebrow}</span><h2><Lines text={h.heritageHeading}/></h2><p>{h.heritageText}</p>
          <Link className="text-link" href="/about">{h.heritageLink}<ArrowRight size={18}/></Link></div>
      </div>
    </section>
  </>;
}
