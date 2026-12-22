import machine from '../model/role_model.json'
import {atsSkills,resumeSkills,soft} from './skill-lexicon'
import {paymentWarning,type Job,type Track} from './jobs'
import type {Role} from './match'
import {textIndex} from './lab'

export const tracks:Record<string,string>={
 analytics:'Data & BI',pipelines:'Data engineering',ai:'AI & ML',software:'Backend & full stack',interfaces:'Web & mobile',
 cloud:'Cloud & DevOps',testing:'Software testing',security:'Cybersecurity',support:'IT support',enterprise:'Enterprise apps',other:'Other titles',unsure:'Needs review'
}
const matrix:Record<string,number[]>=machine.terms
const cache=new Map<string,ReturnType<typeof infer>>()
function infer(title:string){
 const counts=new Map<string,number>()
 function put(k:string){if(Object.hasOwn(matrix,k))counts.set(k,(counts.get(k)||0)+1)}
 for(const word of title.toLowerCase().match(/[a-z0-9+#]+/g)||[]){
 put('w:'+word)
 const token='^'+word+'$'
 for(const n of [3,4])for(let i=0;i<=token.length-n;i++)put(token.slice(i,i+n))
 }
 const scores=machine.intercept.map(()=>0)
 let ss=0
 for(const [term,n] of counts){
 const w=matrix[term],x=w[0]*(1+Math.log(n));ss+=x*x
 for(let c=0;c<scores.length;c++)scores[c]+=x*w[c+1]
 }
 for(let c=0;c<scores.length;c++)scores[c]=scores[c]/(Math.sqrt(ss)||1)+machine.intercept[c]
 const order=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a])
 const gap=scores[order[0]]-scores[order[1]]
 const label=machine.classes[order[0]]
 return {scores,gap,label,group:ss&&gap>=machine.minMargin?label:'unsure'}
}
export function classify(title:string){
 let r=cache.get(title)
 if(!r){if(cache.size>8000)cache.clear();r=infer(title);cache.set(title,r)}
 return r
}
const extras='dbt|Linux|REST|GraphQL|Redis|Next.js|React Native|Golang|Rust|Kotlin|Swift|Android|iOS|Jetpack Compose|Flutter|Redux|Tailwind|Playwright|Cypress|Appium|Postman|TestNG|Pytest|JUnit|Robot Framework|ETL|MLflow|LLMs|MLOps|Computer vision|Deep learning|NLP|OpenCV|Transformers|Vector databases|LLM evaluation|FastAPI|ELT|Data pipelines|IaC|Terraform|Ansible|Kubernetes|Jenkins|Grafana|Prometheus|Splunk|GitHub Actions|Bash|PowerShell|CI/CD|Networking|TCP/IP|DNS|ITIL|Active Directory|Windows Server|SAP|ABAP|APEX|SOQL|Oracle Fusion|SIEM|SOC|IAM|Incident response|Vulnerability management|Endpoint security|Spark|Databricks|BigQuery|Tableau|DAX|Data modelling|Data visualization|REST APIs|Java|Spring Boot|Kafka|RabbitMQ'.split('|')
const esc=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const signatures=extras.map(x=>[x,new RegExp('(?:^|[^a-z0-9])'+esc(x)+'(?=$|[^a-z0-9])','i')] as const)
const squash=(x:string)=>x.toLowerCase().replace(/\s+/g,' ').trim()
function unique(list:string[]){
 const m=new Map<string,string>()
 for(const x of list)if(x.trim()&&!m.has(squash(x)))m.set(squash(x),x.trim())
 for(const [short,long] of [['rest','rest apis'],['bash','shell scripting'],['data visualization','data visualisation'],['llms','generative ai'],['data pipelines','etl'],['elt','etl']])if(m.has(long))m.delete(short)
 return [...m.values()]
}
export function itSkills(raw:string,resume=false){
 const s=raw.replace(/\b(?:no (?:prior )?(?:experience|knowledge|proficiency)(?: in| with| of)?|currently learning|plan(?:ning)? to learn|never used|no exposure to|no)\s+[^.;\n]+/gi,' ')
 return unique([...(resume?resumeSkills(s):atsSkills(s)).filter(k=>!soft.has(k)),...signatures.filter(([,x])=>x.test(s)).map(([k])=>k)])
}
export function knownSkills(s:string){
 const values=s.split(/[,;\n]/).map(x=>x.trim()).filter(x=>x&&x.length<=48&&!/@|https?:|(?:\d[ -]?){8}/i.test(x))
 return unique([...itSkills(s,true),...values.filter(x=>!itSkills(x,true).length)]).slice(0,100)
}
const featureStore=new WeakMap<Job,string[]>()
export function technical(j:Job){
 let a=featureStore.get(j)
 if(!a){a=itSkills(j.title+'\n'+j.description);featureStore.set(j,a)}
 return a
}
function vector(job:Job){
 const keys=['group/'+classify(job.title).group,...technical(job).slice(0,32).map(s=>'skill/'+s)]
 if(job.mode)keys.push('mode/'+job.mode)
 return new Map(keys.map(k=>[k,1/Math.sqrt(keys.length)] as const))
}
const dot=(w:Map<string,number>,v:Map<string,number>)=>{let n=0;for(const [k,x] of v)n+=x*(w.get(k)||0);return n}
// Pairwise logistic ranking with L2 regularisation, using explicit votes alone.
// Fit on at most 32 examples per side. Contributions never override hard filters.
export function preferences(history:Pick<Track,'job'|'interest'|'voted'>[]){
 const ordered=history.filter(t=>t.interest).sort((a,b)=>(b.voted||0)-(a.voted||0))
 const pos=ordered.filter(t=>t.interest===1).slice(0,32).map(t=>vector(t.job))
 const neg=ordered.filter(t=>t.interest===-1).slice(0,32).map(t=>vector(t.job))
 const weights=new Map<string,number>()
 if(pos.length&&neg.length)for(let epoch=0;epoch<36;epoch++){
 const grad=new Map<string,number>()
 const a=pos.map(v=>dot(weights,v)),b=neg.map(v=>dot(weights,v))
 function add(v:Map<string,number>,factor:number){for(const [k,x] of v)grad.set(k,(grad.get(k)||0)+x*factor)}
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
 const d=1/(1+Math.exp(a[i]-b[j]))/(a.length*b.length)
 add(pos[i],d);add(neg[j],-d)
 }
 for(const [k,d] of grad)weights.set(k,.94*(weights.get(k)||0)+.8*d)
 }
 return {likes:pos.length,skips:neg.length,active:!!(pos.length&&neg.length),boost:(j:Job)=>weights.size?Math.round(10*Math.tanh(dot(weights,vector(j)))):0}
}
export type MatchInput={skills:string[],years:number|null,goals:string}
export function recommend(jobs:Role[],input:MatchInput,learned:ReturnType<typeof preferences>){
 return prepareJobs(jobs)(input,learned)
}
export function prepareJobs(jobs:Role[]){
 const seen=new Set<string>()
 const records=jobs.filter(j=>{
 if(j.expired||paymentWarning(j.description))return false
 const key=squash([j.title,j.company,j.location,j.url.split('?')[0]||j.description].join('|'))
 if(seen.has(key))return false
 seen.add(key);return true
 })
 const search=textIndex(records.map(j=>j.title+' '+j.title+' '+j.description))
 return (input:MatchInput,learned:ReturnType<typeof preferences>)=>{
 const have=new Set(input.skills.map(squash))
 const goals=input.goals.split(',').map(x=>squash(x)).filter(Boolean)
 const families=goals.map(v=>classify(v).group).filter(v=>!['other','unsure'].includes(v))
 const custom=input.skills.filter(s=>!itSkills(s).length&&s.length>=2).map(s=>[s,new RegExp('(?:^|[^a-z0-9+#])'+esc(s)+'(?=$|[^a-z0-9+#])','i')] as const)
 const sims=search(input.skills.join(' ')+' '+input.goals)
 const rows=records.map((job,i)=>{
 const group=classify(job.title).group
 const text=job.title+' '+job.description
 const terms=unique([...technical(job),...custom.filter(([,re])=>re.test(text)).map(([k])=>k)])
 const matched=terms.filter(x=>have.has(squash(x))),missing=terms.filter(x=>!have.has(squash(x)))
 const coverage=terms.length?matched.length/terms.length:0
 const experience=input.years===null||job.years.min===null?null:input.years>=job.years.min
 const title=goals.some(k=>squash(job.title).includes(k))?1:families.includes(group)?.7:0
 const boost=learned.boost(job)
 const den=(input.skills.length?75:0)+(goals.length?15:0)+(input.years!==null?10:0)
 const skillPoints=input.skills.length?60*coverage:0
 const semantic=input.skills.length?15*sims[i].similarity:0
 const quality=input.years===null?0:experience===null?5:experience?10:0
 const base=den?(skillPoints+semantic+15*title+quality)*100/den:0
 const score=den?Math.max(0,Math.min(100,Math.round(base+boost))):null
 return {job,group,terms,matched,missing,coverage,experience,boost,score,base:Math.round(base),similarity:sims[i].similarity,overlap:sims[i].terms,title}
 })
 return rows.sort((a,b)=>(b.score??b.boost)-(a.score??a.boost)||(b.job.posted||0)-(a.job.posted||0)||a.job.title.localeCompare(b.job.title))
 }
}
export type PickRow=ReturnType<typeof recommend>[number]
export const meets=(r:PickRow,extra='')=>r.terms.length>0&&(r.matched.length+Number(r.missing.includes(extra)))/r.terms.length>=.7
export function opportunities(rows:PickRow[]){
 const counts=new Map<string,{name:string,count:number,gain:number}>()
 for(const r of rows)for(const k of r.missing){
 const item=counts.get(k)||{name:k,count:0,gain:0}
 item.count++;if(!meets(r)&&meets(r,k))item.gain++
 counts.set(k,item)
 }
 return [...counts.values()].sort((a,b)=>b.gain-a.gain||b.count-a.count||a.name.localeCompare(b.name))
}
export function shortlistCSV(rows:PickRow[]){
 const quote=(x:unknown)=>{let s=String(x??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 return '\uFEFF'+[['Title','Company','Location','Category','Match index','Skills found','Missing terms','Skill coverage','Below stated minimum','Preference adjustment','Source','URL'],...rows.map(r=>[r.job.title,r.job.company,r.job.location,tracks[r.group],r.score,r.matched.join(', '),r.missing.join(', '),r.terms.length?r.coverage.toFixed(4):'',r.experience===null?'Unknown':r.experience?'No':'Yes',r.boost,r.job.source,r.job.url])].map(a=>a.map(quote).join(',')).join('\r\n')
}
