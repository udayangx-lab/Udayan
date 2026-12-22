import {router, useLocalSearchParams} from 'expo-router';
import {useState} from 'react';
import {Stage} from '@/components/stage';
import {Banner, Button, cheer, Field, Press, T} from '@/components/ui';
import {api, ApiError, type User} from '@/lib/api';
import {restart} from '@/lib/links';
import {useApp} from '@/lib/app-state';
import {c} from '@/lib/theme';

/** Two short steps on one screen: ask for a code, then set the new password. */
export default function Forgot() {
  const params = useLocalSearchParams<{email?: string}>(), {signIn, start} = useApp(), [email, setEmail] = useState(params.email || ''), [sent, setSent] = useState(false), [code, setCode] = useState(''), [password, setPassword] = useState('');
  const [error, setError] = useState<{text: string; field: string} | null>(null), [busy, setBusy] = useState(false);
  const run = async (task: () => Promise<void>) => {setBusy(true); setError(null); try {await task();} catch (reason) {setError({text: (reason as Error).message, field: reason instanceof ApiError ? reason.field : ''});} finally {setBusy(false);}};
  const ask = () => run(async () => {await api('/auth/forgot', {method: 'POST', body: {email}}); setSent(true);});
  const reset = () => run(async () => {await signIn(await api<{token: string; user: User}>('/auth/reset', {method: 'POST', body: {email, code: code.trim(), password}})); cheer(); restart('/');});
  return <Stage foot={<Press onPress={() => router.canGoBack() ? router.back() : router.replace('/sign-in')} style={{minHeight: 48, justifyContent: 'center'}}><T as="label" center color={c.red}>Back to sign in</T></Press>}>
    <T as="h1">{sent ? 'Check your email' : 'Reset your password'}</T>
    <T color={c.muted}>{sent ? `If ${email.trim()} has an account, a six-digit code is on its way. It works for 15 minutes.` : 'Enter your email and we’ll send you a code to set a new password.'}</T>
    {start?.settings.accounts.resets === false && !sent && <Banner tone="plain" text={`Codes by email aren’t available yet. Write to ${start.contactEmail} and we’ll help you back in.`}/>}
    {error && !error.field ? <Banner text={error.text}/> : null}
    {!sent ? <><Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com"/><Button label="Send code" busy={busy} disabled={!email.trim()} onPress={() => void ask()}/></>
      : <><Field label="Six-digit code" value={code} onChangeText={setCode} error={error?.field === 'code' ? error.text : undefined} keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode" placeholder="000000"/>
        <Field label="New password" value={password} onChangeText={setPassword} error={error?.field === 'password' ? error.text : undefined} secureTextEntry autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters"/><Button label="Save and sign in" busy={busy} disabled={code.length < 6 || !password} onPress={() => void reset()}/></>}
  </Stage>;
}
