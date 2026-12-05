import {jsPDF} from 'jspdf';
import {regularFont,boldFont} from './pdf-fonts';
import type {Report} from './reports';
import {reportDocument} from './report-document';
export type PaperFormat='thermal'|'a4';
// Use the same text and amounts as the paper preview, with selectable PDF text.
export function createReportPdf(report:Report,format:PaperFormat){return createDocumentPdf(reportDocument(report),format)}
export function createDocumentPdf(model:ReturnType<typeof reportDocument>,format:PaperFormat){
 const first=renderDocumentPdf(model,format,297);
 if(format==='thermal'&&first.doc.getNumberOfPages()===1&&first.usedHeight<297)return renderDocumentPdf(model,format,Math.max(60,first.usedHeight)).doc;
 return first.doc;
}
function renderDocumentPdf(model:ReturnType<typeof reportDocument>,format:PaperFormat,paperHeight:number){
 const doc=new jsPDF({orientation:format==='thermal'&&paperHeight<80?'landscape':'portrait',unit:'mm',format:format==='a4'?'a4':[80,paperHeight],compress:true});
 doc.addFileToVFS('Family-Regular.ttf',regularFont);doc.addFont('Family-Regular.ttf','Family','normal');
 doc.addFileToVFS('Family-Bold.ttf',boldFont);doc.addFont('Family-Bold.ttf','Family','bold');
 const width=doc.internal.pageSize.getWidth(),height=doc.internal.pageSize.getHeight();
 const margin=format==='a4'?12:3,contentWidth=width-2*margin,bottom=height-margin-8;
 let y=margin,neededHeight=0;
 doc.setProperties({title:model.title+' · '+model.period,author:'Distribuidora da Família',subject:model.channel});
 const font=(size=9,bold=false)=>{doc.setFont('Family',bold?'bold':'normal');doc.setFontSize(size)};
 const clean=(text:string)=>text.replace(/\u00a0/g,' ').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
 const wrap=(text:string,w=contentWidth)=>doc.splitTextToSize(clean(text),w) as string[];
 function page(){doc.addPage();y=margin;font(8,true);doc.text('Distribuidora da Família · continuação',margin,y+3);y+=8;}
 function ensure(h:number){neededHeight=Math.max(neededHeight,y+h+margin+8);if(y+h>bottom)page()}
 function text(value:string,size=9,bold=false,center=false){font(size,bold);const lines=wrap(value);const lineHeight=size*.3528*1.35;for(const line of lines){ensure(lineHeight);doc.text(line,center?width/2:margin,y+size*.3528,{align:center?'center':'left'});y+=lineHeight}y+=.5;}
 function rule(){ensure(2);doc.setDrawColor(120);doc.setLineWidth(.15);doc.setLineDashPattern([1,1],0);doc.line(margin,y+1,width-margin,y+1);doc.setLineDashPattern([],0);y+=3.2;}
 text('Distribuidora da Família',11,true,true);text(model.title,8,true,true);
 text(model.period,8,true,true);rule();
 for(const section of model.sections){
  ensure(10);text(section.title,8,true);
  for(const row of section.rows){
   const size=row.emphasis?10:9; font(size,!!row.emphasis);
   const valueWidth=row.value?doc.getTextWidth(clean(row.value))+7:0;
   const labels=wrap(row.label,Math.max(15,contentWidth-valueWidth));
   const lineHeight=size*.3528*1.35;
   const notes=row.note?wrap(row.note):[];
   const blockHeight=labels.length*lineHeight+notes.length*4+4;
   ensure(Math.min(blockHeight,bottom-margin-8));
   for(let i=0;i<labels.length;i++){ensure(lineHeight);font(size,!!row.emphasis);doc.text(labels[i],margin,y+size*.3528);if(i===0&&row.value)doc.text(clean(row.value),width-margin,y+size*.3528,{align:'right'});y+=lineHeight}
   if(row.note)text(row.note,8);y+=1;
  }
  rule();
 }
 if(model.note)text(model.note,7);text(model.footer,6.5,false,true);
 const count=doc.getNumberOfPages();for(let i=1;i<=count;i++){doc.setPage(i);font(7);if(count>1)doc.text(`Página ${i} de ${count}`,width/2,height-margin-2,{align:'center'})}
 return {doc,usedHeight:Math.ceil(Math.max(y+margin+5,neededHeight))};
}
