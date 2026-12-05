const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'..'),ts=require(root+'/node_modules/typescript');
const moduleExports={};new Function('exports',ts.transpileModule(fs.readFileSync(root+'/lib/api-client.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(moduleExports);
const {apiFetch,readApiJson,ApiSessionError}=moduleExports;
(async()=>{
 const target=new EventTarget(),events=[];global.window=target;target.addEventListener('api-session-required',e=>events.push(e.detail.reason));let restored=0;target.addEventListener('api-session-restored',()=>restored++);
 await assert.rejects(()=>readApiJson(new Response('<!DOCTYPE html><title>Sign in required</title>',{status:401,headers:{'Content-Type':'text/html'}})),e=>e instanceof ApiSessionError&&e.reason==='expired'&&!e.message.includes('Unexpected token'));
 assert.deepEqual(events,['expired']);assert.deepEqual(await readApiJson(Response.json({entries:[]})),{entries:[]});assert.equal(restored,1);await readApiJson(Response.json({entries:[]}));assert.equal(restored,1);
 await assert.rejects(()=>readApiJson(new Response('<!DOCTYPE html><title>Denied</title>',{status:403})),e=>e instanceof ApiSessionError&&e.reason==='denied');
 assert.deepEqual(await readApiJson(Response.json({error:'Origem inválida.'},{status:403})),{error:'Origem inválida.'});
 for(const payload of ['<!DOCTYPE html><title>Unavailable</title>','invalid json','','null','[]'])await assert.rejects(()=>readApiJson(new Response(payload,{status:503})),e=>!(e instanceof SyntaxError)&&e.message.includes('temporariamente indisponível'));
 await assert.rejects(()=>readApiJson({status:0,type:'opaqueredirect'}),e=>!(e instanceof ApiSessionError)&&e.message.includes('redirecionada'));
 const original=global.fetch,calls=[];global.fetch=async(input,init)=>{calls.push({input,init});return Response.json({ok:true})};
 const payload=JSON.stringify({id:'same-id',action:'entry'});await apiFetch('/api/ze-lab',{method:'POST',headers:{'Content-Type':'application/json'},body:payload});global.fetch=original;
 assert.equal(calls.length,1);assert.equal(calls[0].init.body,payload);assert.equal(calls[0].init.redirect,'manual');assert.equal(calls[0].init.credentials,'same-origin');assert.equal(calls[0].init.headers.get('Accept'),'application/json');assert.equal(calls[0].init.headers.get('Content-Type'),'application/json');
 const rowSource=fs.readFileSync(root+'/app/ze-entry-grid.tsx','utf8');assert.ok(rowSource.includes('pendingRef.current=payload'));assert.ok(rowSource.includes('await readApiJson(response)'));assert.ok(rowSource.includes('sessionStorage.setItem(cacheKey'));
 console.log('PASS: HTML de login 401, acesso negado HTML 403, erro de negócio JSON preservado, falha HTML/JSON inválido sem SyntaxError, aviso e recuperação de sessão, redirecionamento bloqueado, POST sem repetição e payload/rascunho preservados.');
})().catch(e=>{console.error(e);process.exit(1)});
