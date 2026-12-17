import {searchConsoleStatus} from '@/lib/server/google';
import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowRight, Check, CircleAlert, CircleCheck, ExternalLink, Trash2, X} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {readContent} from '@/lib/server/content';
import {listNotFound, listRedirects, readSeo} from '@/lib/server/seo';
import {listPosts} from '@/lib/server/posts';
import {analyzeAllBuiltin} from '@/lib/server/builtin-analysis';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {ScoreBadge} from '@/components/admin/editor/seo-parts';
import {addRedirectAction, clearNotFoundAction, deleteRedirectAction, removeSarvamKeyAction, saveSarvamKeyAction, saveSeoSettings} from '@/app/admin/seo-actions';
import {collect, isLive} from '@/lib/blog';
import {siteUrl} from '@/lib/seo';
import sitemap from '@/app/sitemap';
import {isSarvamVoice, narrationVoices} from '@/lib/narration';
import {sarvamStatus} from '@/lib/server/sarvam';


export const metadata: Metadata = {title: 'SEO'};
type Search = Promise<Record<string, string | string[] | undefined>>;
const tabs = {overview: 'Overview', general: 'General', local: 'Local SEO', social: 'Social profiles', blog: 'Blog archive', redirects: 'Redirects', '404': '404 log'} as const;
type Tab = keyof typeof tabs;
// Integer-like keys ('404') sort first in Object.keys, so keep the order explicit.
const tabOrder: Tab[] = ['overview', 'general', 'local', 'social', 'blog', 'redirects', '404'];
const date = (value: string | null) => value ? new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}).format(new Date(value)) : '—';

