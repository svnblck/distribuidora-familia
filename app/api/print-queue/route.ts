import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {env} from '../../../lib/database';
import {decodeSale} from '../../../lib/sale-record';
export const dynamic='force-dynamic';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
async function handleGET(){try{
 const d=env.DB;if(!d)throw Error();
 const where="kind='sale' AND print_pending=1 AND deleted_at IS NULL AND cancelled_at IS NULL";
 const rows=await d.prepare('SELECT * FROM sales WHERE '+where+' ORDER BY created_at ASC,id ASC LIMIT 100').all();
 const count=await d.prepare('SELECT COUNT(*) AS n FROM sales WHERE '+where).first<{n:number}>();
 return json({sales:rows.results.map(decodeSale),total:count?.n??0});
}catch{return json({error:'Não foi possível carregar os comprovantes pendentes.'},500)}}
async function handlePATCH(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try{const body=await request.json() as {ids:string[]};
 if(!Array.isArray(body.ids)||!body.ids.length||body.ids.length>100||!body.ids.every(id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)))return json({error:'Escolha os comprovantes impressos.'},400);
 const d=env.DB;if(!d)throw Error();
 await d.prepare("UPDATE sales SET print_pending=0 WHERE kind='sale' AND id IN ("+body.ids.map(()=>'?').join(',')+')').bind(...body.ids).run();
 return json({ok:true});
 }catch{return json({error:'Não foi possível confirmar a impressão. Os comprovantes continuam pendentes.'},500)}
}

export const GET=withAuth(handleGET);
export const PATCH=withAuth(handlePATCH);
