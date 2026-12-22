import model from '../model/forest.json'
import examples from '../model/demo.json'
import {safeLink,paymentWarning,type Job,type Profile,type Track} from './jobs'
import {type Role} from './match'

export type Kind='Check payment'|'Possible duplicate'|'Pay outlier'|'Unusual wording'|'Experience conflict'|'Old listing'
export type Flag={kind:Kind,why:string}
export type Row={job:Role,similarity:number,rank:number,flags:Flag[],terms:string[],style:number|null,pay:number|null}
export const samples:Job[]=examples.map(v=>({...v,salary:v.salary_lpa,board:'example',source:'Example',url:'',example:true}))
export const flagTypes:Kind[]=['Check payment','Possible duplicate','Pay outlier','Unusual wording','Experience conflict','Old listing']
const stop=new Set('the is are a and of on in for to it that be as an this with from will have one role work can team full time position year years required responsibilities experience or we you at your our by must should job skills looking who'.split(' '))
const tokens=(s:string)=>s.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}+#]*/gu)?.filter(t=>!stop.has(t))||[]
function counts(s:string){const f=new Map<string,number>(); for(const k of tokens(s))f.set(k,(f.get(k)||0)+1); return f}
// Build the document weights once when the job list changes.
export function textIndex(docs:string[]){
 const df=new Map<string,number>(),freq=docs.map(counts)
 for(const f of freq)for(const k of f.keys())df.set(k,(df.get(k)||0)+1)
 const idf=new Map(Array.from(df,([k,n])=>[k,1+Math.log((1+docs.length)/(1+n))]))
 function normalize(f:Map<string,number>){
 let norm=0
 for(const [k,n] of f){
 const w=(1+Math.log(n))*(idf.get(k)||0)
 norm+=w*w;f.set(k,w)
 }
 const scale=Math.sqrt(norm)||1
 for(const [k,w] of f)f.set(k,w/scale)
 return f
 }
 for(const f of freq)normalize(f)
 return (query:string)=>{
 const q=normalize(counts(query))
 return freq.map(f=>{
 let dot=0
 const terms:[string,number][]=[]
 for(const [k,x] of q){
 const prod=(f.get(k)||0)*x
 if(prod){dot+=prod;terms.push([k,prod])}
 }
 return {similarity:Math.min(1,dot),terms:terms.sort((a,b)=>b[1]-a[1]).slice(0,5).map(v=>v[0])}
 })
 }
}
export function retrieve(docs:string[],query:string){return textIndex(docs)(query)}
const pathLength=(n:number)=>n<=1?0:n===2?1:2*(Math.log(n-1)+.5772156649015329)-2*(n-1)/n
export function styleFeatures(text:string){
 const words=text.toLowerCase().match(/[a-z0-9]+/g)||[]
 const n=Math.max(0,words.length-2)
 const triples=new Set<string>()
 for(let i=0;i<n;i++)triples.add(words[i]+' '+words[i+1]+' '+words[i+2])
 const count=(s:RegExp)=>text.match(s)?.length||0
 return [count(/[A-Z]/g)/Math.max(1,count(/[A-Za-z]/g)),(n-triples.size)/Math.max(1,n),count(/!/g)/Math.max(1,words.length),count(/[0-9]/g)/Math.max(1,Array.from(text).length),count(/https?:\/\//gi)/Math.max(1,words.length)]
}
// Reproduce the negative sklearn score_samples using the exported tree splits.
export function isolation(x:number[]){
 let total=0
 for(const tree of model.trees){
 let i=0
 while(tree[i][0]>=0){
 const [f,threshold,l,r]=tree[i]
 i=Math.fround(x[f])<=threshold?l:r
 total++
 }
 total+=pathLength(tree[i][4])
 }
 return 2**(-total/model.trees.length/pathLength(model.samples))
}
const key=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
const median=(a:number[])=>{const s=[...a].sort((x,y)=>x-y);return (s[(s.length-1)>>1]+s[s.length>>1])/2}
export function payLpa(j:Job):number|null{
 if(j.salary&&Number.isFinite(j.salary)&&j.salary>0)return j.salary
 const found=[...j.description.matchAll(/(?:^|[^\w.,])(?:₹|inr|rs\.?)?\s*(\d{1,3}(?:\.\d{1,2})?)(?:\s*(?:[-–—]|to)\s*(\d{1,3}(?:\.\d{1,2})?))?\s*(?:lpa|lakhs? (?:per annum|annually|per year))\b/gi)]
 if(found.length!==1)return null
 const [,a,b]=found[0]
 if(!+a||b&&+b<+a)return null
 return (+a+Number(b||a))/2
}
export function reviewJobs(pool:Role[],p:Profile,now=Date.now()):Row[]{
 const corpus=pool.map(j=>j.title+' '+j.title+' '+j.description)
 const nlp=retrieve(corpus,[p.roles,p.skills,p.summary].join(' '))
 const groups=new Map<string,number[]>(),sigs=new Map<string,string[]>()
 const pay=pool.map(payLpa)
 const keys=pool.map((j,i)=>{
 const title=key(j.title),desc=key(j.description)
 const list:string[]=[]
 if(j.url){const link=safeLink(j.url);if(link)list.push('url:'+link.split('#')[0]+'|'+title)}
 if(desc.length>0)list.push('text:'+key(j.company)+'|'+title+'|'+key(j.location)+'|'+desc)
 if(!list.some(s=>sigs.has(s))&&pay[i]!=null){
 const a=groups.get(title)||[];a.push(pay[i]!);groups.set(title,a)
 }
 for(const s of list){const a=sigs.get(s)||[];a.push(j.id);sigs.set(s,a)}
 return list
 })
 const norms=new Map<string,{m:number,mad:number,n:number}>()
 for(const [k,a] of groups)if(a.length>=6){const m=median(a);norms.set(k,{m,mad:median(a.map(x=>Math.abs(x-m))),n:a.length})}
 return pool.map((job,i)=>{
 const {similarity,terms}=nlp[i],flags:Flag[]=[]
 const cost=paymentWarning(job.description)
 if(cost)flags.push({kind:'Check payment',why:'This passage mentions a payment. Verify the employer and purpose independently. “'+cost+'”'})
 const dupe=keys[i].find(s=>(sigs.get(s)?.length||0)>1)
 if(dupe)flags.push({kind:'Possible duplicate',why:sigs.get(dupe)!.length+' listings share '+(dupe.startsWith('url:')?'the title and application URL.':'the same company, title, location and description.')+' Check the requisition IDs before applying twice.'})
 const v=pay[i],norm=norms.get(key(job.title))
 if(v&&norm){
 const {m,mad,n}=norm,delta=Math.abs(v-m)
 if(mad?(.67448975*delta/mad>3.5):delta>Math.max(2,.5*m))
 flags.push({kind:'Pay outlier',why:'₹'+v+' LPA differs from the ₹'+Number(m.toFixed(2))+' LPA median across '+n+' listings with this title. '+(mad?'Absolute robust z-score '+(.67448975*delta/mad).toFixed(1)+'.':'The middle salaries have no variation.')+' Verify the annual amount and pay components.'})
 }
 if(/\b(?:entry[- ]level|fresher|junior|trainee)\b/i.test(job.title)&&(job.years.min||0)>=5)flags.push({kind:'Experience conflict',why:'The title suggests an entry role, but the description mentions '+job.years.text+'. Check whether this applies to you.'})
 const days=job.posted?Math.floor((now-job.posted)/86400000):0
 if(days>60)flags.push({kind:'Old listing',why:'Posted '+days+' days ago. Check whether the position is still open.'})
 const f=styleFeatures(job.description)
 const style=(job.description.match(/[a-z0-9]+/ig)?.length||0)>=20?isolation(f):null
 const unusual=f.map((x,i)=>x>[.45,.26,.08,.16,.04][i]?model.names[i]:'').filter(Boolean)
 if(style!==null&&style>=model.threshold&&unusual.length)flags.push({kind:'Unusual wording',why:'High use of '+unusual.join(', ')+'. Isolation Forest score '+style.toFixed(3)+' exceeds the '+model.threshold.toFixed(3)+' threshold. Formatting alone can trigger this check.'})
 return {job,similarity,terms,flags,style,pay:v,rank:Math.min(100,Math.max(0,Math.round(.7*job.score+30*similarity+job.boost)))}
 }).sort((a,b)=>b.rank-a.rank||b.similarity-a.similarity)
}
export function demand(rows:Row[]){
 const counts=new Map<string,number>()
 for(const {job} of rows)for(const k of new Set([...job.missing,...job.matched]))counts.set(k,(counts.get(k)||0)+1)
 return Array.from(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
}
export function stalled(history:Track[],now=Date.now()){
 const submitted=history.filter(t=>t.stage==='Applied'&&t.time)
 const alerts=submitted.filter(t=>now-t.time!>=14*86400000)
 const overdue=history.filter(t=>t.followUp&&t.followUp<new Date(now).toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})&&t.stage&&!['Rejected','Withdrawn','Offer'].includes(t.stage))
 return {alerts,overdue,submitted}
}
export function csv(text:string){
 if(text.length>2500000)throw Error('Choose a CSV under 2.5 MB.')
 const lines:string[][]=[]
 let quoted=false,v='',row:string[]=[]
 const flush=()=>{row.push(v.trim());v=''}
 for(let i=0;i<text.length;i++){
 const c=text[i]
 if(c==='"'){
 if(quoted&&text[i+1]==='"'){v+='"';i++}else quoted=!quoted
 }else if(!quoted&&c===',')flush()
 else if(!quoted&&(c==='\n'||c==='\r')){flush();if(row.some(Boolean))lines.push(row);row=[]}
 else v+=c
 }
 if(quoted)throw Error('Close the unmatched quote in your CSV.')
 flush();if(row.some(Boolean))lines.push(row)
 if(!lines.length||lines.length>501||lines.length<2)throw Error('Include one header and 1–500 non-empty data rows.')
 const head=lines.shift()!.map(k=>k.toLowerCase().replace(/^\uFEFF/,''))
 if(!['title','company','description'].every(k=>head.includes(k)))throw Error('Required columns are title, company and description.')
 if(new Set(head).size!==head.length)throw Error('Column names must be unique.')
 return lines.map((a,i):Job=>{
 const g=(k:string)=>a[head.indexOf(k)]||''
 const problem=(s:string)=>Error('Row '+(i+2)+' — '+s)
 if(a.length!==head.length||!g('company')||!g('title')||!g('description'))throw problem('check the number of fields, title, company and description.')
 if(g('description').length>18000||g('company').length>120||g('title').length>180||g('location').length>140||g('url').length>1200||g('mode').length>64)throw problem('a field is too long.')
 if(g('url')&&!safeLink(g('url')))throw problem('use an HTTPS link or leave url blank.')
 if(g('salary_lpa')&&!/^\d{1,4}(\.\d{1,3})?$/.test(g('salary_lpa'))||g('salary_lpa')&&Number(g('salary_lpa'))<=0)throw problem('use a positive annual salary in lakhs.')
 const posted=g('posted')?Date.parse(g('posted')):0
 if(g('posted')&&(!/^\d{4}-\d\d-\d\d$/.test(g('posted'))||!posted||new Date(posted).toISOString().slice(0,10)!==g('posted')||posted>Date.now()))throw problem('enter the posting date as YYYY-MM-DD, up to today.')
 return {id:'csv-'+crypto.randomUUID(),company:g('company'),title:g('title'),description:g('description'),location:g('location')||'India',url:g('url'),mode:g('mode'),salary:Number(g('salary_lpa'))||undefined,posted,board:'manual',source:'CSV',imported:true}
 })
}
export function output(rows:Row[]){
 const q=(s:string|number|null)=>{let v=String(s??'');if(/^[\s]*[=+\-@]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}
 return '\uFEFF'+[['title','company','location','mode','description','url','salary_lpa','posted','fit','cosine','preference','priority','style_score','flags','reasons'],...rows.map(({job:j,rank,pay,similarity,style,flags})=>[j.title,j.company,j.location,j.mode,j.description,j.url,pay,j.posted?new Date(j.posted).toISOString().slice(0,10):'',j.score,similarity.toFixed(4),j.boost,rank,style?.toFixed(5)||'',flags.map(f=>f.kind).join(' | '),flags.map(f=>f.why).join(' | ')])].map(row=>row.map(q).join(',')).join('\r\n')
}
