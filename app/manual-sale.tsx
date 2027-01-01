'use client';
import {useRef,useState} from 'react';
import {Plus,Save,X} from 'lucide-react';
import {apiFetch,readApiJson} from '../lib/api-client';
import {newSaleId,type TrialSale} from '../lib/sales';
import {parseMoney} from '../lib/freight';

const money=(n:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
const payments=['Dinheiro','Pix','Cartão de débito','Cartão de crédito'];
export default function ManualSale({active,blocked,onRecorded}:{active:boolean;blocked:boolean;onRecorded:()=>void}){
 const [open,setOpen]=useState(false),[value,setValue]=useState(''),[description,setDescription]=useState(''),[payment,setPayment]=useState('Dinheiro'),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const pending=useRef<{id:string;payload:string}|null>(null);
 let cents:number|null=null;try{cents=parseMoney(value)}catch{}
 async function save(){
  if(saving||blocked||!active||cents===null||cents<=0)return;
  setSaving(true);setError('');
  try{
   const payload={kind:'sale' as const,manualAmount:cents,label:description.trim()||'Venda avulsa',items:[],payment,received:null,delivery:{mode:'pickup',zone:'',km:null,revision:0},notes:description.trim()};
   pending.current??={id:newSaleId(),payload:JSON.stringify(payload)};
   const r=await apiFetch('/api/sales',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:pending.current.id,...JSON.parse(pending.current.payload)})});
   const d=await readApiJson(r) as {sale?:TrialSale;error?:string};
   if(!r.ok){if(r.status<500)pending.current=null;throw Error(d.error||'Não foi possível registrar a venda.');}
   if(!d.sale)throw Error('Não foi possível confirmar o registro.');
   setNotice('Venda avulsa registrada: '+money(d.sale.total));setValue('');setDescription('');setPayment('Dinheiro');pending.current=null;setOpen(false);onRecorded();
  }catch(e){setError((e as Error).message+' Confira o histórico antes de tentar novamente.');}
  finally{setSaving(false)}
 }
 return <section className="panel manual-sale-panel">
  <div className="panel-title"><div><span className="eyebrow">REGISTRO RÁPIDO</span><h2>Venda somente por valor</h2></div><button className="primary" disabled={!active||blocked} onClick={()=>{setOpen(true);setError('')}}><Plus size={17}/>Registrar valor</button></div>
  <p>Para quando estiver na correria: registre o total sem procurar ou selecionar produtos. O estoque não é alterado.</p>
  {notice&&<div className="sale-action-notice" role="status">{notice}<button className="text-btn" onClick={()=>setNotice('')}>Fechar</button></div>}
  {open&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!saving)setOpen(false)}}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="manual-sale-title">
   <div className="modal-head"><div><span className="eyebrow">VENDA AVULSA</span><h2 id="manual-sale-title">Registrar somente o valor</h2></div><button className="icon-btn" disabled={saving} onClick={()=>setOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
   <form onSubmit={e=>{e.preventDefault();save()}}>
    <label>Valor total da venda (R$)<input autoFocus inputMode="decimal" placeholder="Ex.: 42,50" value={value} disabled={saving} onChange={e=>setValue(e.target.value)}/></label>
    <label>Descrição / identificação <span className="optional">opcional</span><input maxLength={80} placeholder="Ex.: venda rápida no balcão" value={description} disabled={saving} onChange={e=>setDescription(e.target.value)}/></label>
    <label>Forma de pagamento<select value={payment} disabled={saving} onChange={e=>setPayment(e.target.value)}>{payments.map(p=><option key={p}>{p}</option>)}</select></label>
    <div className="sale-totals"><div className="sale-grand-total"><span>Valor a registrar</span><strong>{cents!==null&&cents>0?money(cents):'R$ 0,00'}</strong></div></div>
    <p className="edit-sale-intro">A venda ficará no histórico e nos relatórios como “Venda avulsa”. Nenhum produto ou estoque será movimentado.</p>
    {error&&<div className="inline-error" role="alert">{error}</div>}
    <div className="modal-actions"><button type="button" className="secondary" disabled={saving} onClick={()=>setOpen(false)}>Cancelar</button><button className="primary" disabled={saving||blocked||cents===null||cents<=0}><Save size={17}/>{saving?'Registrando…':'Salvar venda'}</button></div>
   </form>
  </div></div>}
 </section>
}
