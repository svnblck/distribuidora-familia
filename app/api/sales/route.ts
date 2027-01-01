import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {discountedItems} from '../../../lib/sale-discount';
import {decodeSale as decode} from '../../../lib/sale-record';
import {env} from '../../../lib/database';
import {calculateFreight,Freight} from '../../../lib/freight';
import type {SaleItem} from '../../../lib/sales';
export const dynamic='force-dynamic';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
function db(){if(!env.DB)throw Error('Banco indisponível');return env.DB}

const searchText=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const searchColumn=(column:string)=>Array.from('áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ').reduce((sql,char)=>`replace(${sql},'${char}','${searchText(char)}')`,`lower(${column})`);
async function handleGET(request?:Request){try{
 const p=request?new URL(request.url).searchParams:new URLSearchParams(),channel=p.get('channel')||'all',kind=p.get('kind')||'sale',id=p.get('id'),date=p.get('date')||'',status=p.get('status')||'all',query=(p.get('q')||'').trim(),cursor=p.get('cursor');
 if(!['all','counter','delivery'].includes(channel)||!['sale','test'].includes(kind)||!['all','active','cancelled'].includes(status)||query.length>100)return json({error:'Confira os filtros do histórico.'},400);
 let where='deleted_at IS NULL AND kind=?';const args:(string|number)[]=[kind];if(channel!=='all'){where+=' AND channel=?';args.push(channel)}
 if(id){if(!/^[a-f0-9-]{36}$/.test(id))return json({error:'Venda inválida.'},400);const row=await db().prepare('SELECT * FROM sales WHERE '+where+' AND id=?').bind(...args,id).first();return row?json({sale:decode(row)}):json({error:'Venda não encontrada nesta área.'},404)}
 if(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(Date.parse(date))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)return json({error:'Escolha uma data válida.'},400);const from=new Date(date+'T00:00:00-03:00').toISOString(),to=new Date(Date.parse(from)+86400000).toISOString();where+=' AND created_at>=? AND created_at<?';args.push(from,to)}
 const start=p.get('start')||'',end=p.get('end')||'';
 if(start||end){const valid=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  if(date||!valid(start)||!valid(end)||start>end||Date.parse(end)-Date.parse(start)>366*86400000)return json({error:'Escolha um período válido de até um ano.'},400);
  where+=' AND created_at>=? AND created_at<?';args.push(new Date(start+'T00:00:00-03:00').toISOString(),new Date(Date.parse(end+'T00:00:00-03:00')+86400000).toISOString());
 }
 if(status!=='all')where+=' AND cancelled_at IS '+(status==='active'?'NULL':'NOT NULL');
 // instr treats %, _ and quotes as ordinary search text, never SQL patterns.
 if(query){const columns=['id','label','customer_name','delivery','payment'];where+=' AND ('+columns.map(column=>'instr('+searchColumn(column)+',?)>0').join(' OR ')+" OR EXISTS(SELECT 1 FROM json_each(sales.items) j WHERE instr("+searchColumn("json_extract(j.value,'$.name')")+",?)>0))";args.push(...Array(6).fill(searchText(query)))}

 if(cursor){const parts=cursor.split('|');if(parts.length!==2||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(parts[0])||isNaN(Date.parse(parts[0]))||! /^[a-f0-9-]{36}$/.test(parts[1]))return json({error:'Página inválida.'},400);where+=' AND (created_at<? OR (created_at=? AND id<?))';args.push(parts[0],parts[0],parts[1])}
 const r=await db().prepare('SELECT * FROM sales WHERE '+where+' ORDER BY created_at DESC,id DESC LIMIT 31').bind(...args).all();const page=r.results.slice(0,30),last=page.at(-1);return json({sales:page.map(decode),nextCursor:r.results.length>30&&last?last.created_at+'|'+last.id:null});
 }catch{return json({error:'Não foi possível carregar as vendas.'},500)}}

