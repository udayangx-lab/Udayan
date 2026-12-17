# District showtimes and seat links: how to scrape them correctly

A self-contained guide for any cinema website that lists its showtimes from **District (by Zomato)** and sends people
to District to choose seats. It explains where the data comes from, how to build seat links that work for every date,
how to check each show before offering a link, and the bugs this fixes.

Written from a working integration (December 2026). District has no public API, so everything here reads the data
District's own web pages ship to browsers. Re-check the field names against a live page before relying on them.

### Porting this to another site: the checklist

Work through these in order. Each step points to the section with the code.

1. Seat links carry `fromdate` = the show's India date (section 0 and 3).
2. Each show gets a seat link only after its `encSessionId` passes the consistency check (section 4).
3. Languages come from each **session** (`lang`), never from the film's `contentId`, which every language shares
   (section 2).
4. Dated pages are validated, and a failed date keeps its previous shows (section 5).
5. On phones, a tap opens District's app link (OneLink) for that show (section 6).
6. Stored shows are re-synced and every listings cache is refreshed after the change (section 7).
7. Tests (section 8), then the two live checks: District's data against your public feed, and a phone tap emulation
   (section 9). Both scripts are included.

---

## 0. Quick fix: if your site already scrapes District

**Symptom:** today's (or the first listed day's) showtimes open District's seat selection, but every later date opens
District's seat page and then says **"Sorry! Booking is now closed"**. It looks like a District problem. It isn't.

**Cause:** the seat link is missing `fromdate`. District's seat page uses `fromdate` to look the session up. Without
it, the page looks on the cinema's *first* listed date, cannot find a later show there, and reports it as closed.

**Fix:** put the show's date in India (`YYYY-MM-DD`, Asia/Kolkata) into every seat link, right after `encsessionid`:

```diff
- https://www.district.in/movies/seat-layout/{format}?encsessionid={encSessionId}&freeseating=false&fromsessions=true&type=CINEMAS&contentid={contentId}
+ https://www.district.in/movies/seat-layout/{format}?encsessionid={encSessionId}&fromdate={showDate}&freeseating=false&fromsessions=true&type=CINEMAS&contentid={contentId}
```

Then re-run your sync so stored links are rebuilt, and clear any cache that holds old links (see section 7).

**Verify:** open a show two or three days ahead from your site. It must land on that show's seat map, with the right
date and time highlighted, and no "Booking closed" pop-up.

---

## 1. Where the data comes from

Each cinema has a District page, for example:

```
https://www.district.in/movies/<cinema-slug>-CD<cinemaId>
```

The page is a Next.js page. Its HTML contains `<script id="__NEXT_DATA__" type="application/json">…</script>` with the
full schedule. Parse that JSON. Don't parse the visible HTML.

* **Main page:** holds the cinema's first listed date, plus the list of every date District has opened.
* **Dated page:** `…-CD<cinemaId>?fromdate=YYYY-MM-DD` holds one later date.

Fetch the main page, then each date in `sessionDates` (cap it, for example at 14 dates), **at most 3 requests at a
time per cinema**.

### Be a good citizen

* Send an honest `User-Agent` naming your site (for example `YourCinemaListings/1.0`) and `Accept: text/html`. Some
  District responses are tiny error bodies when headers are missing; Node's `fetch` with these headers works where a
  bare `curl` can return a 42-byte reply.
* Don't impersonate a browser, rotate IPs, or automate District's seat or checkout pages.
* Refresh on a schedule (every 30 minutes is plenty), not on every visitor request.
* A failed fetch must **never** replace good data: keep the previous shows and record the error.

## 2. Reading the page data

```js
const data = JSON.parse($('#__NEXT_DATA__').text()).props.pageProps.data;
// The main page keys its schedule by cinema ID ("1102426"); dated pages by ID plus date ("11024262026-12-18").
const state = Object.values(data.serverState)
  .find(entry => Array.isArray(entry?.arrangedSessions) && String(entry.meta?.cinema?.id) === cinemaId);
// Check: String(data.cinemaId) === cinemaId, and state.data.sessionDates is an array. Otherwise throw (format changed).
```

