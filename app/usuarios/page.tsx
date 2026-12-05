import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {currentUser} from '../../lib/auth';
import Users from './users';
export const runtime='nodejs';export const dynamic='force-dynamic';
export default async function Page(){const user=await currentUser((await cookies()).toString());if(!user)redirect('/login');return <Users admin={user.role==='admin'}/>}
