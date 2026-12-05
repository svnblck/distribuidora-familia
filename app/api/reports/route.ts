import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {env} from '../../../lib/database';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function handleGET(request:Request){try{
 const url=new URL(request.url),start=url.searchParams.get('start')||'',end=url.searchParams.get('end')||'';
 const valid=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
 if(!valid(start)||!valid(end)||start>end)return json({error:'Escolha um período válido.'},400);
 const channel=url.searchParams.get('channel')||'all';if(!['all','counter','delivery'].includes(channel))return json({error:'Tipo de venda inválido.'},400);
 const from=new Date(start+'T00:00:00-03:00').toISOString(),to=new Date(new Date(end+'T00:00:00-03:00').getTime()+86400000).toISOString();
 if(new Date(to).getTime()-new Date(from).getTime()>367*86400000)return json({error:'Escolha um período de até um ano.'},400);
 if(!env.DB)throw Error('Banco indisponível');const d=env.DB;
 const channelWhere=channel==='all'?'':' AND s.channel=?',rangeParams=channel==='all'?[from,to]:[from,to,channel];
 const where="s.kind='sale' AND s.cancelled_at IS NULL AND s.deleted_at IS NULL AND s.created_at>=? AND s.created_at<?"+channelWhere;
 const results=await d.batch([
  d.prepare('SELECT COUNT(*) AS sales,COALESCE(SUM(s.subtotal-s.discount),0) AS revenue,COALESCE(SUM(s.discount),0) AS discount,COALESCE(SUM(s.freight),0) AS freight,COALESCE(SUM(s.total),0) AS total FROM sales s WHERE '+where).bind(...rangeParams),
  d.prepare("SELECT json_extract(j.value,'$.id') AS id,MAX(json_extract(j.value,'$.name')) AS name,SUM(CAST(json_extract(j.value,'$.quantity') AS INTEGER)) AS units,SUM(CAST(COALESCE(json_extract(j.value,'$.netLineTotal'),json_extract(j.value,'$.lineTotal')) AS INTEGER)) AS revenue FROM sales s,json_each(s.items) j WHERE "+where+" GROUP BY json_extract(j.value,'$.id') ORDER BY units DESC,revenue DESC,name ASC").bind(...rangeParams),
  d.prepare("SELECT substr(datetime(s.created_at,'-3 hours'),1,10) AS day,COUNT(*) AS sales,SUM(s.subtotal-s.discount) AS revenue,SUM(s.total) AS total FROM sales s WHERE "+where+" GROUP BY day ORDER BY day").bind(...rangeParams),
  d.prepare('SELECT s.payment AS name,COUNT(*) AS sales,SUM(s.total) AS total FROM sales s WHERE '+where+' GROUP BY s.payment ORDER BY total DESC').bind(...rangeParams),
  d.prepare("SELECT COUNT(*) AS sales,COALESCE(SUM(s.total),0) AS total FROM sales s WHERE s.kind='sale' AND s.cancelled_at IS NOT NULL AND s.deleted_at IS NULL AND s.created_at>=? AND s.created_at<?"+channelWhere).bind(...rangeParams),
  d.prepare("SELECT s.channel AS name,COUNT(*) AS sales,SUM(s.subtotal-s.discount) AS revenue,SUM(s.freight) AS freight,SUM(s.total) AS total,SUM((SELECT COALESCE(SUM(CAST(json_extract(j.value,'$.quantity') AS INTEGER)),0) FROM json_each(s.items) j)) AS units FROM sales s WHERE "+where+" GROUP BY s.channel").bind(...rangeParams),
 ]);
 const summary=results[0].results[0] as {sales:number;revenue:number;discount:number;freight:number;total:number};
 const ranking=results[1].results as {id:string;name:string;units:number;revenue:number}[];
 const products=await d.prepare('SELECT id,name FROM products').all<{id:string;name:string}>();
 const cancelled=results[4].results[0] as {sales:number;total:number};
 return json({start,end,channel,channels:results[5].results,generatedAt:new Date().toISOString(),summary:{...summary,cancelledSales:cancelled.sales,cancelledTotal:cancelled.total,units:ranking.reduce((n,i)=>n+i.units,0),average:summary.sales?Math.round(summary.revenue/summary.sales):0},ranking:ranking.map(p=>({...p,name:products.results.find(x=>x.id===p.id)?.name||p.name})),daily:results[2].results,payments:results[3].results});
 }catch{return json({error:'Não foi possível carregar o relatório. Tente novamente.'},500)}}

export const GET=withAuth(handleGET);
