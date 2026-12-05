import {env} from '../../../../lib/database';
import {json,sameOrigin,cookieToken,sessionCookie} from '../../../../lib/auth';
import {digest} from '../../../../lib/passwords';
export const runtime='nodejs';
export async function POST(request:Request){if(!sameOrigin(request))return json({error:'Origem inválida.'},403);try{const token=cookieToken(request.headers.get('cookie'));if(token)await env.DB.prepare('DELETE FROM app_sessions WHERE token_hash=?').bind(digest(token)).run();const response=json({ok:true});response.headers.set('Set-Cookie',sessionCookie('',true));return response}catch{return json({error:'Não foi possível encerrar a sessão. Tente novamente.'},503)}}
