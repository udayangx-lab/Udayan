import YearCounter, {SinceYear} from '@/components/year-counter';
import {untilToday} from '@/lib/since';
import type {Metadata} from 'next';
import {MotionLink as Link} from '@/components/site-motion';
import {ArrowUpRight,Car,MapPin,Phone,Mail,ExternalLink} from 'lucide-react';
import ContentIcon from '@/components/content-icon';
import ShapeDivider from '@/components/shape-divider';
import {Lines,Paragraphs} from '@/components/rich-text';
import {MovieBrowser} from '@/components/movie-browser';
import {BookingLink} from '@/components/site-shell';
import Gallery from '@/components/gallery';
import DocumentBook from '@/components/document-book';
import FormSection from '@/components/form-section';
import {getSiteContent} from '@/lib/server/content';
import {pageSlugs,type Cinema,type DocumentContent,type PageSlug} from '@/lib/data';
import JsonLd from '@/components/json-ld';
import PostView from '@/components/blog/post-view';
import {builtinMetadata} from '@/lib/server/page-seo';
import {postMetadata, visiblePost} from '@/lib/server/post-seo';
import {missing} from '@/lib/server/not-found';
import {assistantData} from '@/lib/assistant/data';
import {breadcrumbs,faqPage,screenings} from '@/lib/structured-data';
import {HeadingBalloons} from '@/components/anniversary-balloons';
const isPage=(slug:string):slug is PageSlug=>(pageSlugs as readonly string[]).includes(slug);
type Params={params:Promise<{path:string[]}>};
const decode=(parts:string[])=>parts.map(part=>{try{return decodeURIComponent(part)}catch{return part}});

