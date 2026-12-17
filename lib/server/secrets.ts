import {createCipheriv, createDecipheriv, randomBytes} from 'node:crypto';
import {derivedKey} from './auth';

// Passwords and API keys saved from the admin (Gmail app password, Sarvam API key) are stored encrypted with
// AES-256-GCM. The key is derived from the session secret, which backups leave out.

export async function seal(value: string, purpose: string) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', await derivedKey(purpose), iv);
  const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map(part => part.toString('base64url')).join('.');
}

export async function unseal(value: string, purpose: string) {
  const [iv, tag, body] = value.split('.').map(part => Buffer.from(part, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', await derivedKey(purpose), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}
