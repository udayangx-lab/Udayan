import '@/app/assistant.css';
import '@/app/anniversary.css';
import type {Metadata} from 'next';
import Script from 'next/script';
import SiteAssistant from '@/components/site-assistant';
import {AnniversaryProvider} from '@/components/anniversary';
import {CinemaLoaderProvider} from '@/components/cinema-preloader';
import SiteShell from '@/components/site-shell';
import JsonLd from '@/components/json-ld';
import {siteAnniversary} from '@/lib/server/anniversary';
import {getSiteContent} from '@/lib/server/content';
import {readSeo} from '@/lib/server/seo';
import {livePages} from '@/lib/server/posts';
import {gaPattern, publicContent} from '@/lib/data';
import {postPath} from '@/lib/blog';
import {absoluteUrl, siteName} from '@/lib/seo';
import {siteGraph} from '@/lib/structured-data';

// Search Console and Bing Webmaster verification, the default share image, and the blog's RSS feed.
export async function generateMetadata(): Promise<Metadata> {
  const [{integrations}, seo] = await Promise.all([getSiteContent(), readSeo()]);
  return {
    verification: {google: integrations.searchConsole || undefined, other: seo.bing ? {'msvalidate.01': seo.bing} : undefined},
    openGraph: {siteName, locale: 'en_IN', images: seo.defaultImage ? [{url: absoluteUrl(seo.defaultImage)}] : undefined},
    alternates: {types: {'application/rss+xml': [{url: '/blog/feed.xml', title: `${siteName} blog`}]}},
  };
}

export default async function SiteLayout({children}: {children: React.ReactNode}) {
  const [content, seo, pages, anniversary] = await Promise.all([getSiteContent(), readSeo(), livePages().catch(() => []), siteAnniversary()]);
  const ga = gaPattern.test(content.integrations.gaId) ? content.integrations.gaId : '';
  const link = (page: (typeof pages)[number]) => ({href: postPath(page), label: page.seo.breadcrumb || page.title});
  const extra = {more: pages.filter(page => page.options.menu === 'more').map(link), footer: pages.filter(page => page.options.menu === 'footer').map(link)};
  return <AnniversaryProvider feed={anniversary}><CinemaLoaderProvider title={content.loader.title} caption={content.loader.caption}>
    <JsonLd data={siteGraph(content, seo)}/>
    <SiteShell content={publicContent(content)} extra={extra}>{children}<SiteAssistant/></SiteShell>
    {/* Google Analytics 4, only once a measurement ID is saved under Admin → Site details. */}
    {ga && <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive"/>
      <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script>
    </>}
  </CinemaLoaderProvider></AnniversaryProvider>;
}