export default async function Seo({searchParams}: {searchParams: Search}) {
  await requireAdmin('content');
  const params = await searchParams;
  const tab: Tab = tabOrder.find(item => item === params.tab) || 'overview';
  const [seo, content] = await Promise.all([readSeo(), readContent()]);
  const gsc = await searchConsoleStatus(content.integrations.searchConsole);
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">WEBSITE</span><h1>SEO</h1>
      <p className="admin-subtitle">Everything Google reads about Udayan: titles, local business details, sitemaps, redirects and broken links.</p></div>
      <div className="admin-actions"><a className="admin-button" href="/sitemap.xml" target="_blank" rel="noreferrer"><ExternalLink size={16}/>Sitemap</a>
        <a className="admin-button" href="/robots.txt" target="_blank" rel="noreferrer"><ExternalLink size={16}/>robots.txt</a></div></header>
    <Notice searchParams={searchParams}/>
    <nav className="admin-seg seo-seg" aria-label="SEO sections">{tabOrder.map(item => <Link key={item} href={item === 'overview' ? '/admin/seo' : `/admin/seo?tab=${item}`} aria-current={tab === item ? 'page' : undefined}>{tabs[item]}</Link>)}</nav>
    {tab === 'overview' && <Overview/>}
    {tab === 'general' && <form action={saveSeoSettings} className="admin-form"><input type="hidden" name="tab" value="general"/>
      <section className="admin-panel admin-form wide"><h2>Titles & sharing</h2>
        <label>Title separator<select name="separator" defaultValue={seo.separator}>{['|', '–', '-', '•', '·', '»', ':'].map(item => <option key={item} value={item}>{item}</option>)}</select>
          <small>Used by %sep% in titles, e.g. “Movies {seo.separator} Udayan Cinema”.</small></label>
        <label>Default share image<input name="defaultImage" defaultValue={seo.defaultImage} placeholder="/images/… or https://…"/>
          <small>Shown when a page without its own image is shared. Upload in any editor and paste the /media/… address, or keep the current photo.</small></label>
      </section>
      <section className="admin-panel admin-form wide"><h2>Search engines</h2>
        <p>Google Search Console and Analytics are connected under <Link href="/admin/site#google">Site & Google</Link>. {gsc ? `Search Console is verified${gsc === 'dns' ? ' by a DNS record on the domain' : ''}.` : 'Search Console is not connected yet.'}</p>
        <label>Bing Webmaster verification<input name="bing" defaultValue={seo.bing} placeholder='<meta name="msvalidate.01" content="…">'/>
          <small>Bing also powers Yahoo, DuckDuckGo and ChatGPT search. Add the site at bing.com/webmasters (you can import it from Search Console), choose the meta tag, and paste it here.</small></label>
        <label>Extra robots.txt rules<textarea name="robots" defaultValue={seo.robots} rows={3} placeholder="Disallow: /private-page"/>
          <small>Only “Disallow: /path” lines are used. The admin, APIs and data feeds are always blocked; the sitemap is always listed.</small></label>
      </section>
      <div className="admin-actions"><SubmitButton>Save</SubmitButton></div></form>}
    {tab === 'local' && <form action={saveSeoSettings} className="admin-form"><input type="hidden" name="tab" value="local"/>
      <section className="admin-panel admin-form wide"><h2>Local business details</h2>
        <p>These become MovieTheater structured data on every page, so Google links the website to each cinema on Maps. Keep the name, address and phone the same as on Google Maps and District.</p>
        <label>Price range<input name="priceRange" defaultValue={seo.priceRange} maxLength={10} placeholder="₹₹"/><small>₹ (budget) to ₹₹₹₹ (premium).</small></label>
      </section>
      {content.cinemas.map(cinema => <section key={cinema.id} className="admin-panel admin-form wide"><h2>Udayan {cinema.name}</h2>
        <p className="admin-footnote">{cinema.address} · +91 {cinema.phone} · edit these under <Link href="/admin/cinemas">Cinemas</Link>.</p>
        <label>Google Business Profile link<input name={`business.${cinema.id}`} defaultValue={seo.business[cinema.id] || ''} placeholder="https://maps.app.goo.gl/…"/>
          <small>Open the cinema on Google Maps → Share → Copy link. This is the strongest local signal: it tells Google the website and the Maps listing are the same place.</small></label>
        <label>Opening hours<input name={`hours.${cinema.id}`} defaultValue={seo.hours[cinema.id] || ''} placeholder="Mo-Su 09:00-23:30"/><small>Days Mo Tu We Th Fr Sa Su, 24-hour times. Separate different hours with commas.</small></label>
        <label>Towns served<textarea name={`areas.${cinema.id}`} defaultValue={seo.areas[cinema.id] || ''} rows={2}/><small>Comma-separated. Helps Google show this cinema to people searching from these towns.</small></label>
      </section>)}
      <div className="admin-actions"><SubmitButton>Save</SubmitButton></div></form>}
    {tab === 'social' && <form action={saveSeoSettings} className="admin-form"><input type="hidden" name="tab" value="social"/>
      <section className="admin-panel admin-form wide"><h2>Social profiles</h2>
        <p>Linked from the organisation’s structured data (“sameAs”), so Google can show them in the knowledge panel. Facebook is set under <Link href="/admin/site">Site & Google</Link>: {content.facebook || 'not set'}.</p>
        <label>Instagram<input name="instagram" defaultValue={seo.social.instagram} placeholder="https://www.instagram.com/…"/></label>
        <label>YouTube<input name="youtube" defaultValue={seo.social.youtube} placeholder="https://www.youtube.com/@…"/></label>
        <label>X (Twitter)<input name="x" defaultValue={seo.social.x} placeholder="https://x.com/…"/></label>
        <label>WhatsApp channel<input name="whatsapp" defaultValue={seo.social.whatsapp} placeholder="https://whatsapp.com/channel/…"/></label>
      </section>
      <div className="admin-actions"><SubmitButton>Save</SubmitButton></div></form>}
    {tab === 'blog' && <form action={saveSeoSettings} className="admin-form"><input type="hidden" name="tab" value="blog"/>
      <section className="admin-panel admin-form wide"><h2>Blog page</h2>
        <label>SEO title<input name="title" defaultValue={seo.blog.title} maxLength={160}/><small>%sep% and %sitename% work here too.</small></label>
        <label>Meta description<textarea name="description" defaultValue={seo.blog.description} rows={3} maxLength={320}/></label>
        <label>Heading<input name="heading" defaultValue={seo.blog.heading} maxLength={120}/></label>
        <label>Introduction<textarea name="intro" defaultValue={seo.blog.intro} rows={3} maxLength={400}/></label>
        <label>Posts per page<input type="number" name="perPage" min={3} max={30} defaultValue={seo.blog.perPage}/></label>
        <label>Narrator voice<select name="voice" defaultValue={seo.blog.voice}>{narrationVoices.map(voice => <option key={voice.id} value={voice.id}>{voice.name}: {voice.note}</option>)}</select>
          <small>Every published post gets a “Listen” player, read aloud by this voice. Changing it re-records all posts in the background: seconds a post with Sarvam, about 45 minutes with Svara.</small></label>
        <p className="admin-footnote">Tag listings are kept out of Google automatically, so they don’t compete with your posts and categories.</p>
      </section>
      <div className="admin-actions"><SubmitButton>Save</SubmitButton></div></form>}
    {tab === 'blog' && <SarvamVoices/>}
    {tab === 'redirects' && <Redirects/>}
    {tab === '404' && <NotFoundLog/>}
  </>;
}

