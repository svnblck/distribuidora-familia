import {brazilDate} from './sales-workflow';
export function historyPeriod(period:'week'|'month',anchor=brazilDate()){
 const day=new Date(anchor+'T12:00:00Z');
 if(isNaN(day.getTime())||day.toISOString().slice(0,10)!==anchor)throw Error('Data inválida');
 let start:Date,end:Date;
 if(period==='week'){start=new Date(day);start.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);end=new Date(start);end.setUTCDate(start.getUTCDate()+6)}
 else{start=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),1,12));end=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,0,12))}
 return {start:start.toISOString().slice(0,10),end:end.toISOString().slice(0,10)};
}