async function handlePOST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try{
  const body=await request.json() as {id:string;kind?:'sale'|'test';draftRevision?:number;discount?:number;manualAmount?:number;label?:string;customerName?:string;address?:string;items:{id:string;quantity:number;price:number;packSize?:number}[];payment:string;received:number|null;delivery:{mode:string;zone:string;km:number|null;revision:number};notes:string};
  const kind=body?.kind??'test';
  if(!['sale','test'].includes(kind))return json({error:'Tipo de registro inválido.'},400);
  const manualSale=Array.isArray(body?.items)&&body.items.length===0;
  if(!body||typeof body.id!=='string'||! /^[a-f0-9-]{36}$/.test(body.id)||!Array.isArray(body.items)||body.items.length>100||(!manualSale&&(!body.items.length||!body.items.every(i=>typeof i.id==='string'&&i.id.length<=100&&Number.isInteger(i.quantity)&&i.quantity>=1&&i.quantity<=9999&&Number.isSafeInteger(i.price)&&i.price>=0&&[1,6,8,12].includes(i.packSize??1)&&i.quantity%(i.packSize??1)===0)||new Set(body.items.map(i=>i.id+':'+(i.packSize??1))).size!==body.items.length))||(manualSale&&(!Number.isSafeInteger(body.manualAmount)||Number(body.manualAmount)<=0||Number(body.manualAmount)>100000000)))return json({error:'Informe um valor válido para a venda ou confira os produtos.'},400);
  if(Array.from(new Set(body.items.map(i=>i.id))).some(id=>body.items.filter(i=>i.id===id).reduce((n,i)=>n+i.quantity,0)>9999))return json({error:'Limite de 9999 unidades por produto.'},400);
  if(!['Dinheiro','Pix','Cartão de débito','Cartão de crédito'].includes(body.payment)||!(body.received===null||(Number.isSafeInteger(body.received)&&body.received>=0&&body.received<=100000000))||typeof body.notes!=='string'||body.notes.length>500||!body.delivery||!['pickup','zone','km'].includes(body.delivery.mode))return json({error:'Confira os dados da venda.'},400);
  if(body.label!==undefined&&(typeof body.label!=='string'||body.label.length>80))return json({error:'Identificação de venda inválida.'},400);
  if(!(body.customerName===undefined||typeof body.customerName==='string'&&body.customerName.length<=100)||!(body.address===undefined||typeof body.address==='string'&&body.address.length<=240))return json({error:'Confira o nome e o endereço da entrega.'},400);
  if(manualSale&&body.delivery.mode!=='pickup')return json({error:'A venda por valor é registrada como venda de balcão, sem frete.'},400);
  const channel=manualSale?'counter':body.delivery.mode==='pickup'?'counter':'delivery',customerName=channel==='delivery'?body.customerName?.trim()||'':'',address=channel==='delivery'?body.address?.trim()||'':'';
  const d=db();const existing=await d.prepare('SELECT * FROM sales WHERE id=?').bind(body.id).first();if(existing){if(existing.kind!==kind)return json({error:'Este registro pertence a outro tipo de venda.'},409);if(existing.deleted_at||existing.cancelled_at)return json({error:'Esta venda foi cancelada ou excluída. Inicie uma nova venda.'},409);return json({sale:decode(existing),reused:true})}
  const openDraft=await d.prepare('SELECT revision,discarded_at,scope FROM sale_drafts WHERE id=?').bind(body.id).first<{revision:number;discarded_at:string|null;scope:string}>();
  if(openDraft&&(openDraft.discarded_at||body.draftRevision!==openDraft.revision||(openDraft.scope==='test')!==(kind==='test'))||!openDraft&&body.draftRevision!==undefined)return json({error:'A venda em aberto foi alterada ou descartada. Atualize a lista e retome a versão salva antes de registrar.'},409);
  const rows=manualSale?{results:[] as {id:string;name:string;category:string;price:number;active:number;revision:number;pending_price:number}[]}:await d.prepare('SELECT id,name,category,price,active,revision,pending_price FROM products WHERE id IN ('+body.items.map(()=>'?').join(',')+')').bind(...body.items.map(i=>i.id)).all<{id:string;name:string;category:string;price:number;active:number;revision:number;pending_price:number}>();
  const items:SaleItem[]=[];
  for(const i of body.items){const p=rows.results.find(p=>p.id===i.id);if(!p||!p.active||p.pending_price)return json({error:'Um produto foi excluído ou ficou indisponível. Atualize o cadastro e confira o carrinho.'},409);if(p.price!==i.price)return json({error:'Um preço mudou durante a venda. Atualize os dados e confira o novo total antes de registrar.'},409);items.push({id:p.id,name:p.name,category:p.category,quantity:i.quantity,price:p.price,lineTotal:i.quantity*p.price,packSize:i.packSize??1,packCount:i.quantity/(i.packSize??1)})}
  const subtotal=manualSale?Number(body.manualAmount):items.reduce((sum,i)=>sum+i.lineTotal,0);if(!Number.isSafeInteger(subtotal)||subtotal>100000000)return json({error:'O total excede o limite permitido.'},400);
  const discount=manualSale?0:body.discount??0;if(!Number.isSafeInteger(discount)||discount<0||discount>subtotal)return json({error:'O desconto deve ser entre zero e o valor dos produtos, sem incluir o frete.'},400);const finalItems=discountedItems(items,discount);
  let freight=0,delivery=manualSale?'Venda avulsa · sem produtos':'Retirada / balcão';
  if(!manualSale&&body.delivery.mode!=='pickup'){
   if(typeof body.delivery.zone!=='string'||!(body.delivery.km===null||Number.isFinite(body.delivery.km)))return json({error:'Confira os dados da entrega.'},400);
   const row=await d.prepare("SELECT value,revision FROM settings WHERE key='freight'").first<{value:string;revision:number}>();if(!row||row.revision!==body.delivery.revision)return json({error:'As regras de frete mudaram. Atualize antes de registrar.'},409);
   const f=JSON.parse(row.value) as Freight;const result=calculateFreight(f,body.delivery.mode,body.delivery.zone,body.delivery.km,subtotal);if(result.error||result.amount===undefined)return json({error:result.error||'Confira o frete.'},400);freight=result.amount;delivery=body.delivery.mode==='zone'?'Entrega: '+body.delivery.zone:'Entrega: '+body.delivery.km+' km';
  }
  const total=subtotal-discount+freight;if(total>100000000)return json({error:'O total excede o limite permitido.'},400);
  const received=body.payment==='Dinheiro'?body.received:null;if(received!==null&&received<total)return json({error:'O valor recebido é menor que o total.'},400);
  const label=body.label?.trim()||(manualSale?'Venda avulsa':''),id=body.id,createdAt=new Date().toISOString();
  const checkProducts=manualSale?'1=1':'(SELECT COUNT(*) FROM products WHERE '+body.items.map(()=>'(id=? AND price=? AND active=1 AND pending_price=0 AND revision=?)').join(' OR ')+')=?';
  const checkFreight=manualSale||body.delivery.mode==='pickup'?'':" AND (SELECT revision FROM settings WHERE key='freight')=?";
  const checkDraft=openDraft?' AND EXISTS(SELECT 1 FROM sale_drafts WHERE id=? AND revision=? AND discarded_at IS NULL)':' AND NOT EXISTS(SELECT 1 FROM sale_drafts WHERE id=?)';
  const productArgs=manualSale?[]:[...body.items.flatMap(i=>[i.id,i.price,rows.results.find(p=>p.id===i.id)!.revision]),new Set(body.items.map(i=>i.id)).size];
  const args=[id,kind,label,createdAt,channel,customerName,address,subtotal,freight,total,JSON.stringify(finalItems),body.payment,received,delivery,body.notes,kind==='sale'&&!manualSale?1:0,discount,...productArgs,...(manualSale||body.delivery.mode==='pickup'?[]:[body.delivery.revision]),...(openDraft?[id,body.draftRevision!]:[id])];
  const r=await d.prepare('INSERT OR IGNORE INTO sales (id,kind,label,created_at,channel,customer_name,address,subtotal,freight,total,items,payment,received,delivery,notes,print_pending,discount) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE '+checkProducts+checkFreight+checkDraft).bind(...args).run();
  if(!r.meta.changes){const previous=await d.prepare('SELECT * FROM sales WHERE id=?').bind(id).first();if(previous){if(previous.kind!==kind)return json({error:'Este registro pertence a outro tipo de venda.'},409);if(previous.deleted_at||previous.cancelled_at)return json({error:'Esta venda foi cancelada ou excluída. Inicie uma nova venda.'},409);return json({sale:decode(previous),reused:true})}return json({error:'Dados alterados durante o registro. Atualize e confira antes de tentar novamente.'},409)}
  return json({sale:{id,kind,printPending:kind==='sale'&&!manualSale,revision:1,updatedAt:null,label,createdAt,channel,customerName,address,subtotal,discount,freight,total,items:finalItems,payment:body.payment,received,delivery,notes:body.notes}},201);
 }catch{return json({error:'Não foi possível registrar a venda. O carrinho foi mantido; tente novamente.'},500)}
}

