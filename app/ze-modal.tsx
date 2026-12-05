'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
export default function Modal({title,onClose,busy=false,children}:{title:string;onClose:()=>void;busy?:boolean;children:ReactNode}){
 const ref=useRef<HTMLDivElement>(null),close=useRef(onClose),locked=useRef(busy);close.current=onClose;locked.current=busy;
 useEffect(()=>{const old=document.activeElement as HTMLElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';ref.current?.querySelector<HTMLElement>('input,button,select')?.focus();function key(e:KeyboardEvent){if(Array.from(document.querySelectorAll('[role="dialog"]')).at(-1)!==ref.current)return;if(e.key==='Escape'&&!locked.current){e.stopPropagation();close.current()}if(e.key==='Tab'){const all=Array.from(ref.current?.querySelectorAll<HTMLElement>('button,input,select,textarea')||[]).filter(el=>!el.hasAttribute('disabled')&&el.getClientRects().length);if(e.shiftKey&&document.activeElement===all[0]){e.preventDefault();all.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===all.at(-1)){e.preventDefault();all[0]?.focus()}}}document.addEventListener('keydown',key);return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',key);old?.focus()}},[]);
 return typeof document==='undefined'?null:createPortal(<div className="overlay ze-modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}><div className="modal ze-modal" ref={ref} role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-btn" aria-label={'Fechar '+title} disabled={busy} onClick={onClose}><X size={21}/></button></div>{children}</div></div>,document.body);
}