async function Overview() {
  const [seo, content, posts, pages, builtins, missing, redirects, urls] = await Promise.all([readSeo(), readContent(), listPosts({kind: 'post'}), listPosts({kind: 'page'}),
    analyzeAllBuiltin(), listNotFound(500), listRedirects(), sitemap().catch(() => [])]);
  const live = [...posts, ...pages].filter(post => isLive(post));
  const scores = [...builtins.filter(item => item.sample.ok).map(item => item.analysis.score), ...live.map(post => post.score)];
  const average = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const noAlt = live.reduce((sum, post) => sum + collect(post.body).images.filter(image => !image.alt.trim()).length + (post.cover && !post.coverAlt ? 1 : 0), 0);
  const recent404 = missing.filter(item => !item.bot && Date.now() - Date.parse(item.lastAt) < 7 * 864e5);
  const businessSet = content.cinemas.filter(cinema => seo.business[cinema.id]).length;
  const gsc = await searchConsoleStatus(content.integrations.searchConsole);
  const items: {ok: boolean | 'warn'; title: string; text: string; href?: string}[] = [
    {ok: urls.length > 0, title: 'Sitemap', text: `${urls.length} addresses listed at ${siteUrl}/sitemap.xml. Submit it once in Search Console → Sitemaps.`, href: '/sitemap.xml'},
    {ok: true, title: 'robots.txt', text: 'Search engines may crawl every public page; the admin and data feeds are blocked.', href: '/robots.txt'},
    {ok: Boolean(gsc), title: 'Google Search Console', text: gsc ? 'Verified. Check Performance there weekly for the searches you appear in.' : 'Not connected. It shows what people search to find you, and is how you submit the sitemap.', href: '/admin/site#google'},
    {ok: businessSet === content.cinemas.length ? true : 'warn', title: 'Google Business Profiles', text: `${businessSet} of ${content.cinemas.length} cinemas linked. Maps listings decide most “cinema near me” results.`, href: '/admin/seo?tab=local'},
    {ok: seo.bing ? true : 'warn', title: 'Bing Webmaster Tools', text: seo.bing ? 'Verified.' : 'Not connected. Bing feeds Yahoo, DuckDuckGo and ChatGPT search.', href: '/admin/seo?tab=general'},
    {ok: Boolean(content.integrations.gaId) || 'warn', title: 'Google Analytics', text: content.integrations.gaId ? 'Connected.' : 'Optional: this panel’s own Analytics already counts visits.', href: '/admin/site#google'},
    {ok: posts.filter(post => isLive(post)).length >= 4 ? true : 'warn', title: 'Fresh content', text: `${posts.filter(post => isLive(post)).length} published blog posts. Posting weekly about new releases in Hooghly builds rankings.`, href: '/admin/blog/new'},
    {ok: noAlt === 0, title: 'Image alt text', text: noAlt ? `${noAlt} images in posts and pages have no alt text.` : 'Every image in your posts and pages has alt text.'},
    {ok: recent404.length === 0 ? true : 'warn', title: 'Broken links', text: recent404.length ? `${recent404.length} missing addresses were visited this week. Redirect them to the right pages.` : 'No visitors hit a missing page this week.', href: '/admin/seo?tab=404'},
  ];
  const weakest = [...builtins.filter(item => item.sample.ok).map(item => ({name: item.page === 'home' ? 'Home' : item.settings.heading, href: `/admin/pages/site/${item.page}`, score: item.analysis.score})),
    ...live.map(post => ({name: post.title, href: `/admin/${post.kind === 'post' ? 'blog' : 'pages'}/${post.id}`, score: post.score}))].sort((a, b) => a.score - b.score).slice(0, 6);
  return <>
    <div className="admin-stats post-stats">
      <div className="admin-stat"><span>Average SEO score</span><b>{scores.length ? <ScoreBadge score={average}/> : '—'}</b></div>
      <div className="admin-stat"><span>Indexed addresses</span><b>{urls.length}</b></div>
      <div className="admin-stat"><span>Redirects</span><b>{redirects.length}</b></div>
      <div className="admin-stat"><span>404s this week</span><b>{recent404.length}</b></div>
    </div>
    <div className="seo-overview">
      <section className="admin-panel"><h2>Health check</h2><ul className="seo-health">{items.map(item => <li key={item.title} className={item.ok === true ? 'good' : item.ok === 'warn' ? 'warn' : 'bad'}>
        <span className="seo-check-icon">{item.ok === true ? <Check size={14}/> : item.ok === 'warn' ? <CircleAlert size={14}/> : <X size={14}/>}</span>
        <div><b>{item.title}</b><p>{item.text}</p></div>{item.href && <Link href={item.href} aria-label={`Open ${item.title}`}><ArrowRight size={16}/></Link>}</li>)}</ul></section>
      <section className="admin-panel"><h2>Improve these first</h2>
        <ul className="seo-weakest">{weakest.map(item => <li key={item.href}><ScoreBadge score={item.score} size="small"/><Link href={item.href}>{item.name}</Link></li>)}</ul>
        <h2>Winning local search in Hooghly</h2>
        <ol className="seo-tips">
          <li><b>Google Business Profile</b> for each cinema: correct category (Movie theater), hours, photos every week, and reply to every review.</li>
          <li><b>Ask happy patrons for Google reviews</b>: a QR code at the exit and on the ticket counter.</li>
          <li><b>One page per town</b> (Pages → New page): “Cinema near Serampore”, “Movies in Chandannagar”, with directions and travel time.</li>
          <li><b>Blog every week</b> about releases at Udayan: “Avengers: Doomsday in Sheoraphuli: showtimes & tickets”. Link each post to the Movies page.</li>
          <li><b>Same name, address and phone everywhere</b>: Google, District, Justdial, Facebook and this site.</li>
          <li><b>District listing</b>: District ranks its own pages by the data the cinema gives District, so keep posters, timings and descriptions complete in the District partner panel.</li>
        </ol></section>
    </div>
  </>;
}

