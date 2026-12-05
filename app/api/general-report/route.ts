import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {GET as salesReport} from '../reports/route';
import {GET as deliveryReport} from '../ze-lab/route';
import type {GeneralReport} from '../../../lib/general-report';
import type {ZeEntry,ZeRider,ZeAccount,ZeClosing,ZePayment} from '../../../lib/ze-lab';
export const dynamic='force-dynamic';
async function handleGET(request:Request){try{
 const url=new URL(request.url),start=url.searchParams.get('start')||'',end=url.searchParams.get('end')||'';
 const salesUrl=new URL('/api/reports',url.origin);salesUrl.search=new URLSearchParams({start,end,channel:'all'}).toString();
 const zeUrl=new URL('/api/ze-lab',url.origin);zeUrl.search=new URLSearchParams({start,end,scope:'live'}).toString();
 const [sales,ze]=await Promise.all([salesReport(new Request(salesUrl,{headers:request.headers})),deliveryReport(new Request(zeUrl,{headers:request.headers}))]);
 if(!sales.ok)return sales;if(!ze.ok)return ze;
 const ledger=await ze.json() as {payments:ZePayment[];entries:ZeEntry[];riders:ZeRider[];accounts:ZeAccount[];closings:ZeClosing[]};
 const result:GeneralReport={sales:await sales.json(),ze:{payments:ledger.payments,entries:ledger.entries.filter(e=>e.origin==='ze'),closings:ledger.closings.filter(c=>c.origin==='ze'),riders:ledger.riders.map(r=>({id:r.id,name:r.name,active:r.active,revision:r.revision})),accounts:ledger.accounts.map(a=>({id:a.id,label:a.label,active:a.active,revision:a.revision,vault:''}))}};
 return Response.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Não foi possível carregar o relatório geral. Tente novamente.'},{status:500,headers:{'Cache-Control':'no-store'}})}}

export const GET=withAuth(handleGET);
