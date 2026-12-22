import type {Metadata} from 'next';
import Link from 'next/link';
import {requireAdmin} from '@/lib/server/auth';
import {listAppUsers, minAppPassword} from '@/lib/server/app/accounts';
import {readContent} from '@/lib/server/content';
import {formatDate} from '@/components/admin/submission-table';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {removeAppUser, resetAppUserPassword, setAppUserActive} from '../../../app-actions';

export const metadata: Metadata = {title: 'App customers'};

export default async function AppCustomers({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin('settings');
  const params = await searchParams, search = typeof params.q === 'string' ? params.q.slice(0, 80) : '', page = Math.max(1, Number(params.page) || 1), perPage = 25;
  const [{total, users}, content] = await Promise.all([listAppUsers({search, page, perPage}), readContent()]);
  const names = Object.fromEntries(content.cinemas.map(cinema => [cinema.id, cinema.name])), pages = Math.ceil(total / perPage);
  const href = (next: number) => `/admin/app/users?${new URLSearchParams({...(search ? {q: search} : {}), page: String(next)})}`;
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">APPLICATION</span><h1>App customers</h1>
      <p className="admin-subtitle">People who made an account in the app. These accounts can’t open this admin panel. Tickets are booked on District, so bookings aren’t listed here.</p></div></header>
    <Notice searchParams={searchParams}/>
    <section className="admin-panel"><div className="admin-panel-head"><h2>{total} {total === 1 ? 'account' : 'accounts'}</h2>
        <form className="app-search" action="/admin/app/users"><input type="search" name="q" defaultValue={search} placeholder="Name or email" aria-label="Search app customers"/><button type="submit" className="admin-button small">Search</button></form></div>
      {!users.length && <p className="admin-empty">{search ? 'Nobody matches that search.' : 'No accounts yet. They appear here as people sign up in the app.'}</p>}
      <div className="admin-users">{users.map(user => <article key={user.id} className={user.active ? undefined : 'inactive'}>
        <div className="app-customer">{user.avatar ? <img src={user.avatar} alt=""/> : <span aria-hidden="true">{user.name[0]?.toUpperCase()}</span>}
          <div><b>{user.name}</b><p className="admin-user-meta">{user.email} · {names[user.cinema] || 'no cinema chosen'} · joined {formatDate(user.createdAt)} · last here {formatDate(user.lastSeenAt)}{user.active ? '' : ' · paused'}</p></div></div>
        <div className="admin-user-tools">
          <form action={resetAppUserPassword}><input type="hidden" name="id" value={user.id}/><input type="password" name="password" placeholder="New password" minLength={minAppPassword} autoComplete="new-password" aria-label={`New password for ${user.name}`} required/><SubmitButton className="admin-button small">Reset password</SubmitButton></form>
          <form action={setAppUserActive}><input type="hidden" name="id" value={user.id}/><input type="hidden" name="active" value={user.active ? '0' : '1'}/><SubmitButton className="admin-button small">{user.active ? 'Pause' : 'Restore'}</SubmitButton></form>
          <form action={removeAppUser}><input type="hidden" name="id" value={user.id}/><SubmitButton className="admin-button small danger" pending="Deleting…" confirm={`Delete the account of ${user.name} for good?`}>Delete</SubmitButton></form>
        </div></article>)}</div>
      {pages > 1 && <div className="admin-actions">{page > 1 && <Link className="admin-button small" href={href(page - 1)}>Newer</Link>}<small>Page {page} of {pages}</small>{page < pages && <Link className="admin-button small" href={href(page + 1)}>Older</Link>}</div>}
    </section>
  </>;
}
