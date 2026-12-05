import {readFile,writeFile} from 'node:fs/promises';import {convertLegacy} from './convert-legacy';import {encryptBackup} from '../lib/backup-crypto';
const [source,destination]=process.argv.slice(2);if(!source||!destination)throw Error('Uso: npm run legacy:convert -- snapshot.json backup.encrypted.json');
const data=convertLegacy(JSON.parse(await readFile(source,'utf8')));await writeFile(destination,JSON.stringify(encryptBackup(data,process.env.BACKUP_ENCRYPTION_KEY||''),null,2),{flag:'wx',mode:0o600});console.log('Backup criptografado criado. Guarde a chave separadamente.');