async function handlePATCH(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try{const body=await request.json() as {id:string;action:string;kind?:string;revision?:number;payment?:string;received?:number|null;amount?:number;addedItems?:{id:string;quantity:number}[];notes?:string};
 if(!body||typeof body.id!=='string'||! /^[a-f0-9-]{36}$/.test(body.id)||!['cancel','delete','edit'].includes(body.action)||body.kind!==undefined&&!['sale','test'].includes(body.kind))return json({error:'Escolha uma venda e uma ação válida.'},400);
 const d=db(),now=new Date().toISOString();
 if(body.kind!==undefined){const row=await d.prepare('SELECT kind FROM sales WHERE id=?').bind(body.id).first();if(!row||row.kind!==body.kind)return json({error:'Venda não encontrada nesta área.'},404)}
 if(body.action==='edit'){
  const added=body.addedItems??[];
  if(!['sale','test'].includes(body.kind||'')||!Number.isSafeInteger(body.revision)||Number(body.revision)<1||!['Dinheiro','Pix','Cartão de débito','Cartão de crédito'].includes(body.payment||'')||!(body.received===null||Number.isSafeInteger(body.received)&&Number(body.received)>=0&&Number(body.received)<=100000000)||typeof body.notes!=='string'||body.notes.length>500||(body.amount!==undefined&&(!Number.isSafeInteger(body.amount)||body.amount<=0||body.amount>100000000))||!Array.isArray(added)||added.length>100||!added.every(i=>i&&typeof i.id==='string'&&/^[a-f0-9-]{36}$/.test(i.id)&&Number.isInteger(i.quantity)&&i.quantity>=1&&i.quantity<=9999)||new Set(added.map(i=>i.id)).size!==added.length)return json({error:'Confira o valor, pagamento, observação e produtos adicionados.'},400);
  const current=await d.prepare('SELECT * FROM sales WHERE id=? AND kind=? AND deleted_at IS NULL').bind(body.id,body.kind!).first();if(!current)return json({error:'Venda não encontrada nesta área.'},404);if(current.cancelled_at)return json({error:'Vendas canceladas não podem ser editadas.'},409);
  const currentItems=JSON.parse(String(current.items||'[]')) as SaleItem[];
  const manualRecord=String(current.delivery||'').startsWith('Venda avulsa');
  if((body.amount!==undefined||added.length)&&!manualRecord)return json({error:'A inclusão de produtos está disponível para vendas avulsas.'},400);
  if(manualRecord&&Number(current.revision)===body.revision!+1){
   const itemsTotal=currentItems.reduce((sum,item)=>sum+item.lineTotal,0),expectedBase=body.amount??Number(current.subtotal)-itemsTotal,expectedSubtotal=expectedBase+itemsTotal,expectedTotal=expectedSubtotal-Number(current.discount||0)+Number(current.freight||0);
   const alreadyAdded=!added.length||currentItems.length>=added.length&&currentItems.slice(-added.length).every((item,index)=>item.id===added[index].id&&item.quantity===added[index].quantity);
   const expectedReceived=body.payment==='Dinheiro'?body.received!:null;
   if(alreadyAdded&&Number(current.subtotal)===expectedSubtotal&&Number(current.total)===expectedTotal&&current.payment===body.payment&&current.received===expectedReceived&&current.notes===body.notes)return json({sale:decode(current),reused:true});
  }
  if(body.amount!==undefined&&!manualRecord)return json({error:'O valor só pode ser alterado em vendas avulsas.'},400);
  let appended:SaleItem[]=[];
  if(added.length){
   const rows=await d.prepare('SELECT id,name,category,price,active,pending_price FROM products WHERE id IN ('+added.map(()=>'?').join(',')+')').bind(...added.map(i=>i.id)).all<{id:string;name:string;category:string;price:number;active:number;pending_price:number}>();
   if(rows.results.length!==added.length)return json({error:'Um dos produtos não foi encontrado. Atualize o cadastro e tente novamente.'},409);
   for(const line of added){const p=rows.results.find(p=>p.id===line.id);if(!p||!p.active||p.pending_price||!Number.isSafeInteger(p.price)||p.price<=0)return json({error:'Um produto está indisponível ou sem preço. Atualize o cadastro antes de adicionar.'},409);if(currentItems.filter(i=>i.id===p.id).reduce((sum,i)=>sum+i.quantity,0)+line.quantity>9999)return json({error:'Limite de 9999 unidades por produto.'},400);appended.push({id:p.id,name:p.name,category:p.category,quantity:line.quantity,price:p.price,lineTotal:line.quantity*p.price,packSize:1,packCount:line.quantity})}
  }
  const existingItemsTotal=currentItems.reduce((sum,item)=>sum+item.lineTotal,0),baseAmount=manualRecord?(body.amount??Number(current.subtotal)-existingItemsTotal):Number(current.subtotal);
  const updatedItems=[...currentItems,...appended],subtotal=manualRecord?baseAmount+updatedItems.reduce((sum,item)=>sum+item.lineTotal,0):Number(current.subtotal);
  const total=subtotal-Number(current.discount||0)+Number(current.freight||0);
  if(!Number.isSafeInteger(subtotal)||subtotal<=0||subtotal>100000000||!Number.isSafeInteger(total)||total<=0||total>100000000)return json({error:'O total da venda excede o limite permitido.'},400);
  const received=body.payment==='Dinheiro'?body.received!:null;
  if(received!==null&&received<total)return json({error:'O valor recebido é menor que o total da venda.'},400);
  const equal=current.payment===body.payment&&current.received===received&&current.notes===body.notes&&Number(current.subtotal)===subtotal&&Number(current.total)===total&&JSON.stringify(currentItems)===JSON.stringify(updatedItems);
  if(Number(current.revision)!==body.revision){if(Number(current.revision)===body.revision!+1&&equal)return json({sale:decode(current),reused:true});return json({error:'Esta venda foi alterada em outro atendimento. Atualize o histórico e abra a edição novamente.'},409)}
  const delivery=manualRecord&&updatedItems.length?'Venda avulsa · com produtos':String(current.delivery||'');
  const result=await d.prepare('UPDATE sales SET subtotal=?,total=?,items=?,delivery=?,payment=?,received=?,notes=?,updated_at=?,revision=revision+1 WHERE id=? AND kind=? AND revision=? AND cancelled_at IS NULL AND deleted_at IS NULL').bind(subtotal,total,JSON.stringify(updatedItems),delivery,body.payment!,received,body.notes,now,body.id,body.kind!,body.revision!).run();
  if(!result.meta.changes)return json({error:'Esta venda foi alterada, cancelada ou excluída. Atualize o histórico antes de editar.'},409);
  const updated=await d.prepare('SELECT * FROM sales WHERE id=? AND kind=? AND deleted_at IS NULL').bind(body.id,body.kind!).first();if(!updated)return json({error:'A venda foi excluída em outro atendimento. Atualize o histórico.'},409);return json({sale:decode(updated)});
 }
 if(body.action==='delete'){
  const r=await d.prepare('UPDATE sales SET deleted_at=COALESCE(deleted_at,?) WHERE id=?').bind(now,body.id).run();
  if(!r.meta.changes)return json({error:'Venda não encontrada.'},404);return json({ok:true});
 }
 const r=await d.prepare('UPDATE sales SET cancelled_at=COALESCE(cancelled_at,?) WHERE id=? AND deleted_at IS NULL').bind(now,body.id).run();
 if(!r.meta.changes)return json({error:'Venda não encontrada ou já excluída.'},404);
 const row=await d.prepare('SELECT * FROM sales WHERE id=? AND deleted_at IS NULL').bind(body.id).first();
 if(!row)return json({error:'A venda foi excluída em outro aparelho. Atualize o histórico.'},409);
 return json({sale:decode(row)});
 }catch{return json({error:'Não foi possível concluir. Confira o histórico antes de tentar novamente.'},500)}
}
export const GET=withAuth(handleGET);
export const POST=withAuth(handlePOST);
export const PATCH=withAuth(handlePATCH);