* `state.data.sessionDates` lists every open date (`YYYY-MM-DD`).
* `state.arrangedSessions` holds one group per film:
  * `group.entityCode` is the film ID.
  * `group.entityName` is the title.
  * `group.data` holds the film's details: `contentId`, `censor`, `duration`, `grn`/`genre`, `releaseDate`,
    `appImgPath` and `languageFormatGroups`.
  * `group.sessions` holds the shows.
* `state.meta.movies` holds posters keyed by `contentId`.

### One show (`session`), with the fields that matter

| Field | Example | Use |
|---|---|---|
| `cid` | `1102426` | Must equal your cinema ID; otherwise reject the show. |
| `sid` | `"26192"` | Session number. |
| `showTime` | `"2026-12-19T03:30"` | **UTC without a `Z`**. Parse as `showTime + 'Z'`, display in Asia/Kolkata. |
| `showDate` | `"2026-12-19"` | District's own date in India; must equal yours. |
| `lang` / `languageLabel` | `"Hindi"` | Language of this show. |
| `scrnFmt` | `"3D"` | Format. |
| `mid` | `"OBEP2T"` | District's code for this language and format version of the film. |
| `fid` / `entityDataCode` | `"zdwDdFFDqQ"` / `"zdwddffdqq"` | Format group; the lower-case form is the seat link's path. |
| `contentId` | `176735` | The film. **Shared by all languages of a film**: Hindi and English use the same ID. |
| `showTimeISO` | `"2026-12-20T09:00:00+05:30"` | The same time in India; handy for checking your conversion. |
| `encSessionId` | `"1102426-26192-obep2t-zdwddffdqq"` | `cinema-session-variant-format`; goes into the seat link. |
| `areas[].price` | `230` | Seat class prices; the lowest positive one is "from ₹…". |
| `audi`, `premiumLabel` | `"SCREEN 2"`, `"2K DOLBY 7.1"` | Screen and its label. |

### English and Hindi versions of one film

A film shown in two languages is **one** group with sessions in both languages. Each language has its own variant
(`mid`) and usually its own format group (`fid`). For example, at one cinema, *Avengers: Doomsday* had:

| Language | `mid` | `fid` | `encSessionId` |
|---|---|---|---|
| Hindi 3D | `OBEP2T` | `zdwDdFFDqQ` | `1102426-26199-obep2t-zdwddffdqq` |
| English 3D | `OBBYLE` | `Mm5dpqTqJz` | `1102426-26259-obbyle-mm5dpqtqjz` |

So take the language, variant and format from each session. Never assume a film has one language, and never build a
link from film-level fields. Store District's original `fid` spelling too (as `formatId`): seat URLs use it
lower-case, but keep the original in case the app needs it (section 6).

## 3. Building the seat link (copy District's own format)

District's cinema page builds its showtime links with `getSeatLayoutUrl()`, using this exact template:

```
https://www.district.in/movies/seat-layout/{frmtid}?encsessionid={encSessionId}&fromdate={date}&freeseating={freeSeating}&fromsessions=true&type=CINEMAS&contentid={contentId}
```

* `frmtid` = `session.fid.toLowerCase()` (equals `entityDataCode`).
* `fromdate` = the show's date in India. **Always include it.** District itself leaves it out only on the first listed
  date, which is why that day "works" without it.
* `freeseating` = `session.freeSeating`, else `false`.
* `type=CINEMAS` because the data comes from the cinema page. District's film pages use `type=MOVIES`, with an
  `encsessionid` that ends in the cinema ID instead of the format, for example
  `…/seat-layout/zdwDdFFDqQ?encsessionid=1102426-26199-obep2t-1102426&fromdate=2026-12-20&…&type=MOVIES&contentid=176735`.
  Both open the same seat map, but don't mix the two formats in one link.
* Links copied from District's own seat page can also carry `&sessionid=<sid>` and an empty `fromsessions=`. You don't
  need either.

