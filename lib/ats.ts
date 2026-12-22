import type {Job,Profile} from './jobs'
import {defaults} from './jobs'
import {atsSkills,resumeSkills,tools} from './skill-lexicon'

// This is an editable, contact-free starting draft. The uploaded document stays in the browser.
export function profileDraft(p:Profile) {
 if(p!==defaults)return [p.name,'','Summary',p.summary,'','Skills',p.skills].join('\n')
 return [p.name,'','Summary',p.summary,'','Skills',p.skills,'','Experience','Example reporting team | Jan 2023 – Dec 2024','• Built weekly Tableau dashboards for the operations team.','• Validated order records in SQL and identified duplicate entries.','• Prepared Excel reports for three regional meetings.','','Education','Example degree'].join('\n')
}
export type Tier='Required'|'Mentioned'|'Preferred'|'Custom'
export type Term={keys:string[],tier:Tier,weight:number,context:string}
export type Evidence=Term&{state:'Proven'|'Listed'|'Missing',line:string,lineNo:number}
const headers=/^(?:professional (?:experience|summary|profile|background)|(?:work|employment|career|relevant|industry) (?:experience|history)|experience|academic background|academics|education(?: (?:and|&) certifications)?|qualifications|certifications?|(?:core |key |technical |professional |soft )?(?:skills|competencies)|tech stack|technologies|profile|summary|(?:key |selected |academic |personal )?(?:projects|highlights|achievements)|training|internships?|languages|awards|volunteering|publications|objective|contacts?|work samples|links)\s*:?$/i
export const isHeading=(s:string)=>headers.test(s.trim())
const bullet=/^\s*(?:[•●▪◦‣*–\-]|[0-9]{1,2}[.)])\s*/
const action=/\b(?:achieved|acquired|administered|advised|analysed|analyzed|applied|audited|automated|boosted|built|cleaned|closed|coached|collaborated|completed|conducted|configured|contributed|coordinated|created|cut|decreased|defined|delivered|deployed|designed|developed|diagnosed|directed|documented|drove|evaluated|executed|extracted|generated|grew|handled|identified|implemented|improved|increased|integrated|investigated|launched|led|maintained|managed|mapped|measured|migrated|modelled|modeled|monitored|negotiated|optimised|optimized|organised|organized|owned|partnered|performed|planned|prepared|presented|processed|produced|provided|queried|reconciled|reduced|resolved|reviewed|saved|scaled|secured|shipped|sold|streamlined|supported|tested|tracked|trained|transformed|translated|used|validated|verified|wrote|worked|build|manage|analyse|analyze|monitor|lead|prepare|design|develop|support|maintain|implement|deliver|create|track|use|automate)\b/i
const impact=/\b(?:cut|increase[ds]?|increasing|lowered|result(?:ed|ing) in|improv(?:e[ds]?|ing)|boosted|grew|saved|saving|reduc(?:e[ds]?|ing)|decreas(?:e[ds]?|ing)|prevented|eliminated|enabled|resolved|shortened|accelerated|doubled|tripled|to help|so that|achieved|identified|uncovered|streamlin(?:ed|ing)|to support|led to)\b/i
const metric=/(?:[₹$€£]\s*\d|\d[\d,.]*\s*(?:%|x\b|k\b|m\b|million|thousand|lakh|crore|seconds?|mins?|minutes?|hours?|days?|weeks?|months?|users?|customers?|clients?|accounts?|reports?|employees?|tables?|pipelines?|rows?|requests?|projects?|people|tickets?|dashboards?|records?|datasets?|teams?|stores?|regions?|queries|transactions?|sites?|calls?|leads?))/i
const ignored=/\b(?:equal opportunity|affirmative action|sexual orientation|gender identity|national origin|accommodation|disabilit(?:y|ies)|candidate privacy|privacy (?:notice|policy)|personal data|hiring process|pay range|salary range|veteran status|life insurance|medical insurance|data protection|recruitment fraud|cookie policy|do not apply|use (?:of )?(?:ai|artificial intelligence) tools)\b/i
const optional=/\b(?:nice[ -]to[ -]haves?|good[ -]to[ -]haves?|preferred|preferably|desirable|optional|a plus|bonus|good to have|advantageous|an advantage|ideally|added advantage)\b/i
const required=/\b(?:must(?:[ -]haves?)?|essential|required|requirements?|mandatory|strong|minimum|proficien\w*|expertise|need to have|requires?)\b/i
const noNeed=/\b(?:not (?:needed|required|necessary)|no (?:prior )?(?:knowledge|experience) (?:of|in|with)|don't need|not a requirement)\b/i
function lines(s:string){return s.replace(/\r/g,'').split(/\n+|[!?;]\s+|[.]\s+(?=[A-Z0-9])|\s+[•●▪]\s+/).map(x=>x.replace(bullet,'').trim()).filter(Boolean)}
export const clean=(s:string)=>s.replace(bullet,'').trim()
const esc=(v:string)=>v.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
function includesTerm(s:string,key:string){return new RegExp('(^|[^a-z0-9])'+esc(key)+'(?=$|[^a-z0-9])','i').test(s)}
const native=[...tools,'DAX','SQL','Excel','Power BI','Tableau','Looker','Python','R','Java','Scala','GCP','AWS','Azure','dbt','Snowflake','BigQuery','QlikView','Metabase','C++','Airflow','ETL','Spark','PySpark','JavaScript','TypeScript','Salesforce','HubSpot','SAP','Oracle','React','Angular','Vue','MySQL','PostgreSQL','SAS','SPSS']
function splitAlternatives(sentence:string,keys:string[]){
 const groups=keys.map(k=>[k])
 if(!/\bor\b/i.test(sentence))return groups
 const edges=new Map<string,string>()
 for(const k of keys.filter(k=>native.includes(k))){
 const parts=sentence.split(new RegExp('(^|[^a-z0-9])'+esc(k)+'\\s+(?:or|OR)\\s+','i'))
 if(parts.length===1)continue
 const next=keys.find(j=>j!==k&&native.includes(j)&&new RegExp('^'+esc(j)+'(?:$|[^a-z0-9])','i').test(parts.at(-1)!))
 if(next)edges.set(k,next)
 }
 for(const [x,y] of edges){
 const g=groups.find(a=>a.includes(x)),h=groups.find(a=>a.includes(y))
 if(g&&h&&g!==h){g.push(...h);groups.splice(groups.indexOf(h),1)}
 }
 return groups
}
export function requirements(j:Job,custom:string[]=[],ignore:string[]=[]){
 const terms:Term[]=[]
 let section:Tier='Mentioned'
 const manual=[...new Set(custom.map(s=>s.trim()).filter(Boolean))].slice(0,24)
 const clauses=lines(j.title+'\n'+j.description.replace(/\b((?:required|preferred|technical|soft|mandatory) skills|required|preferred|must[ -]haves?|nice[ -]to[ -]haves?|preferred qualifications|requirements?|tools(?: and tech(?:nologies)?)?|responsibilities)\s*:[ \t]*/gi,'\n$1:\n')).flatMap(s=>{
 // Keep lists such as "SQL, Python and R preferred" intact. Separate clauses
 // only when the qualifiers differ, or an explicit exclusion is attached.
 if((optional.test(s)&&required.test(s))||noNeed.test(s)){
 const parts=s.split(/(?:,\s*(?:(?:but|and|while|whereas)\s+)?|\s+(?:but|and|while|whereas)\s+)(?=(?:no (?:prior )?experience|(?:(?!(?:and|but|while|whereas)\b)[\w.+#\/-]+\s+){1,5}(?:preferred|optional|required|mandatory|a plus|not (?:required|needed)))\b)/i)
 if(parts.length>1){
 const out:string[]=[]
 let prefix=''
 for(const part of parts){
 if(!optional.test(part)&&!required.test(part)&&!noNeed.test(part)){prefix+=part+', ';continue}
 out.push((noNeed.test(part)&&prefix?'':prefix)+part)
 if(noNeed.test(part)&&prefix)out.push(prefix.slice(0,-2))
 prefix=''
 }
 if(prefix)out.push(prefix.slice(0,-2))
 return out
 }
 }
 return [s]
 })
 for(const s of clauses){
 if(ignored.test(s)||noNeed.test(s))continue
 if(s.length<65&&/^(?:required|required skills|qualifications|job requirements|minimum (?:qualifications|requirements)|what you need|essential skills|must.haves?|basic qualifications|skills required|requirements|mandatory skills|what you bring)\s*:?$/i.test(s)){section='Required';continue}
 if(s.length<65&&/^(?:preferred(?: qualifications| skills)?|nice.to.haves?|bonus(?: points)?|good to have|desirable(?: skills)?)\s*:?$/i.test(s)){section='Preferred';continue}
 if(s.length<65&&/^(?:soft skills|technical skills|tools(?: and tech(?:nologies)?)?|what you.?ll do|responsibilities|benefits|overview|about .+|the role|perks)\s*:?$/i.test(s)){section='Mentioned';continue}
 const tier:Tier=optional.test(s)?'Preferred':required.test(s)?'Required':section
 const weight=tier==='Required'?3:tier==='Preferred'?1:2
 const names=atsSkills(s).filter(x=>!ignore.includes(x))
 for(const group of splitAlternatives(s,names)){
 const dup=terms.find(t=>group.some(x=>t.keys.includes(x)))
 if(!dup)terms.push({keys:group,weight,tier,context:s})
 else if(dup.weight<weight||dup.weight===weight&&dup.keys.length>group.length)Object.assign(dup,{keys:group,weight,tier,context:s})
 }
 }
 for(const key of manual){
 if(!ignore.includes(key)&&!terms.some(t=>t.keys.some(x=>x.toLowerCase()===key.toLowerCase())))terms.push({keys:[key],context:lines(j.description).find(s=>includesTerm(s,key))||'Added by you',weight:2,tier:'Custom'})
 }
 return terms.sort((a,b)=>b.weight-a.weight)
}
export function inspectResume(text:string){
 const raw=text.replace(/\r/g,'').split('\n')
 let section=''
 const rows=raw.map((line,i)=>{
 const s=line.trim()
 if(isHeading(s))section=s.toLowerCase()
 const sectionOK=/experience|history|projects?|achievements?|highlights?|internships?|volunteer/i.test(section)||!section
 const proof=sectionOK&&clean(s).split(/\s+/).length>=5&&action.test(s)&&!isHeading(s)&&!/(?:\bno experience\b|currently learning|plan to learn|aspiring to|seeking to|wish to)/i.test(s)
 const keys=s&&!isHeading(s)?resumeSkills(s):[]
 return {line:s,keys,i,section,proof,result:proof&&impact.test(s),quantified:proof&&metric.test(s),bullet:bullet.test(line)}
 })
 const hasHeading=(r:RegExp)=>rows.some(v=>isHeading(v.line)&&r.test(v.line))
 const checks=[
 {name:'Email address',pass:/[\w+.-]+@[\w.-]+\.[a-z]{2,}/i.test(text),fix:'Add a professional email address under your name.'},
 {name:'Phone number',pass:/(?:^|[\s:|])(?:\+?\d{1,3}[-. ]?)?(?:\d{5}[-. ]?\d{5}|\(?\d{3,5}\)?[-. ]?\d{3,5}[-. ]?\d{3,5})(?!\d)/m.test(text.replace(/\b(?:19|20)\d\d\s*[-–—]\s*(?:19|20)\d\d\b/g,'')),fix:'Add a reachable phone number with your country code.'},
 {name:'Experience or projects heading',pass:hasHeading(/experience|history|projects?|internships?/i),fix:'Put Experience or Projects on a separate line above your work.'},
 {name:'Education section',pass:hasHeading(/education|qualifications|academic/i),fix:'Add an Education heading above your qualifications.'},
 {name:'Skills section',pass:hasHeading(/skills|competencies|tech stack|technologies/i),fix:'Add a clear Skills heading above the tools you use.'},
 {name:'Dates for work or projects',pass:rows.some(r=>/experience|projects?|history|internships?/i.test(r.section)&&/(?:19|20)\d\d\s*(?:[-–—]|to)\s*(?:[a-z.]+\s+)?(?:present|current|now|(?:19|20)\d\d)/i.test(r.line)),fix:'Give each job or project a date range, such as Mar 2024 – Jun 2026.'}
 ]
 const examples=new Map(rows.filter(r=>r.proof).map(r=>[clean(r.line).toLowerCase().replace(/\s+/g,' ').replace(/\.$/,''),r]))
 const count=examples.size
 const quantified=[...examples.values()].filter(x=>x.quantified).length
 const starts=[...examples.values()].filter(x=>action.exec(clean(x.line))?.index===0).length
 const results=[...examples.values()].filter(x=>x.result).length
 const words=text.trim()?text.trim().split(/\s+/).length:0
 const warnings:string[]=[]
 if(words<80)warnings.push('Very little text was found. Check that your document was read in full.')
 if(/\uFFFD|[\u0000-\u0008]|(?:\b[A-Z] ){5,}/.test(text))warnings.push('Some text looks garbled. Check the reading order and replace broken characters.')
 if(/(?:[^\s]+\s{5,}[^\s]+.*\s{5,}|\t.+\t)/.test(text))warnings.push('Multiple text columns may have merged. Check the order in the text preview.')
 if(/\[(?:add|insert|your|name|metric|company|result|number|impact|date|project|example)[^\]]*\]|\b(?:lorem ipsum|xxx+|TBD)\b/i.test(text))warnings.push('Replace placeholders before you apply.')
 if(count<rows.filter(r=>r.proof).length)warnings.push('Repeated statements found. Each work example should add something different.')
 return {rows,checks,count,quantified,results,words,warnings,starts}
}
export type Parsed=ReturnType<typeof inspectResume>
export function scoreResume(parsed:Parsed,terms:Term[]){
 const evidence:Evidence[]=terms.map(t=>{
 const matches=parsed.rows.filter(row=>t.keys.some(k=>row.keys.includes(k)||t.tier==='Custom'&&includesTerm(row.line,k)))
 const row=matches.find(r=>r.proof)||matches[0]
 return {...t,state:row?.proof?'Proven':row?'Listed':'Missing',line:row?.line||'',lineNo:row?.i??-1}
 })
 const sum=(state:string)=>evidence.filter(x=>x.state===state).reduce((n,x)=>n+x.weight,0)
 const total=terms.reduce((n,x)=>n+x.weight,0)
 const sections=parsed.checks.filter(v=>v.pass).length
 const parts=[
 {label:'Job keywords',max:45,n:Math.round(45*(sum('Proven')+sum('Listed'))/(total||1))},
 {label:'Evidence in context',max:25,n:Math.round(25*sum('Proven')/(total||1))},
 {label:'Impact & outcomes',max:15,n:Math.min(5,parsed.count*2)+Math.min(5,parsed.results*3)+Math.min(5,parsed.quantified*3)},
 {label:'Structure & contact',max:15,n:Math.round(15*sections/parsed.checks.length)}
 ]
 const score=terms.length>0&&parsed.words>=24?parts.reduce((n,x)=>n+x.n,0):null
 return {evidence,score,parts,proven:evidence.filter(v=>v.state==='Proven'),listed:evidence.filter(v=>v.state==='Listed'),missing:evidence.filter(v=>v.state==='Missing')}
}
export type Analysis=ReturnType<typeof scoreResume>
export function skillLabel(t:Term){return t.keys.join(' or ')}
export function proofRank(parsed:Parsed,analysis:Analysis){
 return parsed.rows.filter(r=>r.proof).map(r=>({...r,relevance:analysis.evidence.filter(x=>x.keys.some(k=>r.keys.includes(k)||x.tier==='Custom'&&includesTerm(r.line,k))).reduce((n,t)=>n+t.weight,0)})).sort((a,b)=>b.relevance-a.relevance||Number(b.quantified)-Number(a.quantified)||a.i-b.i)
}
// Reorder only contiguous lists. Preserve employer boundaries and every original statement.
export function tailor(text:string,analysis:Analysis){
 const parsed=inspectResume(text)
 const proof=proofRank(parsed,analysis)
 const order=new Map(proof.map((r,i)=>[r.i,i]))
 const rows=text.split('\n')
 const weight=(x:string)=>analysis.evidence.filter(e=>e.keys.some(k=>includesTerm(x,k))).reduce((n,e)=>n+e.weight,0)
 for(let i=0;i<rows.length;i++){
 const r=parsed.rows[i]
 if(r.bullet&&r.proof){
 let end=i+1
 while(end<rows.length&&parsed.rows[end].bullet&&parsed.rows[end].proof)end++
 const items=Array.from({length:end-i},(_,idx)=>i+idx).sort((a,b)=>(order.get(a)??1e6)-(order.get(b)??1e6))
 rows.splice(i,end-i,...items.map(x=>rows[x]))
 i=end-1
 }else if(/skills|competencies/.test(r.section)&&!r.bullet&&rows[i].split(',').length>=3&&!rows[i].includes(':')){
 rows[i]=rows[i].split(',').map(a=>a.trim()).sort((a,b)=>weight(b)-weight(a)).join(', ')
 }
 }
 return rows.join('\n')
}
export function asEvidence(s:string){
 return clean(s).replace(/^(?:i (?:was )?)?responsible for (?:the )?(?:creation of|creating)\s+/i,'Created ').replace(/^(?:i )?(?:was responsible for |responsible for )?managing\s+/i,'Managed ').replace(/^worked on (?:the )?(?:development of|developing)\s+/i,'Developed ').replace(/^responsible for preparing\s+/i,'Prepared ').replace(/^helped (?:to )?/i,'Helped ').replace(/\s+in order to\s+/gi,' to ').replace(/\s+on a daily basis/gi,' daily').replace(/\s+on a weekly basis/gi,' weekly')
}
export function matchContext(job:Job){
 const body=lines(job.description).filter(s=>!ignored.test(s))
 const years=body.find(s=>/\b\d{1,2}\s*(?:\+|[-–]\s*\d{1,2})?\s*(?:years?|yrs?)\b/i.test(s)&&/\b(?:experience|worked|field|minimum|years? (?:of |in |with )|requires?|asks for|target[s]?|at least|prior)\b/i.test(s)&&!/\b(?:founded|since|serving|history|over the last|in business|company has|we have)\b/i.test(s))
 const qualification=body.find(s=>/\b(?:cgpa|bachelor|master.s|degree|graduates?|certification|licen[cs]e|diploma|visa sponsorship|work authori[sz]ation|notice period)\b/i.test(s))
 return [...new Set([years,qualification].filter(Boolean) as string[])].map(s=>s.slice(0,420))
}
