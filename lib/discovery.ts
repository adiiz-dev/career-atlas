import {z} from 'zod'
import {applyEmail,boards,searchBoards} from './jobs'
import type {Role} from './match'

export const ages=['Any date','Today','Last 3 days','Last 7 days','Last 14 days','Last 30 days'] as const
export const modes=['Work mode','On-site','Hybrid','Remote'] as const
export const levels=['Any experience','Fresher','0–1 years','1–3 years','3–5 years','5–8 years','8+ years'] as const
export const scores=['Any match','50% and above','60% and above','70% and above','80% and above','90% and above'] as const
export const orders=['Newest first','Best match','Company A–Z'] as const
export const base={search:'',titles:'',company:'',skills:'',city:'All locations',mode:'Work mode',experience:'Any experience',score:'Any match',source:'All sources',age:'Any date',email:false,hidden:false}
export type Query=typeof base
const field=(size:number)=>z.string().trim().max(size).refine(s=>!/\p{Cc}/u.test(s))
export const discoverySchema=z.object({
 search:field(100),titles:field(180),company:field(100),skills:field(180),city:field(140),source:field(160),
 mode:z.enum(modes),experience:z.enum(levels),score:z.enum(scores),age:z.enum(ages),email:z.boolean(),hidden:z.literal(false)
}).strict()
export const savedSchema=z.object({query:discoverySchema,order:z.enum(orders)}).strict()
export type SavedSearch={query:Query,order:string}
export const emptySearch:SavedSearch={query:base,order:orders[0]}
const parts=(s:string)=>s.split(',').map(t=>t.trim()).filter(Boolean)
const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/\bbangalore\b/g,'bengaluru').replace(/\bgurgaon\b/g,'gurugram').replace(/\bbombay\b/g,'mumbai').replace(/\bpower\s*bi\b/g,'power bi').replace(/(^|\s)\.net\b/g,'$1dotnet').replace(/[^\p{L}\p{M}\p{N}+#]+/gu,' ').trim()
const contains=(text:string,s:string)=>!!norm(s)&&(' '+text+' ').includes(' '+norm(s)+' ')
const any=(text:string,s:string)=>!parts(s).length||parts(s).some(k=>contains(text,k))
const indiaDay=(ms:number)=>Math.floor((ms+19800000)/86400000)
export function listedWithin(posted:number|undefined,age:string,now=Date.now()){
 if(age===base.age)return true
 if(!posted||posted>now||!Number.isFinite(posted))return false
 const days=age==='Today'?1:parseInt(age.split(' ')[1])
 return indiaDay(now)-indiaDay(posted)<days
}
function locationOK(city:string,where:string){
 if(city===base.city||!city.trim())return true
 const place=norm(where)
 return parts(city).some(k=>['ncr','delhi ncr'].includes(norm(k))?/\b(?:ncr|delhi|gurugram|noida|ghaziabad|faridabad)\b/.test(place):contains(place,k))
}
function experienceOK(value:string,j:Role){
 if(value===base.experience)return true
 const {min,max}=j.years
 if(min===null)return (value==='Fresher'||value==='0–1 years')&&/\bfreshers?\b|\bno (?:prior )?experience (?:needed|required)\b/i.test(j.description+' '+j.title)
 if(value==='Fresher')return min===0
 const [from,to]=value.split('–').map(x=>parseInt(x))
 return min<=(to??Infinity)&&(max??min)>=from
}
function sourceOK(source:string,j:Role){
 if(source===base.source)return true
 if(source==='Reviewed jobs')return !!j.checked
 const name=j.source.toLowerCase(),wanted=source.toLowerCase()
 if(name===wanted||name.endsWith('.'+wanted))return true
 const boards:Record<string,string>={greenhouse:'greenhouse.io',lever:'lever.co',ashby:'ashbyhq.com',himalayas:'himalayas.app',youth4work:'youth4work.com','jobsforce india':'jobsforceindia.com'}
 if(Object.hasOwn(boards,wanted))return name===boards[wanted]||name.endsWith('.'+boards[wanted])
 if(source==='Company site')return j.board==='daily'&&!Object.values(boards).some(site=>name===site||name.endsWith('.'+site))
 return false
}
export function goes(q:Query,j:Role,now=Date.now()){
 if(!locationOK(q.city,j.location)||q.mode!==base.mode&&j.mode!==q.mode)return false
 if(!sourceOK(q.source,j))return false
 if(q.score!==base.score&&j.score<parseInt(q.score)||q.email&&!applyEmail(j))return false
 if(!experienceOK(q.experience,j)||!listedWithin(j.posted,q.age,now))return false
 if(q.titles&&!any(norm(j.title),q.titles)||q.company&&!any(norm(j.company),q.company))return false
 if(q.search||q.skills){
 const content=norm(j.title+' '+j.description)
 if(!parts(q.skills).every(t=>contains(content,t)))return false
 const text=content+' '+norm(j.company+' '+j.location+' '+j.mode)
 if(!norm(q.search).split(' ').filter(Boolean).every(w=>contains(text,w)))return false
 }
 return true
}
export function byDate(a:Role,b:Role){
 return (b.posted||0)-(a.posted||0)||(b.checked||0)-(a.checked||0)||a.title.localeCompare(b.title)||a.company.localeCompare(b.company)||a.id.localeCompare(b.id)
}
export function searchTerms(q:Query,key:string){
 if(!searchBoards.includes(key)||q.source!==base.source&&q.source!==boards[key][1])return []
 if(key==='himalayas'&&q.mode!==base.mode&&q.mode!=='Remote')return []
 const titles=parts(q.titles)
 const terms=titles.length?titles:[q.search||parts(q.skills)[0]||parts(q.company)[0]||(key==='himalayas'?'jobs':'')]
 return [...new Set(terms.filter(t=>!/@|https?:|(?:\d[ -]?){8}/i.test(t)).map(v=>v.slice(0,75)))].slice(0,6)
}
export function remoteTerms(q:Query){return searchTerms(q,'himalayas')}
export function applied(q:Query){
 return (Object.keys(base) as (keyof Query)[]).filter(k=>q[k]!==base[k]).map(k=>{
 const label={titles:'Job titles',company:'Company',skills:'Skills',search:'Keywords'}[k as 'titles'|'company'|'skills'|'search']
 const text=k==='hidden'?'Hidden jobs':k==='email'?'Email applications':String(q[k])
 return {key:k,text:label?label+' · '+text:text}
 })
}
