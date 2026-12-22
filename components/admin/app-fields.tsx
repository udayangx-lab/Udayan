'use client';

import {useState} from 'react';
import {ImagePlus, X} from 'lucide-react';
import {appLinks} from '@/lib/app-settings';
import {uploadImage} from './upload';

/** One photo, uploaded as soon as it is chosen; the form saves only its path. */
export function PhotoField({name, value, label, hint}: {name: string; value: string; label: string; hint: string}) {
  const [path, setPath] = useState(value), [state, setState] = useState('');
  const choose = async (file?: File) => {
    if (!file) return;
    setState('Uploading…');
    try {setPath(await uploadImage(file)); setState('');} catch (error) {setState(error instanceof Error ? error.message : 'The upload failed.');}
  };
  return <div className="app-photo-field"><input type="hidden" name={name} value={path}/>
    {path ? <img src={path} alt=""/> : <span className="app-photo-empty" aria-hidden="true"><ImagePlus size={24}/></span>}
    <div><strong>{label}</strong><small role="status">{state || hint}</small>
      <div className="admin-list-add"><label className="admin-button small">{path ? 'Replace photo' : 'Choose photo'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={event => {void choose(event.target.files?.[0]); event.target.value = '';}}/></label>
        {path && <button type="button" className="admin-button small" onClick={() => setPath('')}><X size={15}/>Remove</button>}</div></div>
  </div>;
}

/** Where a tap leads: a screen in the app, or an address typed in. */
export function LinkField({value = '', label}: {value?: string; label: string}) {
  const known = Object.hasOwn(appLinks, value);
  const [choice, setChoice] = useState(known ? value : 'other');
  return <><label>{label}<select name="link" value={choice} onChange={event => setChoice(event.target.value)}>
    {Object.entries(appLinks).map(([path, name]) => <option key={path} value={path}>{name}</option>)}<option value="other">Other address…</option></select></label>
    {choice === 'other' && <label>Address<input name="customLink" defaultValue={known ? '' : value} placeholder="https://… or /blog/post-address" required maxLength={400}/></label>}</>;
}

/** A live look at the notification while it is being written. */
export function NoticeComposer({children}: {children: React.ReactNode}) {
  const [title, setTitle] = useState(''), [body, setBody] = useState('');
  return <div className="app-compose"><div className="app-compose-fields">
    <label>Title<input name="title" value={title} onChange={event => setTitle(event.target.value)} maxLength={60} required placeholder="Doomsday opens tomorrow"/><small>{title.length}/60</small></label>
    <label>Message<textarea name="body" value={body} onChange={event => setBody(event.target.value)} maxLength={180} rows={3} required placeholder="First show at 9 am in both cinemas. Seats are open now."/><small>{body.length}/180</small></label>
    {children}</div>
    <div className="app-phone" aria-hidden="true"><div className="app-phone-note"><img src="/images/udayan-logo-loader.png" alt=""/><div><b>{title || 'Your title'}</b><p>{body || 'Your message appears here, just as it will on a phone.'}</p></div><small>now</small></div></div>
  </div>;
}
