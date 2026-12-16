'use client';

import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {EditorContent, useEditor, type Editor} from '@tiptap/react';
import {Node, mergeAttributes} from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Youtube from '@tiptap/extension-youtube';
import TextAlign from '@tiptap/extension-text-align';
import {TableKit} from '@tiptap/extension-table';
import {CharacterCount, Placeholder} from '@tiptap/extensions';
import {AlignCenter, AlignLeft, AlignRight, Bold, Code, Columns3, Heading2, Heading3, Heading4, ImagePlus, Italic, Link2, List, ListOrdered, LoaderCircle,
  Minus, MousePointerClick, Pilcrow, Quote, Redo2, Rows3, Strikethrough, Table, Trash2, Underline, Undo2, Unlink, Video} from 'lucide-react';
import type {DocNode} from '@/lib/blog';
import {uploadImageDetails} from '../upload';

/** A "Book tickets" style button: a link with a label, shown as a red button on the site. */
const Cta = Node.create({
  name: 'cta', group: 'block', atom: true, selectable: true, draggable: true,
  addAttributes: () => ({href: {default: '/movies'}, label: {default: 'Book tickets'}}),
  parseHTML: () => [{tag: 'div[data-cta]', getAttrs: element => ({href: (element as HTMLElement).querySelector('a')?.getAttribute('href') || '/movies', label: (element as HTMLElement).textContent?.trim() || 'Book tickets'})}],
  renderHTML: ({HTMLAttributes}) => ['div', mergeAttributes({'data-cta': '', class: 'editor-cta'}), ['a', {href: HTMLAttributes.href}, HTMLAttributes.label]],
});

type Field = {name: string; label: string; value?: string; type?: 'text' | 'url' | 'checkbox' | 'textarea'; hint?: string; required?: boolean; checked?: boolean};
type Ask = (title: string, fields: Field[], submit?: string) => Promise<Record<string, string | boolean> | null>;

/** A small form in a modal dialog, used for links, images, videos and buttons. */
function useAsk(): [ReactNode, Ask] {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<{title: string; fields: Field[]; submit: string; resolve: (value: Record<string, string | boolean> | null) => void} | null>(null);
  useEffect(() => {if (state) dialog.current?.showModal();}, [state]);
  const ask: Ask = useCallback((title, fields, submit = 'Apply') => new Promise(resolve => setState({title, fields, submit, resolve})), []);
  const close = (value: Record<string, string | boolean> | null) => {state?.resolve(value); dialog.current?.close(); setState(null);};
  const element = <dialog ref={dialog} className="editor-dialog" onCancel={() => close(null)}>
    {state && <form method="dialog" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      close(Object.fromEntries(state.fields.map(field => [field.name, field.type === 'checkbox' ? data.get(field.name) === 'on' : String(data.get(field.name) ?? '').trim()])));
    }}>
      <h3>{state.title}</h3>
      {state.fields.map((field, index) => field.type === 'checkbox'
        ? <label key={field.name} className="admin-check"><input type="checkbox" name={field.name} defaultChecked={field.checked}/>{field.label}</label>
        : <label key={field.name}>{field.label}{field.type === 'textarea' ? <textarea name={field.name} defaultValue={field.value} rows={3} autoFocus={index === 0}/>
          : <input name={field.name} type="text" defaultValue={field.value} required={field.required} autoFocus={index === 0}/>}{field.hint && <small>{field.hint}</small>}</label>)}
      <div className="admin-actions"><button type="button" className="admin-button" onClick={() => close(null)}>Cancel</button><button type="submit" className="admin-button primary">{state.submit}</button></div>
    </form>}
  </dialog>;
  return [element, ask];
}

const altFromName = (name: string) => name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').replace(/\b(img|image|dsc|whatsapp|photo)\b/gi, '').replace(/\s+/g, ' ').trim();

