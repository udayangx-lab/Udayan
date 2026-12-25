import {can, getAdmin} from '@/lib/server/auth';
import {query} from '@/lib/server/db';
import {logActivity} from '@/lib/server/activity';

export const maxDuration = 60;

// A JSON export of the records: submissions, content, settings, accounts (without passwords), and activity.
// CVs and photos are listed but not embedded; a pg_dump on the server is the full backup.
export async function GET() {
  const admin = await getAdmin();
  if (!admin || !can(admin, 'settings')) return new Response('Unauthorized', {status: 401});
  const [submissions, settings, users, activity, files, appCustomers, appNotices] = await Promise.all([
    query('SELECT * FROM submissions ORDER BY id'),
    query("SELECT key, CASE WHEN key = 'owner-profile' THEN value - 'passwordHash' - 'replaces' ELSE value END AS value, updated_at FROM settings WHERE key NOT IN ('session-secret', 'listings-lease') ORDER BY key"),
    query('SELECT id, name, email, role, active, created_at, last_login_at FROM users ORDER BY id'),
    query('SELECT * FROM activity ORDER BY id'),
    query('SELECT id, kind, name, type, size, created_at FROM files ORDER BY created_at'),
    query('SELECT id, name, email, avatar, cinema, saved, active, created_at, last_seen_at FROM app_users ORDER BY id'),
    query('SELECT * FROM app_notices ORDER BY id'),
  ]);
  await logActivity(admin, 'Downloaded a backup');
  const body = JSON.stringify({exportedAt: new Date().toISOString(), submissions, settings, users, activity, files, appCustomers, appNotices}, null, 2);
  return new Response(body, {headers: {'Content-Type': 'application/json', 'Cache-Control': 'private, no-store',
    'Content-Disposition': `attachment; filename="udayan-backup-${new Date().toISOString().slice(0, 10)}.json"`}});
}
