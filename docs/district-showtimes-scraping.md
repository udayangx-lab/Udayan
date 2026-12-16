# District showtimes and seat links: how to scrape them correctly

A self-contained guide for any cinema website that lists its showtimes from **District (by Zomato)** and sends people
to District to choose seats. It explains where the data comes from, how to build seat links that work for every date,
how to check each show before offering a link, and the bugs this fixes.

Written from a working integration (December 2026). District has no public API, so everything here reads the data
District's own web pages ship to browsers. Re-check the field names against a live page before relying on them.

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
| `encSessionId` | `"1102426-26192-obep2t-zdwddffdqq"` | `cinema-session-variant-format`; goes into the seat link. |
| `areas[].price` | `230` | Seat class prices; the lowest positive one is "from ₹…". |
| `audi`, `premiumLabel` | `"SCREEN 2"`, `"2K DOLBY 7.1"` | Screen and its label. |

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
  `encsessionid` that ends in the cinema ID instead of the format. Both work, but don't mix the two formats.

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

On phones the District app claims `www.district.in` links but cannot open a seat-layout URL itself; it lands on its
home screen. District's own "share this show" links are AppsFlyer **OneLink** links, and you can build the same one
from the seat URL:

```
https://link.district.in/DSTRKT?pid=<yoursite>&c=showtimes&link_type=open_movie_seat_page
  &link_params={"movie_id":"<contentId>","cinema_id":"<cinemaId>","session_id":"<sid>","show_date":"<YYYY-MM-DD IST>",
                "format_id":"<frmtid>","movie_variant":"<MID upper-case>","is_free_seating":"false",
                "parent_caller_type":"CINEMAS","is_tuesday99":"false"}
  &deep_link_value=edition://resolve-onelink?link_type=open_movie_seat_page&link_params=<same JSON, URL-encoded>
  &af_dp=edition://resolve-onelink&af_force_deeplink=true
  &af_web_dp=<seatUrl>&af_android_url=<seatUrl>&af_ios_url=<seatUrl>
```

* Take `cinema_id`, `session_id` and `movie_variant` from `encsessionid`, `format_id` from the URL path, and
  `movie_id` from `contentid`.
* `parent_caller_type: CINEMAS` makes the app resolve the show from the cinema's sessions, whatever city the app is set to.
* The fallbacks point to the web seat URL, which now includes `fromdate`, so without the app the same seat page opens
  in the browser.
* Swap the link's `href` to the OneLink **during the tap itself**, on phones only (a genuine tap is what lets a page
  open an app), then restore it after about a second. Desktop keeps the plain seat link.

**Open issue:** on 16 December, shows up to three days ahead opened the exact seat page in the app, but shows four days
ahead opened the film's general page. District's data for both days was identical in shape, so it looks like a limit
inside the app. To investigate, share a far-ahead show from the District app itself (seat page → Share) and compare
its link with yours. Until then, the web seat page (desktop, or no app installed) works for every date.

What has been ruled out so far: District's page data for the failing date is identical in shape to a working date (only
the session number and date differ), the app link carries the right session, date, variant and format for every show,
and with no app installed District's link server redirects to the exact seat page. Two things worth checking
on a real phone are the format ID's original spelling (`fid`, such as `zdwDdFFDqQ`, where seat URLs use it lower-case)
and `parent_caller_type: "MOVIES"`. Note that District's app claims every `www.district.in` path (see its
`/.well-known/apple-app-site-association`), so a plain web seat link tapped on a phone with the app installed opens the
app, not the browser.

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

## 9. Checking a live site end to end

* Query your stored shows: every show with `seat: true` must have a `fromdate` equal to its date, with no mismatches.
* Fetch your public listings JSON and pages and confirm the seat links in them contain `fromdate`.
* By hand: open shows on the first date, the next day and the furthest date, on desktop and on a phone, for every
  language. Each must open its own seat map.

## 10. Lessons learned

| Symptom | Cause | Fix |
|---|---|---|
| Later dates say "Booking closed"; the first date works | Seat link missing `fromdate` | Add the show's India date (section 3) |
| "Hindi shows fail, English works" | Was the same missing `fromdate`: the shows tried happened to fall on different dates | Fix `fromdate` first, then re-test |
| Only one day of shows | The main page holds one date | Fetch every `sessionDates` entry with `?fromdate=` |
| Shows missing for a date now and then | District answered with another date's page | Validate the date, retry with a cache-buster, keep previous shows |
| Times 5:30 hours off | `showTime` is UTC without `Z` | `new Date(showTime + 'Z')`, display in Asia/Kolkata |
| A button opens another cinema's show | Session ID from another cinema | Check every `encSessionId` part (section 4) |
| Phone opens the District app's home, not the seat | The app can't open seat-layout URLs | OneLink with `open_movie_seat_page` (section 6) |
| Fixed, but old links still appear | A listings cache or CDN | Re-sync and refresh caches (section 7) |
| District checkout inside an iframe loops or logs out | Third-party cookies are blocked | Always open District in a new tab or the app |
