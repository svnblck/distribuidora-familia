export type Credentials={username:string;password:string};
type Envelope={v:1;salt:string;iv:string;cipher:string};
const encode=(b:Uint8Array)=>btoa(String.fromCharCode(...b));
const decode=(v:string)=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
const iterations=310000;
export function secureCrypto(){if(!globalThis.crypto?.subtle)throw Error('O cofre precisa de HTTPS. Abra o link publicado do site para guardar ou consultar senhas.')}

async function derive(secret:string,salt:Uint8Array){secureCrypto();const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt as BufferSource,iterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export async function sealCredentials(id:string,credentials:Credentials,secret:string){
 if(secret.length<12)throw Error('Crie uma chave do cofre com pelo menos 12 caracteres.');if(!credentials.username.trim()||!credentials.password)throw Error('Informe o usuário e a senha da conta.');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await derive(secret,salt);
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode('ze-account:'+id)},key,new TextEncoder().encode(JSON.stringify(credentials)));
 return JSON.stringify({v:1,salt:encode(salt),iv:encode(iv),cipher:encode(new Uint8Array(cipher))} satisfies Envelope);
}
export async function openCredentials(id:string,vault:string,secret:string):Promise<Credentials>{secureCrypto();try{
 const e=JSON.parse(vault) as Envelope;if(e.v!==1)throw Error();const key=await derive(secret,decode(e.salt));const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(e.iv) as BufferSource,additionalData:new TextEncoder().encode('ze-account:'+id)},key,decode(e.cipher) as BufferSource);const value=JSON.parse(new TextDecoder().decode(plain));if(typeof value.username!=='string'||typeof value.password!=='string')throw Error();return value;
 }catch{throw Error('A chave do cofre não abriu esta conta. Confira a chave usada no cadastro.')}}

// A replacement always requires both credentials; it never guesses or decrypts with a new key.
export async function resealAccount(id:string,vault:string,credentials:Credentials,secret:string,options:{existing:boolean;replace:boolean;legacyKey?:string}){
 const username=credentials.username.trim();
 if(options.replace&&(!username||!credentials.password))throw Error('Para recadastrar o acesso, informe o usuário e a senha do Zé desta conta.');
 const old=options.existing&&!options.replace?await openCredentials(id,vault,options.legacyKey||secret):null;
 return sealCredentials(id,{username:username||old?.username||'',password:credentials.password||old?.password||''},secret);
}
