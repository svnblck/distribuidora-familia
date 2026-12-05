import type {Report} from './reports';
import {reportDocument,type ReportSection} from './report-document';
import {zeSummary,zeRiderAccounts,type ZeEntry,type ZeRider,type ZeAccount,type ZeClosing,type ZePayment} from './ze-lab';
export type ReportDocument=ReturnType<typeof reportDocument>;
export type GeneralReport={sales:Report;ze:{payments?:ZePayment[];entries:ZeEntry[];riders:ZeRider[];accounts:ZeAccount[];closings:ZeClosing[]}};
export type GeneralMode='general'|'ze';
const money=(n:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
export function generalReportDocument(data:GeneralReport,mode:GeneralMode='general'):ReportDocument{
 const ze=data.ze,entries=ze.entries.filter(e=>e.scope==='live'&&e.origin==='ze'),s=zeSummary(entries,ze.riders,ze.closings.filter(c=>c.scope==='live'&&c.origin==='ze'),ze.payments);
 const sections:ReportSection[]=[{title:'1 · ENTREGAS ZÉ DELIVERY',rows:[{label:'Pedidos registrados',value:String(s.count)},{label:'Recebidos / OK',value:String(s.received)},...(s.pending?[{label:'Pendentes',value:s.pending+' · '+money(s.pendingAmount)}]:[]),...(s.problems||s.cancelled?[{label:'Deu ruim / cancelado',value:s.problems+' / '+s.cancelled}]:[]),{label:'Recebido pela loja',value:money(s.total-s.app)},{label:'Pago no aplicativo',value:money(s.app)},{label:'TOTAL ZÉ / OK',value:money(s.total),emphasis:true}]},
 {title:'ZÉ · PAGAMENTOS',rows:s.payments.filter(p=>p.count).map(p=>({label:p.label,value:money(p.total)}))},
 {title:'ZÉ · MOTOBOY / LOGIN',rows:zeRiderAccounts(entries,ze.riders,ze.accounts).map(r=>({label:r.rider+' · '+r.account+' ('+r.received+' OK)',value:money(r.total)}))}];
 const sales=reportDocument(data.sales);
 if(mode==='general'){sections.push({...sales.sections[0],title:'2 · VENDAS DA LOJA'},...sales.sections.slice(1).map(section=>({...section,title:'LOJA · '+section.title})));}
 return {...sales,title:mode==='general'?'RESUMO GERAL':'RESUMO ZÉ DELIVERY',channel:mode==='general'?'':'Zé Delivery',sections:sections.filter(s=>s.rows.length),note:'',footer:'Somente registros reais válidos. Totais separados.'};
}
