import type {Metadata} from 'next';
import {CircleAlert} from 'lucide-react';
import {requireAdmin} from '@/lib/server/auth';
import {deviceCounts, listNotices} from '@/lib/server/app/devices';
import {readContent} from '@/lib/server/content';
import {formatDate} from '@/components/admin/submission-table';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {LinkField, NoticeComposer} from '@/components/admin/app-fields';
import {sendAppNotice} from '../../../app-actions';

export const metadata: Metadata = {title: 'App notifications'};

export default async function AppNotifications({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('content');
  const [devices, notices, content] = await Promise.all([deviceCounts(), listNotices(), readContent()]);
  const names = Object.fromEntries(content.cinemas.map(cinema => [cinema.id, `Udayan ${cinema.name}`]));
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">APPLICATION</span><h1>App notifications</h1>
      <p className="admin-subtitle">Send a message to phones with the app. {devices.all} {devices.all === 1 ? 'phone has' : 'phones have'} allowed notifications.</p></div></header>
    <Notice searchParams={searchParams}/>
    {!devices.all && <div className="admin-callout warning"><CircleAlert size={20}/><div><strong>No phones to notify yet.</strong><p>Phones appear here once people install the app and allow notifications.</p></div></div>}
    <form action={sendAppNotice} className="admin-panel admin-form wide"><h2>New notification</h2>
      <NoticeComposer><LinkField label="Opens"/>
        <label>Send to<select name="audience" defaultValue="all"><option value="all">Everyone ({devices.all})</option>{content.cinemas.map(cinema => <option key={cinema.id} value={cinema.id}>{names[cinema.id]} ({devices.cinema(cinema.id)})</option>)}</select>
          <small>By the cinema each person chose in the app.</small></label></NoticeComposer>
      <div className="admin-actions"><SubmitButton pending="Sending…" disabled={!devices.all} confirm="Send this notification now? It can’t be taken back.">Send now</SubmitButton></div></form>
    <section className="admin-panel"><div className="admin-panel-head"><h2>Sent</h2></div>
      {notices.length ? <ul className="app-notices">{notices.map(notice => <li key={notice.id}><div><b>{notice.title}</b><p>{notice.body}</p></div><small>{formatDate(notice.createdAt)} · {notice.audience === 'all' ? 'Everyone' : names[notice.audience] || notice.audience} · {notice.sent} sent{notice.failed ? `, ${notice.failed} failed` : ''} · {notice.sentBy}</small></li>)}</ul>
        : <p className="admin-empty">Nothing sent yet.</p>}</section>
  </>;
}