```js
const date = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'})
  .format(new Date(session.showTime + 'Z'));
const code = String(session.entityDataCode || session.fid || '').toLowerCase();
const seatUrl = `https://www.district.in/movies/seat-layout/${code}?encsessionid=${session.encSessionId}` +
  `&fromdate=${date}&freeseating=false&fromsessions=true&type=CINEMAS&contentid=${contentId}`;
```

## 4. Check every show before offering a seat link

A new show only gets a seat link if District's session ID agrees with the show itself. Otherwise, link to the
cinema's page for that date (`…-CD<cinemaId>?fromdate=<date>`). That way a button opens either the exact seat page or
the right day's listings, never the wrong show and never "Booking closed".

```js
const safe = value => /^[\w~.-]+$/.test(value);
const [cinemaPart, sessionPart, variantPart, formatPart, ...extra] = String(session.encSessionId || '').split('-');
const consistent = !extra.length
  && cinemaPart === cinemaId                                         // this cinema, never another one's session
  && sessionPart === String(session.sid)                             // this session
  && formatPart === code                                             // this format group
  && (!session.mid || variantPart === session.mid.toLowerCase())     // this language/format version
  && (!session.showDate || session.showDate === date);               // District's date agrees with ours
const seat = safe(code) && safe(session.encSessionId) && consistent && /^\d+$/.test(String(contentId));
const districtUrl = seat ? seatUrl : `${cinemaPageUrl}?fromdate=${date}`;
```

Store `seat` with each show, so the front end knows whether a link is an exact seat page.

## 5. Dated pages: validate the answer

District sometimes answers `?fromdate=X` with **another date's** page (a stale cache). Accept an answer only if it
contains shows dated X. Otherwise retry up to 3 times with a cache-buster (`&_=<timestamp>`) and a short back-off, then
keep that date's previous shows and log a warning.

## 6. Phones: the District app link

### What the District app claims

District publishes which web addresses its app opens:

* `https://www.district.in/.well-known/apple-app-site-association` claims **every** path (`"*"`, apart from the blog
  and a few others), and `assetlinks.json` does the same on Android. So a plain web seat link tapped on a phone with
  the app installed opens the **app**, not the browser. The app opens a web seat-layout URL only for the film's
  **default language version** (English for Avengers: Doomsday). A Hindi seat URL opens the film's general page.
* `https://link.district.in/.well-known/apple-app-site-association` claims only `/DSTRKT/*` (District's AppsFlyer
  OneLink template). **The slash matters**: `/DSTRKT/?…` and `/DSTRKT/kra3rzrn` open the app directly, while
  `/DSTRKT?…` doesn't match. The phone opens it in the browser, District's link server redirects to the web seat page,
  and the app opens that at the default version. English shows look fine, Hindi shows open the film page.

### The app link

Copy the link the District app itself makes when someone shares a show. Resolve one of their share links (for example
`curl -s -o /dev/null -w '%{redirect_url}' https://link.district.in/DSTRKT/kra3rzrn`) to see the parameters. Build the
same from your seat URL, on the **`/DSTRKT/`** path:

```
https://link.district.in/DSTRKT/?pid=<yoursite>&c=showtimes&link_type=open_movie_seat_page
  &link_params={"movie_id":"<contentId>","cinema_id":"<cinemaId>","session_id":"<sid>","show_date":"<YYYY-MM-DD IST>",
                "format_id":"<frmtid lower-case>","movie_variant":"<MID upper-case>","is_free_seating":"false",
                "parent_caller_type":"CINEMAS","is_tuesday99":"false"}
  &source_caller=api_v2
  &deep_link_value=edition://resolve-onelink?link_type=open_movie_seat_page&link_params=<same JSON, URL-encoded>&utm_source=<yoursite>
  &af_dp=edition://resolve-onelink&af_force_deeplink=true
  &af_web_dp=<seatUrl>&af_android_url=<seatUrl>&af_ios_url=<seatUrl>
```

