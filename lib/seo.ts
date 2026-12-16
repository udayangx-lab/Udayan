// Search settings shared by the website and the admin. Keep this module free of server-only imports.
import type {PageSlug, SiteContent} from './data';

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || 'https://udayancinema.com').replace(/\/+$/, '');
export const siteName = 'Udayan Cinema';
export const absoluteUrl = (path: string) => /^https?:\/\//.test(path) ? path : siteUrl + (path.startsWith('/') ? path : '/' + path);

/** Search settings for one page: the title may use %title%, %sep%, %sitename%, %category% and %year%. */
export type PageSeo = {title: string; description: string; keyword: string; image: string; noindex: boolean; canonical: string};
export type BuiltinPage = 'home' | PageSlug;

export type SeoSettings = {
  separator: string;
  defaultImage: string;
  bing: string;
  social: {instagram: string; youtube: string; x: string; whatsapp: string};
  /** Google Business Profile links ("Share" → copy link), one per cinema id. */
  business: Record<string, string>;
  /** Opening hours per cinema id in schema.org form, e.g. "Mo-Su 09:00-23:30". */
  hours: Record<string, string>;
  priceRange: string;
  /** Towns each cinema serves, for local search. One comma-separated list per cinema id. */
  areas: Record<string, string>;
  blog: {title: string; heading: string; intro: string; description: string; perPage: number; /** Narrator for the audio version of posts. */ voice: string};
  pages: Partial<Record<BuiltinPage, Partial<PageSeo>>>;
  robots: string;
};

export const defaultSeo: SeoSettings = {
  separator: '|',
  defaultImage: '/images/WhatsApp-Image-2025-11-03-at-9.44.56-AM.jpeg',
  bing: '',
  social: {instagram: '', youtube: '', x: '', whatsapp: ''},
  business: {sheoraphuli: '', tarakeswar: ''},
  hours: {sheoraphuli: '', tarakeswar: ''},
  priceRange: '₹₹',
  areas: {
    sheoraphuli: 'Sheoraphuli, Serampore, Baidyabati, Rishra, Konnagar, Champdani, Chandannagar, Bhadreswar',
    tarakeswar: 'Tarakeswar, Haripal, Singur, Champadanga, Arambagh, Dhaniakhali, Pursurah',
  },
  blog: {
    title: 'Movie news, guides & stories %sep% %sitename%',
    heading: 'Stories from the big screen.',
    intro: 'Film news, release guides, behind-the-scenes stories and everything happening at Udayan in Sheoraphuli and Tarakeswar.',
    description: 'Movie news, new release guides and stories from Udayan Cinema, Hooghly’s movie theatre since 1946, in Sheoraphuli and Tarakeswar.',
    perPage: 9,
    voice: 'af_heart',
  },
  pages: {},
  robots: '',
};

