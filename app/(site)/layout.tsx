import '@/app/assistant.css';
import type {Metadata} from 'next';
import Script from 'next/script';
import SiteAssistant from '@/components/site-assistant';
import {CinemaLoaderProvider} from '@/components/cinema-preloader';
import SiteShell from '@/components/site-shell';
import {getSiteContent} from '@/lib/server/content';
import {gaPattern, publicContent} from '@/lib/data';

// Search Console's HTML-tag verification: the code from <meta name="google-site-verification" content="…">.
export async function generateMetadata(): Promise<Metadata> {
  const {integrations} = await getSiteContent();
  return integrations.searchConsole ? {verification: {google: integrations.searchConsole}} : {};
}

export default async function SiteLayout({children}: {children: React.ReactNode}) {
  const content = await getSiteContent();
  const ga = gaPattern.test(content.integrations.gaId) ? content.integrations.gaId : '';
  return <CinemaLoaderProvider title={content.loader.title} caption={content.loader.caption}>
    <SiteShell content={publicContent(content)}>{children}<SiteAssistant/></SiteShell>
    {/* Google Analytics 4, only once a measurement ID is saved under Admin → Site details. */}
    {ga && <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive"/>
      <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script>
    </>}
  </CinemaLoaderProvider>;
}
