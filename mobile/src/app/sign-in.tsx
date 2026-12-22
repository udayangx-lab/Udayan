import {router} from 'expo-router';
import {useState} from 'react';
import {View} from 'react-native';
import {Stage} from '@/components/stage';
import {Banner, Button, cheer, Field, Press, T} from '@/components/ui';
import {api, type User} from '@/lib/api';
import {restart} from '@/lib/links';
import {useApp} from '@/lib/app-state';
import {c} from '@/lib/theme';

export default function SignIn() {
  const {signIn, prefs, start} = useApp(), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!email.trim() || !password) {setError('Enter your email and password.'); return;}
    setBusy(true); setError('');
    try {
      const result = await api<{token: string; user: User}>('/auth/login', {method: 'POST', body: {email, password}});
      await signIn(result); cheer(); restart(prefs.cinema || result.user.cinema ? '/' : '/pick-cinema');
    } catch (reason) {setError((reason as Error).message);} finally {setBusy(false);}
  };
  return <Stage foot={start?.settings.accounts.signUp !== false && <Press onPress={() => router.replace('/sign-up')} style={{minHeight: 48, justifyContent: 'center'}}><T as="label" center color={c.muted}>New here? <T as="label" color={c.red}>Create an account</T></T></Press>}>
    <T as="h1">Welcome back</T>
    {error ? <Banner text={error}/> : null}
    <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" returnKeyType="next" placeholder="you@example.com"/>
    <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={() => void submit()} placeholder="Your password"/>
    <View style={{alignItems: 'flex-end', marginTop: -8}}><Press onPress={() => router.push({pathname: '/forgot', params: {email}})} hitSlop={10} style={{paddingVertical: 6}}><T as="label" color={c.red}>Forgot password?</T></Press></View>
    <Button label="Sign in" busy={busy} onPress={() => void submit()}/>
  </Stage>;
}