/** Tuned defaults for the built-in pages; anything the team saves in Admin → Pages wins. */
export const builtinSeoDefaults: Record<BuiltinPage, PageSeo> = {
  home: {title: 'Udayan Cinema: Movies & Showtimes in Sheoraphuli, Tarakeswar', keyword: 'Udayan Cinema', image: '', noindex: false, canonical: '',
    description: 'Udayan Cinema, Hooghly’s movie theatre since 1946. See today’s showtimes in Sheoraphuli and Tarakeswar and book tickets on District. Dolby 7.1, DPD Café.'},
  movies: {title: 'Showtimes Today: Sheoraphuli & Tarakeswar %sep% %sitename%', keyword: 'showtimes', image: '', noindex: false, canonical: '',
    description: 'Movies showing today at Udayan Cinema in Sheoraphuli and Tarakeswar, Hooghly. Check showtimes, ticket prices and coming soon films, then book on District.'},
  experience: {title: 'Dolby 7.1, 2K Laser & Recliners %sep% %sitename%', keyword: 'Dolby 7.1', image: '', noindex: false, canonical: '',
    description: 'Watch films the way they were meant to be seen at Udayan Cinema: 2K laser projection, Dolby 7.1 surround sound, luxury recliner seating and DPD Café.'},
  about: {title: 'Our Story: Hooghly’s Cinema Since 1946 %sep% %sitename%', keyword: 'since 1946', image: '', noindex: false, canonical: '',
    description: 'Udayan Cinema opened in Sheoraphuli on 27 December 1946. Discover the story of the Daw family, our 2016 multiplex and our new Tarakeswar cinema.'},
  gallery: {title: 'Photo Gallery %sep% %sitename%', keyword: 'Udayan Cinema photos', image: '', noindex: false, canonical: '',
    description: 'Take a look inside Udayan Cinema in Sheoraphuli and Tarakeswar: our auditoriums, recliner seats, lobby and DPD Café, in photos.'},
  'dpd-cafe': {title: 'DPD Lounge & Café %sep% %sitename%', keyword: 'DPD Café', image: '', noindex: false, canonical: '',
    description: 'Coffee, snacks and meals before or after your film at The DPD Lounge & Café, at Udayan Cinema Sheoraphuli and Silvision Mall, Tarakeswar.'},
  contact: {title: 'Address, Directions & Parking %sep% %sitename%', keyword: 'Udayan Cinema address', image: '', noindex: false, canonical: '',
    description: 'Udayan Cinema addresses, phone numbers, parking and directions: 35 Grand Trunk Road, Sheoraphuli and Silvision Mall, Tarakeswar, Hooghly.'},
  'hooghly-river': {title: 'Along the Hooghly: A Visual Journal %sep% %sitename%', keyword: 'Hooghly river', image: '', noindex: false, canonical: '',
    description: 'Udayan Cinema’s visual collection celebrating the Hooghly river and the towns along its banks that we have called home since 1946.'},
  advertisement: {title: 'Cinema Advertising in Hooghly %sep% %sitename%', keyword: 'cinema advertising', image: '', noindex: false, canonical: '',
    description: 'Advertise on the big screen and around Udayan Cinema in Sheoraphuli and Tarakeswar. On-screen ads, seat and entrance branding, standees and more.'},
  career: {title: 'Careers & Jobs %sep% %sitename%', keyword: 'jobs', image: '', noindex: false, canonical: '',
    description: 'Looking for a job at a cinema in Hooghly? Join the team behind Udayan Cinema in Sheoraphuli and Tarakeswar. Send your details and CV online.'},
  'patron-feedback': {title: 'Patron Feedback %sep% %sitename%', keyword: 'feedback', image: '', noindex: false, canonical: '',
    description: 'Tell Udayan Cinema about your visit. Rate cleanliness, picture, sound, food and staff at our Sheoraphuli and Tarakeswar cinemas.'},
};

export const builtinPath = (page: BuiltinPage) => page === 'home' ? '/' : '/' + page;

/** Fills %title%, %sep%, %sitename%, %category% and %year% in a title. */
export function fillTitle(template: string, values: {title?: string; category?: string; separator?: string}) {
  return template
    .replaceAll('%title%', values.title || '')
    .replaceAll('%sep%', values.separator || '|')
    .replaceAll('%sitename%', siteName)
    .replaceAll('%category%', values.category || '')
    .replaceAll('%year%', String(new Date().getFullYear()))
    .replace(/\s{2,}/g, ' ').trim();
}

/** The resolved search settings of a built-in page. */
export function builtinSeo(page: BuiltinPage, seo: SeoSettings, content: SiteContent): PageSeo & {resolvedTitle: string; heading: string} {
  const base = builtinSeoDefaults[page];
  const saved = seo.pages[page] || {};
  const pick = <K extends keyof PageSeo>(key: K): PageSeo[K] => (saved[key] ?? base[key]) as PageSeo[K];
  const heading = page === 'home' ? siteName : content.pages[page].title;
  const legacy = page === 'home' ? content.home.seoDescription : content.pages[page].seoDescription;
  const description = saved.description || base.description || legacy || (page === 'home' ? '' : content.pages[page].description);
  const merged: PageSeo = {title: pick('title') || '%title% %sep% %sitename%', description, keyword: pick('keyword'), image: pick('image'), noindex: Boolean(pick('noindex')), canonical: pick('canonical')};
  return {...merged, heading, resolvedTitle: fillTitle(merged.title, {title: heading, separator: seo.separator})};
}

/** Text for <meta name="robots"> style flags. */
export type RobotsFlags = {noindex?: boolean; nofollow?: boolean; noarchive?: boolean; noimageindex?: boolean; nosnippet?: boolean};

/** JSON for a <script type="application/ld+json">, with "<" escaped so text can never close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
