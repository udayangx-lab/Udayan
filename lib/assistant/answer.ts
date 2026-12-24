import {z} from 'zod';
import {body,clientIp,json} from '@/lib/assistant/request';
import {siteAnswer} from '@/lib/assistant/knowledge';
import {assistantData} from '@/lib/assistant/data';
import {agent,findFilm,helpReply,starters,type Chip} from '@/lib/assistant/agent';
import {filmAnswer,unknownFilm} from '@/lib/assistant/films';
import {detectLang,understand} from '@/lib/assistant/lang';

// Udayan's own assistant: the booking agent and the FAQ engine run here on our server, on our own data. No outside AI service.
const state=z.object({film:z.string().max(200).optional(),cinemaId:z.string().max(40).optional(),town:z.string().max(200).optional(),day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),times:z.array(z.number().int().min(0).max(1500)).max(4).optional(),part:z.enum(['morning','afternoon','evening','night']).optional(),count:z.number().int().min(1).max(20).optional(),after:z.number().int().min(0).max(1800).optional(),before:z.number().int().min(0).max(1800).optional(),language:z.string().max(40).optional(),format:z.string().max(20).optional(),about:z.string().max(200).optional(),asked:z.enum(['film','cinema','day']).nullable().optional()}).partial();
const hints=z.object({cinemaId:z.string().max(40).optional(),lat:z.number().min(-90).max(90).optional(),lng:z.number().min(-180).max(180).optional(),lang:z.enum(['en','bn','hi']).optional()}).partial();
const conversation=z.object({messages:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().trim().min(1).max(1200)})).min(1).max(12),state:state.optional(),hints:hints.optional(),alternatives:z.array(z.string().trim().min(1).max(300)).max(4).optional()}).refine(v=>v.messages[v.messages.length-1].role==='user');
// Chat throttling is kept in memory: a database round trip per message made replies slow. 40 messages per 15 minutes per visitor.
const hits:Map<string,number[]>=((globalThis as {udayanChatHits?:Map<string,number[]>}).udayanChatHits??=new Map());
function allow(req:Request){const ip=clientIp(req);const now=Date.now(),recent=(hits.get(ip)||[]).filter((t:number)=>now-t<900000);if(recent.length>=40)return false;recent.push(now);hits.set(ip,recent);if(hits.size>5000)hits.clear();return true}
const starterChips=(data:Awaited<ReturnType<typeof assistantData>>):Chip[]=>starters(data).films.slice(0,6).map(title=>({label:title,send:title}));
// The chat window's opening suggestions, from the films playing now.
export async function openingReply(){return json(starters(await assistantData()))}
/** Answers one chat message. The website route checks the origin first; the app has its own route. */
export async function answer(req:Request,{app=false}:{app?:boolean}={}){
 let input;try{input=conversation.safeParse(await body(req))}catch{return json({error:'Please send a shorter message.'},400)}
 if(!input.success)return json({error:'Please type a question.'},400);
 if(!allow(req))return json({error:'You have sent several messages in a short time. Please try again in a few minutes.'},429);
 const history=input.data.messages,question=history[history.length-1].content;
 const loaded=await assistantData();
 // The app leaves ticket prices to District, because they change from show to show.
 const data=!app?loaded:{...loaded,shows:new Map([...loaded.shows].map(([id,list])=>[id,list.map(show=>({...show,price:undefined}))]))};
 // Finding or booking a show: the booking agent (it keeps the conversation's details in `state`).
 // Speech recognisers return a few guesses for what was said; the one the agent understands best wins.
 const prev=input.data.state||{},hints=input.data.hints||{};
 const lang=detectLang(question,hints.lang);
 const knowledge=siteAnswer(question,understand(question),data.content,lang,prev.cinemaId || hints.cinemaId);
 const siteReply=()=>json({reply:knowledge!.text,links:[knowledge!.link],related:[],shows:[],chips:[],state:prev,askLocation:false,source:'site'});
 // Who is in it, the story, how long, the trailer: about one film, from the listings.
 const facts=filmAnswer(question,prev,data,{app,hint:hints.lang});
 if(facts)return json({...facts,related:[],askLocation:false,source:'film'});
 const plain=understand(question);
 // The app shows no amounts: prices change from show to show, so District has the final one.
 const priceAsked=app&&/\b(price|prices|pricing|cost|costs|rate|rates|fare|cheapest|how much|charges?)\b/.test(plain)&&!/\b(cafe|food|advert|brochure|hoarding|standee|popcorn)/.test(plain);
 const priceLine=lang==='bn'?'টিকিটের দাম শো অনুযায়ী বদলায়। সিট বাছার সময় District-এ আসল দাম দেখা যায়।':lang==='hi'?'टिकट के दाम हर शो में अलग होते हैं। सीट चुनते समय District पर सही दाम दिखता है।':'Ticket prices change from show to show. You see the exact price on District when you choose seats.';
 if(knowledge?.direct&&!priceAsked)return siteReply();
 let booking=agent(question,prev,hints,data);
 for(const alt of input.data.alternatives||[]){if(alt===question)continue;const r=agent(alt,prev,hints,data);if((r.score||0)>(booking.score||0)+1)booking=r}
 if(priceAsked&&!booking.shows.length)return json({reply:priceLine,links:[],related:[],shows:[],chips:starterChips(data),state:prev,askLocation:false,source:'agent'});
 // A film we don't have: say so, instead of answering about something else.
 const missing=!booking.shows.length&&!booking.askLocation&&!prev.asked?unknownFilm(question,plain):'';
 if(missing&&!siteAnswer(missing,missing.toLowerCase(),data.content,lang)&&!findFilm(question,[...data.movies,...data.upcoming])){const on=agent('what is playing',{},hints,data);
  return json({reply:lang==='en'?`“${missing}” isn’t in Udayan’s listings, playing or coming soon. ${app&&on.films?'Here is what’s on:':on.reply}`:on.reply,films:app?on.films:undefined,links:on.links,related:[],shows:[],chips:on.chips,state:{},askLocation:false,source:'agent'})}
 // Saved shows from an older sync are still offered, with a note to confirm on District.
 const staleShown=booking.shows.length?booking.shows.some(s=>data.stale.has(s.cinemaId)):data.stale.size>0;
 const staleNote=staleShown?(lang==='bn'?'\n\nএগুলো শেষ সংরক্ষিত তালিকা থেকে। যাওয়ার আগে District-এ শো নিশ্চিত করে নিন।':lang==='hi'?'\n\nये आख़िरी सहेजी गई सूची से हैं। जाने से पहले District पर शो की पुष्टि कर लें।':'\n\nThese are from the last saved listings. Please confirm the show on District before you go.'):'';
 if(booking.handled)return json({reply:(priceAsked?priceLine+'\n\n':'')+(app&&booking.films?booking.intro:booking.reply)+staleNote,films:app?booking.films:undefined,shows:booking.shows,chips:booking.chips,links:booking.links,related:[],state:booking.state,askLocation:booking.askLocation||false,source:'agent'});
 if(knowledge)return siteReply();
 const help=helpReply(data,lang,Date.now());
 const fallback=(lang==='bn'?'এই প্রশ্নের নিশ্চিত তথ্য পাইনি।':lang==='hi'?'इस सवाल की पुष्टि नहीं हो पाई।':'I don’t have a confirmed answer to that. I can help with films, show times, cinemas and the café, or you can ask the team.');
 return json({reply:fallback,links:[{label:lang==='bn'?'যোগাযোগ':lang==='hi'?'संपर्क करें':'Contact Udayan',href:'/contact'}],related:[],shows:[],chips:help.chips,state:prev,askLocation:false,source:'site'});
}
