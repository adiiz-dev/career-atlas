import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate'
import {clean,isHeading} from './ats'
const maxSize=5*1024**2
export function xmlContent(bytes:Uint8Array){
 const doc=unzipSync(bytes,{filter:file=>file.name==='word/document.xml'&&file.originalSize<=maxSize})
 if(!doc['word/document.xml'])throw Error('This document has no readable Word text. Try a DOCX file under 5 MB.')
 const s=strFromU8(doc['word/document.xml'])
 if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('Use a regular Word document without custom XML entities.')
 return s
}
export async function readResume(f:File){
 if(f.size>maxSize)throw Error('Use a file of 5 MB or less.')
 let text=''
 const notices:string[]=[]
 if(/\.docx$/i.test(f.name)){
 const xml=xmlContent(new Uint8Array(await f.arrayBuffer()))
 const root=new DOMParser().parseFromString(xml,'application/xml')
 if(root.querySelector('parsererror'))throw Error('Could not read this document. Save it as a new DOCX and try again.')
 const named=(obj:Document|Element,tag:string)=>Array.from(obj.getElementsByTagNameNS('*',tag))
 if(named(root,'tbl').length||named(root,'txbxContent').length)notices.push('Tables or text boxes detected. Check the reading order in the editor.')
 if(named(root,'headerReference').length||named(root,'footerReference').length)notices.push('Headers and footers were skipped. Keep your contact details in the main document.')
 text=named(root,'p').map(p=>{
 const raw=named(p,'t').map(t=>t.textContent).join('').trim()
 return (named(p,'numPr').length?'• ':'')+raw
 }).join('\n')
 }else if(/\.pdf$/i.test(f.name)){
 const pdf=await import('pdfjs-dist')
 pdf.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
 const doc=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise
 try{
 if(doc.numPages>12)throw Error('Please use a résumé of 12 pages or fewer.')
 for(let i=1;i<=doc.numPages;i++){
 const p=await doc.getPage(i)
 const content=await p.getTextContent()
 let lastY:number|undefined,lastX:number|undefined
 for(const t of content.items){
 if(!('str' in t))continue
 const y=t.transform[5],x=t.transform[4]
 if(lastY!=null&&Math.abs(y-lastY)>4&&!text.endsWith('\n'))text+='\n'
 else if(lastX!=null&&x-lastX>1.3&&!/\s$/.test(text))text+=' '
 text+=t.str
 if(t.hasEOL)text+='\n'
 lastY=y;lastX=x+t.width
 }
 text+='\n'
 }
 notices.push('Review line breaks and reading order in the editor, especially for multi-column PDFs.')
 }finally{await doc.destroy()}
 }else if(/\.txt$/i.test(f.name))text=await f.text()
 else throw Error('Choose a PDF, DOCX or TXT file.')
 text=text.replace(/\r/g,'').replace(/\n{3,}/g,'\n\n').trim()
 if(text.length<50)throw Error('Very little text could be read. For a scanned image, paste the résumé text instead.')
 if(text.length>36000)throw Error('Please shorten this résumé to 36,000 characters or fewer.')
 return {text,notices}
}
const xml=(s:string)=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
export function wordResume(text:string){
 const document=text.trim().split('\n').map((line,i)=>{
 const s=line.trim()
 if(!s)return ''
 const h=isHeading(s),b=/^[•●▪◦‣*–-]\s*/.test(s)
 const size=i===0?34:h?23:21
 const color=i===0?'142438':h?'16516B':'202A37'
 return '<w:p><w:pPr>'+(i===0||h?'<w:keepNext/>':'')+'<w:keepLines/>'+(h?'<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="2" w:color="D2DCE3"/></w:pBdr>':'')+'<w:spacing w:before="'+(h?'145':'0')+'" w:after="'+(h?'84':'54')+'" w:line="261" w:lineRule="auto"/>'+(b?'<w:ind w:left="255" w:hanging="255"/>':'')+'</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>'+(i===0||h?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+xml(b?'•  '+clean(s):h?s.toUpperCase():s)+'</w:t></w:r></w:p>'
 }).join('')
 const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
 return zipSync({
 '[Content_Types].xml':strToU8(decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
 '_rels/.rels':strToU8(decl+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
 'word/document.xml':strToU8(decl+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+document+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:bottom="850" w:left="940" w:right="940" w:header="480" w:footer="480" w:gutter="0"/></w:sectPr></w:body></w:document>')
 })
}
export function download(name:string,content:string|Uint8Array){
 const anchor=document.createElement('a')
 const format=name.endsWith('.docx')?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':name.endsWith('.ics')?'text/calendar;charset=utf-8':name.endsWith('.csv')?'text/csv;charset=utf-8':'text/plain;charset=utf-8'
 const url=URL.createObjectURL(new Blob([typeof content==='string'?content:new Uint8Array(content)],{type:format}))
 anchor.href=url;anchor.download=name;document.body.appendChild(anchor);anchor.click();anchor.remove()
 setTimeout(()=>URL.revokeObjectURL(url),40000)
}