```ts
export function districtAppLink(seatUrl: string, startsAt: string): string | null {
  const url = new URL(seatUrl);
  if (url.hostname !== 'www.district.in' || !url.pathname.startsWith('/movies/seat-layout/')) return null;
  const format = url.pathname.split('/').filter(Boolean)[2];
  const [cinema, session, variant] = (url.searchParams.get('encsessionid') || '').split('-');
  const movie = url.searchParams.get('contentid');
  if (!format || !movie || !/^\d+$/.test(cinema) || !session || !variant) return null;
  // The keys and order of District's own shared show links, opened from the cinema (CINEMAS).
  const params = JSON.stringify({
    movie_id: movie, cinema_id: cinema, session_id: session,
    show_date: new Date(startsAt).toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'}),
    format_id: format, movie_variant: variant.toUpperCase(), is_free_seating: 'false',
    parent_caller_type: 'CINEMAS', is_tuesday99: 'false',
  });
  return 'https://link.district.in/DSTRKT/?' + new URLSearchParams({   // the slash: the app claims /DSTRKT/*
    pid: '<yoursite>', c: 'showtimes', link_type: 'open_movie_seat_page', link_params: params, source_caller: 'api_v2',
    deep_link_value: 'edition://resolve-onelink?link_type=open_movie_seat_page&link_params=' + encodeURIComponent(params) + '&utm_source=<yoursite>',
    af_dp: 'edition://resolve-onelink', af_force_deeplink: 'true',
    af_web_dp: seatUrl, af_android_url: seatUrl, af_ios_url: seatUrl,
  });
}
```

* Use `parent_caller_type: "CINEMAS"`, not `"MOVIES"`, even though a share link made from a film's page says
  `MOVIES`. With `MOVIES` the app looks the show up only in the **city the app is set to**, and District files
  nearby cinemas under different cities (Udayan Sheoraphuli is city 973, Udayan Tarakeswar 2078). A phone set to
  Sheoraphuli then opened Sheoraphuli shows but none at Tarakeswar. `CINEMAS` loads the cinema's own sessions,
  whatever the city. If you run several cinemas, test a show at **each** of them on one phone.
* Apart from that, check your `link_params` against a District share link: same keys, same order.
* Swap the link's `href` to the OneLink **during the tap itself**, on phones only (a genuine tap is what lets a page
  open an app), then restore it after about a second. Desktop keeps the plain seat link.

```tsx
const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));   // iPadOS reports as a Mac
function onClick(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !isPhone()) return;
  const app = districtAppLink(href, startsAt);
  if (!app) return;
  const link = event.currentTarget;
  link.href = app;                       // the browser follows the new address for this tap
  setTimeout(() => { link.href = href; }, 1000);
}
// <a href={seatUrl} target="_blank" rel="noopener noreferrer" onClick={onClick}>…</a>
```

* **Without the app**, District's link server answers the OneLink (with or without the slash) with a `301` to the
  exact web seat page (your `af_web_dp`, with the OneLink parameters appended). You can check this with
  `curl -sI '<onelink>'`.

### Testing on a real phone

Only a phone with the app installed shows what the app does. Use a hidden test page (`noindex`, not linked anywhere)
listing, for **every cinema**, a Hindi show and a show in another language, each opened a few ways:

| | Variant | Why test it |
|---|---|---|
| A | The app link exactly as above | The default |
| B | `parent_caller_type: "MOVIES"` | The app's film flow instead of its cinema flow (city-bound) |
| C | A without the slash (`/DSTRKT?…`) | Control: should behave like the web seat link |
| D | The web seat URL, opened via a page on your own domain that calls `location.replace(seatUrl)` | Whether the phone stays in the browser |
| E | The web seat URL, direct | Confirms the app takes over `www.district.in` |

For D, only redirect to URLs matching `^https://www\.district\.in/movies/seat-layout/[\w-]+\?[\w=&%.~-]+$`, so the page
can't be used as an open redirect. Ask whoever has the phone which letters opened the exact seat page.

## 7. Caches that hide a fix

After changing how links are built:

* Re-run the sync so stored shows get new links.
* Any server-side cache of listings, such as a stale-while-revalidate cache used for schema.org `ScreeningEvent` data
  or a chatbot, serves old links until it refreshes. The first request after a sync may still show old links.
* Pages served from a CDN or ISR cache need revalidating.

## 8. Tests worth having

