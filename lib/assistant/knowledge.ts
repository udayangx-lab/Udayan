// Only the public editorial model enters this index. Each passage links to the page that publishes it.
import type {SiteContent, PageSlug} from '../data';
import type {Lang} from './lang';
import {formDefinitions} from '../forms';

const stop = new Set('a an and are as at be by can cinema cinemas do does for from has have how i in is it its me my of on or our the their there to udayan we what when where which who with you your please tell about available there any'.split(' '));
const tokens = (text:string) => [...new Set((text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\d]+/gu)||[]).filter(w=>w.length>1&&!stop.has(w)))];
const display = (s:string) => s.replace(/\*/g,'').trim();

export function siteAnswer(question:string, understood:string, c:SiteContent, lang:Lang, preferred?:string) {
  const q = (question+' '+understood).toLowerCase().normalize('NFC');
  const local = (en:string,bn:string,hi:string) => lang==='bn'?bn:lang==='hi'?hi:en;
  const result = (page:PageSlug, text:string, direct=true) => ({text:display(text),direct,link:{label:c.pages[page].title,href:'/'+page}});
  const named = c.cinemas.filter(v=>q.includes(v.name.toLowerCase()) || (v.id==='sheoraphuli'?/sheorafuli|শেওড়াফুলি|शेवड़ाफुली/:/tarakeshwar|tarkeshwar|তারকেশ্বর|तारकेश्वर/).test(q));
  const venues = named.length?named:c.cinemas.filter(v=>!preferred||v.id===preferred);
  const location = venues.length?venues:c.cinemas;
  const venueLines = (field:'address'|'phone'|'parking') => location.map(v=>v.name+' · '+(field==='phone'?'+91 ':'')+v[field]).join('\n');
  if (/refund|cancel|deducted|payment failed|lost (?:ticket|item)/.test(q))
    return result('contact',local('For an existing booking, check the terms on your District ticket. The cinema team can help with booking enquiries.','বুকিং হয়ে থাকলে District টিকিটের শর্তগুলি দেখুন। সাহায্যের জন্য হলের সঙ্গে যোগাযোগ করুন।','अपनी District टिकट की शर्तें देखें। बुकिंग संबंधी सहायता के लिए सिनेमा टीम से संपर्क करें।')+'\n'+venueLines('phone'));
  if (/wheelchair|opening hours|opening time|pet policy|outside food|vegan|allerg|gluten|halal|vegetarian/.test(q))
    return result('contact',local('The site does not confirm that detail. Please check with your cinema before visiting.','এই তথ্যটি সাইটে নিশ্চিত করা নেই। যাওয়ার আগে হলে ফোন করুন।','वेबसाइट पर इसकी पुष्टि नहीं है। आने से पहले सिनेमा से पूछें।')+'\n'+venueLines('phone'));
  if (/\b(menu|eat|foods?|snacks?|popcorn|drinks?|coffee|hungry|khabar|khana)\b|মেনু|খাবার|खाना|खाने|मेन्यू|मेनू/.test(q) && !/\b(book|tickets?|movies?|films?|shows? times?|jobs?|party|birthday)\b/.test(q))
    return result('dpd-cafe',c.cafe.text+(/menu|মেনু|मेन्यू|मेनू/.test(q)?'\n\n'+local('The menu isn’t listed online yet. Please call your cinema and ask:','মেনু এখনও অনলাইনে নেই। হলে ফোন করে জেনে নিন:','मेन्यू अभी ऑनलाइन नहीं है। सिनेमा को फ़ोन करके पूछ लें:')+'\n'+venueLines('phone'):''));
  // Udayan's age and anniversary. An offer is never promised: the website lists none.
  if (/birthday of udayan|\b80(?:th| ?years?| ?bocho?h?or| ?bachh?ar| ?saal)\b|eighty years|৮০ ?(?:বছর|তম)|(?:80|८०) ?(?:साल|वी)/.test(q)
    || (/anniversar|বর্ষপূর্তি|सालगिरह|वर्षग/.test(q) && !/\b(?:my|our|parents?|wedding|marriage|party|celebrat\w*|halls?|book\w*|tickets?)\b|আমার|আমাদের|বিয়ে|मेरी|हमारी|शादी/.test(q))
    || (/\b(?:when|which year|what year) (?:was|did)\b.*\b(?:open|start|found|establish|begin|buil)|\bhow old\b|কবে (?:খুলে|খোলা|শুরু|প্রতিষ্ঠ)|কত পুর|कब (?:खुला|शुरू हुआ|बना)|कितना पुराना/.test(q) && !/\b(?:book\w*|tickets?|shows?|films?|movies?|sales?|café|cafe|tarakeswar)\b|টিকিট|শো\b|ছবি|टिकट|फ़िल्म|फिल्म/.test(q)))
    return result('about',local('Udayan opened in Sheoraphuli on 27 December 1946, so 27 December 2026 is our 80th anniversary. Thank you for being part of the story.','উদয়ন শেওড়াফুলিতে খুলেছিল ১৯৪৬ সালের ২৭ ডিসেম্বর। ২০২৬ সালের ২৭ ডিসেম্বর আমাদের ৮০ বছর পূর্ণ হচ্ছে। পাশে থাকার জন্য ধন্যবাদ।','उदयन 27 दिसंबर 1946 को शेवड़ाफुली में खुला था। 27 दिसंबर 2026 को हमारे 80 साल पूरे हो रहे हैं। साथ देने के लिए धन्यवाद।')
      +(/offer|discount|free|coupon|deal|pass\b|অফার|ছাড়|ছাড়|ফ্রি|ऑफ़?र|छूट|मुफ़?्त/.test(q)?'\n\n'+local('No anniversary offer is listed on our website. Please call your cinema to ask:','ওয়েবসাইটে কোনও বিশেষ অফার দেওয়া নেই। হলে ফোন করে জেনে নিন:','वेबसाइट पर कोई खास ऑफ़र नहीं दिया गया है। सिनेमा को फ़ोन करके पूछ लें:')+'\n'+venueLines('phone'):''));
  const landmark=c.cinemas.find(v=>q.includes(v.tagline.toLowerCase()));
  if (landmark && /where|which|inside|address|located/.test(q)) return result('contact',landmark.name+' · '+landmark.address);
  if (/\bpark\b|parking|two.wheeler|four.wheeler|car park|পার্কিং|पार्किंग/.test(q)) return result('contact',venueLines('parking'));
  if (/\b(phone|call|number|contact|email)\b/.test(q) && !/ticket number/.test(q)) return result('contact',venueLines('phone')+'\n'+c.contactEmail);
  if (/\bwhere\b/.test(q) && /\b(udayan|cinemas?|halls?|theat(?:re|er)s?)\b/.test(q) && !/play|show|near|clos/.test(q)) return result('contact',(named.length?named:c.cinemas).map(v=>v.name+' · '+v.address).join('\n'));
  if (/\b(address|directions?|reach|located)\b|ঠিকানা|पता/.test(q) && !/cafe|café/.test(q)) return result('contact',venueLines('address'));
  if (/\b(jobs?|careers?|vacanc(?:y|ies)|hiring|recruit\w*|job openings?|openings|apply for (?:a )?(?:job|work|post))\b|চাকরি|চাকরী|নিয়োগ|কাজের সুযোগ|नौकरी|भर्ती|वैकेंसी|रोज़गार|रोजगार/.test(q))
    return result('career',local('','ওয়েবসাইটের তথ্য (ইংরেজিতে)\n','वेबसाइट की जानकारी (अंग्रेज़ी में)\n')+c.career.text+'\n'+c.career.steps.map(s=>'• '+s.title+' · '+s.text).join('\n'));
  const entries:{page:PageSlug;text:string;tags:string;direct:boolean}[]=[];
  const add=(page:PageSlug,text:string,tags:string,direct=false)=>{if(text.trim())entries.push({page,text,tags,direct})};
  for(const f of c.contact.faq) add('contact',f.answer,f.question,true);
  add('about',c.about.text,'founder founded owner history opened heritage family oldest who started who owns');
  for(const m of c.about.timeline) add('about',m.year+' · '+m.text,m.year+' '+m.title);
  add('dpd-cafe',c.cafe.text,'dpd café cafe coffee food lounge restaurant');
  add('advertisement',c.advertising.text+'\n'+c.advertising.formats.map(f=>'• '+f.text).join('\n'),'advertise advertisement advertising branding campaigns standees');
  add('experience',c.experience.features.map(f=>'• '+f.label+' · '+f.text).join('\n'),'facilities amenities experience');
  for(const f of c.experience.features) add('experience',f.label+' · '+f.text,f.label+' '+f.title+' '+({projector:'laser projector projection screen picture quality',sound:'dolby sound audio speakers',seat:'recliner recliners seats seating sofa comfortable comfort luxury',coffee:'snacks popcorn food drinks'} as Record<string,string>)[f.icon]);
  for(const [key,d] of Object.entries(c.documents)) {
    const page=key==='hooghly'?'hooghly-river':'advertisement';
    add(page,[d.title,d.intro.replaceAll('{pages}',String(d.pages.length)),d.credit].filter(Boolean).join('\n'),key==='hooghly'?'hooghly river journal collection curator':'brochure published advertising rates rate card');
    for(const p of d.pages) add(page,p.alt,d.title);
  }
  for(const [slug,page] of Object.entries(c.pages)) add(slug as PageSlug,page.description,page.title+' '+slug);
  add('career',c.pages.career.description,'jobs hiring apply vacancy recruitment careers');
  add('patron-feedback',c.pages['patron-feedback'].description,'complaints feedback review suggestions');
  add('gallery',c.pages.gallery.description,'pictures photos gallery');
  for(const photo of c.gallery.photos) add('gallery',photo.alt,'');
  for(const photo of c.cafe.photos) add('dpd-cafe',photo.alt,'');
  add('about',c.announcement+' '+c.home.heritageText,'heritage announcement');
  add('experience',c.home.featureText,c.home.featureHeading);
  for(const [page,options] of [['contact',c.formOptions.contactTopic],['advertisement',c.formOptions.advertisingFormats],['dpd-cafe',c.formOptions.cafeEnquiry]] as const)
    add(page,options.map(o=>o.label).join(' · '),'enquiry options '+page);
  for (const form of Object.values(formDefinitions)) {
    const page=form.page.replace(/^\//,'') as PageSlug;
    if(!c.pages[page]) continue;
    for (const field of form.fields) if(field.hint) add(page,field.label+' · '+field.hint,form.label+' '+field.label);
  }
  const words=tokens(q);
  const corpus=entries.map(e=>({...e,keys:tokens(e.tags),body:tokens(e.text)}));
  const score=(w:string)=>Math.log(1+entries.length/(1+corpus.filter(e=>e.keys.includes(w)||e.body.includes(w)).length));
  let best:typeof corpus[number]|undefined, top=0;
  for(const e of corpus){
    const hits=words.filter(w=>e.keys.includes(w)||e.body.includes(w));
    const points=hits.reduce((n,w)=>n+score(w)*(e.keys.includes(w)?2:0.65),0);
    if(points>top && (hits.some(w=>e.keys.includes(w)) || hits.length>=2)){best=e;top=points}
  }
  if(!best || top<4) return null;
  const faqExact=best.direct && (question.trim().toLowerCase()===best.tags.toLowerCase() || /how (?:do i|to|can i) book|(?:कैसे|किस तरह|কিভাবে|কীভাবে|কি ভাবে|কী ভাবে|kaise|kivabe|kibhabe|kibhave)(?:\s+\S+)?\s+book|without.*ticket|without.*movie|ticket prices|menu|offers/.test(q));
  return result(best.page,local('','ওয়েবসাইটের তথ্য (ইংরেজিতে)\n','वेबसाइट की जानकारी (अंग्रेज़ी में)\n')+best.text,faqExact);
}
