const messages: Record<string, string> = {
  saved: 'Changes saved. The website has been updated.', status: 'Status updated.', note: 'Note saved.',
  emailed: 'Notification email sent.', deleted: 'Submission deleted.', test: 'Test email sent. Check the recipients’ inboxes.',
  refreshed: 'Listings refreshed from District.', reply: 'Automatic reply settings saved.', 'user-added': 'Account created. Share the password with them securely.',
  'user-deleted': 'Account deleted.', password: 'Password updated. They will need to sign in again.',
  trashed: 'Moved to the Trash. It is no longer on the website.', restored: 'Restored from the Trash as it was.', 'post-deleted': 'Deleted permanently.',
  duplicated: 'Copy created as a draft. Give it its own title and focus keyword.', 'redirect-added': 'Redirect saved. It works straight away.',
  'redirect-deleted': 'Redirect removed.', 'log-cleared': '404 log cleared.', 'seo-saved': 'SEO settings saved. Google sees them on its next visit.',
  'app-saved': 'App changes saved. Phones pick them up the next time the app opens.', 'app-sent': 'Notification sent.', 'app-user': 'Account updated.', 'app-password': 'Password changed. They need to sign in again.',
  'anniversary-off': 'The anniversary theme is off. New visitors see the usual website now, and pages already open change within a minute.',
  'anniversary-schedule': 'The timer is set. The theme will start and end by itself.', 'anniversary-on': 'The anniversary is on for everyone. Pages already open change within a minute.',
  'anniversary-words': 'Words saved. They show wherever the theme is on.', 'anniversary-testers': 'Saved. Close and reopen the app on those phones to see the anniversary.', 'anniversary-no-testers': 'The app test has ended.', 'anniversary-rehearsal': 'The rehearsal is set. Open the app on that phone now and keep it open.',
  'own-name': 'Name saved.', 'own-email': 'Sign-in email saved. Use it the next time you sign in.', 'own-email-off': 'Email removed. Sign in as “admin” from now on.', 'own-password': 'Password changed. Your other devices have been signed out.', 'own-devices': 'Every other device has been signed out.',
  mailer: 'Gmail accepted the address and app password. Enquiries will be emailed from it.', sarvam: 'Sarvam accepted the key. The blog now uses a Sarvam voice, and every post is being re-recorded (a few minutes in all). Listen to the samples to pick another.', 'sarvam-removed': 'Sarvam key removed.', 'mailer-removed': 'Gmail sending removed. Enquiries are still saved here.',
};

export default async function Notice({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const {notice, error} = await searchParams;
  if (typeof error === 'string') return <p className="admin-notice error" role="alert">{error}</p>;
  if (typeof notice === 'string' && messages[notice]) return <p className="admin-notice" role="status">{messages[notice]}</p>;
  return null;
}
