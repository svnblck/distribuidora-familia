'use client';
import type {User} from '../lib/auth';
import {useState} from 'react';
export default function AccountBar({user}:{user:User}){const [error,setError]=useState(''),[busy,setBusy]=useState(false);async function logout(){if(!confirm('Sair do sistema? Salve os atendimentos em edição antes de sair.'))return;setBusy(true);try{const r=await fetch('/api/auth/logout',{method:'POST'});if(!r.ok)throw Error();location.assign('/login')}catch{setError('Não foi possível sair. Tente novamente.');setBusy(false)}}return <div className="account-bar"><span>{user.name}</span><a href="/usuarios">{user.role==='admin'?'Usuários e segurança':'Minha senha'}</a><button onClick={logout} disabled={busy}>{busy?'Saindo…':'Sair'}</button>{error&&<small role="alert">{error}</small>}</div>}
