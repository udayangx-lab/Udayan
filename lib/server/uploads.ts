import {randomUUID} from 'node:crypto';
import {query} from './db';
import {maxDocumentBytes} from '@/lib/forms';

// Files live in Postgres: CVs are private (served only to signed-in admins), photos are public under /media.
export type Attachment = {file: string; name: string; type: string; size: number};
type Kind = {ext: string[]; mime: string; matches: (bytes: Buffer) => boolean};

const starts = (bytes: Buffer, signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
const documents: Kind[] = [
  {ext: ['pdf'], mime: 'application/pdf', matches: bytes => starts(bytes, [0x25, 0x50, 0x44, 0x46])},
  {ext: ['docx'], mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', matches: bytes => starts(bytes, [0x50, 0x4b, 0x03, 0x04])},
  {ext: ['doc'], mime: 'application/msword', matches: bytes => starts(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])},
];
const images: Kind[] = [
  {ext: ['jpg', 'jpeg'], mime: 'image/jpeg', matches: bytes => starts(bytes, [0xff, 0xd8, 0xff])},
  {ext: ['png'], mime: 'image/png', matches: bytes => starts(bytes, [0x89, 0x50, 0x4e, 0x47])},
  {ext: ['webp'], mime: 'image/webp', matches: bytes => bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP'},
];
export const maxImageBytes = 3 * 1024 * 1024;

// Trust the file's contents, not the browser-supplied type: the name must agree with the bytes.
async function inspect(file: File, kinds: Kind[], limit: number, description: string) {
  if (file.size > limit) return {error: `Files must be ${Math.round(limit / 1024 / 1024)} MB or smaller.`} as const;
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = kinds.find(item => item.ext.includes(extension) && item.matches(bytes));
  return kind ? {bytes, kind} as const : {error: `Upload ${description}.`} as const;
}

async function store(kind: 'document' | 'image', ext: string, name: string, type: string, bytes: Buffer) {
  const id = `${randomUUID()}.${ext}`;
  await query('INSERT INTO files (id, kind, name, type, size, data) VALUES ($1, $2, $3, $4, $5, $6)', [id, kind, name, type, bytes.length, bytes.toString('base64')]);
  return id;
}

export async function saveDocument(file: File): Promise<Attachment | {error: string}> {
  const result = await inspect(file, documents, maxDocumentBytes, 'a PDF or Word document');
  if ('error' in result) return {error: result.error!};
  const name = file.name.replace(/[^\w.\- ()]+/g, '_').slice(-120) || `cv.${result.kind.ext[0]}`;
  const stored = await store('document', result.kind.ext[0], name, result.kind.mime, result.bytes);
  return {file: stored, name, type: result.kind.mime, size: file.size};
}

/** Pixel size from the file header (PNG, JPEG, WebP), so pages can reserve space for images before they load. */
export function imageSize(bytes: Buffer): {width: number; height: number} | null {
  try {
    if (starts(bytes, [0x89, 0x50, 0x4e, 0x47])) return {width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20)};
    if (starts(bytes, [0xff, 0xd8])) {
      let at = 2;
      while (at < bytes.length - 9) {
        if (bytes[at] !== 0xff) {at++; continue;}
        const marker = bytes[at + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return {height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7)};
        at += 2 + bytes.readUInt16BE(at + 2);
      }
      return null;
    }
    if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') {
      const chunk = bytes.subarray(12, 16).toString();
      if (chunk === 'VP8X') return {width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3)};
      if (chunk === 'VP8L') {const b = bytes.readUInt32LE(21); return {width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff)};}
      if (chunk === 'VP8 ') return {width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff};
    }
  } catch {}
  return null;
}

export async function saveImage(file: File): Promise<{path: string; width?: number; height?: number} | {error: string}> {
  const result = await inspect(file, images, maxImageBytes, 'a JPG, PNG, or WebP image');
  if ('error' in result) return {error: result.error!};
  const size = imageSize(result.bytes);
  return {path: '/media/' + await store('image', result.kind.ext[0], file.name.slice(-120), result.kind.mime, result.bytes), ...(size || {})};
}

const storedName = /^[0-9a-f-]{36}\.(pdf|docx|doc|jpg|png|webp)$/;
export async function readStored(kind: 'document' | 'image', id: string) {
  if (!storedName.test(id)) return null;
  const [row] = await query<{type: string; data: string}>('SELECT type, data FROM files WHERE id = $1 AND kind = $2', [id, kind]);
  return row ? {type: row.type, bytes: Buffer.from(row.data, 'base64')} : null;
}
export async function removeStored(id: string) {
  if (storedName.test(id)) await query("DELETE FROM files WHERE id = $1 AND kind = 'document'", [id]);
}
