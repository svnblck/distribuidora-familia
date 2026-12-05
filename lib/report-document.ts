import type {Report} from './reports';
export type ReportRow={label:string;value?:string;note?:string;emphasis?:boolean};
export type ReportSection={title:string;rows:ReportRow[]};
const money=(n:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
const date=(v:string)=>v.split('-').reverse().join('/');
export function reportDocument(report:Report){
 const s=report.summary;
 const sections:ReportSection[]=[
  {title:'VALORES DAS VENDAS',rows:[...(s.discount||s.freight?[{label:'Produtos',value:money(s.revenue+(s.discount??0))}]:[]),...(s.discount?[{label:'Descontos',value:'− '+money(s.discount)}]:[]),...(s.freight?[{label:'Frete',value:money(s.freight)}]:[]),{label:'TOTAL DA LOJA',value:money(s.total),emphasis:true}]},
  {title:'FORMAS DE PAGAMENTO',rows:report.payments.length?report.payments.map(p=>({label:p.name,value:money(p.total)})):[{label:'Nenhuma venda válida neste período.'}]},
 ];
 if(report.channel==='all'&&report.channels.some(c=>c.name==='delivery'&&c.sales))sections.push({title:'POR TIPO DE VENDA',rows:report.channels.map(c=>({label:c.name==='delivery'?'Entregas próprias':'Porta / balcão e retirada',value:money(c.total)}))});
 if(s.cancelledSales)sections.push({title:'CANCELAMENTOS',rows:[{label:'Valor cancelado (fora do total)',value:money(s.cancelledTotal)}]});

 return{compact:true,title:'RESUMO DE VENDAS',period:report.start===report.end?date(report.start):date(report.start)+' a '+date(report.end),channel:report.channel==='delivery'?'Entregas':report.channel==='counter'?'Balcão e retirada':'Todas as vendas',issued:'Emitido em '+new Date(report.generatedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}),sections,note:'',footer:'Canceladas, excluídas e testes fora dos totais.'};
}
export const reportFilename=(report:Report)=>`relatorio-vendas-${report.start}${report.start===report.end?'':'-a-'+report.end}-${report.channel}.pdf`;
