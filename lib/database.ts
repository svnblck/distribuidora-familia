import {createClient,type Client,type InValue,type ResultSet} from '@libsql/client';
let client:Client|undefined;
export function databaseClient(){
 if(client)return client;
 const url=process.env.TURSO_DATABASE_URL;
 if(!url)throw Error('Configure TURSO_DATABASE_URL e execute npm run db:migrate.');
 if((process.env.VERCEL||process.env.NETLIFY)&&(!url.startsWith('libsql://')&&!url.startsWith('https://')))throw Error('A hospedagem exige um banco remoto persistente.');
 return client=createClient({url,authToken:process.env.TURSO_AUTH_TOKEN,intMode:'number'});
}
const result=(r:ResultSet)=>({results:r.rows as unknown as Record<string,unknown>[],success:true,meta:{changes:r.rowsAffected,last_row_id:Number(r.lastInsertRowid??0)}});
export class Statement{
 constructor(public sql:string,public args:InValue[]=[]){ }
 bind(...args:unknown[]){return new Statement(this.sql,args as InValue[])}
 async first<T=Record<string,unknown>>(column?:string):Promise<T|null>{const row=(await databaseClient().execute(this)).rows[0];return row?(column?row[column]:row) as T:null}
 async all<T=Record<string,unknown>>(){return result(await databaseClient().execute(this)) as {results:T[];success:boolean;meta:{changes:number;last_row_id:number}}}
 async run(){return result(await databaseClient().execute(this))}
}
export const database={prepare(sql:string){return new Statement(sql)},async batch(statements:Statement[]){return (await databaseClient().batch(statements,'write')).map(result)}};
// Adapter preserves the existing SQL, optimistic revisions and atomic batches.
export const env={DB:database};
