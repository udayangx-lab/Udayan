/**
 * Questions about one film: who is in it, the story, how long it is, the age rating, reviews, language, release day and
 * trailer. Every answer is read from the synced listings; when something isn't there, the reply says so.
 */
import type {AssistantData, Movie} from './data';
import {type AgentReply, type AgentState, type Chip, addDays, dayLabel, findFilm, istKey, L, langNames, playingNow, same, withoutTitle} from './agent';
import {plainStory} from '../listings';
import {detectLang, understand, type Lang} from './lang';

type Topic = 'trailer' | 'director' | 'cast' | 'length' | 'age' | 'reviews' | 'release' | 'languages' | 'genre' | 'story';
/** English and romanised words match whole; Bengali and Hindi ones match anywhere, because endings are joined on. */
const cue = (latin: string, scripts: string) => new RegExp(`\\b(?:${latin})\\b|${scripts}`.normalize('NFC'), 'u');
const TOPICS: [Topic, RegExp][] = [
  ['trailer', cue('trailers?|teasers?', 'ট্রেলার|ट्रेलर|टीज़र')],
  ['director', cue('directors?|directed|directs|film ?maker|nirdeshak|porichalok', 'পরিচালক|পরিচালনা|निर्देशक|डायरेक्टर|निर्देशन')],
  ['reviews', cue('reviews?|ratings?|critics?|imdb|score|worth (?:it|watching)|any good|is it good|hit or flop|kaisi hai|kemon', 'রিভিউ|কেমন|रिव्यू|रेटिंग|कैसी')],
  ['cast', cue('cast|actors?|actress(?:es)?|starring|stars?|hero|heroine|villain|lead role|acting|acted|acts|who(?: is|s| are)?(?: all)?(?: there)? (?:in|playing|the lead)|who plays|kaun kaun|kaun hai|ke ache|ke ke|kara ache', 'অভিনে|অভিনয়|নায়ক|নায়িকা|কারা|কে আছে|কে কে|कलाकार|अभिने|हीरो|कौन')],
  ['length', cue('how long|duration|run ?time|running time|length|how many (?:hours|minutes)|kitni lambi|kitne ghante|koto khon|kotokkhon', 'কতক্ষণ|কত ঘণ্টা|কত ঘন্টা|कितने घंटे|कितनी लंबी|कितनी देर')],
  ['age', cue('kids?|child|children|toddlers?|baby|babies|age|suitable|appropriate|certificate|censor|certified|rated|family friendly|years? old|bachche|bachcha|baccha', 'বাচ্চা|শিশু|বয়স|বছরের|बच्च|उम्र|साल के')],
  ['release', cue('release date|released?|releasing|releases|when (?:is|does|will|did).* (?:come|coming|out)', 'মুক্তি|रिलीज़|रिलीज')],
  ['languages', cue('(?:what|which) languages?|languages?|dubbed|subtitles?', 'ভাষা|भाषा')],
  ['genre', cue('genre|(?:what|which) (?:type|kind|sort)', 'কী ধরনের|কি ধরনের|किस तरह')],
  ['story', cue('story|plot|synopsis|summary|what happens|kahani|golpo|tell me (?:more )?about|(?:is|its|it) about', 'গল্প|কাহিনি|কাহিনী|कहानी')],
];
const list = (items: string[], lang: Lang) => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')}${L(lang, ' and ', ' ও ', ' और ')}${items[items.length - 1]}`;

