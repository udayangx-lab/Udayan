import type {Metadata} from 'next';
import {requireAdmin} from '@/lib/server/auth';
import {readAppSettings} from '@/lib/server/app/settings';
import {emailConfigured} from '@/lib/server/email';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import Link from 'next/link';
import {saveAppStatus} from '../../../app-actions';

export const metadata: Metadata = {title: 'App settings'};

export default async function AppSettingsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('settings');
  const [{accounts, status}, mail] = await Promise.all([readAppSettings(), emailConfigured()]);
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">APPLICATION</span><h1>App settings</h1><p className="admin-subtitle">Accounts, store links, updates and pausing the app.</p></div></header>
    <Notice searchParams={searchParams}/>
    <form action={saveAppStatus} className="admin-panel admin-form wide">
      <h2>Accounts</h2>
      <label className="admin-check"><input type="checkbox" name="guests" defaultChecked={accounts.guests}/>People can use the app without an account</label>
      <p className="admin-footnote">Keep this on. Apple’s rules ask apps to work without a login unless the login is essential, and seeing showtimes doesn’t need one.</p>
      <label className="admin-check"><input type="checkbox" name="signUp" defaultChecked={accounts.signUp}/>New people can create an account</label>
      {!mail && <p className="admin-footnote">“Forgot password” sends a code by email, so it needs <Link href="/admin/notifications">Gmail sending</Link> to be set up. Until then you can reset a password under App customers.</p>}
      <h2>Stores and updates</h2>
      <div className="admin-list-fields"><label>Play Store link<input type="url" name="androidUrl" defaultValue={status.androidUrl} placeholder="https://play.google.com/store/apps/details?id=…"/></label>
        <label>App Store link<input type="url" name="iosUrl" defaultValue={status.iosUrl} placeholder="https://apps.apple.com/app/…"/></label>
        <label>Oldest version allowed<input name="minVersion" defaultValue={status.minVersion} pattern="\d{1,3}\.\d{1,3}\.\d{1,3}" required/><small>Older apps ask the person to update before continuing.</small></label></div>
      <h2>Pause the app</h2>
      <label className="admin-check"><input type="checkbox" name="maintenance" defaultChecked={status.maintenance}/>Show a maintenance message instead of the app</label>
      <label>Message<input name="message" defaultValue={status.message} maxLength={200}/></label>
      <div className="admin-actions"><SubmitButton>Save app settings</SubmitButton></div>
    </form>
  </>;
}
