import {createClient} from '@libsql/client';
import {readdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export async function migrate(client){
 await client.execute('CREATE TABLE IF NOT EXISTS app_migrations(name TEXT PRIMARY KEY,sha256 TEXT NOT NULL)');
 const applied=new Map((await client.execute('SELECT name,sha256 FROM app_migrations')).rows.map(r=>[r.name,r.sha256]));
 const statements=[],pending=[];
 for(const name of (await readdir(new URL('../drizzle/',import.meta.url))).filter(n=>n.endsWith('.sql')).sort()){
  const source=await readFile(new URL('../drizzle/'+name,import.meta.url),'utf8'),sha=createHash('sha256').update(source).digest('hex');
  if(applied.has(name)){if(applied.get(name)!==sha)throw Error('Migração alterada: '+name);continue}
  statements.push(...source.split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean),{sql:'INSERT INTO app_migrations(name,sha256) VALUES(?,?)',args:[name,sha]});pending.push(name);
 }
 if(statements.length)await client.batch(statements,'write');
 for(const name of pending)console.log('Aplicada: '+name);
}

if(process.argv[1]?.endsWith('migrate.mjs')){if(!process.env.TURSO_DATABASE_URL)throw Error('Defina TURSO_DATABASE_URL em .env.local');const client=createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN});try{await migrate(client)}finally{client.close()}}