// One route for every address without its own folder: the built-in pages, custom pages from Admin → Pages,
// then redirects for old addresses, and finally the 404 page (which is logged for Admin → SEO → 404 log).
export async function generateMetadata({params}:Params):Promise<Metadata>{
  const path=decode((await params).path);
  if(path.length===1&&isPage(path[0]))return builtinMetadata(path[0]);
  if(path.length===1){const found=await visiblePost('page',path[0]);if(found)return postMetadata(found.post,found.preview);}
  return {title:'Page not found',robots:{index:false,follow:true}};
}
export default async function SitePage({params}:Params){
  const path=decode((await params).path);
  if(path.length===1&&isPage(path[0]))return <BuiltinPage slug={path[0]}/>;
  if(path.length===1){const found=await visiblePost('page',path[0]);if(found)return <PostView post={found.post} preview={found.preview}/>;}
  return missing('/'+path.join('/'));
}
function Collection({document:d,id,cornerTurn}:{document:DocumentContent;id?:string;cornerTurn?:boolean}){return <><div className="collection-heading" id={id}><div><span className="eyebrow">{d.eyebrow}</span><h2>{d.heading}</h2></div><p>{d.intro.replaceAll('{pages}',String(d.pages.length))}</p></div><DocumentBook cornerTurn={cornerTurn} title={d.title} aspectRatio={d.aspectRatio} pages={d.pages}/>{d.credit&&<p className="collection-credit">{d.credit}</p>}</>}
function ContactCards({cinemas}:{cinemas:Cinema[]}){return <div className="contact-grid">{cinemas.map((c,i)=><article className="contact-card" key={c.id}><span className="eyebrow">ENTERTAINING SINCE <YearCounter year={Number(c.since)}/>{untilToday(c.since)}</span><h2>{c.name}</h2><p><MapPin size={20}/>{c.address}</p><a href={'tel:+91'+c.phone}><Phone size={18}/>+91 {c.phone}</a><span className="parking-note"><Car size={18}/>{c.parking}</span><div className="contact-actions"><BookingLink cinemaIndex={i}/><a className="text-link" href={c.maps} target="_blank" rel="noreferrer">Directions<ArrowUpRight size={17}/></a></div></article>)}</div>}
async function BuiltinPage({slug}:{slug:PageSlug}){const content=await getSiteContent();const page=content.pages[slug];const {experience,about,cafe}=content;
const shows=slug==='movies'?screenings(await assistantData(),content,40):null;
return <><JsonLd data={breadcrumbs([{name:page.title,path:'/'+slug}])}/><JsonLd data={slug==='contact'?faqPage(content.contact.faq):null}/><JsonLd data={shows}/><section className="page-heading"><span className="page-heading-decor" aria-hidden="true"><i/><i/><i/><HeadingBalloons/></span><div className="container"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>{page.title}</span></div><span className="eyebrow">{page.eyebrow}</span><h1>{page.heading}</h1><p>{page.description}</p></div><ShapeDivider shape="wave" side="bottom"/></section><div className="container page-content">
{slug==='movies'&&<MovieBrowser/>}
{slug==='gallery'&&<Gallery photos={content.gallery.photos}/>}
{slug==='experience'&&<><img className="wide-photo" src={experience.image} alt={experience.imageAlt}/><div className="amenity-grid">{experience.features.map(f=><article key={f.id}><ContentIcon name={f.icon} size={30}/><span className="eyebrow">{f.label}</span><h3>{f.title}</h3><p>{f.text}</p></article>)}</div><div className="inline-cta"><div><h2>{experience.ctaHeading}</h2><p>{experience.ctaText}</p></div><BookingLink/></div></>}
{slug==='about'&&<><div className="story-layout"><img src={about.image} alt={about.imageAlt}/><div className="prose"><h2><Lines text={about.heading}/></h2><Paragraphs text={about.text}/></div></div><div className="timeline">{about.timeline.map(item=><article key={item.id}><span>{item.year==='1946'?<SinceYear year={1946}/>:<YearCounter year={Number(item.year)}/>}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div><div className="inline-cta"><div><h2>{about.ctaHeading}</h2><p>{about.ctaText}</p></div><Link className="button red" href="/movies">Find your movie<ArrowUpRight size={18}/></Link></div></>}
{slug==='dpd-cafe'&&<><div className="story-layout cafe-story"><img src={cafe.image} alt={cafe.imageAlt}/><div className="prose"><span className="eyebrow">{cafe.eyebrow}</span><h2><Lines text={cafe.heading}/></h2><Paragraphs text={cafe.text}/><Link href="/contact" className="button red">Find us<ArrowUpRight size={18}/></Link></div></div><div className="section-head sub-heading"><div><span className="eyebrow">{cafe.galleryEyebrow}</span><h2>{cafe.galleryHeading}</h2></div></div><Gallery photos={cafe.photos}/><FormSection type="cafe" id="cafe-enquiry" eyebrow="PLAN YOUR VISIT TO DPD" title={<>Something on<br/>your mind?</>} description="Ask about the current menu and offers, or tell us about a get-together you’re planning. The DPD team will get back to you."/></>}
{slug==='contact'&&<><ContactCards cinemas={content.cinemas}/><div className="contact-secondary"><div><Mail/><h3>Drop us a line.</h3><a className="text-link" href={'mailto:'+content.contactEmail}>{content.contactEmail}<ArrowUpRight size={16}/></a></div><div><ExternalLink/><h3>Keep up with Udayan.</h3><a className="text-link" href={content.facebook} target="_blank" rel="noreferrer">Find us on Facebook<ArrowUpRight size={16}/></a></div></div><FormSection type="contact" id="contact-form" eyebrow="SEND US A MESSAGE" title={<>Questions? Plans?<br/>We’re here to help.</>} description="Ask about your visit, a booking, or a group outing. Leave your number and our team will get back to you."/><div className="faq"><span className="eyebrow">{content.contact.faqEyebrow}</span><h2>{content.contact.faqHeading}</h2>{content.contact.faq.map(item=><details key={item.id}><summary>{item.question}<span>+</span></summary><p>{item.answer}</p></details>)}</div></>}
{slug==='hooghly-river'&&<Collection document={content.documents.hooghly} cornerTurn/>}
{slug==='advertisement'&&<><div className="advertising-intro"><div className="prose"><span className="eyebrow">{content.advertising.eyebrow}</span><h2><Lines text={content.advertising.heading}/></h2><p>{content.advertising.text}</p><a className="button red" href="#advertising-enquiry">Enquire about advertising<ArrowUpRight size={18}/></a></div><img src={content.advertising.image} alt={content.advertising.imageAlt}/></div><div className="advertising-formats">{content.advertising.formats.map(item=><article key={item.id}><ContentIcon name={item.icon} size={25}/><h3>{item.title}</h3><p>{item.text}</p></article>)}</div><Collection id="advertising-brochure" document={content.documents.advertising} cornerTurn/><FormSection type="advertising" id="advertising-enquiry" eyebrow="ADVERTISING ENQUIRY" title={<>Let’s plan<br/>your campaign.</>} description="Tell us your preferred cinema, campaign dates, and the formats you’d like to explore. Our team will confirm current rates and availability."/></>}
{slug==='career'&&<><div className="career-layout"><div className="career-photo"><img src={content.career.image} alt={content.career.imageAlt}/>{content.career.imageCaption&&<span>{content.career.imageCaption}</span>}</div><div className="prose"><span className="eyebrow">{content.career.eyebrow}</span><h2><Lines text={content.career.heading}/></h2><Paragraphs text={content.career.text}/><a className="button red" href="#career-application">Apply now<ArrowUpRight size={18}/></a></div></div><div className="career-steps"><span className="eyebrow">{content.career.stepsEyebrow}</span><h2>{content.career.stepsHeading}</h2><div>{content.career.steps.map((step,i)=><article key={step.id}><span>{String(i+1).padStart(2,'0')}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div></div><FormSection type="career" id="career-application" eyebrow="APPLY TO UDAYAN" title={<>Start your<br/>application.</>} description="Tell us about yourself and attach your CV. Our team reviews every application and will contact you if there is a suitable opening."/></>}
{slug==='patron-feedback'&&<FormSection type="feedback" id="feedback-form" eyebrow="SHARE YOUR EXPERIENCE" title={<>Great experiences<br/>begin with listening.</>} description="Rate the parts of your visit that matter to you, and tell us what we can do better. Include your location and visit date so our team can follow up."><p className="form-aside">Prefer email? Write to <a href={'mailto:'+content.contactEmail+'?subject=Patron%20feedback'}>{content.contactEmail}</a>.</p></FormSection>}
</div></>}
