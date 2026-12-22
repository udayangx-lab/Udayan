import {address, fail, handle, input, ok, preflight, str} from '@/lib/server/app/http';
import {findAppUser, makeResetCode} from '@/lib/server/app/accounts';
import {emailConfigured, sendEmail} from '@/lib/server/email';
import {isEmail} from '@/lib/server/admin-helpers';
import {allow} from '@/lib/server/rate-limit';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

export const POST = handle(async request => {
  const email = str((await input(request)).email, 160).toLowerCase();
  if (!isEmail(email)) return fail('Enter a valid email address.');
  if (!await emailConfigured()) return fail('Password reset by email isn’t available yet. Please contact the cinema and we’ll help you back in.', 503);
  if (!await allow(`app-forgot:${await address()}`, 5, 60 * 60 * 1000) || !await allow(`app-forgot:${email}`, 3, 60 * 60 * 1000)) return fail('Too many codes were requested. Please try again in an hour.', 429);
  const user = await findAppUser(email);
  // The answer is the same whether or not the account exists; sending happens afterwards so timing gives nothing away.
  if (user?.active) {
    const code = await makeResetCode(user.id);
    void sendEmail({to: [user.email], subject: `${code} is your Udayan Cinema code`,
      text: `Hi ${user.name},\n\nYour code to set a new password is ${code}. It works for 15 minutes.\n\nIf you didn’t ask for this, you can ignore this email. Your password stays the same.\n\nUdayan Cinema`,
      html: `<div style="font-family:Arial,sans-serif;color:#121117;max-width:480px;font-size:15px;line-height:1.6"><p style="font-size:12px;letter-spacing:1.5px;color:#E3122D;font-weight:bold">UDAYAN CINEMA</p><p>Your code to set a new password:</p><p style="font-size:34px;font-weight:800;letter-spacing:8px;margin:12px 0">${code}</p><p>It works for 15 minutes. If you didn’t ask for this, ignore this email and your password stays the same.</p></div>`,
    }).catch(error => console.error('[app] reset email failed:', error));
  }
  return ok();
});
