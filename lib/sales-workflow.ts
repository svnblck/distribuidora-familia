import {validDraftData,type DraftData,type SaleDraft} from './sale-drafts';
export const salesDay=(value:Date|string=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value)).filter(p=>['year','month','day'].includes(p.type)).reduce<Record<string,string>>((a,p)=>({...a,[p.type]:p.value}),{});
export function brazilDate(value:Date|string=new Date()){const p=salesDay(value);return `${p.year}-${p.month}-${p.day}`}
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const matchesProduct=(name:string,query:string)=>normalize(query).split(/\s+/).filter(Boolean).every(term=>normalize(name).includes(term));
export type CartCheckpoint={data:DraftData;label:string;identity:{id:string;revision:number;scope?:SaleDraft['scope']}|null;requestId:string|null;pendingPayload:string|null};
const uuid=(value:unknown)=>typeof value==='string'&&/^[a-f0-9-]{36}$/.test(value);
export function parseCheckpoint(raw:string|null,kind:'sale'|'test'):CartCheckpoint|null{
 try{if(!raw||raw.length>100000)return null;const c=JSON.parse(raw) as CartCheckpoint;
 if(!c||!c.data||!Array.isArray(c.data.lines)||!c.data.lines.every(l=>typeof l.quantity==='string'&&l.quantity.length<=20)||!validDraftData({...c.data,lines:c.data.lines.map(l=>({...l,quantity:'1'}))})||typeof c.label!=='string'||c.label.length>80)return null;
 if(c.identity&&(!uuid(c.identity.id)||!Number.isInteger(c.identity.revision)||c.identity.revision<0||c.identity.scope!==undefined&&!['sales','delivery','test'].includes(c.identity.scope)||c.identity.scope!==undefined&&(c.identity.scope==='test')!==(kind==='test')))return null;
 if(c.requestId!==null&&!uuid(c.requestId))return null;
 if(c.pendingPayload!==null){if(typeof c.pendingPayload!=='string'||c.pendingPayload.length>35000||!c.requestId)return null;const payload=JSON.parse(c.pendingPayload);if(!payload||payload.kind!==kind||!Array.isArray(payload.items)||!payload.items.length)return null}
 return c;
 }catch{return null}
}
