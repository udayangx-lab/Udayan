import {preflight, withCors} from '@/lib/server/app/http';
import {answer, openingReply} from '@/lib/assistant/answer';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

/** The website's assistant, for the app. It answers from our own data and limits messages per connection. Without ticket prices. */
export const GET = async () => withCors(await openingReply());
export const POST = async (request: Request) => withCors(await answer(request, {prices: false}));