1. A show's seat link carries `fromdate` equal to its **India** date. Include a late-night case: `showTime`
   `2026-11-12T20:00` (UTC) is 13 Nov at 1:30 am in India, so the link must say `fromdate=2026-11-13`.
2. The exact link string for a normal show matches District's template (parameter order included).
3. A session whose `encSessionId` belongs to another cinema, has the wrong session number, variant or format, has
   extra parts, or whose `showDate` disagrees gets `seat: false` and the cinema's date page instead.
4. An unsafe format code (for example `bad/code`) gets the date page.
5. A dated page answering with another date is retried with a cache-buster, then reported without failing the cinema.
6. The phone app link carries the right `link_params` and falls back to the web seat URL.
7. District's original `fid` spelling is stored with seat-linked shows (`formatId`), and not with fallback shows.
8. A film with Hindi and English sessions lists both languages, and each show keeps its own variant and format.

## 9. Checking a live site end to end

Run both checks after every change to the scraper or the links. Run them again when a new date or film appears.

### Check 1: District's data against your public feed

This fetches each cinema page and every dated page (honest User-Agent, one page at a time). For every upcoming show it
checks that your feed has the show, with the same language, the same time, and exactly the seat link District's
template gives. Adjust `cinemas`, the feed walk, and your show fields (`id`, `language`, `startsAt`, `districtUrl`).

```js
// node check.mjs feed.json   (feed.json: your public listings JSON)
import fs from 'node:fs';
const headers = {'User-Agent': 'YourCinemaListings/1.0', Accept: 'text/html'};
const cinemas = {'<cinemaId>': 'https://www.district.in/movies/<cinema-slug>-CD<cinemaId>'};
const ours = new Map();
const walk = o => Array.isArray(o) ? o.forEach(walk) : o && typeof o === 'object' && (o.startsAt && o.districtUrl ? ours.set(o.id, o) : Object.values(o).forEach(walk));
walk(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
const page = async url => JSON.parse((await (await fetch(url, {headers})).text())
  .match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1]).props.pageProps.data;
const istDate = d => d.toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'});
let checked = 0, problems = 0;
for (const [cid, url] of Object.entries(cinemas)) {
  const first = await page(url);
  const dates = Object.values(first.serverState).find(e => Array.isArray(e?.arrangedSessions)).data.sessionDates;
  for (const date of dates) {
    const data = date === dates[0] ? first : await page(`${url}?fromdate=${date}`);
    const state = Object.values(data.serverState).find(e => Array.isArray(e?.arrangedSessions) && String(e.meta?.cinema?.id) === cid);
    for (const group of state.arrangedSessions) for (const s of group.sessions) {
      const t = new Date(s.showTime + 'Z');
      if (t <= Date.now()) continue;
      checked++;
      const want = `https://www.district.in/movies/seat-layout/${String(s.fid).toLowerCase()}?encsessionid=${s.encSessionId}` +
        `&fromdate=${istDate(t)}&freeseating=false&fromsessions=true&type=CINEMAS&contentid=${s.contentId ?? group.data?.contentId}`;
      const o = ours.get(`${cid}-${s.sid}`);
      const why = !o ? 'missing' : o.language !== s.lang ? `language ${o.language} vs ${s.lang}` :
        o.startsAt !== t.toISOString() ? 'time' : o.districtUrl !== want ? `link\n  ours ${o.districtUrl}\n  want ${want}` : '';
      if (why) { problems++; console.log('✗', group.entityName, s.lang, s.showTimeISO, why); }
    }
    await new Promise(r => setTimeout(r, 400));
  }
}
console.log(`${checked} upcoming shows checked, ${problems} problems`);
```

### Check 2: what a phone tap actually opens

This drives headless Chrome over the DevTools protocol (Node 22+, no extra packages). It emulates an iPhone on **your**
site, clicks every seat link, and records the address the click follows after your own handler ran, then cancels the
navigation. It then checks that the OneLink parameters match the seat link and that all three fallbacks are the seat
link. Nothing is loaded from District.

```js
// node tap.mjs https://yoursite.example /movies
import {spawn} from 'node:child_process';
const [site, path] = process.argv.slice(2), port = 9400;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',   // or google-chrome on Linux
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/tap-${port}`, 'about:blank'], {stdio: 'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
while (!ws) { await sleep(200); try { const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); if (t) ws = new WebSocket(t.webSocketDebuggerUrl); } catch {} }
await new Promise(r => ws.onopen = r);
let id = 0; const wait = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)(d); wait.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({id, method, params})); });
await send('Emulation.setUserAgentOverride', {userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 3, mobile: true});
await send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
await send('Page.navigate', {url: site + path});
await sleep(7000);   // if your page shows one date at a time, click that date's button here first
const {result} = await send('Runtime.evaluate', {awaitPromise: true, returnByValue: true, expression: `(async () => {
  const seen = []; addEventListener('click', e => { const a = e.target.closest('a'); if (a) { seen.push(a.href); e.preventDefault(); } });
  const out = [];
  for (const a of document.querySelectorAll('a[href*="seat-layout"]')) {
    const seat = a.href; seen.length = 0; a.click();
    out.push({seat, followed: seen[0]}); await new Promise(r => setTimeout(r, 1100));   // let the href be restored
  }
  return out; })()`});
chrome.kill();
let ok = 0;
for (const {seat, followed} of result.result.value) {
  const u = new URL(followed), s = new URL(seat), lp = JSON.parse(u.searchParams.get('link_params') || '{}');
  const [cinema, session, variant] = s.searchParams.get('encsessionid').split('-');
  const good = u.host === 'link.district.in' && lp.cinema_id === cinema && lp.session_id === session
    && lp.movie_variant === variant.toUpperCase() && lp.format_id === s.pathname.split('/').pop()
    && lp.show_date === s.searchParams.get('fromdate') && lp.movie_id === s.searchParams.get('contentid')
    && ['af_web_dp', 'af_ios_url', 'af_android_url'].every(k => u.searchParams.get(k) === seat);
  ok += good; if (!good) console.log('✗', seat, '→', followed);
}
console.log(`${ok}/${result.result.value.length} taps open the app link for exactly that show`);
```

