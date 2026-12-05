'use client';
import {useEffect,useState} from 'react';
import {LockKeyhole} from 'lucide-react';
export default function SessionNotice(){
 const [reason,setReason]=useState<'expired'|'denied'|null>(null);
 useEffect(()=>{function required(e:Event){setReason((e as CustomEvent<{reason:'expired'|'denied'}>).detail.reason)}function restored(){setReason(null)}window.addEventListener('api-session-required',required);window.addEventListener('api-session-restored',restored);return()=>{window.removeEventListener('api-session-required',required);window.removeEventListener('api-session-restored',restored)}},[]);
 if(!reason)return null;
 return <section className="session-notice" role="alert"><LockKeyhole size={22}/><div><b>{reason==='denied'?'Confira a conta de acesso':'Entre novamente para continuar'}</b><p>{reason==='denied'?'Use uma das contas autorizadas da loja.':'Seu acesso precisa ser validado novamente.'} O login abre em outra aba. Mantenha esta aberta e, depois de entrar, volte para continuar o atendimento.</p></div><a className="primary" href="/login" target="_blank" rel="noopener">Entrar novamente</a></section>;
}
