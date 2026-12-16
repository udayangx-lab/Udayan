import nodemailer from 'nodemailer';
import {createCipheriv, createDecipheriv, randomBytes} from 'node:crypto';
import {readStored} from './uploads';
import {derivedKey} from './auth';
import {readContent, readNotifications, readSetting, recipientsFor, writeSetting, type AutoReply} from './content';
import {updateSubmission, type Submission} from './submissions';
import {displayValue, formDefinitions} from '@/lib/forms';

type Email = {to: string[]; subject: string; html: string; text: string; replyTo?: string; attachments?: {filename: string; content: Buffer}[]};

// Mail goes out through Gmail's SMTP server, signed in as a Gmail (or Google Workspace) account with an app password.
// The account is set under Admin → Email; SMTP_USER / SMTP_PASS / SMTP_NAME in the server environment are a fallback.
// The app password is stored encrypted (AES-256-GCM, key derived from the session secret) and never shown again.
type SavedMailer = {user: string; name: string; pass: string};
type Mailer = {user: string; name: string; pass: string; source: 'admin' | 'server'};
const smtpHost = () => process.env.SMTP_HOST || 'smtp.gmail.com';

async function seal(value: string) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', await derivedKey('smtp'), iv);
  const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map(part => part.toString('base64url')).join('.');
}
async function unseal(value: string) {
  const [iv, tag, body] = value.split('.').map(part => Buffer.from(part, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', await derivedKey('smtp'), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}

async function mailer(): Promise<Mailer | null> {
  const saved = await readSetting<SavedMailer>('smtp');
  if (saved?.user && saved.pass) {
    const pass = await unseal(saved.pass).catch(() => null);
    if (pass) return {user: saved.user, name: saved.name || 'Udayan Cinema', pass, source: 'admin'};
  }
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return {user: process.env.SMTP_USER, name: process.env.SMTP_NAME || 'Udayan Cinema', pass: process.env.SMTP_PASS, source: 'server'};
  return null;
}

/** What the Email page shows: the sending account, never its password. `unreadable` means it must be entered again. */
export async function mailerStatus() {
  const saved = await readSetting<SavedMailer>('smtp');
  const active = await mailer();
  return {user: active?.user || saved?.user || '', name: active?.name || saved?.name || 'Udayan Cinema', source: active?.source || null,
    unreadable: Boolean(saved?.pass) && active?.source !== 'admin'};
}

export const emailConfigured = async () => Boolean(await mailer());

const transport = (account: Pick<Mailer, 'user' | 'pass'>) => nodemailer.createTransport({
  host: smtpHost(), port: Number(process.env.SMTP_PORT) || 465, secure: (Number(process.env.SMTP_PORT) || 465) === 465,
  auth: {user: account.user, pass: account.pass}, connectionTimeout: 20000, greetingTimeout: 20000, socketTimeout: 30000,
});

/** Turns Gmail's SMTP replies into something the admin can act on. */
function explain(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/535|Username and Password not accepted|Invalid login|BadCredentials/i.test(message))
    return 'Gmail did not accept that address and app password. Use a 16-letter app password from myaccount.google.com/apppasswords, not the normal Gmail password.';
  if (/534|Application-specific password required/i.test(message)) return 'Gmail wants an app password: turn on 2-Step Verification for the account, then create one at myaccount.google.com/apppasswords.';
  if (/ETIMEDOUT|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|timeout/i.test(message)) return `Could not reach ${smtpHost()}. Check the server's internet connection and try again.`;
  return message;
}

/** Checks the address and app password with Gmail, then saves them. An empty password keeps the saved one. */
export async function saveMailer(user: string, name: string, pass: string) {
  const current = await mailer();
  const password = pass.replace(/\s+/g, '') || (current?.source === 'admin' && current.user === user ? current.pass : '');
  if (!password) throw new Error('Enter the app password.');
  try { await transport({user, pass: password}).verify(); } catch (error) { throw new Error(explain(error)); }
  await writeSetting('smtp', {user, name: name || 'Udayan Cinema', pass: await seal(password)} satisfies SavedMailer);
}

export async function removeMailer() {await writeSetting('smtp', null);}

export async function sendEmail(email: Email) {
  const account = await mailer();
  if (!account) throw new Error('Gmail sending is not set up. Add the Gmail address and app password under Admin → Email.');
  try {
    const result = await transport(account).sendMail({from: {name: account.name, address: account.user}, to: email.to, subject: email.subject,
      html: email.html, text: email.text, replyTo: email.replyTo, attachments: email.attachments});
    return result.messageId;
  } catch (error) { throw new Error(explain(error)); }
}

const escape = (value: string) => value.replace(/[&<>"']/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]!));

async function render(submission: Submission) {
  const definition = formDefinitions[submission.type];
  const cinemaNames = Object.fromEntries((await readContent()).cinemas.map(cinema => [cinema.id, cinema.name]));
  const rows = definition.fields.filter(field => field.type !== 'file').map(field => [field.label, displayValue(field, submission.values[field.name], cinemaNames)] as const).filter(([, value]) => value);
  if (submission.attachment) rows.push(['CV', `${submission.attachment.name} (attached)`]);
  const site = process.env.SITE_URL?.replace(/\/$/, '');
  const link = site ? `${site}/admin/submissions/${submission.id}` : '';
  const who = submission.name || (submission.phone ? '+91 ' + submission.phone : 'a visitor');
  const subject = `${definition.label.replace(/s$/, '')} from ${who} · ${submission.reference}`;
  const html = `<div style="font-family:Arial,sans-serif;color:#171717;max-width:640px">
    <p style="font-size:12px;letter-spacing:1.5px;color:#BB0504;font-weight:bold;margin:0 0 6px">UDAYAN CINEMA · ${escape(definition.label.toUpperCase())}</p>
    <h1 style="font-size:22px;margin:0 0 18px">New submission ${escape(submission.reference)}</h1>
    <table style="border-collapse:collapse;width:100%;font-size:14px">${rows.map(([label, value]) =>
      `<tr><td style="padding:10px 12px;border-bottom:1px solid #eee;color:#6b6b6b;width:190px;vertical-align:top">${escape(label)}</td><td style="padding:10px 12px;border-bottom:1px solid #eee;white-space:pre-wrap">${escape(value)}</td></tr>`).join('')}</table>
    <p style="font-size:12px;color:#6b6b6b;margin-top:18px">Received ${escape(new Date(submission.createdAt).toLocaleString('en-IN', {timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short'}))} IST from ${escape(definition.page)}.</p>
    ${link ? `<p><a href="${escape(link)}" style="display:inline-block;background:#BB0504;color:#fff;padding:11px 18px;border-radius:4px;text-decoration:none;font-size:14px">Open in admin panel</a></p>` : ''}
  </div>`;
  const text = `${definition.label} · ${submission.reference}\n\n${rows.map(([label, value]) => `${label}: ${value}`).join('\n')}${link ? `\n\nOpen in admin: ${link}` : ''}`;
  return {subject, html, text};
}

/** Emails the admins about a stored submission and records the delivery outcome on it. */
export async function notifyAdmins(submission: Submission) {
  const to = await recipientsFor(submission.type);
  const configured = await emailConfigured();
  if (!configured || !to.length) {
    await updateSubmission(submission.id, {emailStatus: 'skipped', emailError: !configured ? 'Gmail sending is not set up (Admin → Email).' : 'No owner email is set (Admin → Email).'});
    return;
  }
  try {
    const attachments = [];
    if (submission.attachment) {
      const stored = await readStored('document', submission.attachment.file);
      if (stored) attachments.push({filename: submission.attachment.name, content: stored.bytes});
    }
    await sendEmail({to, ...await render(submission), replyTo: submission.email || undefined, attachments});
    await updateSubmission(submission.id, {emailStatus: 'sent'});
  } catch (error) {
    console.error(`[forms] Notification for ${submission.reference} failed:`, error);
    await updateSubmission(submission.id, {emailStatus: 'failed', emailError: error instanceof Error ? error.message : String(error)});
  }
}

/** Fills {name}, {reference}, and {form} in the visitor reply. */
export function fillReply(template: string, submission: Pick<Submission, 'name' | 'reference' | 'type'>) {
  return template.replace(/\{(name|reference|form)\}/g, (_match, key: string) =>
    key === 'name' ? submission.name || 'there' : key === 'reference' ? submission.reference : formDefinitions[submission.type].noun);
}

export function renderReply(settings: AutoReply, submission: Pick<Submission, 'name' | 'reference' | 'type'>) {
  const subject = fillReply(settings.subject, submission);
  const text = fillReply(settings.message, submission);
  const paragraphs = text.split(/\n{2,}/).map(block => `<p style="margin:0 0 14px">${escape(block).replace(/\n/g, '<br>')}</p>`).join('');
  const html = `<div style="font-family:Arial,sans-serif;color:#171717;max-width:600px;font-size:15px;line-height:1.6">
    <p style="font-size:12px;letter-spacing:1.5px;color:#BB0504;font-weight:bold;margin:0 0 18px">UDAYAN CINEMA</p>${paragraphs}
    <p style="font-size:12px;color:#6b6b6b;margin-top:24px">This is an automatic confirmation. Your reference is ${escape(submission.reference)}.</p></div>`;
  return {subject, text, html};
}

/** Confirms receipt to the visitor, when they gave an email and replies are on for this form. */
export async function sendAutoReply(submission: Submission) {
  const settings = (await readNotifications()).autoReply;
  if (!submission.email || !settings.enabled || !settings.forms.includes(submission.type)) return;
  if (!await emailConfigured()) {await updateSubmission(submission.id, {replyStatus: 'skipped'}); return;}
  const replyTo = (await readContent()).contactEmail;
  try {
    await sendEmail({to: [submission.email], ...renderReply(settings, submission), replyTo});
    await updateSubmission(submission.id, {replyStatus: 'sent'});
  } catch (error) {
    console.error(`[forms] Auto-reply for ${submission.reference} failed:`, error);
    await updateSubmission(submission.id, {replyStatus: 'failed'});
  }
}
