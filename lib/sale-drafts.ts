import type {CartLine} from './sales';
export type DraftData={discount?:string;lines:CartLine[];mode:string;zone:string;distance:string;payment:string;received:string;notes:string;customerName:string;address:string};
export type SaleDraft={id:string;scope:'sales'|'delivery'|'test';label:string;data:DraftData;createdAt:string;updatedAt:string;revision:number};
export function validDraftData(value:unknown):value is DraftData{
 if(!value||typeof value!=='object')return false;const d=value as DraftData;
 if(!Array.isArray(d.lines)||!d.lines.length||d.lines.length>100||!d.lines.every(l=>l&&typeof l.id==='string'&&l.id.length>0&&l.id.length<=100&&typeof l.quantity==='string'&&/^\d{1,4}$/.test(l.quantity)&&Number(l.quantity)>0&&[1,6,8,12].includes(l.packSize??1)&&Number(l.quantity)*(l.packSize??1)<=9999)||new Set(d.lines.map(l=>l.id+':'+(l.packSize??1))).size!==d.lines.length)return false;
 if(d.lines.some(l=>d.lines.filter(i=>i.id===l.id).reduce((n,i)=>n+Number(i.quantity)*(i.packSize??1),0)>9999))return false;
 if(!['pickup','zone','km'].includes(d.mode)||!['Dinheiro','Pix','Cartão de débito','Cartão de crédito'].includes(d.payment))return false;
 if(d.discount!==undefined&&(typeof d.discount!=='string'||d.discount.length>30))return false;
 return (['zone','distance','received','notes','customerName','address'] as const).every(k=>typeof d[k]==='string'&&d[k].length<=({zone:100,distance:30,received:30,notes:500,customerName:100,address:240}[k]));
}
