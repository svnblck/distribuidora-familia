import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {env} from '../../../lib/database';
import {normalizeCategory} from '../../../lib/categories';
import {normalizeProductName} from '../../../lib/product-names';
export const dynamic='force-dynamic';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const decode=(p:Record<string,unknown>)=>({...p,category:normalizeCategory(String(p.category)),active:!!p.active,review:!!p.review,pendingPrice:!!p.pending_price,zePrice:p.ze_price});
async function handlePOST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try{const body=await request.json() as {id:string;name:string;category:string;price:number};
 if(!body||typeof body.id!=='string'||! /^[a-f0-9-]{36}$/.test(body.id)||typeof body.name!=='string'||!body.name.trim()||body.name.length>120||typeof body.category!=='string'||!body.category.trim()||body.category.length>80||!Number.isSafeInteger(body.price)||body.price<=0||body.price>100000000)return json({error:'Preencha nome, categoria e um preço maior que zero.'},400);
 if(!env.DB)throw Error();const db=env.DB,name=body.name.trim(),category=normalizeCategory(body.category);
 const previous=await db.prepare('SELECT * FROM products WHERE id=?').bind(body.id).first();
 if(previous){if(previous.name===name&&previous.category===category&&previous.price===body.price&&previous.active&&!previous.pending_price)return json({product:decode(previous),reused:true});return json({error:'Este cadastro já foi salvo com outros dados. Confira os produtos antes de tentar novamente.'},409)}
 const existing=await db.prepare('SELECT * FROM products').all();const duplicate=existing.results.find(p=>normalizeProductName(String(p.name))===normalizeProductName(name));
 if(duplicate)return json({error:'Este produto já está cadastrado. Confira o item existente para evitar duplicação.',existing:decode(duplicate)},409);
 // A retry uses the same id and cannot overwrite any existing price.
 const r=await db.prepare("INSERT OR IGNORE INTO products(id,name,category,price,notes,active,review,ze_price,pending_price,revision) SELECT ?,?,?,?,'',1,0,NULL,0,1 WHERE NOT EXISTS(SELECT 1 FROM products WHERE lower(trim(name))=lower(?))").bind(body.id,name,category,body.price,name).run();
 const row=await db.prepare('SELECT * FROM products WHERE id=?').bind(body.id).first();
 if(row&&row.name===name&&row.category===category&&row.price===body.price&&row.active&&!row.pending_price)return json({product:decode(row),reused:!r.meta.changes},r.meta.changes?201:200);
 return json({error:'Um produto com esse nome foi cadastrado em outro atendimento. Atualize os produtos e confira antes de criar outro.'},409);
 }catch{return json({error:'Não foi possível confirmar o cadastro. Os campos foram mantidos; tente novamente.'},500)}
}

export const POST=withAuth(handlePOST);
