export type Freight={base:number|null;perKm:number|null;maxKm:number|null;freeAbove:number|null;zones:{name:string;price:number}[]};
export function parseMoney(v:string):number|null{
 const cleaned=v.trim().replace(/^R\$\s*/,'');
 if(!cleaned)return null;
 if(!/^\d+(?:[.,]\d{1,2})?$/.test(cleaned))throw Error('Use um valor como 6,50, sem separador de milhares.');
 const [whole,cents='']=cleaned.split(/[.,]/);const n=Number(whole)*100+Number(cents.padEnd(2,'0'));
 if(!Number.isSafeInteger(n)||n>100000000)throw Error('Valor muito alto.');return n;
}
export function calculateFreight(f:Freight,mode:string,zone:string,km:number|null,subtotal:number){
 let amount:number;
 if(mode==='zone'){
  const z=f.zones.find(z=>z.name===zone);if(!z)return {error:'Escolha um bairro cadastrado nas regras de frete.'};amount=z.price;
 }else{
  if(f.base===null||f.perKm===null)return {error:'Configure a taxa inicial e o valor por km para calcular.'};
  if(km===null||!Number.isFinite(km)||km<0)return {error:'Informe a distância do trajeto de entrega.'};
  if(f.maxKm!==null&&km>f.maxKm)return {error:'Distância fora do limite de entrega configurado.'};
  amount=Math.round(f.base+f.perKm*km);
 }
 if(f.freeAbove!==null&&subtotal>=f.freeAbove)amount=0;
 return {amount,total:subtotal+amount};
}
