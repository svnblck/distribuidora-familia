import {env} from '../../../../lib/database';
import {json,currentUser} from '../../../../lib/auth';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){try{const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM app_users').first<{n:number}>();const user=await currentUser(request.headers.get('cookie'));return json({configured:true,needsSetup:!count?.n,user})}catch{return json({configured:false,error:'Configure o banco e execute npm run db:migrate antes do primeiro acesso.'},503)}}
