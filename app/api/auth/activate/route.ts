import {env} from '../../../../lib/database';
import {json,sameOrigin,rateLimit,createSession,sessionCookie} from '../../../../lib/auth';
import {hashPassword,digest} from '../../../../lib/passwords';
export const runtime='nodejs';
export async function POST(request:Request){try{
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 if(!await rateLimit(request,'activation'))return json({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
 const b=await request.json();if(typeof b.code!=='string'||! /^[a-f0-9]{64}$/.test(b.code.trim()))return json({error:'Código inválido ou expirado.'},400);
 const now=Math.floor(Date.now()/1000),token=digest(b.code.trim());
 const invite=await env.DB.prepare('SELECT i.user_id FROM app_invites i JOIN app_users u ON u.id=i.user_id WHERE i.token_hash=? AND i.used_at IS NULL AND i.expires_at>? AND u.active=1').bind(token,now).first<{user_id:string}>();
 if(!invite)return json({error:'Código inválido, expirado ou já utilizado.'},400);
 const hash=await hashPassword(b.password);
 const results=await env.DB.batch([env.DB.prepare('UPDATE app_users SET password_hash=? WHERE id=? AND EXISTS(SELECT 1 FROM app_invites WHERE token_hash=? AND used_at IS NULL AND expires_at>?)').bind(hash,invite.user_id,token,now),env.DB.prepare('UPDATE app_invites SET used_at=? WHERE token_hash=? AND used_at IS NULL AND expires_at>?').bind(now,token,now)]);
 if(!results[0].meta.changes)return json({error:'Este código já foi utilizado. Entre com sua senha.'},409);
 const response=json({ok:true});response.headers.set('Set-Cookie',sessionCookie(await createSession(invite.user_id)));return response;
 }catch{return json({error:'Não foi possível ativar. Use uma senha de 12 a 128 caracteres e tente novamente.'},400)}}
