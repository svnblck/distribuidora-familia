import {scrypt as nodeScrypt,randomBytes,timingSafeEqual,createHash} from 'node:crypto';
const N=32768,r=8,p=1;
function derive(password:string,salt:Buffer){return new Promise<Buffer>((resolve,reject)=>nodeScrypt(password,salt,64,{N,r,p,maxmem:64*1024*1024},(e,key)=>e?reject(e):resolve(key)))}
export function validPassword(value:unknown):value is string{return typeof value==='string'&&value.length>=12&&value.length<=128&&Buffer.byteLength(value,'utf8')<=512}
export function validEmail(value:unknown):value is string{return typeof value==='string'&&value.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)}
export async function hashPassword(password:string){if(!validPassword(password))throw Error('Use uma senha de 12 a 128 caracteres.');const salt=randomBytes(16),key=await derive(password,salt);return ['scrypt',N,r,p,salt.toString('base64url'),key.toString('base64url')].join('$')}
export async function verifyPassword(password:string,hash:string){try{const [alg,n,rr,pp,salt,key,...extra]=hash.split('$');if(alg!=='scrypt'||Number(n)!==N||Number(rr)!==r||Number(pp)!==p||extra.length||typeof password!=='string'||password.length>128)return false;const expected=Buffer.from(key,'base64url');if(expected.length!==64||Buffer.from(salt,'base64url').length!==16)return false;return timingSafeEqual(expected,await derive(password,Buffer.from(salt,'base64url')))}catch{return false}}
export const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
export function equalSecret(a:string,b:string){return timingSafeEqual(Buffer.from(digest(a)),Buffer.from(digest(b)))}
