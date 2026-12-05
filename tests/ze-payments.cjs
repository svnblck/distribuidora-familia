const fs=require('fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),root=require('node:path').resolve(__dirname,'..'),ts=require(root+'/node_modules/typescript');
const sqlite=new DatabaseSync(':memory:');for(const f of fs.readdirSync(root+'/drizzle').filter(f=>f.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync(root+'/drizzle/'+f,'utf8'));
const db={prepare(sql){const stmt=(args)=>({bind(...params){return stmt(params)},async first(){return sqlite.prepare(sql).get(...args)||null},async all(){return{results:sqlite.prepare(sql).all(...args)}},async run(){const r=sqlite.prepare(sql).run(...args);return{meta:{changes:Number(r.changes)}}}});return stmt([])}};
const model={};new Function('exports',ts.transpileModule(fs.readFileSync(root+'/lib/ze-lab.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(model);
const route={};new Function('env','exports','require',ts.transpileModule(fs.readFileSync(root+'/app/api/ze-lab/route.ts','utf8').replace("import {env} from '../../../lib/database';",'').replace("import {withAuth} from '../../../lib/auth';",'const withAuth=(fn)=>fn;'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)({DB:db},route,()=>model);
const post=async(body,origin='https://test.local')=>{const r=await route.POST(new Request('https://test.local/api/ze-lab',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)}));return{status:r.status,...await r.json()}};
const get=async(start='2026-10-24',end=start)=>{const r=await route.GET(new Request('https://test.local/api/ze-lab?'+new URLSearchParams({start,end})));return{status:r.status,...await r.json()}};

(async()=>{
 let data=await get();assert.equal(data.payments.length,10);
 const canonical={action:'payment',id:'cash',label:'Dinheiro físico',kind:'cash',active:true,revision:1};assert.equal((await post(canonical)).status,200);assert.equal((await post(canonical)).status,200);assert.equal((await get()).payments.find(p=>p.id==='cash').revision,2);
 const create=(kind,label)=>({action:'payment',id:crypto.randomUUID(),kind,label,active:true,revision:0});
 const cash=create('cash','Dinheiro caixa 2'),app=create('app_pix','Pix do aplicativo'),debit=create('debit','Débito máquina 2');
 assert.equal((await post(create('pix','Pix da loja'))).status,409);
 for(const p of [cash,app,debit]){assert.equal((await post(p)).status,200);assert.equal((await post(p)).status,200)}
 assert.equal((await post({...cash,id:crypto.randomUUID()})).status,409);
 const rider={action:'rider',id:crypto.randomUUID(),name:'Motoboy pagamento',active:true,revision:0};await post(rider);
 const entry={action:'entry',scope:'live',id:crypto.randomUUID(),day:'2026-10-24',origin:'ze',reference:'PAY-1',mode:'delivery',riderId:rider.id,status:'received',payment:cash.id,amount:1000,notes:'',revision:0};
 assert.equal((await post(entry)).status,200);assert.equal((await post({...entry,id:crypto.randomUUID(),reference:'PAY-2',payment:app.id,amount:2000})).status,200);assert.equal((await post({...entry,id:crypto.randomUUID(),reference:'PAY-3',payment:debit.id,amount:3000})).status,200);
 const live=async()=>{const r=await route.GET(new Request('https://test.local/api/ze-lab?start=2026-10-24&end=2026-10-24&scope=live'));return r.json()};
 data=await live();let sum=model.zeSummary(data.entries,data.riders,[],data.payments);assert.equal(sum.total,6000);assert.equal(sum.cash,1000);assert.equal(sum.app,2000);assert.equal(sum.riders[0].debit,3000);assert.equal(sum.payments.find(p=>p.id===app.id).total,2000);
 assert.equal((await post({...cash,revision:1,label:'Dinheiro adicional',active:false})).status,200);assert.equal((await post({...cash,revision:1,label:'Dinheiro adicional',active:false})).status,200);
 assert.equal((await post({...entry,id:crypto.randomUUID(),reference:'PAY-4'})).status,409);
 assert.equal((await post({...entry,revision:1,notes:'Pedido antigo preservado'})).status,200);
 assert.equal((await post({...cash,revision:2,kind:'app_pix'})).status,409);
 assert.equal((await post({action:'payment',id:'unknown',label:'A confirmar',kind:'unknown',active:false,revision:1})).status,400);
 assert.equal((await post({...entry,id:crypto.randomUUID(),reference:'PAY-5',payment:'unknown'})).status,400);
 const unknown=create('unknown','Confirmar com cliente');await post(unknown);assert.equal((await post({...entry,id:crypto.randomUUID(),reference:'PAY-6',payment:unknown.id})).status,400);
 data=await live();sum=model.zeSummary(data.entries,data.riders,[],data.payments);assert.equal(sum.total,6000);assert.equal(sum.cash,1000);assert.equal(sum.payments.find(p=>p.id===cash.id).label,'Dinheiro adicional');assert.equal((await get()).entries.length,0);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM sales').get().n,0);
 console.log('PASS: formas existentes preservadas, criar/renomear/desativar e repetir sem duplicar, cálculos de dinheiro/cartão/app por tipo, histórico de inativas, rejeição de novos pedidos inativos, tipo imutável, pendente não finaliza como OK e isolamento entre áreas.');
})().catch(e=>{console.error(e);process.exit(1)});
