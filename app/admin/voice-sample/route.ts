import {can, getAdmin} from '@/lib/server/auth';
import {isSarvamVoice} from '@/lib/narration';
import {voiceSample} from '@/lib/server/sarvam';

// A short sample of one Sarvam voice, so the narrator can be chosen by ear (Admin → SEO → Blog).
export async function GET(request: Request) {
  const admin = await getAdmin();
  if (!admin || !can(admin, 'content')) return new Response('Unauthorized', {status: 401});
  const voice = new URL(request.url).searchParams.get('voice') || '';
  if (!isSarvamVoice(voice)) return new Response('Unknown voice', {status: 404});
  try {
    const bytes = await voiceSample(voice.slice('sarvam_'.length));
    return new Response(new Uint8Array(bytes), {headers: {'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=86400'}});
  } catch (error) {
    return new Response(error instanceof Error ? error.message : 'The sample could not be made.', {status: 502});
  }
}
