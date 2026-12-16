import type {Metadata} from 'next';
import {CircleAlert, CircleCheck} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {envRecipients, readContent, readNotifications} from '@/lib/server/content';
import {mailerStatus} from '@/lib/server/email';
import {formDefinitions, formTypes} from '@/lib/forms';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {removeMailerSettings, saveAutoReply, saveMailerSettings, saveNotificationSettings, sendTestEmail} from '../../actions';

export const metadata: Metadata = {title: 'Email notifications'};

export default async function Notifications({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('settings');
  const settings = await readNotifications();
  const fallback = envRecipients();
  const reply = settings.autoReply;
  const content = await readContent();
  const mailer = await mailerStatus();
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">SETTINGS</span><h1>Email notifications</h1>
      <p className="admin-subtitle">Every enquiry and form is saved in this panel and emailed to the owner email below, sent from your Gmail account.</p></div></header>
    <Notice searchParams={searchParams}/>
    {mailer.source
      ? <div className="admin-callout"><CircleCheck size={20}/><div><strong>Gmail sending is on.</strong><p>Emails are sent from <code>{mailer.name} &lt;{mailer.user}&gt;</code>{mailer.source === 'server' ? ' (set in the server environment)' : ''}.</p></div></div>
      : <div className="admin-callout warning"><CircleAlert size={20}/><div><strong>{mailer.unreadable ? 'Enter the Gmail app password again.' : 'Gmail sending is not set up.'}</strong><p>{mailer.unreadable ? 'The saved password can no longer be read (the server’s secret key changed).' : 'Add the Gmail account below.'} Until then, enquiries are only saved here.</p></div></div>}
    <form id="gmail" action={saveMailerSettings} className="admin-panel admin-form wide">
      <h2>Send from Gmail</h2>
      <p>Use any Gmail or Google Workspace account. Gmail needs an <b>app password</b> for this, not the normal password:</p>
      <ol className="admin-steps">
        <li>Sign in to that Google account and turn on <b>2-Step Verification</b> (myaccount.google.com → Security).</li>
        <li>Open <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">myaccount.google.com/apppasswords</a>, type a name such as “Udayan website” and press Create.</li>
        <li>Copy the 16-letter password Google shows and paste it below. Saving checks it with Gmail straight away.</li>
      </ol>
      <label>Gmail address<input type="email" name="user" defaultValue={mailer.user} placeholder="udayancinema@gmail.com" required autoComplete="off"/></label>
      <label>Sender name<input name="name" defaultValue={mailer.name} maxLength={80} placeholder="Udayan Cinema"/><small>Shown as the sender in the inbox.</small></label>
      <label>App password<input type="password" name="pass" placeholder={mailer.source === 'admin' ? 'Saved. Leave empty to keep it' : 'abcd efgh ijkl mnop'} autoComplete="new-password" required={mailer.source !== 'admin'}/>
        <small>Stored encrypted and never shown again. Gmail allows about 500 emails a day from a normal account.</small></label>
      <div className="admin-actions"><SubmitButton pending="Checking with Gmail…">Save and check</SubmitButton></div>
    </form>
    {mailer.source === 'admin' && <form action={removeMailerSettings} className="admin-panel admin-form">
      <h2>Stop sending from {mailer.user}</h2>
      <p>Removes the saved address and app password. Enquiries are still saved in this panel. You can also revoke the app password in the Google account.</p>
      <div className="admin-actions"><SubmitButton className="admin-button" pending="Removing…" confirm={`Stop sending emails from ${mailer.user}?`}>Remove Gmail account</SubmitButton></div>
    </form>}
    <form action={saveNotificationSettings} className="admin-panel admin-form wide">
      <label>Owner email (receives every enquiry)<textarea name="recipients" rows={3} defaultValue={settings.recipients.join('\n')} placeholder={fallback.length ? fallback.join('\n') : 'owner@example.com'}/>
        <small>One address per line, if more than one person should get them. {fallback.length ? `If empty, ADMIN_EMAIL is used (${fallback.join(', ')}).` : 'Used for every form unless a form has its own list below.'}</small></label>
      <fieldset className="admin-overrides"><legend>Send a form somewhere else (optional)</legend>
        {formTypes.map(type => <label key={type}>{formDefinitions[type].label}<input name={`override-${type}`} defaultValue={settings.overrides[type]?.join(', ') || ''} placeholder="Uses the default recipients"/></label>)}
      </fieldset>
      <div className="admin-actions"><SubmitButton>Save owner email</SubmitButton></div>
    </form>
    <form action={sendTestEmail} className="admin-panel admin-form">
      <input type="hidden" name="kind" value="notification"/>
      <h2>Test delivery</h2>
      <p>Sends a short test message from Gmail to the owner email.</p>
      <div className="admin-actions"><SubmitButton className="admin-button" pending="Sending…">Send test email</SubmitButton></div>
    </form>
    <form id="auto-reply" action={saveAutoReply} className="admin-panel admin-form wide">
      <h2>Automatic reply to visitors</h2>
      <p>When a visitor includes their email address, they receive this confirmation. Replies to it go to {content.contactEmail}.</p>
      <label className="admin-check"><input type="checkbox" name="enabled" defaultChecked={reply.enabled}/>Send automatic replies</label>
      <fieldset className="admin-overrides"><legend>Send for these forms</legend>
        {formTypes.map(type => <label key={type} className="admin-check"><input type="checkbox" name="forms" value={type} defaultChecked={reply.forms.includes(type)}/>{formDefinitions[type].label}</label>)}
      </fieldset>
      <label>Subject<input name="subject" defaultValue={reply.subject} maxLength={150} required/></label>
      <label>Message<textarea name="message" defaultValue={reply.message} rows={9} maxLength={3000} required/>
        <small>Use {'{name}'}, {'{reference}'}, and {'{form}'} to fill in the visitor’s name, their reference number, and what they sent (for example “job application”). Leave an empty line between paragraphs.</small></label>
      <div className="admin-actions"><SubmitButton>Save automatic reply</SubmitButton></div>
    </form>
    <form action={sendTestEmail} className="admin-panel admin-form">
      <input type="hidden" name="kind" value="reply"/>
      <h2>Preview the automatic reply</h2>
      <p>Sends the saved reply to the owner email, filled in with sample details.</p>
      <div className="admin-actions"><SubmitButton className="admin-button" pending="Sending…">Send test reply</SubmitButton></div>
    </form>
  </>;
}
