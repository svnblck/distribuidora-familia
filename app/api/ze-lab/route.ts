import {withAuth} from '../../../lib/auth';
export const runtime='nodejs';
import {env} from '../../../lib/database';
import {validZeDate,zePayments,defaultZePayments,zeStatuses,type ZePayment} from '../../../lib/ze-lab';
export const dynamic='force-dynamic';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
const cents=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=100000000;
const revision=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0;
const key=(v:string)=>v.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').toLowerCase();
const rider=(r:Record<string,unknown>)=>({id:r.id,name:r.name,defaultAccountId:r.default_account_id??null,phone:r.phone??'',vehicle:r.vehicle??'',plate:r.plate??'',notes:r.notes??'',active:!!r.active,revision:r.revision});
const entry=(r:Record<string,unknown>)=>({id:r.id,scope:r.scope,accountId:r.account_id??null,day:r.day,origin:r.origin,reference:r.reference,mode:r.mode,riderId:r.rider_id,status:r.status,payment:r.payment,amount:r.amount,notes:r.notes,revision:r.revision});
const closing=(r:Record<string,unknown>)=>({id:r.id,scope:r.scope,day:r.day,origin:r.origin,riderId:r.rider_id,debit:r.debit,credit:r.credit,revision:r.revision});
const paymentList=(rows:Record<string,unknown>[]):ZePayment[]=>{
 const stored=rows.map(p=>({id:String(p.id),label:String(p.label),kind:p.kind as ZePayment['kind'],active:!!p.active,revision:Number(p.revision)}));
 return [...defaultZePayments.map(p=>stored.find(s=>s.id===p.id)??p),...stored.filter(p=>!defaultZePayments.some(d=>d.id===p.id))];
};
async function handleGET(request:Request){try{const p=new URL(request.url).searchParams,start=p.get('start'),end=p.get('end');if(!validZeDate(start)||!validZeDate(end)||start>end||Date.parse(end)-Date.parse(start)>366*86400000)return json({error:'Escolha um período de até um ano.'},400);const d=env.DB;if(!d)throw Error();
 const scope=p.get('scope')||'test';if(!['test','live'].includes(scope))return json({error:'Área inválida.'},400);const cashTable=scope==='live'?'ze_delivery_cash':'ze_lab_cash';
 const [r,e,c,cash,a,payments]=await Promise.all([d.prepare('SELECT * FROM ze_lab_riders ORDER BY name COLLATE NOCASE').all(),d.prepare('SELECT * FROM ze_lab_entries WHERE scope=? AND day>=? AND day<=? ORDER BY day DESC,created_at DESC,id DESC').bind(scope,start,end).all(),d.prepare('SELECT * FROM ze_lab_closings WHERE scope=? AND day>=? AND day<=?').bind(scope,start,end).all(),d.prepare('SELECT * FROM '+cashTable+' WHERE day>=? AND day<=?').bind(start,end).all(),d.prepare('SELECT id,label,active,revision,vault FROM ze_accounts ORDER BY label COLLATE NOCASE').all(),d.prepare('SELECT id,label,kind,active,revision FROM ze_payment_methods ORDER BY rowid').all()]);
 return json({payments:paymentList(payments.results),accounts:a.results.map(r=>({...r,active:!!r.active})),riders:r.results.map(rider),entries:e.results.map(entry),closings:c.results.map(closing),cash:cash.results});
 }catch{return json({error:'Não foi possível carregar o treino de entregas.'},500)}}
