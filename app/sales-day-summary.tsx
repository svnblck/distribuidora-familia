'use client';
import {apiFetch,readApiJson} from '../lib/api-client';
import {useEffect,useState} from 'react';
import type {Report} from '../lib/reports';
import {brazilDate} from '../lib/sales-workflow';
const money=(n:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
export default function SalesDaySummary({active,deliveryOnly,version,pending,onReports}:{active:boolean;deliveryOnly:boolean;version:number;pending:number;onReports?:()=>void}){
 const [data,setData]=useState<Report|null>(null),[error,setError]=useState('');
 useEffect(()=>{if(!active)return;let live=true;async function load(){try{const date=brazilDate();const r=await apiFetch('/api/reports?'+new URLSearchParams({start:date,end:date,channel:deliveryOnly?'delivery':'all'}),{cache:'no-store'});const d=await readApiJson(r) as Report;if(!r.ok)throw Error();if(live){setData(d);setError('')}}catch{if(live){setData(null);setError('Resumo indisponível. Atualize os dados para conferir.')}}}load();const timer=setInterval(()=>{if(!document.hidden)load()},30000);return()=>{live=false;clearInterval(timer)}},[active,deliveryOnly,version]);
 return <section className="sales-day-overview" aria-label="Resumo do dia"><div className="sales-day-heading"><b>{deliveryOnly?'Entregas de hoje':'Movimento de hoje'}</b>{onReports&&<button className="text-btn" onClick={onReports}>Conferir relatório</button>}</div><div className="sales-day-stats"><div><span>Vendas concluídas hoje</span><strong>{data?.summary.sales??'—'}</strong></div><div><span>Total de hoje com frete</span><strong>{data?money(data.summary.total):'—'}</strong></div><div><span>Unidades de hoje</span><strong>{data?.summary.units??'—'}</strong></div><div className={pending?'has-pending':''}><span>Aguardando finalizar</span><strong>{pending}</strong><small>Inclui pedidos de outros dias</small></div></div>{error&&<p role="status">{error}</p>}</section>
}
