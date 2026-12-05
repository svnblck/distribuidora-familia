import type {SaleItem} from './sales';
// Allocate whole cents proportionally; keep unit prices and physical quantities intact.
export function discountedItems(items:SaleItem[],discount:number):SaleItem[]{
 const subtotal=items.reduce((n,i)=>n+i.lineTotal,0);
 if(!Number.isSafeInteger(discount)||discount<0||discount>subtotal)throw Error('O desconto deve estar entre zero e o valor dos produtos.');
 if(!subtotal)return items.map(i=>({...i,netLineTotal:i.lineTotal}));
 const denominator=BigInt(subtotal),shares=items.map((i,index)=>{const numerator=BigInt(i.lineTotal)*BigInt(discount);return {index,cents:Number(numerator/denominator),remainder:numerator%denominator}});
 let remaining=discount-shares.reduce((n,s)=>n+s.cents,0);
 for(const s of [...shares].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1)){if(remaining<=0)break;s.cents++;remaining--}
 return items.map((i,index)=>({...i,netLineTotal:i.lineTotal-shares[index].cents}));
}
