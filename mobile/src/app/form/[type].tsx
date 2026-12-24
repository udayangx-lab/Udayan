import * as DocumentPicker from 'expo-document-picker';
import {router, useLocalSearchParams} from 'expo-router';
import {CircleCheckBig, FileUp, Mail, Phone} from 'lucide-react-native';
import {useState} from 'react';
import {KeyboardAvoidingView, Linking, Platform, ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {DayStrip} from '@/components/films';
import {FilmPicker, filmsOn, MoodRating, ShowPicker, useRecentShows} from '@/components/visit-fields';
import {Banner, Button, cheer, Chip, Empty, Field, Header, Press, Row, Rows, T} from '@/components/ui';
import {api, ApiError, type FormField} from '@/lib/api';
import {useApp} from '@/lib/app-state';
import {today} from '@/lib/dates';
import {call} from '@/lib/links';
import {c, gutter} from '@/lib/theme';

const pages: Record<string, string> = {contact: 'contact', feedback: 'patron-feedback', career: 'career', advertising: 'advertisement', cafe: 'dpd-cafe'};
const near = (days: number) => new Date(Date.parse(today() + 'T00:00:00Z') + days * 864e5).toISOString().slice(0, 10);
type Values = Record<string, string | string[]>;
type Picked = {uri: string; name: string; mimeType?: string; size?: number; file?: Blob};

/** One screen for all five website forms, built from the website's own definitions, so new fields appear by themselves. */
export default function FormScreen() {
  const {type} = useLocalSearchParams<{type: string}>(), {start, user, cinema, track} = useApp(), {bottom} = useSafeAreaInsets(), form = start?.forms.find(item => item.type === type), copy = start?.copy[pages[type]];
  const [values, setValues] = useState<Values>(() => ({name: user?.name || '', email: user?.email || '', cinema: cinema?.id || ''})), [file, setFile] = useState<Picked | null>(null), [errors, setErrors] = useState<Record<string, string>>({}), [error, setError] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState<string | null>(null);
  const recent = useRecentShows(type === 'feedback');
  if (!form || !start) return <View style={{flex: 1, backgroundColor: '#fff'}}><Header title="Udayan"/><Empty title="This form isn’t available" text="Please try again later."/></View>;
  const put = (name: string, value: string | string[], place = false) => {if (place) visit({[name]: value}); else setValues(current => ({...current, [name]: value})); if (errors[name]) setErrors(({[name]: _gone, ...rest}) => rest);};
  const text = (name: string) => String(values[name] || ''), played = recent?.[text('cinema')] || [];
  /** A different cinema, day or film: the show time no longer fits, and a film that didn't play there and then goes too. */
  const visit = (changes: Values) => setValues(current => {
    const next: Values = {...current, ...changes, showTime: ''}, films = recent?.[String(next.cinema || '')] || [], movie = String(next.movie || '');
    const known = Object.values(recent || {}).some(list => list.some(film => film.title === movie));
    return {...next, movie: known && !filmsOn(films, String(next.visitDate || '')).films.some(film => film.title === movie) ? '' : movie};
  });
  const pick = async (field: FormField) => {const result = await DocumentPicker.getDocumentAsync({type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], copyToCacheDirectory: true}); const chosen = result.canceled ? null : result.assets[0]; if (!chosen) return; if ((chosen.size || 0) > 4 * 1024 * 1024) {setErrors(current => ({...current, [field.name]: 'Choose a file smaller than 4 MB.'})); return;} setFile(chosen); setErrors(({[field.name]: _gone, ...rest}) => rest);};
  const send = async () => {
    setBusy(true); setError(''); setErrors({});
    const data = new FormData();
    for (const field of form.fields) {
      const value = values[field.name];
      if (field.type === 'file') {if (file) {if (Platform.OS === 'web' && file.file) data.append(field.name, file.file, file.name); else data.append(field.name, {uri: file.uri, name: file.name, type: file.mimeType || 'application/pdf'} as unknown as Blob);}}
      else if (Array.isArray(value)) value.forEach(item => data.append(field.name, item)); else if (value) data.append(field.name, value);
    }
    try {const result = await api<{reference: string}>(`/forms/${form.type}`, {method: 'POST', body: data, timeout: 60000}); cheer(); setSent(result.reference);}
    catch (reason) {setError((reason as Error).message); if (reason instanceof ApiError) setErrors(reason.errors);} finally {setBusy(false);}
  };
  if (sent !== null) return <View style={{flex: 1, backgroundColor: '#fff'}}><Header title={copy?.title || ''}/><View style={{flex: 1, justifyContent: 'center', padding: gutter + 8, gap: 12}}><CircleCheckBig size={54} color={c.green} strokeWidth={1.8}/><T as="h1">{form.successTitle}</T><T color={c.muted}>{form.successMessage}</T>{sent ? <T as="label">Your reference: {sent}</T> : null}<Button label="Done" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} style={{marginTop: 14}}/></View></View>;
  const choices = (field: FormField, options: {value: string; label: string}[], many = false) => <View style={{gap: 10}}><T as="label" color={c.text}>{field.label}{field.required ? '' : ' (optional)'}</T><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{options.map(option => {const value = values[field.name], on = Array.isArray(value) ? value.includes(option.value) : value === option.value; return <Chip key={option.value} label={option.label} active={on} onPress={() => put(field.name, many ? (on ? (value as string[]).filter(item => item !== option.value) : [...(Array.isArray(value) ? value : []), option.value]) : on && !field.required ? '' : option.value, field.type === 'cinema' && type === 'feedback')}/>;})}</View>{errors[field.name] && <T as="small" color={c.redDeep}>{errors[field.name]}</T>}</View>;
  const draw = (field: FormField) => {
    switch (field.type) {
      case 'cinema': return choices(field, [...start.cinemas.map(item => ({value: item.id, label: item.name})), ...(field.allCinemas ? [{value: 'all', label: field.allCinemas}] : [])]);
      case 'select': return choices(field, (field.options || []).map(option => ({value: option, label: option}))); case 'checkboxes': return choices(field, (field.options || []).map(option => ({value: option, label: option})), true);
      // A visit being rated was recent; a café plan is ahead. Two weeks covers nearly everyone; the message box covers the rest.
      case 'date': return <View style={{gap: 10}}><T as="label" color={c.text}>{field.label}{field.required ? '' : ' (optional)'}</T><View style={{marginHorizontal: -gutter}}><DayStrip dates={Array.from({length: 14}, (_, i) => near(type === 'feedback' ? -i : i))} value={String(values[field.name] || '')} onChange={picked => {const date = picked === values[field.name] ? '' : picked; if (type === 'feedback') visit({[field.name]: date}); else put(field.name, date);}}/></View></View>;
      case 'rating': return <MoodRating label={field.label} value={Number(values[field.name] || 0)} onChange={value => put(field.name, value ? String(value) : '')}/>;
      case 'film': return <FilmPicker label={field.label + (field.required ? '' : ' (optional)')} films={played} date={text('visitDate')} waiting={recent === null} value={text(field.name)} error={errors[field.name]} placeholder={field.placeholder} onChange={title => visit({[field.name]: title})}/>;
      case 'showtime': return text('movie') ? <ShowPicker label={field.label + (field.required ? '' : ' (optional)')} films={played} movie={text('movie')} date={text('visitDate')} value={text(field.name)} onChange={value => put(field.name, value)}/> : null;
      case 'file': return <View style={{gap: 8}}><T as="label" color={c.text}>{field.label}</T><Press onPress={() => void pick(field)} style={{flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 64, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: errors[field.name] ? c.red : '#BDB8C6', paddingHorizontal: 16}}><FileUp size={22} color={c.ink}/><T as="label" numberOfLines={1} style={{flex: 1}}>{file?.name || 'Choose a file'}</T></Press><T as="small" color={errors[field.name] ? c.redDeep : c.muted}>{errors[field.name] || field.hint}</T></View>;
      default: return <Field label={field.label + (field.required ? '' : ' (optional)')} value={String(values[field.name] || '')} onChangeText={text => put(field.name, text)} error={errors[field.name]} hint={field.hint} placeholder={field.placeholder} multiline={field.type === 'textarea'} maxLength={field.type === 'textarea' ? 3000 : 160} keyboardType={field.type === 'tel' ? 'phone-pad' : field.type === 'email' ? 'email-address' : field.type === 'number' ? 'number-pad' : 'default'} autoCapitalize={field.type === 'email' ? 'none' : 'sentences'}/>;
    }
  };
  return <KeyboardAvoidingView style={{flex: 1, backgroundColor: '#fff'}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Header title={copy?.title || ''}/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding: gutter, paddingBottom: bottom + 40, gap: 22}}><View style={{gap: 8}}><T as="hero">{copy?.heading}</T><T color={c.muted}>{copy?.description}</T></View>
    {type === 'contact' && <Rows>{start.cinemas.map(item => <Row key={item.id} icon={Phone} title={`Udayan ${item.name}`} text={`+91 ${item.phone}`} onPress={() => {track('call', item.name); call(item.phone);}}/>)}<Row icon={Mail} title={start.contactEmail} onPress={() => void Linking.openURL(`mailto:${start.contactEmail}`)}/></Rows>}
    {form.fields.map(field => {const drawn = draw(field); return drawn && <View key={field.name}>{drawn}</View>;})}{error ? <Banner text={error}/> : null}<Button label={form.submitLabel} busy={busy} onPress={() => void send()}/>
    {type === 'contact' && start.faq.length > 0 && <View style={{gap: 16, marginTop: 14}}><T as="h2">Before your visit</T>{start.faq.map(item => <View key={item.id} style={{gap: 4}}><T as="h3">{item.question}</T><T color={c.text}>{item.answer}</T></View>)}</View>}</ScrollView></KeyboardAvoidingView>;
}