### By hand

Open shows on the first date, the next day and the furthest date, on desktop and on a phone, in every language. Each
must open its own seat map. The phone check with the app installed is the only one the scripts can't do (see
section 6).

## 10. Lessons learned

| Symptom | Cause | Fix |
|---|---|---|
| Later dates say "Booking closed"; the first date works | Seat link missing `fromdate` | Add the show's India date (section 3) |
| "Hindi shows fail, English works" | Was the same missing `fromdate`: the shows tried happened to fall on different dates | Fix `fromdate` first, then re-test |
| Only one day of shows | The main page holds one date | Fetch every `sessionDates` entry with `?fromdate=` |
| Shows missing for a date now and then | District answered with another date's page | Validate the date, retry with a cache-buster, keep previous shows |
| Times 5:30 hours off | `showTime` is UTC without `Z` | `new Date(showTime + 'Z')`, display in Asia/Kolkata |
| A button opens another cinema's show | Session ID from another cinema | Check every `encSessionId` part (section 4) |
| Phone opens the District app's home, not the seat | The app claims every `www.district.in` link but can't open seat-layout URLs | OneLink with `open_movie_seat_page` (section 6) |
| Phone app opens Hindi shows at the film page, English works (every link variant alike) | OneLink on `/DSTRKT?…`: the app claims only `/DSTRKT/*`, so the phone fell back to the web seat page, which the app opens at the default (English) version | Use `/DSTRKT/?…` with District's share-link parameters (section 6) |
| Every show at one cinema fails in the app, another cinema works | `parent_caller_type: MOVIES` finds shows only in the app's current city, and the cinemas are in different District cities | Use `CINEMAS` (section 6) |
| A language's shows look wrong or missing | Language or variant taken from film-level fields | Read `lang`, `mid` and `fid` from each session (section 2) |
| Fixed, but old links still appear | A listings cache or CDN | Re-sync and refresh caches (section 7) |
| District checkout inside an iframe loops or logs out | Third-party cookies are blocked | Always open District in a new tab or the app |
