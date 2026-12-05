'use client';
import {ReceiptText} from 'lucide-react';
import {PrintDialog} from './print-receipt';
import type {Report} from '../lib/reports';
import {reportDocument,reportFilename} from '../lib/report-document';
export function ReportPaper({report}:{report:Report}){
 return <DocumentPaper model={reportDocument(report)}/>;
}
export function DocumentPaper({model}:{model:ReturnType<typeof reportDocument>}){
 return <article className="receipt-paper daily-report-paper compact-report"><header><h1>Distribuidora da Família</h1><p>{model.title}</p></header><div className="receipt-identification"><p><b>{model.period}</b></p>{model.channel&&<p>{model.channel}</p>}</div>{model.sections.map(section=><section className="report-paper-section" key={section.title}><h2 className="receipt-section-title">{section.title}</h2>{section.rows.map((row,index)=><div key={index} className={'receipt-item report-paper-row '+(row.emphasis?'report-paper-grand-total':'')}><div><span>{row.label}</span>{row.value&&<strong>{row.value}</strong>}</div>{row.note&&<small>{row.note}</small>}</div>)}</section>)}{model.note&&<div className="receipt-observation"><p>{model.note}</p></div>}<footer><small>{model.footer}</small></footer></article>;
}
export default function PrintReport({report,onClose}:{report:Report;onClose:()=>void}){
 async function downloadPdf(format:'thermal'|'a4'){const {createReportPdf}=await import('../lib/report-pdf');createReportPdf(report,format).save(reportFilename(report))}
 return <PrintDialog title="Relatório para imprimir ou baixar" subtitle="Somente resumos e valores, sem pedidos individuais." onDownloadPdf={downloadPdf} onClose={onClose}><ReportPaper report={report}/></PrintDialog>
}

export function PrintDocument({model,filename,onClose}:{model:ReturnType<typeof reportDocument>;filename:string;onClose:()=>void}){
 async function downloadPdf(format:'thermal'|'a4'){const {createDocumentPdf}=await import('../lib/report-pdf');createDocumentPdf(model,format).save(filename)}
 return <PrintDialog title="Relatório para imprimir ou baixar" subtitle="Resumo compacto: Zé acima, loja abaixo. Sem pedidos individuais." onDownloadPdf={downloadPdf} onClose={onClose}><DocumentPaper model={model}/></PrintDialog>
}