async function Redirects() {
  const redirects = await listRedirects();
  return <>
    <form action={addRedirectAction} className="admin-panel admin-form wide seo-redirect-form"><h2>Add a redirect</h2>
      <p>Send visitors and Google from an old or changed address to the right page. Old addresses from the previous website belong here.</p>
      <div className="admin-grid-form">
        <label>Old address<input name="source" required placeholder="/about-us.html or /events/*"/><small>End with /* to redirect a whole old section, e.g. /events/* → /movies.</small></label>
        <label>New address<input name="target" required placeholder="/about"/></label>
        <label>Type<select name="type"><option value="permanent">Permanent (301)</option><option value="temporary">Temporary (302)</option></select></label>
        <label>Note<input name="note" placeholder="Optional" maxLength={120}/></label>
      </div>
      <div className="admin-actions"><SubmitButton>Add redirect</SubmitButton></div>
    </form>
    <section className="admin-panel"><div className="admin-panel-head"><h2>{redirects.length} {redirects.length === 1 ? 'redirect' : 'redirects'}</h2></div>
      {redirects.length ? <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>From</th><th>To</th><th>Type</th><th>Hits</th><th>Last used</th><th><span className="sr-only">Remove</span></th></tr></thead>
        <tbody>{redirects.map(item => <tr key={item.id}><td><code>{item.source}</code>{item.note && <span>{item.note}</span>}</td><td><code>{item.target}</code></td><td>{item.permanent ? '301' : '302'}</td><td>{item.hits}</td><td>{date(item.lastHitAt)}</td>
          <td><form action={deleteRedirectAction}><input type="hidden" name="id" value={item.id}/><SubmitButton className="admin-button small" pending="…" confirm="Remove this redirect?"><Trash2 size={14}/>Remove</SubmitButton></form></td></tr>)}</tbody>
      </table></div> : <p className="admin-empty">No redirects yet. Changing a published post’s address adds one automatically.</p>}
    </section>
  </>;
}

async function NotFoundLog() {
  const missing = await listNotFound();
  const people = missing.filter(item => !item.bot);
  return <section className="admin-panel">
    <div className="admin-panel-head"><h2>Missing pages people tried to open</h2>
      {missing.length > 0 && <form action={clearNotFoundAction}><SubmitButton className="admin-button small" pending="Clearing…" confirm="Clear the whole 404 log?">Clear log</SubmitButton></form>}</div>
    <p className="admin-footnote">Old links from the previous website, mistyped addresses and links from other sites. Redirect the useful ones; scanners probing for WordPress files are left out.</p>
    {missing.length ? <div className="admin-table-wrap"><table className="admin-table">
      <thead><tr><th>Address</th><th>Hits</th><th>Came from</th><th>Last seen</th><th>Redirect to</th></tr></thead>
      <tbody>{[...people, ...missing.filter(item => item.bot)].map(item => <tr key={item.path}>
        <td><code>{item.path}</code>{item.bot && <span>Search engine or bot</span>}</td><td>{item.hits}</td><td>{item.referrer ? <span className="seo-referrer">{item.referrer}</span> : '—'}</td><td>{date(item.lastAt)}</td>
        <td><form action={addRedirectAction} className="seo-inline-redirect"><input type="hidden" name="source" value={item.path}/><input type="hidden" name="from" value="404"/>
          <input name="target" placeholder="/movies" required aria-label={`New address for ${item.path}`}/><SubmitButton className="admin-button small" pending="…">Redirect</SubmitButton></form></td>
      </tr>)}</tbody>
    </table></div> : <p className="admin-empty">No missing pages logged.</p>}
  </section>;
}

async function SarvamVoices() {
  const status = await sarvamStatus();
  return <>
    <form id="sarvam" action={saveSarvamKeyAction} className="admin-panel admin-form wide">
      <h2>Sarvam AI voices</h2>
      <p>Sarvam’s Bulbul voices read Indian English fluently and record a post in seconds. Sarvam is a paid service: about ₹2 for every 1,000 characters, so roughly ₹10–15 a post, and only when a post is new or edited (unchanged paragraphs are never paid for twice). New accounts get ₹100 of free credit.</p>
      <ol className="admin-steps">
        <li>Sign up at <a href="https://dashboard.sarvam.ai" target="_blank" rel="noopener noreferrer">dashboard.sarvam.ai</a>.</li>
        <li>Open <b>API keys</b>, create a key, and paste it below. Saving checks it with Sarvam.</li>
        <li>Listen to the voices below, choose one under <b>Narrator voice</b> above, and press Save.</li>
      </ol>
      {status.set
        ? <div className="admin-callout"><CircleCheck size={20}/><div><strong>Sarvam is connected.</strong><p>Key ending in <code>{status.last4}</code>{status.fromServer ? ', from the server environment' : ''}.</p></div></div>
        : status.unreadable ? <div className="admin-callout warning"><CircleAlert size={20}/><div><strong>Paste the key again.</strong><p>The saved key can no longer be read.</p></div></div> : null}
      <label>Sarvam API key<input type="password" name="key" autoComplete="off" placeholder={status.set ? 'Saved. Paste a new key to replace it' : 'sk_…'} required/>
        <small>Stored encrypted and never shown again. Only the blog post’s text is sent to Sarvam.</small></label>
      <div className="admin-actions"><SubmitButton pending="Checking with Sarvam…">Save and check</SubmitButton></div>
    </form>
    {status.set && <section className="admin-panel admin-form wide">
      <h2>Listen before you choose</h2>
      <p>Each sample is made the first time you press play (a few paise).</p>
      <ul className="admin-voice-samples">{narrationVoices.filter(voice => isSarvamVoice(voice.id)).map(voice =>
        <li key={voice.id}><span><b>{voice.name}</b> {voice.note}</span><audio controls preload="none" src={`/admin/voice-sample?voice=${voice.id}`}/></li>)}</ul>
    </section>}
    {status.set && !status.fromServer && <form action={removeSarvamKeyAction} className="admin-panel admin-form">
      <h2>Remove the Sarvam key</h2>
      <p>Posts keep their recordings. New or edited posts can’t be recorded in a Sarvam voice until a key is saved again.</p>
      <div className="admin-actions"><SubmitButton className="admin-button" pending="Removing…" confirm="Remove the Sarvam API key?">Remove key</SubmitButton></div>
    </form>}
  </>;
}
