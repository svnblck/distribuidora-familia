export const zePayments=[
 {id:'cash',label:'Dinheiro',group:'local'}, {id:'debit',label:'Débito',group:'local'}, {id:'credit',label:'Crédito',group:'local'}, {id:'pix',label:'Pix da loja',group:'local'}, {id:'pix_cnpj',label:'Pix CNPJ',group:'local'},
 {id:'app_pix',label:'Pix online · app',group:'app'}, {id:'app_credit',label:'Crédito online · app',group:'app'}, {id:'nubank',label:'Nubank · app',group:'app'}, {id:'app_unknown',label:'Online · forma não especificada',group:'app'}, {id:'unknown',label:'A confirmar',group:'pending'},
] as const;
export type ZePayment={id:string;label:string;kind:typeof zePayments[number]['id'];active:boolean;revision:number};
export const defaultZePayments:ZePayment[]=zePayments.map(p=>({id:p.id,label:p.label,kind:p.id,active:true,revision:1}));
export const zePaymentKind=(id:string,options:ZePayment[]=defaultZePayments)=>options.find(p=>p.id===id)?.kind??(zePayments.some(p=>p.id===id)?id:'unknown');
export const zePaymentGroup=(id:string,options:ZePayment[]=defaultZePayments)=>zePayments.find(p=>p.id===zePaymentKind(id,options))?.group??'pending';
export const zeStatuses=[{id:'pending',label:'Aguardando retorno'},{id:'received',label:'Recebido / OK'},{id:'failed',label:'Deu ruim'},{id:'cancelled',label:'Cancelado'}] as const;
export type ZeRider={id:string;name:string;defaultAccountId?:string|null;phone?:string;vehicle?:string;plate?:string;notes?:string;active:boolean;revision:number};
export type ZeEntry={id:string;scope?:'test'|'live';accountId?:string|null;day:string;origin:'ze'|'external'|'store';reference:string;mode:'delivery'|'pickup';riderId:string|null;status:string;payment:string;amount:number;notes:string;revision:number};
export type ZeClosing={id:string;scope?:'test'|'live';day:string;origin:'ze'|'external'|'store';riderId:string;debit:number|null;credit:number|null;revision:number};
export type ZeCash={day:string;amount:number;revision:number};
export const validZeDate=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export function zeSummary(entries:ZeEntry[],riders:ZeRider[],closings:ZeClosing[]=[],options:ZePayment[]=defaultZePayments){
 const valid=entries.filter(e=>e.status==='received'),pending=entries.filter(e=>e.status==='pending');
 const sum=(rows:ZeEntry[],payment?:string)=>rows.filter(e=>!payment||zePaymentKind(e.payment,options)===payment).reduce((n,e)=>n+e.amount,0);
 const payments=options.map(p=>({...p,group:zePaymentGroup(p.id,options),total:valid.filter(e=>e.payment===p.id).reduce((n,e)=>n+e.amount,0),count:valid.filter(e=>e.payment===p.id).length}));
 return {count:entries.length,received:valid.length,pending:pending.length,pendingAmount:sum(pending),problems:entries.filter(e=>e.status==='failed').length,cancelled:entries.filter(e=>e.status==='cancelled').length,pickups:valid.filter(e=>e.mode==='pickup').length,total:sum(valid),cash:sum(valid,'cash'),app:payments.filter(p=>p.group==='app').reduce((n,p)=>n+p.total,0),payments,
 riders:riders.map(r=>{const all=entries.filter(e=>e.mode==='delivery'&&e.riderId===r.id),ok=all.filter(e=>e.status==='received'),debit=sum(ok,'debit'),credit=sum(ok,'credit');const close=closings.filter(c=>c.riderId===r.id);return {...r,count:all.length,received:ok.length,pending:all.filter(e=>e.status==='pending').length,problems:all.filter(e=>e.status==='failed').length,cancelled:all.filter(e=>e.status==='cancelled').length,total:sum(ok),cash:sum(ok,'cash'),pix:sum(ok,'pix')+sum(ok,'pix_cnpj'),debit,credit,app:sum(ok.filter(e=>zePaymentGroup(e.payment,options)==='app')),closing:close.reduce((n,c)=>n+(c.debit??0)+(c.credit??0),0),difference:close.length&&close.every(c=>c.debit!==null&&c.credit!==null)&&ok.every(e=>close.some(c=>c.day===e.day))?close.reduce((n,c)=>n+c.debit!+c.credit!,0)-debit-credit:null}})
 };
}

export type ZeAccount={id:string;label:string;active:boolean;revision:number;vault:string};

// Defaults apply only to new Ze orders or an explicit rider change; saved orders retain their account.
export function zeRiderAccount(riderId:string|null|undefined,riders:ZeRider[],accounts:ZeAccount[],origin:string){
 if(origin!=='ze')return null;
 const id=riders.find(r=>r.id===riderId)?.defaultAccountId;
 return accounts.some(a=>a.id===id&&a.active)?id!:null;
}

// Use the account recorded on each delivery, never today's rider default.
export function zeRiderAccounts(entries:ZeEntry[],riders:ZeRider[],accounts:ZeAccount[]){
 type Pair={id:string;riderId:string|null;accountId:string|null;rider:string;account:string;count:number;received:number;pending:number;failed:number;cancelled:number;total:number};
 const groups=new Map<string,Pair>();
 for(const e of entries){if(e.mode!=='delivery')continue;
  const riderId=e.riderId??null,accountId=e.accountId??null,id=JSON.stringify([riderId,accountId]);
  let p=groups.get(id);if(!p){p={id,riderId,accountId,rider:riders.find(r=>r.id===riderId)?.name||'Motoboy não informado',account:accounts.find(a=>a.id===accountId)?.label||(accountId?'Login não encontrado':'Login não informado'),count:0,received:0,pending:0,failed:0,cancelled:0,total:0};groups.set(id,p)}
  p.count++;if(e.status==='received'){p.received++;p.total+=e.amount}else if(e.status==='pending')p.pending++;else if(e.status==='failed')p.failed++;else if(e.status==='cancelled')p.cancelled++;
 }
 return [...groups.values()].sort((a,b)=>b.received-a.received||b.total-a.total||a.rider.localeCompare(b.rider,'pt-BR')||a.account.localeCompare(b.account,'pt-BR'));
}