export default function RichEditor({initial, onChange, placeholder = 'Start writing, or paste from Google Docs or Word…'}: {initial: DocNode; onChange: (doc: DocNode) => void; placeholder?: string}) {
  const [dialog, ask] = useAsk();
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');
  const editor = useEditor({
    immediatelyRender: false,
    // The toolbar reflects the selection, so re-render on every change (cheap for one document).
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({heading: {levels: [2, 3, 4]}, link: {openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: {rel: null, target: null}}}),
      Image.configure({inline: false, allowBase64: false}), Youtube.configure({nocookie: true, modestBranding: true, width: 640, height: 360}),
      TextAlign.configure({types: ['heading', 'paragraph']}), TableKit.configure({table: {resizable: false}}), CharacterCount, Placeholder.configure({placeholder}), Cta,
    ],
    content: initial,
    editorProps: {
      attributes: {class: 'rich admin-rich-content', spellcheck: 'true'},
      // Pasted or dropped image files upload straight away.
      handlePaste: (_view, event) => {const files = [...(event.clipboardData?.files || [])].filter(file => file.type.startsWith('image/')); if (!files.length) return false; files.forEach(file => insertImage(file)); return true;},
      handleDrop: (_view, event) => {const files = [...((event as DragEvent).dataTransfer?.files || [])].filter(file => file.type.startsWith('image/')); if (!files.length) return false; event.preventDefault(); files.forEach(file => insertImage(file)); return true;},
    },
    // ProseMirror builds attributes with Object.create(null); a JSON round trip makes them plain data a server action accepts.
    onUpdate: ({editor}) => onChange(JSON.parse(JSON.stringify(editor.getJSON())) as DocNode),
  });
  const editorRef = useRef<Editor | null>(null);
  editorRef.current = editor;

  async function insertImage(file: File) {
    setError('');
    setUploading(count => count + 1);
    try {
      const saved = await uploadImageDetails(file);
      editorRef.current?.chain().focus().setImage({src: saved.path, alt: altFromName(file.name), ...(saved.width ? {width: saved.width, height: saved.height} : {})} as never).run();
    } catch (reason) {setError((reason as Error).message);}
    finally {setUploading(count => count - 1);}
  }

  const e = editor;
  const state = e ? {
    block: e.isActive('heading', {level: 2}) ? 'h2' : e.isActive('heading', {level: 3}) ? 'h3' : e.isActive('heading', {level: 4}) ? 'h4' : 'p',
    bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'), code: e.isActive('code'),
    link: e.isActive('link'), bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'), quote: e.isActive('blockquote'),
    left: e.isActive({textAlign: 'left'}), center: e.isActive({textAlign: 'center'}), right: e.isActive({textAlign: 'right'}),
    table: e.isActive('table'), image: e.isActive('image'), cta: e.isActive('cta'), undo: e.can().undo(), redo: e.can().redo(),
    words: e.storage.characterCount?.words?.() ?? 0,
  } : null;
  if (!editor || !state) return <div className="admin-rich loading"><LoaderCircle size={20}/>Loading the editor…</div>;
  const chain = () => editor.chain().focus();

  async function editLink() {
    const current = editor!.getAttributes('link');
    const values = await ask(current.href ? 'Edit link' : 'Add a link', [
      {name: 'href', label: 'Address', value: current.href || '', required: true, hint: 'A page on this site (e.g. /movies) or a full web address.'},
      {name: 'blank', label: 'Open in a new tab', type: 'checkbox', checked: current.target === '_blank'},
      {name: 'nofollow', label: 'Nofollow (tell Google not to pass ranking to this site)', type: 'checkbox', checked: /nofollow/.test(current.rel || '')},
      {name: 'sponsored', label: 'Sponsored or paid link', type: 'checkbox', checked: /sponsored/.test(current.rel || '')},
    ]);
    if (!values) return;
    const href = String(values.href);
    if (!href) {chain().extendMarkRange('link').unsetLink().run(); return;}
    const fixed = /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : 'https://' + href;
    const rel = [values.nofollow && 'nofollow', values.sponsored && 'sponsored', values.blank && 'noopener'].filter(Boolean).join(' ') || null;
    if (editor!.state.selection.empty && !current.href) chain().insertContent({type: 'text', text: fixed, marks: [{type: 'link', attrs: {href: fixed, target: values.blank ? '_blank' : null, rel}}]}).run();
    else chain().extendMarkRange('link').setLink({href: fixed, target: values.blank ? '_blank' : null, rel} as never).run();
  }
  async function editImage() {
    const current = editor!.getAttributes('image');
    const values = await ask('Image details', [
      {name: 'alt', label: 'Alt text (describe the image for Google and screen readers)', value: current.alt || '', hint: 'Include the focus keyword where it fits naturally.'},
      {name: 'title', label: 'Caption (optional, shown under the image)', value: current.title || ''},
    ], 'Save');
    if (values) chain().updateAttributes('image', {alt: values.alt, title: values.title || null}).run();
  }
  async function addVideo() {
    const values = await ask('Embed a YouTube video', [{name: 'src', label: 'YouTube address', required: true, hint: 'e.g. a trailer: https://www.youtube.com/watch?v=…'}], 'Embed');
    if (!values) return;
    if (!/youtu\.?be/.test(String(values.src))) {setError('Paste a YouTube video address.'); return;}
    chain().setYoutubeVideo({src: String(values.src)}).run();
  }
  async function editCta() {
    const current = editor!.getAttributes('cta');
    const values = await ask(state!.cta ? 'Edit button' : 'Add a button', [
      {name: 'label', label: 'Button text', value: current.label || 'Book tickets', required: true},
      {name: 'href', label: 'Link', value: current.href || '/movies', required: true, hint: '/movies, /contact, or a District booking address.'},
    ], state!.cta ? 'Save' : 'Add button');
    if (!values) return;
    if (state!.cta) chain().updateAttributes('cta', {label: values.label, href: values.href}).run();
    else chain().insertContent({type: 'cta', attrs: {label: values.label, href: values.href}}).run();
  }

  const B = ({on, label, active, disabled, children}: {on: () => void; label: string; active?: boolean; disabled?: boolean; children: ReactNode}) =>
    <button type="button" onMouseDown={event => event.preventDefault()} onClick={on} aria-label={label} title={label} aria-pressed={active} disabled={disabled}>{children}</button>;
  return <div className="admin-rich">
    {dialog}
    <div className="admin-rich-toolbar" role="toolbar" aria-label="Formatting">
      <div className="group">
        <B on={() => chain().setParagraph().run()} label="Paragraph" active={state.block === 'p'}><Pilcrow size={17}/></B>
        <B on={() => chain().toggleHeading({level: 2}).run()} label="Heading 2 (section)" active={state.block === 'h2'}><Heading2 size={18}/></B>
        <B on={() => chain().toggleHeading({level: 3}).run()} label="Heading 3 (sub-section)" active={state.block === 'h3'}><Heading3 size={18}/></B>
        <B on={() => chain().toggleHeading({level: 4}).run()} label="Heading 4" active={state.block === 'h4'}><Heading4 size={18}/></B>
      </div>
      <div className="group">
        <B on={() => chain().toggleBold().run()} label="Bold (Ctrl+B)" active={state.bold}><Bold size={17}/></B>
        <B on={() => chain().toggleItalic().run()} label="Italic (Ctrl+I)" active={state.italic}><Italic size={17}/></B>
        <B on={() => chain().toggleUnderline().run()} label="Underline (Ctrl+U)" active={state.underline}><Underline size={17}/></B>
        <B on={() => chain().toggleStrike().run()} label="Strikethrough" active={state.strike}><Strikethrough size={17}/></B>
        <B on={() => chain().toggleCode().run()} label="Inline code" active={state.code}><Code size={17}/></B>
      </div>
      <div className="group">
        <B on={editLink} label="Add or edit link" active={state.link}><Link2 size={17}/></B>
        <B on={() => chain().extendMarkRange('link').unsetLink().run()} label="Remove link" disabled={!state.link}><Unlink size={17}/></B>
      </div>
      <div className="group">
        <B on={() => chain().toggleBulletList().run()} label="Bulleted list" active={state.bullet}><List size={17}/></B>
        <B on={() => chain().toggleOrderedList().run()} label="Numbered list" active={state.ordered}><ListOrdered size={17}/></B>
        <B on={() => chain().toggleBlockquote().run()} label="Quote" active={state.quote}><Quote size={17}/></B>
        <B on={() => chain().setHorizontalRule().run()} label="Divider"><Minus size={17}/></B>
      </div>
      <div className="group">
        <B on={() => chain().setTextAlign('left').run()} label="Align left" active={state.left}><AlignLeft size={17}/></B>
        <B on={() => chain().setTextAlign('center').run()} label="Align centre" active={state.center}><AlignCenter size={17}/></B>
        <B on={() => chain().setTextAlign('right').run()} label="Align right" active={state.right}><AlignRight size={17}/></B>
      </div>
      <div className="group">
        <label className="admin-rich-upload" title="Add an image" aria-label="Add an image">{uploading ? <LoaderCircle size={17} className="spin"/> : <ImagePlus size={17}/>}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={event => {[...(event.target.files || [])].forEach(file => insertImage(file)); event.target.value = '';}}/></label>
        {state.image && <button type="button" className="text" onClick={editImage}>Alt & caption</button>}
        <B on={addVideo} label="Embed a YouTube video"><Video size={17}/></B>
        <B on={editCta} label={state.cta ? 'Edit button' : 'Add a button (e.g. Book tickets)'} active={state.cta}><MousePointerClick size={17}/></B>
        <B on={() => chain().insertTable({rows: 3, cols: 3, withHeaderRow: true}).run()} label="Insert a table" active={state.table}><Table size={17}/></B>
      </div>
      {state.table && <div className="group">
        <B on={() => chain().addRowAfter().run()} label="Add a row"><Rows3 size={17}/></B>
        <B on={() => chain().addColumnAfter().run()} label="Add a column"><Columns3 size={17}/></B>
        <button type="button" className="text" onClick={() => chain().deleteRow().run()}>Delete row</button>
        <button type="button" className="text" onClick={() => chain().deleteColumn().run()}>Delete column</button>
        <B on={() => chain().deleteTable().run()} label="Delete table"><Trash2 size={17}/></B>
      </div>}
      <div className="group end">
        <B on={() => chain().undo().run()} label="Undo (Ctrl+Z)" disabled={!state.undo}><Undo2 size={17}/></B>
        <B on={() => chain().redo().run()} label="Redo (Ctrl+Shift+Z)" disabled={!state.redo}><Redo2 size={17}/></B>
      </div>
    </div>
    {error && <p className="admin-notice error" role="alert">{error}</p>}
    <EditorContent editor={editor}/>
    <div className="admin-rich-foot"><span>{state.words} words · about {Math.max(1, Math.round(state.words / 200))} min read</span>
      <span>Tip: use Heading 2 for each section. Paste images straight into the text.</span></div>
  </div>;
}
