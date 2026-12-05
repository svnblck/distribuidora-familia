import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {env} from '../../../lib/database';
import seed from '../../../lib/seed.json';
import stock from '../../../lib/ze-stock-20261010.json';
import {normalizeCategory} from '../../../lib/categories';
import {normalizeProductName} from '../../../lib/product-names';
export const dynamic = 'force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const defaults={base:null,perKm:null,maxKm:null,freeAbove:null,zones:[]};
function db(){if(!env.DB)throw Error('Banco de dados indisponível.');return env.DB}
async function initialize(){
 const d=db();
 const statements=seed.map(p=>d.prepare("INSERT OR IGNORE INTO products (id,name,category,price,notes,review,active,revision) SELECT ?,?,?,?,?,?,?,1 WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded')").bind(p.id,p.name,normalizeCategory(p.category),p.price,p.notes,p.review?1:0,1));
 statements.push(d.prepare("INSERT OR IGNORE INTO settings (key,value) VALUES ('freight',?)").bind(JSON.stringify(defaults)));
 statements.push(d.prepare("INSERT OR IGNORE INTO settings (key,value) VALUES ('seeded','1')"));
 await d.batch(statements);
}
async function importStock(){
 const d=db();if(await d.prepare("SELECT key FROM settings WHERE key='ze-stock-20261010'").first())return;
 const existing=await d.prepare('SELECT id,name FROM products').all<{id:string;name:string}>();
 const missing=stock.filter(p=>!existing.results.some(e=>[p.name,...p.aliases].some(n=>normalizeProductName(n)===normalizeProductName(e.name))));
 const statements=missing.map(p=>d.prepare("INSERT OR IGNORE INTO products (id,name,category,price,pending_price,notes,review,active,revision) SELECT ?,?,?,0,1,?,1,0,1 WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='ze-stock-20261010')").bind(p.id,p.name,p.category,p.notes));
 statements.push(d.prepare("INSERT OR IGNORE INTO settings (key,value) VALUES ('ze-stock-20261010',?)").bind(JSON.stringify({added:missing.length,compared:stock.length})));
 await d.batch(statements);
}
async function handleGET(request:Request){
 try {const d=db();const marker=await d.prepare("SELECT key FROM settings WHERE key='seeded'").first();if(!marker)await initialize();await importStock();
 const data=await d.prepare('SELECT * FROM products ORDER BY name COLLATE NOCASE').all();
 const setting=await d.prepare("SELECT value,revision FROM settings WHERE key='freight'").first<{value:string;revision:number}>();
 return json({products:data.results.map(p=>({...p,category:normalizeCategory(String(p.category)),active:!!p.active,review:!!p.review,pendingPrice:!!p.pending_price,zePrice:p.ze_price})),freight:setting?JSON.parse(setting.value):defaults,freightRevision:setting?.revision||1});
 }catch{return json({error:'Não foi possível carregar os dados. Tente novamente.'},500)}
}
const validMoney=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=100000000;
async function handlePOST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try {
 const body=await request.json() as {action:string;freight:{base:number|null;perKm:number|null;maxKm:number|null;freeAbove:number|null;zones:{name:string;price:number}[]};revision:number;id:string;product:{id?:string;name:string;category:string;price:number;notes:string;active:boolean;review:boolean;revision:number;zePrice?:number|null;pendingPrice?:boolean}};const d=db();
 if(body.action==='freight'){
 const f=body.freight;
 if(!f||!(['base','perKm','freeAbove'] as const).every(k=>f[k]===null||validMoney(f[k]))||!(f.maxKm===null||(Number.isFinite(f.maxKm)&&f.maxKm>0&&f.maxKm<=10000))||!Array.isArray(f.zones)||f.zones.length>200||!f.zones.every((z:{name:string;price:number})=>typeof z.name==='string'&&z.name.trim().length>0&&z.name.length<=100&&validMoney(z.price)))return json({error:'Confira os valores das regras de frete.'},400);
 if(new Set(f.zones.map((z:{name:string})=>z.name.trim().toLocaleLowerCase())).size!==f.zones.length)return json({error:'Há bairros repetidos.'},400);
 const r=await d.prepare("UPDATE settings SET value=?, revision=revision+1 WHERE key='freight' AND revision=?").bind(JSON.stringify(f),body.revision).run();
 if(!r.meta.changes)return json({error:'As regras foram alteradas em outro aparelho. Atualize a página.'},409);return json({ok:true});
 }
 if(body.action==='delete'){
 const r=await d.prepare('DELETE FROM products WHERE id=? AND revision=?').bind(body.id,body.revision).run();if(!r.meta.changes)return json({error:'Produto alterado em outro aparelho. Atualize antes de excluir.'},409);return json({ok:true});
 }
 if(body.action!=='save')return json({error:'Operação inválida.'},400);
 const p=body.product;
 if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>120||typeof p.category!=='string'||!p.category.trim()||p.category.length>80||!validMoney(p.price)||typeof p.notes!=='string'||p.notes.length>1000||!(p.zePrice===null||p.zePrice===undefined||validMoney(p.zePrice))||typeof p.active!=='boolean'||typeof p.review!=='boolean'||!(p.pendingPrice===undefined||typeof p.pendingPrice==='boolean')||(p.pendingPrice===true&&(p.price!==0||p.active)))return json({error:'Confira nome, categoria e preço do produto.'},400);
 if(p.id){const current=await d.prepare('SELECT pending_price FROM products WHERE id=?').bind(p.id).first<{pending_price:number}>();if(current?.pending_price&&!p.pendingPrice&&p.price<=0)return json({error:'Informe um preço maior que zero para liberar o produto.'},400);const r=await d.prepare('UPDATE products SET name=?,category=?,price=?,notes=?,active=?,review=?,ze_price=?,pending_price=?,revision=revision+1 WHERE id=? AND revision=?').bind(p.name.trim(),normalizeCategory(p.category),p.price,p.notes,p.active?1:0,p.review?1:0,p.zePrice??null,p.pendingPrice?1:0,p.id,p.revision).run();if(!r.meta.changes)return json({error:'Produto alterado em outro aparelho. Atualize antes de salvar.'},409)}
 else await d.prepare('INSERT INTO products (id,name,category,price,notes,active,review,ze_price,pending_price) VALUES (?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),p.name.trim(),normalizeCategory(p.category),p.price,p.notes,p.active?1:0,p.review?1:0,p.zePrice??null,p.pendingPrice?1:0).run();
 return json({ok:true});
 }catch{return json({error:'Não foi possível salvar. Seus campos foram mantidos para tentar novamente.'},500)}
}

export const GET=withAuth(handleGET);
export const POST=withAuth(handlePOST);
