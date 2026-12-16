import type {Metadata} from 'next';
import {requireAdmin} from '@/lib/server/auth';
import {readContent} from '@/lib/server/content';
import {searchConsoleStatus} from '@/lib/server/google';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {saveSiteDetails} from '../../actions';

export const metadata: Metadata = {title: 'Site & Google'};

export default async function SiteDetails({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('content');
  const content = await readContent();
  const gsc = await searchConsoleStatus(content.integrations.searchConsole);
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">WEBSITE</span><h1>Site & Google</h1>
      <p className="admin-subtitle">Details shown across the website, and the optional Google connections.</p></div></header>
    <Notice searchParams={searchParams}/>
    <form action={saveSiteDetails} className="admin-form">
      <section className="admin-panel admin-form wide">
        <h2>Site details</h2>
        <label>Announcement bar<input name="announcement" defaultValue={content.announcement} maxLength={90} required/>
          <small>The red strip above the header. Keep it short. It is shown in capitals.</small></label>
        <label>Public contact email<input type="email" name="contactEmail" defaultValue={content.contactEmail} required/>
          <small>Shown in the footer, contact page, and feedback page.</small></label>
        <label>Facebook page<input type="url" name="facebook" defaultValue={content.facebook} placeholder="https://www.facebook.com/…"/></label>
      </section>
      <section className="admin-panel admin-form wide" id="google">
        <h2>Google</h2>
        <p>Optional. The Analytics page in this panel already counts visitors on our own server; these add Google’s own reports.</p>
        <label>Search Console verification<input name="searchConsole" defaultValue={content.integrations.searchConsole} placeholder='<meta name="google-site-verification" content="…">'/>
          <small>{gsc === 'dns' ? <><b>Already verified</b> by a DNS record on the domain, so nothing needs pasting here. </> : null}In Search Console, add the property https://udayancinema.com, choose <b>HTML tag</b>, and paste the tag (or just the code) here. Save, then press Verify in Search Console.</small></label>
        <label>Google Analytics 4 measurement ID<input name="gaId" defaultValue={content.integrations.gaId} placeholder="G-XXXXXXXXXX" pattern="[Gg]-[A-Za-z0-9]{4,16}"/>
          <small>In Google Analytics: Admin → Data streams → your web stream → Measurement ID. Leave empty to keep Google Analytics off.</small></label>
      </section>
      <div className="admin-actions"><SubmitButton>Save</SubmitButton></div>
    </form>
  </>;
}
