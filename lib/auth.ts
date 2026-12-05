import {randomBytes} from 'node:crypto';
import {env,databaseClient} from './database';
import {digest} from './passwords';
export type User={id:string;email:string;name:string;role:'admin'|'staff'};
const cookieName=process.env.NODE_ENV==='production'?'__Host-distribuidora_session':'distribuidora_session';
const absolute=30*86400, idle=7*86400;
export const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export function cookieToken(header:string|null){const value=(header||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);return value&&/^[A-Za-z0-9_-]{43}$/.test(value)?value:null}
export function sessionCookie(token:string,clear=false){return `${cookieName}=${clear?'':token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear?0:absolute}${process.env.NODE_ENV==='production'?'; Secure':''}`}
export function sameOrigin(request:Request){const expected=process.env.APP_ORIGIN||new URL(request.url).origin;return request.headers.get('origin')===expected&&(!request.headers.get('sec-fetch-site')||['same-origin','none'].includes(request.headers.get('sec-fetch-site')!))}
export async function currentUser(cookie:string|null):Promise<User|null>{
 const token=cookieToken(cookie);if(!token)return null;
 const now=Math.floor(Date.now()/1000),hash=digest(token);
 const u=await env.DB.prepare('SELECT u.id,u.email,u.name,u.role,s.last_seen FROM app_sessions s JOIN app_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND s.last_seen>? AND u.active=1').bind(hash,now,now-idle).first<User&{last_seen:number}>();
 if(!u)return null;
 if(u.last_seen<now-300)await env.DB.prepare('UPDATE app_sessions SET last_seen=? WHERE token_hash=?').bind(now,hash).run();
 return {id:u.id,email:u.email,name:u.name,role:u.role};
}
export async function createSession(userId:string){const token=randomBytes(32).toString('base64url'),now=Math.floor(Date.now()/1000);await env.DB.prepare('DELETE FROM app_sessions WHERE expires_at<? OR last_seen<?').bind(now,now-idle).run();await env.DB.prepare('INSERT INTO app_sessions(token_hash,user_id,created_at,last_seen,expires_at) VALUES(?,?,?,?,?)').bind(digest(token),userId,now,now,now+absolute).run();return token}
export function withAuth(handler:(request:Request)=>Promise<Response>){return async(request:Request)=>{try{const user=await currentUser(request.headers.get('cookie'));if(!user)return json({error:'Entre novamente para continuar.',code:'AUTH_REQUIRED'},401);return await handler(request)}catch(e){console.error('Falha interna na operação autenticada.');return json({error:'Não foi possível concluir. Confira a configuração do banco e tente novamente.'},503)}}}
export async function adminUser(request:Request){const u=await currentUser(request.headers.get('cookie'));return u?.role==='admin'?u:null}
export async function rateLimit(request:Request,email:string){
 const ip=process.env.NETLIFY?(request.headers.get('x-nf-client-connection-ip')||'unknown'):process.env.VERCEL?(request.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim():'local';
 const bucket=Math.floor(Date.now()/900000);
 const keys=[{key:digest('email:'+email.toLowerCase())+':'+bucket,max:8},{key:digest('ip:'+ip)+':'+bucket,max:60}];
 const results=await databaseClient().batch(keys.map(k=>({sql:'INSERT INTO app_login_attempts(key,attempts,bucket) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts',args:[k.key,bucket]})),'write');
 await env.DB.prepare('DELETE FROM app_login_attempts WHERE bucket<?').bind(bucket-2).run();return results.every((r,i)=>Number(r.rows[0]?.attempts)<=keys[i].max);
}
