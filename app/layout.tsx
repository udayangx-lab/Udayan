import type {Metadata, Viewport} from 'next';
import './globals.css';
import {siteName, siteUrl} from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {default: 'Udayan Cinema | A little closer to the movies', template: `%s | ${siteName}`},
  description: 'Experience cinema at Udayan, entertaining since 1946. Explore movies, Dolby 7.1 sound, luxury seating and DPD Café in Sheoraphuli and Tarakeswar.',
  applicationName: siteName,
  icons: {icon: {url: '/images/udayancinema-logo.png', type: 'image/png'}, apple: '/images/udayancinema-logo.png'},
  formatDetection: {telephone: false},
  other: {'geo.region': 'IN-WB', 'geo.placename': 'Hooghly'},
};
export const viewport: Viewport = {themeColor: '#E3122D'};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en-IN"><body>{children}</body></html>;
}
