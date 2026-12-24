import * as WebBrowser from 'expo-web-browser';
import {router} from 'expo-router';
import {useState} from 'react';
import {Stage} from '@/components/stage';
import {Banner, Button, cheer, Field, Press, T} from '@/components/ui';
import {api, ApiError, siteUrl, type User} from '@/lib/api';
import {restart} from '@/lib/links';
import {useApp} from '@/lib/app-state';
import {c} from '@/lib/theme';

export default function SignUp() {
  const {signIn, prefs, track} = useApp(), [form, setForm] = useState({name: '', email: '', password: ''}), [error, setError] = useState<{text: string; field: string} | null>(null), [busy, setBusy] = useState(false);
  const put = (key: keyof typeof form) => (value: string) => {setForm(current => ({...current, [key]: value})); if (error?.field === key) setError(null);};
  const submit = async () => {
    const missing = !form.name.trim() ? {text: 'Enter your name.', field: 'name'} : !/^\S+@\S+\.\S{2,}$/.test(form.email.trim()) ? {text: 'Enter a valid email address.', field: 'email'} : form.password.length < 8 ? {text: 'Use at least 8 characters.', field: 'password'} : null;
    if (missing) {setError(missing); return;}
    setBusy(true); setError(null);
    try {await signIn(await api<{token: string; user: User}>('/auth/signup', {method: 'POST', body: {...form, cinema: prefs.cinema}})); track('signup'); cheer(); restart(prefs.cinema ? '/' : '/pick-cinema');}
    catch (reason) {setError({text: (reason as Error).message, field: reason instanceof ApiError ? reason.field : ''});} finally {setBusy(false);}
  };
  const at = (field: string) => error?.field === field ? error.text : undefined;
  return <Stage scene="up" foot={<Press onPress={() => router.replace('/sign-in')} style={{minHeight: 48, justifyContent: 'center'}}><T as="label" center color={c.muted}>Already have an account? <T as="label" color={c.red}>Sign in</T></T></Press>}>
    <T as="h1">Create your account</T>
    {error && !error.field ? <Banner text={error.text}/> : null}
    <Field label="Your name" value={form.name} onChangeText={put('name')} error={at('name')} autoComplete="name" textContentType="name" maxLength={80} placeholder="Full name"/>
    <Field label="Email" value={form.email} onChangeText={put('email')} error={at('email')} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" placeholder="you@example.com"/>
    <Field label="Password" value={form.password} onChangeText={put('password')} error={at('password')} hint="At least 8 characters" secureTextEntry autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={() => void submit()} placeholder="Choose a password"/>
    <Button label="Create account" busy={busy} onPress={() => void submit()}/>
    <T as="small" color={c.muted} center>By continuing you agree to our <T as="small" color={c.ink} onPress={() => void WebBrowser.openBrowserAsync(siteUrl + '/privacy')} accessibilityRole="link" style={{textDecorationLine: 'underline'}}>privacy policy</T>.</T>
  </Stage>;
}
