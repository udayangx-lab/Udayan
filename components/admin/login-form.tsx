'use client';

import {useActionState} from 'react';
import {login} from '@/app/admin/actions';
import {PasswordField} from './account-fields';

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return <form action={action} className="admin-form">
    {state.error && <p className="admin-notice error" role="alert">{state.error}</p>}
    <label>Email or username<input name="login" autoComplete="username" required autoFocus/>
      <small>Use your email. The main owner can also use “admin”.</small></label>
    <PasswordField label="Password" name="password" autoComplete="current-password"/>
    <button type="submit" className="admin-button primary" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
  </form>;
}
