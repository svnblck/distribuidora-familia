export type CartLine={id:string;quantity:string;packSize?:number};
export const lineKey=(l:{id:string;packSize?:number})=>l.id+':'+(l.packSize||1);
export type SaleItem={id:string;name:string;category:string;quantity:number;price:number;lineTotal:number;netLineTotal?:number;packSize?:number;packCount?:number};
export type TrialSale={id:string;printPending?:boolean;discount?:number;revision?:number;updatedAt?:string|null;label?:string;kind:'sale'|'test';createdAt:string;channel?:'counter'|'delivery';customerName?:string;address?:string;cancelledAt?:string|null;subtotal:number;freight:number;total:number;items:SaleItem[];payment:string;received:number|null;delivery:string;notes:string};
export function calculateCart(lines:CartLine[],products:{id?:string;name:string;category:string;price:number;active:boolean;pendingPrice?:boolean}[]){
 const items:SaleItem[]=[];const errors:string[]=[];
 for(const line of lines){
  const p=products.find(p=>p.id===line.id);
  if(!p){errors.push('Um produto foi excluído do cadastro. Remova-o do carrinho.');continue}
  if(p.pendingPrice)errors.push(p.name+' aguarda definição de preço.');
  if(!p.active)errors.push(p.name+' está indisponível.');
  if(!/^\d+$/.test(line.quantity)||Number(line.quantity)<1||Number(line.quantity)>9999){errors.push('Confira a quantidade de '+p.name+'.');continue}
  const packSize=line.packSize||1;const quantity=Number(line.quantity)*packSize;if(![1,6,8,12].includes(packSize)||quantity>9999){errors.push('Confira o pack e a quantidade de '+p.name+'.');continue}items.push({id:line.id,name:p.name,category:p.category,quantity,price:p.price,lineTotal:quantity*p.price,packSize,packCount:Number(line.quantity)});
 }
 for(const id of new Set(items.map(i=>i.id))){if(items.filter(i=>i.id===id).reduce((n,i)=>n+i.quantity,0)>9999)errors.push('Limite de 9999 unidades por produto.')}
 const subtotal=items.reduce((sum,i)=>sum+i.lineTotal,0);
 if(!Number.isSafeInteger(subtotal)||subtotal>100000000)errors.push('O total excede o limite permitido.');
 return{items,subtotal,errors,quantity:items.reduce((sum,i)=>sum+i.quantity,0)};
}

export function newSaleId(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
