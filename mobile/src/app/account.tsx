import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import {Redirect, router} from 'expo-router';
import {Camera} from 'lucide-react-native';
import {useState} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Banner, Button, cheer, Fade, Field, Header, Press, Spinner, T} from '@/components/ui';
import {api, ApiError, asset, type User} from '@/lib/api';
import {restart} from '@/lib/links';
import {useApp} from '@/lib/app-state';
import {confirm} from '@/lib/confirm';
import {c, font, gutter} from '@/lib/theme';

type Note = {text: string; tone: 'good' | 'bad'; at: string} | null;
export default function Account() {
  const {user, setUser, signOut} = useApp(), {bottom} = useSafeAreaInsets(), [name, setName] = useState(user?.name || ''), [current, setCurrent] = useState(''), [password, setPassword] = useState(''), [leave, setLeave] = useState(''), [leaving, setLeaving] = useState(false), [busy, setBusy] = useState(''), [note, setNote] = useState<Note>(null);
  if (!user) return <Redirect href="/you"/>;
  const run = async (at: string, task: () => Promise<string>) => {setBusy(at); setNote(null); try {const text = await task(); cheer(); if (text) setNote({text, tone: 'good', at});} catch (reason) {setNote({text: reason instanceof ApiError ? reason.message : 'That didn’t work. Please try again.', tone: 'bad', at});} finally {setBusy('');}};
  const choose = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: .9});
    const photo = picked.canceled ? null : picked.assets[0]; if (!photo) return;
    await run('photo', async () => {
      // A camera photo can be 10 MB. It is shown small, so it is sent small, and always as a JPEG.
      const work = ImageManipulator.manipulate(photo.uri); if (photo.width > 720) work.resize({width: 720});
      const small = await (await work.renderAsync()).saveAsync({compress: .85, format: SaveFormat.JPEG}), form = new FormData(), file = 'profile.jpg';
      if (Platform.OS === 'web') form.append('file', await (await fetch(small.uri)).blob(), file); else form.append('file', {uri: small.uri, name: file, type: 'image/jpeg'} as unknown as Blob);
      setUser((await api<{user: User}>('/me/avatar', {method: 'POST', body: form, timeout: 45000})).user); return 'Photo updated.';
    });
  };
  const at = (key: string) => note?.at === key ? <Banner text={note.text} tone={note.tone}/> : null;
  const remove = () => run('leave', async () => {await api('/me', {method: 'DELETE', body: {password: leave}}); await signOut(); restart('/'); return '';});
  return <KeyboardAvoidingView style={{flex: 1, backgroundColor: '#fff'}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Header title="Account"/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding: gutter, paddingBottom: bottom + 40, gap: 34}}>
    <View style={{alignItems: 'center', gap: 12}}><Press onPress={() => void choose()} disabled={Boolean(busy)} accessibilityLabel="Change your profile photo" style={{width: 124, height: 124, borderRadius: 62, backgroundColor: c.sun, alignItems: 'center', justifyContent: 'center'}}>
        {user.avatar ? <Fade key={user.avatar} source={{uri: asset(user.avatar)}} style={{width: 116, height: 116, borderRadius: 58, overflow: 'hidden'}} contentFit="cover"/> : <T style={{fontFamily: font.heavy, fontSize: 50, lineHeight: 60}}>{user.name[0]?.toUpperCase()}</T>}
        <View style={{position: 'absolute', right: 0, bottom: 2, width: 40, height: 40, borderRadius: 20, backgroundColor: c.ink, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center'}}><Camera size={17} color="#fff"/></View></Press>
      {user.avatar ? <Press onPress={() => void run('photo', async () => {setUser((await api<{user: User}>('/me/avatar', {method: 'DELETE'})).user); return 'Photo removed.';})} hitSlop={10}><T as="label" color={c.red}>Remove photo</T></Press> : null}{busy === 'photo' && <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><Spinner size={18} color={c.red}/><T as="small" color={c.muted}>Saving your photo…</T></View>}{at('photo')}</View>
    <View style={{gap: 16}}><T as="h2">Your details</T>{at('name')}<Field label="Name" value={name} onChangeText={setName} maxLength={80} autoComplete="name"/><Field label="Email" value={user.email} editable={false} style={{color: c.muted}} hint="Write to us if you need to change your email."/>
      <Button label="Save" kind="dark" busy={busy === 'name'} disabled={!name.trim() || name.trim() === user.name} onPress={() => void run('name', async () => {setUser((await api<{user: User}>('/me', {method: 'PATCH', body: {name}})).user); return 'Saved.';})}/></View>
    <View style={{gap: 16}}><T as="h2">Password</T>{at('password')}<Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password"/><Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" hint="At least 8 characters. Other phones will be signed out."/>
      <Button label="Change password" kind="dark" busy={busy === 'password'} disabled={!current || password.length < 8} onPress={() => void run('password', async () => {await api('/me/password', {method: 'POST', body: {current, password}}); setCurrent(''); setPassword(''); return 'Password changed.';})}/></View>
    <View style={{gap: 14, padding: 20, borderRadius: 24, backgroundColor: c.blush}}><T as="h2">Delete account</T><T color={c.text}>This removes your account, photo and saved films for good.</T>{at('leave')}
      {leaving ? <><Field label="Your password" value={leave} onChangeText={setLeave} secureTextEntry autoComplete="current-password" style={{backgroundColor: '#fff'}}/><Button label="Delete my account" busy={busy === 'leave'} disabled={!leave} onPress={() => confirm('Delete your account?', 'This can’t be undone.', 'Delete', () => void remove())}/><Button label="Keep my account" kind="ghost" onPress={() => {setLeaving(false); setLeave('');}}/></> : <Button label="Delete account" kind="ghost" onPress={() => setLeaving(true)}/>}</View>
  </ScrollView></KeyboardAvoidingView>;
}
