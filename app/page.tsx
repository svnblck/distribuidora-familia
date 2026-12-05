import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {currentUser} from '../lib/auth';
import Dashboard from './dashboard';
import AccountBar from './account-bar';
export const dynamic='force-dynamic';export const runtime='nodejs';
export default async function Page(){let user;try{user=await currentUser((await cookies()).toString())}catch{redirect('/login')}if(!user)redirect('/login');return <><AccountBar user={user}/><Dashboard/></>}
