import type {Metadata} from 'next';
import {requireAdmin} from '@/lib/server/auth';
import {getUser, roleDescriptions, roleLabels} from '@/lib/server/users';
import {minPasswordLength} from '@/lib/server/passwords';
import {listActivity} from '@/lib/server/activity';
import {readOwner} from '@/lib/server/owner';
import {formatDate} from '@/components/admin/submission-table';
import Avatar from '@/components/admin/avatar';
import Notice from '@/components/admin/notice';
import {SubmitButton} from '@/components/admin/controls';
import {PasswordField, PhotoButtons} from '@/components/admin/account-fields';
import {saveOwnEmail, saveOwnName, saveOwnPassword, signOutOthers} from '../../account-actions';

export const metadata: Metadata = {title: 'My account'};

export default async function Account({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const admin = await requireAdmin(), main = admin.id === 0;
  const [record, mine] = await Promise.all([main ? readOwner() : getUser(admin.id), listActivity(8, admin.id)]);
  const email = record?.email || '';
  return <>
    <header className="admin-header"><div><span className="admin-eyebrow">MY ACCOUNT</span><h1>Profile & security</h1>
      <p className="admin-subtitle">Your photo, name, sign-in and password.</p></div></header>
    <Notice searchParams={searchParams}/>
    <section className="admin-panel admin-profile">
      <Avatar name={admin.name} photo={admin.avatar} large/>
      <div className="admin-profile-who"><h2>{admin.name}</h2>
        <p><span className="admin-badge new">{roleLabels[admin.role]}</span>{email || 'Signs in as “admin”'}</p>
        <small>{roleDescriptions[admin.role]}{record?.lastLoginAt ? ` Last signed in ${formatDate(record.lastLoginAt)}.` : ''}</small></div>
      <PhotoButtons photo={admin.avatar}/>
    </section>
    <div className="admin-account">
      <div>
        <form action={saveOwnName} className="admin-panel admin-form"><h2>Name</h2>
          <label>Your name<input key={admin.name} name="name" defaultValue={admin.name} required maxLength={80} autoComplete="name"/><small>Shown at the top of the admin and beside everything you change.</small></label>
          <div className="admin-actions"><SubmitButton>Save name</SubmitButton></div></form>
        <form action={saveOwnEmail} className="admin-panel admin-form"><h2>Sign-in email</h2>
          <label>Email<input key={email} type="email" name="email" defaultValue={email} required={!main} maxLength={160} autoComplete="email"/>
            <small>{main ? 'Sign in with this address, or with “admin” as before.' : 'You sign in with this address.'}</small></label>
          <PasswordField label="Current password" name="current" autoComplete="current-password" hint="To confirm it’s you."/>
          <div className="admin-actions"><SubmitButton>Save email</SubmitButton></div></form>
      </div>
      <div>
        <form action={saveOwnPassword} className="admin-panel admin-form"><h2>Password</h2>
          <PasswordField label="Current password" name="current" autoComplete="current-password"/>
          <PasswordField label="New password" name="password" minLength={minPasswordLength} autoComplete="new-password" hint={`At least ${minPasswordLength} characters.`}/>
          <PasswordField label="Confirm new password" name="confirm" minLength={minPasswordLength} autoComplete="new-password" hint="Your other devices are signed out. This one stays signed in."/>
          <div className="admin-actions"><SubmitButton>Change password</SubmitButton></div></form>
        <form action={signOutOthers} className="admin-panel admin-form"><h2>Other devices</h2>
          <p>Used a shared or lost phone or computer? Sign out everywhere except here.</p>
          <div className="admin-actions"><SubmitButton className="admin-button" pending="Signing out…" confirm="Sign out of every other device?">Sign out other devices</SubmitButton></div></form>
      </div>
    </div>
    <section className="admin-panel"><div className="admin-panel-head"><h2>Your recent activity</h2></div>
      {mine.length ? <ul className="admin-own-activity">{mine.map(entry => <li key={entry.id}><span>{entry.action}</span><small>{formatDate(entry.createdAt)}</small></li>)}</ul> : <p className="admin-empty">Nothing yet.</p>}</section>
  </>;
}