async function handlePOST(request:Request){if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 try{const b=await request.json() as Record<string,unknown>,d=env.DB;if(!d)throw Error();const scope=b.scope??'test';if(!['test','live'].includes(String(scope)))return json({error:'Área inválida.'},400);const cashTable=scope==='live'?'ze_delivery_cash':'ze_lab_cash';
 if('password' in b||'secret' in b||'username' in b)return json({error:'Os dados de acesso devem ser protegidos no navegador antes do envio.'},400);
 if(b.action==='payment'){
  if(typeof b.id!=='string'||!(uuid(b.id)||zePayments.some(p=>p.id===b.id))||!revision(b.revision)||typeof b.label!=='string'||b.label.trim().length<2||b.label.length>60||typeof b.active!=='boolean'||!zePayments.some(p=>p.id===b.kind))return json({error:'Confira o nome e o tipo de pagamento.'},400);
  const stored=await d.prepare('SELECT * FROM ze_payment_methods WHERE id=?').bind(b.id).first(),base=defaultZePayments.find(p=>p.id===b.id);
  const current=stored??(base?{...base,active:base.active?1:0}:null);
  if(current&&current.kind!==b.kind)return json({error:'O tipo preserva os cálculos antigos. Para outro tipo, cadastre uma nova forma.'},409);
  if(b.id==='unknown'&&!b.active)return json({error:'A opção A confirmar precisa continuar disponível.'},400);
  if(paymentList((await d.prepare('SELECT * FROM ze_payment_methods').all()).results).some(p=>p.id!==b.id&&key(p.label)===key(String(b.label))))return json({error:'Já existe uma forma de pagamento com esse nome.'},409);
  if(current&&current.label===b.label.trim()&&!!current.active===b.active&&(current.revision===b.revision||current.revision===Number(b.revision)+1))return json({ok:true});
  const result=(!stored&&((base&&b.revision===1)||(!base&&b.revision===0)))?await d.prepare('INSERT OR IGNORE INTO ze_payment_methods(id,label,label_key,kind,active,revision) VALUES(?,?,?,?,?,?)').bind(b.id,b.label.trim(),key(b.label),b.kind,b.active?1:0,base?2:1).run():await d.prepare('UPDATE ze_payment_methods SET label=?,label_key=?,active=?,revision=revision+1 WHERE id=? AND revision=?').bind(b.label.trim(),key(b.label),b.active?1:0,b.id,b.revision).run();
  return result.meta.changes?json({ok:true}):json({error:'Cadastro alterado em outra tela. Atualize antes de salvar.'},409);
 }
 if(b.action==='rider'){
  if(!uuid(b.id)||!revision(b.revision)||typeof b.name!=='string'||b.name.trim().length<2||b.name.trim().length>60||typeof b.active!=='boolean')return json({error:'Informe um nome de 2 a 60 caracteres.'},400);
  for(const [field,max] of [['phone',30],['vehicle',80],['plate',15],['notes',500]] as const)if(b[field]!==undefined&&(typeof b[field]!=='string'||String(b[field]).length>max))return json({error:'Confira os dados de contato do motoboy.'},400);
  const existing=await d.prepare('SELECT * FROM ze_lab_riders WHERE name_key=? AND id<>?').bind(key(b.name),b.id).first();if(existing)return json({error:'Este motoboy já está cadastrado. Use o cadastro existente.'},409);
  const current=await d.prepare('SELECT * FROM ze_lab_riders WHERE id=?').bind(b.id).first();const defaultId=b.defaultAccountId===undefined?current?.default_account_id??null:b.defaultAccountId;
  if(defaultId!==null){if(!uuid(defaultId))return json({error:'Escolha um login cadastrado.'},400);const a=await d.prepare('SELECT active FROM ze_accounts WHERE id=?').bind(defaultId).first();if(!a||!a.active&&current?.default_account_id!==defaultId)return json({error:'Escolha um login ativo para o motoboy.'},409);}
  const extras=['phone','vehicle','plate','notes'].map(f=>String(b[f]??current?.[f]??'').trim());if(current&&(current.default_account_id??null)===defaultId&&extras.every((v,i)=>v===(current[['phone','vehicle','plate','notes'][i]]??''))&&current.name===b.name.trim()&&!!current.active===b.active&&(current.revision===b.revision||current.revision===Number(b.revision)+1))return json({rider:rider(current)});
  const r=b.revision===0?await d.prepare('INSERT OR IGNORE INTO ze_lab_riders(id,name,name_key,active,phone,vehicle,plate,notes,default_account_id) VALUES(?,?,?,?,?,?,?,?,?)').bind(b.id,b.name.trim(),key(b.name),b.active?1:0,...extras,defaultId).run():await d.prepare('UPDATE ze_lab_riders SET name=?,name_key=?,active=?,phone=?,vehicle=?,plate=?,notes=?,default_account_id=?,revision=revision+1 WHERE id=? AND revision=?').bind(b.name.trim(),key(b.name),b.active?1:0,...extras,defaultId,b.id,b.revision).run();
  if(!r.meta.changes)return json({error:'O cadastro mudou. Atualize e abra novamente.'},409);return json({rider:rider((await d.prepare('SELECT * FROM ze_lab_riders WHERE id=?').bind(b.id).first())!)});
 }
 if(b.action==='account'){
  if(!uuid(b.id)||!revision(b.revision)||typeof b.label!=='string'||b.label.trim().length<2||b.label.length>60||typeof b.active!=='boolean'||typeof b.vault!=='string'||b.vault.length>12000)return json({error:'Confira o nome e os dados protegidos da conta.'},400);
  let envelope;try{envelope=JSON.parse(b.vault)}catch{return json({error:'Dados de acesso inválidos.'},400)}
  const base64=(v:unknown)=>typeof v==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(v);
  if(!envelope||typeof envelope!=='object'||Object.keys(envelope).sort().join(',')!=='cipher,iv,salt,v'||envelope.v!==1||!base64(envelope.salt)||envelope.salt.length!==24||!base64(envelope.iv)||envelope.iv.length!==16||!base64(envelope.cipher)||envelope.cipher.length<24)return json({error:'Os dados devem estar criptografados antes de salvar.'},400);
  const duplicate=await d.prepare('SELECT id FROM ze_accounts WHERE label_key=? AND id<>?').bind(key(b.label),b.id).first();if(duplicate)return json({error:'Já existe uma conta com esse nome.'},409);
  const current=await d.prepare('SELECT * FROM ze_accounts WHERE id=?').bind(b.id).first();
  if(current&&current.label===b.label.trim()&&!!current.active===b.active&&current.vault===b.vault&&(current.revision===b.revision||current.revision===Number(b.revision)+1))return json({ok:true});
  const r=b.revision===0?await d.prepare('INSERT OR IGNORE INTO ze_accounts(id,label,label_key,active,vault) VALUES(?,?,?,?,?)').bind(b.id,b.label.trim(),key(b.label),b.active?1:0,b.vault).run():await d.prepare('UPDATE ze_accounts SET label=?,label_key=?,active=?,vault=?,revision=revision+1 WHERE id=? AND revision=?').bind(b.label.trim(),key(b.label),b.active?1:0,b.vault,b.id,b.revision).run();
  return r.meta.changes?json({ok:true}):json({error:'Conta alterada em outra tela. Atualize o cadastro.'},409);
 }
 if(b.action==='entry'){
  if(!uuid(b.id)||!revision(b.revision)||!validZeDate(b.day)||!['ze','external','store'].includes(String(b.origin))||typeof b.reference!=='string'||b.reference.trim().length>40||b.origin==='ze'&&!b.reference.trim()||!['delivery','pickup'].includes(String(b.mode))||!zeStatuses.some(s=>s.id===b.status)||typeof b.payment!=='string'||!cents(b.amount)||typeof b.notes!=='string'||b.notes.length>500)return json({error:'Confira o número do pedido, o valor e os seletores.'},400);
  const current=await d.prepare('SELECT * FROM ze_lab_entries WHERE id=?').bind(b.id).first();if(current&&current.scope!==scope)return json({error:'Este pedido pertence a outra área.'},409);
  const storedPayment=await d.prepare('SELECT kind,active FROM ze_payment_methods WHERE id=?').bind(b.payment).first(),basePayment=zePayments.find(p=>p.id===b.payment);
  const payment=storedPayment??(basePayment?{kind:basePayment.id,active:1}:null);
  if(!payment||!payment.active&&current?.payment!==b.payment)return json({error:'Selecione uma forma de pagamento ativa.'},409);
  if(b.status==='received'&&(payment.kind==='unknown'||Number(b.amount)<=0))return json({error:'Para marcar Recebido / OK, informe o pagamento e um valor maior que zero.'},400);
  const accountId=b.accountId===undefined?current?.account_id??null:b.accountId;
  if(accountId!==null){if(!uuid(accountId))return json({error:'Escolha uma conta cadastrada.'},400);const a=await d.prepare('SELECT active FROM ze_accounts WHERE id=?').bind(accountId).first();if(!a||!a.active&&current?.account_id!==accountId)return json({error:'A conta não está ativa. Atualize e escolha outra.'},409);}
  if(b.mode==='delivery'){
   if(!uuid(b.riderId))return json({error:'Escolha um motoboy cadastrado.'},400);
   const r=await d.prepare('SELECT * FROM ze_lab_riders WHERE id=?').bind(b.riderId).first();if(!r||!r.active&&current?.rider_id!==b.riderId)return json({error:'O motoboy não está ativo. Atualize a lista e escolha outro.'},409);
  }
  const rid=b.mode==='delivery'?b.riderId as string:null,ref=b.reference.trim(),refKey=ref?(scope==='live'?'live:':'')+b.day+':'+b.origin+':'+key(ref):'id:'+b.id,now=new Date().toISOString();
  const duplicate=await d.prepare('SELECT id FROM ze_lab_entries WHERE reference_key=? AND id<>?').bind(refKey,b.id).first();if(duplicate)return json({error:'Esse pedido já foi registrado nesta data. Abra a linha existente para editar.'},409);
  const same=current&&(current.account_id??null)===accountId&&current.day===b.day&&current.origin===b.origin&&current.reference===ref&&current.mode===b.mode&&current.rider_id===rid&&current.status===b.status&&current.payment===b.payment&&current.amount===b.amount&&current.notes===b.notes;
  if(same&&(current.revision===b.revision||current.revision===Number(b.revision)+1))return json({entry:entry(current)});
  const values=[b.day,b.origin,ref,refKey,b.mode,rid,b.status,b.payment,b.amount,b.notes,scope,accountId];
  const r=b.revision===0?await d.prepare('INSERT OR IGNORE INTO ze_lab_entries(day,origin,reference,reference_key,mode,rider_id,status,payment,amount,notes,scope,account_id,id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(...values,b.id,now,now).run():await d.prepare('UPDATE ze_lab_entries SET day=?,origin=?,reference=?,reference_key=?,mode=?,rider_id=?,status=?,payment=?,amount=?,notes=?,scope=?,account_id=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?').bind(...values,now,b.id,b.revision).run();
  if(!r.meta.changes)return json({error:'O pedido mudou em outra tela. Atualize e abra a linha novamente.'},409);return json({entry:entry((await d.prepare('SELECT * FROM ze_lab_entries WHERE id=?').bind(b.id).first())!)});
 }
 if(b.action==='closing'){
  if(!['ze','external','store'].includes(String(b.origin))||!validZeDate(b.day)||!uuid(b.riderId)||!revision(b.revision)||!(b.debit===null||cents(b.debit))||!(b.credit===null||cents(b.credit)))return json({error:'Confira os valores do fechamento.'},400);
  if(!await d.prepare('SELECT id FROM ze_lab_riders WHERE id=?').bind(b.riderId).first())return json({error:'Motoboy não cadastrado.'},400);
  const id=(scope==='live'?'live:':'')+b.day+':'+b.origin+':'+b.riderId,current=await d.prepare('SELECT * FROM ze_lab_closings WHERE id=?').bind(id).first();
  if(current&&current.debit===b.debit&&current.credit===b.credit&&(current.revision===b.revision||current.revision===Number(b.revision)+1))return json({ok:true});
  const r=b.revision===0?await d.prepare('INSERT OR IGNORE INTO ze_lab_closings(id,day,rider_id,debit,credit,origin,scope) VALUES(?,?,?,?,?,?,?)').bind(id,b.day,b.riderId,b.debit,b.credit,b.origin,scope).run():await d.prepare('UPDATE ze_lab_closings SET debit=?,credit=?,revision=revision+1 WHERE id=? AND revision=?').bind(b.debit,b.credit,id,b.revision).run();if(!r.meta.changes)return json({error:'Fechamento alterado. Atualize antes de salvar novamente.'},409);return json({ok:true});
 }
 if(b.action==='cash'){
  if(!validZeDate(b.day)||!cents(b.amount)||!revision(b.revision))return json({error:'Confira o caixa informado.'},400);
  const current=await d.prepare('SELECT * FROM '+cashTable+' WHERE day=?').bind(b.day).first();if(current&&current.amount===b.amount&&(current.revision===b.revision||current.revision===Number(b.revision)+1))return json({ok:true});
  const r=b.revision===0?await d.prepare('INSERT OR IGNORE INTO '+cashTable+'(day,amount) VALUES(?,?)').bind(b.day,b.amount).run():await d.prepare('UPDATE '+cashTable+' SET amount=?,revision=revision+1 WHERE day=? AND revision=?').bind(b.amount,b.day,b.revision).run();if(!r.meta.changes)return json({error:'O caixa mudou. Atualize antes de salvar novamente.'},409);return json({ok:true});
 }
 return json({error:'Ação inválida.'},400);
 }catch{return json({error:'Não foi possível salvar. Confira os registros antes de repetir.'},500)}}

export const GET=withAuth(handleGET);
export const POST=withAuth(handlePOST);
