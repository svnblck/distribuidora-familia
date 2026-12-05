import {env} from '../../../../lib/database';
import {json,sameOrigin,rateLimit,createSession,sessionCookie} from '../../../../lib/auth';
import {validEmail,verifyPassword,hashPassword} from '../../../../lib/passwords';
export const runtime='nodejs';
let dummy:Promise<string>|undefined;
export async function POST(request:Request){try{
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 if(Number(request.headers.get('content-length')||0)>4096)return json({error:'Dados inválidos.'},413);
 const b=await request.json();if(!validEmail(b.email)||typeof b.password!=='string'||b.password.length>128)return json({error:'E-mail ou senha incorretos.'},401);
 const email=b.email.trim().toLowerCase();if(!await rateLimit(request,email))return json({error:'Muitas tentativas. Aguarde 15 minutos antes de tentar novamente.'},429);
 const u=await env.DB.prepare('SELECT id,password_hash,active FROM app_users WHERE email=? COLLATE NOCASE').bind(email).first<{id:string;password_hash:string;active:number}>();
 dummy??=hashPassword('Dummy-only-for-timing-validation-2026');const correct=await verifyPassword(b.password,u?.password_hash||await dummy);
 if(!u?.active||!correct)return json({error:'E-mail ou senha incorretos.'},401);
 const token=await createSession(u.id);const response=json({ok:true});response.headers.set('Set-Cookie',sessionCookie(token));return response;
 }catch{return json({error:'Não foi possível entrar. Confira a conexão e a configuração do servidor.'},503)}}
