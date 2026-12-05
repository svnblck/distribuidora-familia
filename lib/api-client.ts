// Shared client boundary: an expired Sites session returns HTML, not an API payload.
export const SESSION_REQUIRED_MESSAGE='Entre novamente para validar seu acesso. Entre novamente para continuar; mantenha esta aba aberta para preservar o preenchimento.';
export const SESSION_DENIED_MESSAGE='Esta conta não tem acesso ao sistema. Entre com uma conta autorizada.';
let sessionBlocked=false;
export class ApiSessionError extends Error{
 constructor(public readonly reason:'expired'|'denied'='expired'){super(reason==='denied'?SESSION_DENIED_MESSAGE:SESSION_REQUIRED_MESSAGE);this.name='ApiSessionError'}
}
function requireSession(reason:'expired'|'denied'):never{
 sessionBlocked=true;
 if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('api-session-required',{detail:{reason}}));
 throw new ApiSessionError(reason);
}
export const isSessionMessage=(value:string)=>value===SESSION_REQUIRED_MESSAGE||value===SESSION_DENIED_MESSAGE;
export function apiFetch(input:string,init:RequestInit={}){
 const headers=new Headers(init.headers);headers.set('Accept','application/json');
 return fetch(input,{...init,headers,credentials:'same-origin',redirect:'manual'});
}
export async function readApiJson(response:Response):Promise<unknown>{
 if(response.status===401)requireSession('expired');
 if(response.type==='opaqueredirect')throw Error('A requisição foi redirecionada. Confirme o endereço do site e tente novamente; o preenchimento foi mantido.');
 if(response.redirected){try{const path=new URL(response.url).pathname;if(/\/(login|auth)(\/|$)/.test(path))requireSession('expired')}catch(e){if(e instanceof ApiSessionError)throw e}}
 const body=await response.text();
 const html=/^\s*(?:<!doctype\s+html|<html\b)/i.test(body);
 if(response.status===403&&html)requireSession('denied');
 if(html&&/<title>\s*(?:sign in required|authentication required)/i.test(body))requireSession('expired');
 let value:unknown;
 try{if(html||!body.trim())throw Error();value=JSON.parse(body);if(!value||typeof value!=='object'||Array.isArray(value))throw Error()}
 catch{throw Error(response.status>=500?'O serviço está temporariamente indisponível. Seus dados em edição foram mantidos; tente novamente em instantes.':'Não foi possível confirmar a resposta do servidor. Seus dados em edição foram mantidos; tente novamente.')}
 if(response.ok&&sessionBlocked){sessionBlocked=false;if(typeof window!=='undefined')window.dispatchEvent(new Event('api-session-restored'))}
 return value;
}
