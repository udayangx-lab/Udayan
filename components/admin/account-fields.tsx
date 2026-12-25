'use client';

import {useRef, useState} from 'react';
import {Camera, Eye, EyeOff, Trash2} from 'lucide-react';
import {removeOwnPhoto, saveOwnPhoto} from '@/app/admin/account-actions';

export function PasswordField({label, name, hint, minLength, autoComplete}: {label: string; name: string; hint?: string; minLength?: number; autoComplete: 'current-password' | 'new-password'}) {
  const [shown, setShown] = useState(false), Icon = shown ? EyeOff : Eye;
  return <label>{label}<span className="admin-secret"><input type={shown ? 'text' : 'password'} name={name} required minLength={minLength} maxLength={200} autoComplete={autoComplete}/>
    <button type="button" onClick={() => setShown(value => !value)} aria-label={shown ? 'Hide password' : 'Show password'}><Icon size={18}/></button></span>{hint && <small>{hint}</small>}</label>;
}

/** The middle square of a photo, 512 across, so a large phone photo uploads quickly and fits the circle. */
async function square(file: File) {
  const picture = await createImageBitmap(file), side = Math.min(picture.width, picture.height), size = Math.min(512, side), canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const draw = canvas.getContext('2d')!;
  draw.fillStyle = '#fff'; draw.fillRect(0, 0, size, size);
  draw.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, size, size);
  picture.close();
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', .88));
  if (!blob) throw new Error();
  return new File([blob], 'photo.jpg', {type: 'image/jpeg'});
}

export function PhotoButtons({photo}: {photo: string}) {
  const input = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const run = async (task: () => Promise<{error?: string}>) => {
    setBusy(true); setError('');
    try {setError((await task()).error || '');} catch {setError('The photo could not be saved. Check your connection and try again.');}
    setBusy(false);
  };
  const choose = (file?: File) => file && run(async () => {
    const ready = await square(file).catch(() => null);
    if (!ready) return {error: 'That photo could not be opened. Choose a JPG, PNG or WebP picture.'};
    const data = new FormData(); data.append('photo', ready);
    return saveOwnPhoto(data);
  });
  return <div className="admin-photo-tools">
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={event => {const file = event.target.files?.[0]; event.target.value = ''; void choose(file);}}/>
    <button type="button" className="admin-button small" disabled={busy} onClick={() => input.current?.click()}><Camera size={16}/>{busy ? 'Saving…' : photo ? 'Change photo' : 'Add photo'}</button>
    {photo && !busy && <button type="button" className="admin-button small danger" onClick={() => void run(removeOwnPhoto)}><Trash2 size={15}/>Remove</button>}
    {error && <p className="admin-photo-error" role="alert">{error}</p>}
  </div>;
}