export function filmAnswer(question: string, prev: AgentState, data: AssistantData, {app = false, hint}: {app?: boolean; hint?: Lang} = {}, now = Date.now()): AgentReply | null {
  const lang = detectLang(question, hint), today = istKey(now), all = [...data.movies, ...data.upcoming.filter(m => !data.movies.some(x => same(x.title, m.title)))];
  const named = findFilm(question, data.movies) || findFilm(question, all), rest = named ? withoutTitle(question, named.title) : question;
  const raw = rest.toLowerCase().normalize('NFC').replace(/[’'`]/g, '').replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim(), plain = understand(rest);
  let topic = TOPICS.find(([, words]) => words.test(raw))?.[0];
  // "How is King?" and "What about King?" differ: the first asks for reviews, the second for shows.
  if (!topic && (named || prev.film) && /^(how is|hows|is)( the| this| it)?( movie| film)?( a)?( good| nice| worth it)?( movie| film)?$/.test(raw)) topic = 'reviews';
  if (!topic) return null;
  // Several films at once ("kids movies", "what is releasing this week") is a list, not a question about one film.
  if (!named && (/\b(movies|films)\b/.test(plain) || /\b(udayan|cinema|hall|cafe|food|parking|ticket|seat|website|app|job|feedback)\b/.test(plain))) return null;
  const film = named || all.find(m => m.title === (prev.about || prev.film));
  if (!film) {
    if (!['trailer', 'director', 'cast'].includes(topic)) return null;
    const ask: Record<string, string> = {trailer: 'trailer of', director: 'who directed', cast: 'cast of'};
    return {handled: true, lang, shows: [], links: [], state: prev, reply: L(lang, 'Which film do you mean?', 'কোন ছবির কথা বলছেন?', 'आप किस फ़िल्म के बारे में पूछ रहे हैं?'), chips: playingNow(data, now).slice(0, 6).map(m => ({label: m.title, send: `${ask[topic!]} ${m.title}`}))};
  }
  const answer = about(film, topic, {data, prev, lang, today, now, app});
  return /subtitle/.test(raw) ? {...answer, reply: `${answer.reply} ${L(lang, 'The listing doesn’t mention subtitles.', 'সাবটাইটেলের কথা তালিকায় নেই।', 'सूची में सबटाइटल का ज़िक्र नहीं है।')}`} : answer;
}

function about(film: Movie, topic: Topic, {data, prev, lang, today, now, app}: {data: AssistantData; prev: AgentState; lang: Lang; today: string; now: number; app: boolean}): AgentReply {
  const name = film.title, details = film.id ? data.details[film.id] : undefined, playing = playingNow(data, now).some(m => same(m.title, name));
  const cast = (details?.cast || []).map(person => person.name).filter(Boolean).slice(0, 8), directors = details?.directors || [], story = plainStory(details?.description || film.description);
  const trailer = film.trailer || details?.trailer || '', minutes = film.duration || 0, censor = (film.censor || '').toUpperCase().replace(/\s/g, ''), languages = langNames(film.language, lang) || '';
  const unknown = (en: string, bn: string, hi: string) => L(lang, `I don’t have ${en} for ${name} yet. It appears here as soon as District publishes it.`, `${name}-এর ${bn} এখনও আমার কাছে নেই। District প্রকাশ করলেই এখানে দেখা যাবে।`, `${name} ${hi} अभी मेरे पास नहीं है। District के जारी करते ही यहाँ दिखेगी।`);
  const directed = directors.length ? L(lang, `Directed by ${list(directors, lang)}.`, `পরিচালনা: ${list(directors, lang)}।`, `निर्देशन: ${list(directors, lang)}।`) : '';
  const links: AgentReply['links'] = [];
  let reply = '';
  if (topic === 'cast') reply = cast.length ? `${L(lang, `${name} stars ${list(cast, lang)}.`, `${name}-এ আছেন ${list(cast, lang)}।`, `${name} में हैं ${list(cast, lang)}।`)}${directed ? ' ' + directed : ''}` : unknown('the cast', 'অভিনেতাদের তালিকা', 'के कलाकारों की जानकारी');
  else if (topic === 'director') reply = directors.length ? L(lang, `${name} is directed by ${list(directors, lang)}.`, `${name} পরিচালনা করেছেন ${list(directors, lang)}।`, `${name} के निर्देशक हैं ${list(directors, lang)}।`) : unknown('the director', 'পরিচালকের নাম', 'के निर्देशक की जानकारी');
  else if (topic === 'story') reply = story ? `${lang === 'en' ? '' : `${name}\n`}${story}` : unknown('the story', 'গল্প', 'की कहानी');
  else if (topic === 'length') {
    const h = Math.floor(minutes / 60), m = minutes % 60;
    reply = minutes ? L(lang, `${name} is ${[h && `${h} ${h === 1 ? 'hour' : 'hours'}`, m && `${m} ${m === 1 ? 'minute' : 'minutes'}`].filter(Boolean).join(' ')} long.`, `${name} ${[h && `${h} ঘণ্টা`, m && `${m} মিনিট`].filter(Boolean).join(' ')} লম্বা।`, `${name} ${[h && `${h} घंटे`, m && `${m} मिनट`].filter(Boolean).join(' ')} लंबी है।`) : unknown('the running time', 'সময়সীমা', 'की अवधि');
  } else if (topic === 'age') {
    const from = censor.match(/^UA(\d+)/)?.[1];
    reply = censor === 'U' ? L(lang, `Yes. ${name} is rated U, so it is open to all ages.`, `হ্যাঁ। ${name} U সার্টিফিকেট পেয়েছে, সব বয়সের জন্য।`, `हाँ। ${name} को U सर्टिफ़िकेट मिला है, यह हर उम्र के लिए है।`)
      : /^A(\D|$)/.test(censor) ? L(lang, `No. ${name} is rated A, so it is only for adults aged 18 and over.`, `না। ${name} A সার্টিফিকেট পেয়েছে, শুধু ১৮ বছর বা তার বেশি বয়সিদের জন্য।`, `नहीं। ${name} को A सर्टिफ़िकेट मिला है, यह सिर्फ़ 18 साल या उससे बड़ों के लिए है।`)
      : from ? L(lang, `${name} is rated UA${from}+. Children under ${from} need a parent’s or guardian’s guidance to watch it.`, `${name} UA${from}+ সার্টিফিকেট পেয়েছে। ${from} বছরের কম বয়সিদের জন্য মা-বাবা বা অভিভাবকের পরামর্শ দরকার।`, `${name} को UA${from}+ सर्टिफ़िकेट मिला है। ${from} साल से छोटे बच्चों के लिए माता-पिता या अभिभावक का मार्गदर्शन ज़रूरी है।`)
      : censor ? L(lang, `${name} is rated ${film.censor}. Children need a parent’s or guardian’s guidance to watch it.`, `${name}-এর সার্টিফিকেট ${film.censor}। বাচ্চাদের জন্য অভিভাবকের পরামর্শ দরকার।`, `${name} का सर्टिफ़िकेट ${film.censor} है। बच्चों के लिए अभिभावक का मार्गदर्शन ज़रूरी है।`)
      : unknown('the age rating', 'বয়সের সার্টিফিকেট', 'के सर्टिफ़िकेट की जानकारी');
  } else if (topic === 'reviews') reply = film.ratings?.length ? `${L(lang, `What critics gave ${name}:`, `সমালোচকেরা ${name}-কে দিয়েছেন:`, `समीक्षकों ने ${name} को दिए:`)}\n${film.ratings.map(r => `• ${r.by}: ${r.score} / ${r.of}`).join('\n')}` : unknown('critics’ scores', 'সমালোচকদের রেটিং', 'की समीक्षकों की रेटिंग');
  else if (topic === 'languages') reply = languages ? L(lang, `${name} is ${playing ? 'playing here' : 'listed'} in ${list(languages.split(', '), lang)}.`, `${name} ${playing ? 'এখানে চলছে' : 'আসছে'} ${list(languages.split(', '), lang)} ভাষায়।`, `${name} ${playing ? 'यहाँ' : ''} ${list(languages.split(', '), lang)} में ${playing ? 'चल रही है' : 'आएगी'}।`) : unknown('the language', 'ভাষা', 'की भाषा');
  else if (topic === 'genre') reply = film.genres?.length ? L(lang, `${name}: ${film.genres.join(', ')}${languages ? `, in ${languages}` : ''}.`, `${name}: ${film.genres.join(', ')}${languages ? ` · ${languages}` : ''}।`, `${name}: ${film.genres.join(', ')}${languages ? ` · ${languages}` : ''}।`) : unknown('the genre', 'ধরন', 'की शैली');
  else if (topic === 'release') {
    const day = film.releaseDate || '', full = day && new Date(day + 'T12:00:00+05:30').toLocaleDateString(lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'});
    const near = day === today || day === addDays(today, 1) ? `${dayLabel(day, today, lang).toLowerCase()}, ` : '';
    reply = !day ? unknown('a release date', 'মুক্তির তারিখ', 'की रिलीज़ की तारीख़')
      : day > today ? `${L(lang, `${name} releases ${near ? near : 'on '}${full}.`, `${name} মুক্তি পাবে ${near}${full}।`, `${name} ${near}${full} को रिलीज़ होगी।`)}${playing ? '' : L(lang, ' Shows appear here as soon as Udayan opens booking.', ' Udayan বুকিং খুললেই শো এখানে দেখা যাবে।', ' Udayan में बुकिंग खुलते ही शो यहाँ दिखेंगे।')}`
      : L(lang, `${name} released ${near ? near : 'on '}${full}${playing ? ' and is playing now' : ''}.`, `${name} মুক্তি পেয়েছে ${near}${full}${playing ? ', এখন চলছে' : ''}।`, `${name} ${near}${full} को रिलीज़ हुई${playing ? ' और अभी चल रही है' : ''}।`);
  } else if (trailer) {reply = L(lang, `Here is the trailer of ${name}.`, `${name}-এর ট্রেলার এখানে।`, `${name} का ट्रेलर यह रहा।`); links.push({label: L(lang, 'Watch trailer', 'ট্রেলার দেখুন', 'ट्रेलर देखें'), href: trailer});}
  else reply = unknown('a trailer', 'ট্রেলার', 'का ट्रेलर');

  if (app && film.id) links.push({label: L(lang, 'Open film page', 'ছবির পাতা', 'फ़िल्म का पेज'), href: `/film/${film.id}`});
  else if (!app) links.push({label: L(lang, 'All movies', 'সব ছবি', 'सभी फ़िल्में'), href: '/movies'});
  const chip = (when: unknown, en: string, bn: string, hi: string, send: string): Chip[] => when ? [{label: L(lang, en, bn, hi), send}] : [];
  const chips = [
    ...chip(playing, 'Show times', 'শো-এর সময়', 'शो का समय', L(lang, `${name} show times`, `${name} শো দেখাও`, `${name} के शो दिखाओ`)),
    ...chip(topic !== 'cast' && cast.length, 'Cast', 'কারা আছেন', 'कलाकार', L(lang, `Cast of ${name}`, `${name}-এ কে কে আছে?`, `${name} में कौन-कौन है?`)),
    ...chip(topic !== 'story' && story, 'Story', 'গল্প', 'कहानी', L(lang, `Story of ${name}`, `${name}-এর গল্প`, `${name} की कहानी`)),
    ...chip(topic !== 'length' && minutes, 'How long is it?', 'কতক্ষণের ছবি?', 'कितनी लंबी है?', L(lang, `How long is ${name}?`, `${name} কতক্ষণের?`, `${name} कितनी लंबी है?`)),
    ...chip(topic !== 'trailer' && trailer, 'Trailer', 'ট্রেলার', 'ट्रेलर', L(lang, `Trailer of ${name}`, `${name}-এর ট্রেলার`, `${name} का ट्रेलर`)),
  ];
  const state: AgentState = playing ? (prev.film === name ? {...prev, asked: null} : {cinemaId: prev.cinemaId, town: prev.town, film: name, asked: null}) : {...prev, asked: null, about: name};
  if (playing) delete state.about;
  return {handled: true, lang, reply, shows: [], chips, links, state};
}

/** Words that never name a film. Whatever is left in "Pathaan showtimes" or "when is Ramayana releasing" is the title. */
const PLAIN = new Set('a an the is are was be been am i me my we you your it its this that these those there here in on at of for to from by with and or not no any all some do does did can could will would should have has had get got give want need like see watch watching look looking find show shows showing showtime showtimes time times timing timings ticket tickets book booking booked seat seats movie movies film films picture pictures cinema cinemas udayan hall halls theatre theater screen screens play plays playing run running release releases released releasing coming come soon upcoming out new newest latest next first last late early day days date dates week weekend month today tomorrow tonight now morning afternoon evening night noon midnight am pm oclock after before around when where what which who whom why how much many whats price prices cost rate rates near nearby nearest me please help tell about know list full available availability left also still yet again more other another best good top popular cheap cheapest price sheoraphuli tarakeswar hooghly dpd cafe hindi bengali english tamil telugu 2d 3d imax 4dx family kids child children comedy horror action thriller romantic romance drama mystery animation animated adventure fantasy crime biopic musical sports mythological couple friends people persons person district online advance house housefull sold hi hello hey ok okay thanks thank lastshow firstshow dayaftertomorrow schedule buy reserve reservation want wanna going go jan feb mar apr may jun jul aug sep oct nov dec sunday monday tuesday wednesday thursday friday saturday sun mon tue wed thu fri sat'.split(' '));
export function unknownFilm(question: string, plain: string): string {
  if (detectLang(question) !== 'en' || !/\b(show|shows|showtimes?|timings?|tickets?|book|booking|playing|showing|running|watch|see|movie|film|releas\w*|coming)\b/.test(plain)) return '';
  const words = question.replace(/[’']s\b/g, '').match(/[\p{L}\p{N}][\p{L}\p{N}'’&-]*/gu) || [];
  if (words.length > 12) return '';
  const left = words.filter(word => !PLAIN.has(word.toLowerCase()) && !/^\d/.test(word) && !PLAIN.has(understand(word)));
  return left.length && left.length <= 5 && left.some(word => word.length >= 4) ? left.join(' ') : '';
}
