import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {env} from '../../../lib/database';
import {validDraftData,type DraftData} from '../../../lib/sale-drafts';
export const dynamic='force-dynamic';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const uuid=(value:unknown)=>typeof value==='string'&&/^[a-f0-9-]{36}$/.test(value);
const decode=(r:Record<string,unknown>)=>({id:r.id,scope:r.scope,label:r.label,data:JSON.parse(String(r.data)),createdAt:r.created_at,updatedAt:r.updated_at,revision:r.revision});
async function handleGET(request?:Request){try{const kind=request?new URL(request.url).searchParams.get('kind')||'sale':'sale';if(!['sale','test'].includes(kind))return json({error:'Tipo de venda inválido.'},400);if(!env.DB)throw Error();const condition=kind==='test'?"d.scope='test'":"d.scope<>'test'";const r=await env.DB.prepare('SELECT d.* FROM sale_drafts d WHERE '+condition+' AND d.discarded_at IS NULL AND NOT EXISTS(SELECT 1 FROM sales s WHERE s.id=d.id) ORDER BY d.created_at ASC').all();return json({drafts:r.results.map(decode)})}catch{return json({error:'Não foi possível carregar as vendas em aberto.'},500)}}

async function handlePOST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try{const body=await request.json() as {id:string;scope:string;label:string;revision:number;data:DraftData};
 if(!body||!uuid(body.id)||!['sales','delivery','test'].includes(body.scope)||typeof body.label!=='string'||body.label.length>80||!Number.isInteger(body.revision)||body.revision<0||!validDraftData(body.data)||body.scope==='delivery'&&body.data.mode==='pickup')return json({error:'Confira a identificação, os produtos e as quantidades antes de guardar.'},400);
 if(JSON.stringify(body.data).length>35000)return json({error:'A venda em aberto excede o limite permitido.'},400);
 const db=env.DB;if(!db)throw Error();const now=new Date().toISOString(),data=JSON.stringify(body.data),label=body.label.trim();
 const r=body.revision===0
 ?await db.prepare('INSERT OR IGNORE INTO sale_drafts(id,scope,label,data,created_at,updated_at,revision) SELECT ?,?,?,?,?,?,1 WHERE NOT EXISTS(SELECT 1 FROM sales WHERE id=?)').bind(body.id,body.scope,label,data,now,now,body.id).run()
 :await db.prepare('UPDATE sale_drafts SET label=?,data=?,updated_at=?,revision=revision+1 WHERE id=? AND scope=? AND revision=? AND discarded_at IS NULL AND NOT EXISTS(SELECT 1 FROM sales WHERE id=?)').bind(label,data,now,body.id,body.scope,body.revision,body.id).run();
 if(!r.meta.changes){const previous=await db.prepare('SELECT d.* FROM sale_drafts d WHERE d.id=? AND d.discarded_at IS NULL AND NOT EXISTS(SELECT 1 FROM sales s WHERE s.id=d.id)').bind(body.id).first();
 // An identical retry after a lost response must not create another open sale.
 if(previous&&previous.scope===body.scope&&previous.label===label&&previous.data===data&&Number(previous.revision)===body.revision+1)return json({draft:decode(previous)});
 return json({error:'Esta venda foi alterada, descartada ou finalizada em outro atendimento. Atualize as vendas em aberto antes de continuar.'},409)}
 const row=await db.prepare('SELECT * FROM sale_drafts WHERE id=?').bind(body.id).first();if(!row)throw Error();return json({draft:decode(row)},body.revision===0?201:200);
 }catch{return json({error:'Não foi possível guardar. O carrinho foi mantido; tente novamente.'},500)}
}
async function handleDELETE(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try{const b=await request.json() as {id:string;revision:number};if(!b||!uuid(b.id)||!Number.isInteger(b.revision)||b.revision<1)return json({error:'Escolha uma venda em aberto.'},400);if(!env.DB)throw Error();
 const r=await env.DB.prepare('UPDATE sale_drafts SET discarded_at=?,revision=revision+1 WHERE id=? AND revision=? AND discarded_at IS NULL AND NOT EXISTS(SELECT 1 FROM sales WHERE id=?)').bind(new Date().toISOString(),b.id,b.revision,b.id).run();if(!r.meta.changes)return json({error:'Esta venda já foi alterada ou finalizada. Atualize a lista.'},409);return json({ok:true});
 }catch{return json({error:'Não foi possível descartar a venda em aberto.'},500)}
}

export const GET=withAuth(handleGET);
export const POST=withAuth(handlePOST);
export const DELETE=withAuth(handleDELETE);
