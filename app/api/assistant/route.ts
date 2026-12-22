import {json,sameOrigin} from '@/lib/assistant/request';
import {answer,openingReply} from '@/lib/assistant/answer';

// The website's chat window. The answers themselves live in lib/assistant/answer.ts, shared with the mobile app.
export const GET=()=>openingReply();
export async function POST(req:Request){
 if(!sameOrigin(req))return json({error:'Request origin rejected.'},403);
 return answer(req);
}
