import {readFile} from 'node:fs/promises';
import {databaseClient} from '../lib/database';
import {decryptBackup} from '../lib/backup-crypto';
const file=process.argv[2];if(!file)throw Error('Uso: npm run backup:restore -- caminho/backup.encrypted.json');
const content=await readFile(file,'utf8');if(content.length>50*1024*1024)throw Error('Backup excede o limite de 50 MB.');
const data=decryptBackup(JSON.parse(content),process.env.BACKUP_ENCRYPTION_KEY||'');
if(data.format!=='distribuidora-data'||data.version!==1||!data.tables)throw Error('Backup inválido.');
const allowed=['products','settings','sales','sale_drafts','ze_accounts','ze_lab_riders','ze_lab_entries','ze_lab_closings','ze_lab_cash','ze_delivery_cash','ze_payment_methods'];
const client=databaseClient(),statements:{sql:string;args:(string|number|null)[]}[]=[];
for(const name of Object.keys(data.tables)){if(!allowed.includes(name))throw Error('Tabela não permitida: '+name)}
for(const name of allowed){const rows=data.tables[name];if(!Array.isArray(rows))throw Error('Tabela ausente: '+name);const count=await client.execute('SELECT COUNT(*) AS n FROM '+name);if(Number(count.rows[0].n))throw Error('Restaure somente em banco novo e vazio. Há dados em '+name);const columns=(await client.execute('PRAGMA table_info('+name+')')).rows.map(r=>String(r.name));for(const row of rows){const keys=Object.keys(row);if(!keys.length||keys.some(k=>!columns.includes(k))||Object.values(row).some(v=>v!==null&&typeof v!=='number'&&typeof v!=='string'))throw Error('Linha inválida em '+name);statements.push({sql:'INSERT INTO '+name+'('+keys.map(k=>'"'+k+'"').join(',')+') VALUES('+keys.map(()=>'?').join(',')+')',args:keys.map(k=>row[k])})}}
// One transaction: any error rolls back all imported rows. No deletes or replacements.
await client.batch(statements,'write');console.log('Backup restaurado. Registros: '+statements.length);client.close();
