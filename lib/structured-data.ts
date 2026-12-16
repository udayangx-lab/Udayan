// schema.org data for Google: who Udayan is, where the cinemas are, what is showing, and what each article is.
import type {Cinema, SiteContent} from './data';
import {absoluteUrl, siteName, siteUrl, type SeoSettings} from './seo';
import {postPath, type Post} from './blog';
import type {AssistantData} from './assistant/data';

const orgId = siteUrl + '/#organization';
const siteId = siteUrl + '/#website';
export const theaterId = (cinema: Pick<Cinema, 'id'>) => `${siteUrl}/#cinema-${cinema.id}`;

function postal(address: string) {
  const pin = address.match(/\b(\d{6})\b/)?.[1];
  const parts = address.split(',').map(part => part.trim()).filter(Boolean);
  const locality = parts.length > 2 ? parts[parts.length - 3] : parts[0];
  return {'@type': 'PostalAddress', streetAddress: parts.slice(0, Math.max(1, parts.length - 3)).join(', '), addressLocality: locality.replace(/\s*\d{6}$/, ''),
    addressRegion: 'West Bengal', postalCode: pin, addressCountry: 'IN'};
}

export function siteGraph(content: SiteContent, seo: SeoSettings) {
  const sameAs = [content.facebook, seo.social.instagram, seo.social.youtube, seo.social.x].filter(Boolean);
  const organization = {
    '@type': 'Organization', '@id': orgId, name: siteName, alternateName: ['Udayan', 'Udayan Cinemas'], url: siteUrl,
    logo: {'@type': 'ImageObject', url: absoluteUrl('/images/udayancinema-logo.png')}, foundingDate: '1946-12-27',
    founder: {'@type': 'Person', name: 'Deb Prosad Daw'}, email: content.contactEmail, sameAs,
    slogan: 'A little closer to the movies', areaServed: {'@type': 'AdministrativeArea', name: 'Hooghly district, West Bengal'},
    department: content.cinemas.map(cinema => ({'@id': theaterId(cinema)})),
  };
  const theaters = content.cinemas.map(cinema => ({
    '@type': 'MovieTheater', '@id': theaterId(cinema), name: `Udayan Cinema ${cinema.name}`, url: siteUrl + '/contact',
    image: absoluteUrl(cinema.image), telephone: '+91' + cinema.phone, email: content.contactEmail, address: postal(cinema.address),
    geo: {'@type': 'GeoCoordinates', latitude: cinema.coordinates.latitude, longitude: cinema.coordinates.longitude},
    hasMap: seo.business[cinema.id] || cinema.maps, priceRange: seo.priceRange || undefined, openingHours: seo.hours[cinema.id] || undefined,
    foundingDate: cinema.since, parentOrganization: {'@id': orgId}, sameAs: [seo.business[cinema.id], cinema.district].filter(Boolean),
    areaServed: (seo.areas[cinema.id] || '').split(',').map(area => area.trim()).filter(Boolean).map(name => ({'@type': 'City', name})),
    amenityFeature: [cinema.parking, 'Dolby 7.1 surround sound', '2K laser projection', 'Recliner seating', 'DPD Café']
      .map(name => ({'@type': 'LocationFeatureSpecification', name, value: true})),
    potentialAction: {'@type': 'BuyAction', target: cinema.district, name: 'Book tickets on District'},
  }));
  const website = {'@type': 'WebSite', '@id': siteId, url: siteUrl, name: siteName, inLanguage: 'en-IN', publisher: {'@id': orgId}};
  return {'@context': 'https://schema.org', '@graph': [organization, website, ...theaters]};
}

export function breadcrumbs(items: {name: string; path: string}[]) {
  return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{name: 'Home', path: '/'}, ...items]
    .map((item, index) => ({'@type': 'ListItem', position: index + 1, name: item.name, item: absoluteUrl(item.path)}))};
}

export function faqPage(items: {question: string; answer: string}[]) {
  const list = items.filter(item => item.question.trim() && item.answer.trim());
  return list.length ? {'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(item => ({'@type': 'Question', name: item.question, acceptedAnswer: {'@type': 'Answer', text: item.answer}}))} : null;
}

export function articleSchema(post: Post, opts: {title: string; description: string; image: string; words: number}) {
  const url = absoluteUrl(post.seo.canonical || postPath(post));
  const type = post.seo.schema === 'none' ? null : post.seo.schema;
  if (!type) return null;
  const common = {'@id': url + '#main', url, name: opts.title, headline: post.title.slice(0, 110), description: opts.description, inLanguage: 'en-IN',
    image: opts.image ? [absoluteUrl(opts.image)] : undefined, isPartOf: {'@id': siteId}, publisher: {'@id': orgId}};
  if (type === 'WebPage') return {'@context': 'https://schema.org', '@type': 'WebPage', ...common, dateModified: post.updatedAt};
  return {'@context': 'https://schema.org', '@type': type, ...common, mainEntityOfPage: url,
    datePublished: post.publishedAt || post.createdAt, dateModified: post.updatedAt,
    author: post.author ? {'@type': 'Person', name: post.author} : {'@id': orgId},
    articleSection: post.category || undefined, keywords: [...post.seo.keywords, ...post.tags].filter(Boolean).join(', ') || undefined, wordCount: opts.words};
}

/** The next shows at each cinema as ScreeningEvents, so Google can connect films, times and the cinema. Capped to keep pages light. */
export function screenings(data: AssistantData, content: SiteContent, limit = 40) {
  const events: object[] = [];
  const now = Date.now(), horizon = now + 3 * 864e5;
  for (const cinema of content.cinemas) {
    const shows = (data.shows.get(cinema.id) || []).filter(show => {const t = Date.parse(show.start); return t > now && t < horizon;}).slice(0, Math.ceil(limit / content.cinemas.length));
    for (const show of shows) {
      const movie = data.movies.find(item => item.title === show.title);
      events.push({
        '@type': 'ScreeningEvent', name: `${show.title} at Udayan Cinema ${cinema.name}`, startDate: show.start, eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', videoFormat: show.format || undefined, inLanguage: show.language || undefined,
        location: {'@type': 'MovieTheater', '@id': theaterId(cinema), name: `Udayan Cinema ${cinema.name}`, address: postal(cinema.address)},
        workPresented: {'@type': 'Movie', name: show.title, image: show.poster || undefined, contentRating: movie?.censor || undefined, genre: movie?.genres?.length ? movie.genres : undefined},
        offers: {'@type': 'Offer', url: show.url, priceCurrency: 'INR', price: show.price || undefined, availability: 'https://schema.org/InStock', seller: {'@id': orgId}},
        organizer: {'@id': orgId}, image: show.poster || undefined,
      });
    }
  }
  return events.length ? {'@context': 'https://schema.org', '@graph': events} : null;
}
