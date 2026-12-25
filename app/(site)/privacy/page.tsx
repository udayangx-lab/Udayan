import type {Metadata} from 'next';
import {MotionLink as Link} from '@/components/site-motion';
import ShapeDivider from '@/components/shape-divider';
import {getSiteContent} from '@/lib/server/content';
import {absoluteUrl, siteName} from '@/lib/seo';
import {HeadingBalloons} from '@/components/anniversary-balloons';

export const metadata: Metadata = {title: `Privacy policy | ${siteName}`, description: 'What the Udayan Cinema website and app collect, why, and how to delete your account.', alternates: {canonical: absoluteUrl('/privacy')}};

// Required by the Play Store and App Store. Keep it in step with what the website and app really do.
export default async function Privacy() {
  const {contactEmail, integrations} = await getSiteContent();
  const mail = <a href={`mailto:${contactEmail}`}>{contactEmail}</a>;
  return <><section className="page-heading"><span className="page-heading-decor" aria-hidden="true"><i/><i/><i/><HeadingBalloons/></span><div className="container"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Privacy policy</span></div>
    <span className="eyebrow">WEBSITE AND APP</span><h1>Privacy policy</h1><p>What we collect, why, and how to have it removed. Last updated 22 December 2026.</p></div><ShapeDivider shape="wave" side="bottom"/></section>
  <div className="container page-content"><div className="prose privacy-prose">
    <h2>Your app account</h2>
    <p>You can use the app without an account. If you create one, we keep your name, email address, chosen cinema, saved films, and a profile photo if you add one. Your password is stored only in scrambled form that we cannot read.</p>
    <h2>Booking tickets</h2>
    <p>Tickets are booked and paid for on District, not with us. We never see your payment details or your bookings. District’s own privacy policy applies there.</p>
    <h2>Location</h2>
    <p>If you allow it, your location is used on your device to suggest the nearer cinema. When you ask the chat assistant for the nearest cinema, your location is sent with that question to answer it. We do not store it.</p>
    <h2>Notifications</h2>
    <p>If you allow notifications, we keep an identifier for your phone so we can send news about films. It passes through Expo, Google and Apple, who deliver the message. You can turn notifications off in the app or in your phone’s settings.</p>
    <h2>Messages and applications</h2>
    <p>When you send a form, we keep what you wrote, and your CV if you attach one, so our team can reply. We don’t sell this information or use it for advertising.</p>
    <h2>How the website and app are used</h2>
    <p>We count visits and taps on our own server to see what is useful. We don’t store your IP address, and the counts are not linked to your account.{integrations.gaId ? ' The website also uses Google Analytics, which sets its own cookies.' : ''}</p>
    <h2 id="delete-account">Deleting your account</h2>
    <p>In the app, open <b>You → Account → Delete account</b>. Your account, photo and saved films are removed straight away. If you can’t open the app, write to {mail} from the email address on your account and we’ll delete it for you.</p>
    <h2>Contact</h2>
    <p>Questions, or want a copy of your information or a message removed? Write to {mail}.</p>
  </div></div></>;
}
