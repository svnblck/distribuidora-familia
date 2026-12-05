import {randomUUID} from 'node:crypto';
import {env} from '../../../../lib/database';
import {json,sameOrigin,rateLimit,createSession,sessionCookie} from '../../../../lib/auth';
import {validEmail,hashPassword,equalSecret} from '../../../../lib/passwords';
export const runtime='nodejs';
export async function POST(request:Request){try{
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 if(!await rateLimit(request,'bootstrap'))return json({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
 const b=await request.json(),expected=process.env.BOOTSTRAP_TOKEN;
 if(!expected||expected.length<32||typeof b.token!=='string'||b.token.length>256||!equalSecret(b.token,expected))return json({error:'Código de instalação inválido ou desabilitado.'},403);
 if(!validEmail(b.email)||typeof b.name!=='string'||!b.name.trim()||b.name.length>80)return json({error:'Informe nome e e-mail válidos.'},400);
 const hash=await hashPassword(b.password),id=randomUUID();
 const result=await env.DB.prepare("INSERT INTO app_users(id,email,name,password_hash,role,active,created_at) SELECT ?,?,?,?,'admin',1,? WHERE NOT EXISTS(SELECT 1 FROM app_users)").bind(id,b.email.trim().toLowerCase(),b.name.trim(),hash,new Date().toISOString()).run();
 if(!result.meta.changes)return json({error:'A instalação já foi concluída. Entre com uma conta cadastrada.'},409);
 const response=json({ok:true});response.headers.set('Set-Cookie',sessionCookie(await createSession(id)));return response;
 }catch{return json({error:'Não foi possível criar o administrador. Use uma senha de 12 a 128 caracteres e confira o banco.'},400)}}
