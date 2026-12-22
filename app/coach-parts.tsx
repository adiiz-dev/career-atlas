'use client'
import {useMemo,useState} from 'react'
import {ArrowUpDown,Check,ChevronDown,Clipboard,Compass,Download,FileText,FolderOpen,Lightbulb,MessageCircle,Plus,Search,Send,Upload,X} from 'lucide-react'
import {Brand,Modal,Select} from './widgets'
import {asEvidence,clean,inspectResume,proofRank,skillLabel,type Analysis,type Parsed} from '@/lib/ats'
import {resumeInventory} from '@/lib/gaps'
import {evaluateJobs,draftMessage,portfolio} from '@/lib/agent'
import {readResume,download} from '@/lib/resume-io'
import type {Profile,Track} from '@/lib/jobs'
import {practice,type Role} from '@/lib/match'

export type BaseResume={text:string,name:string,notices:string[]}
export function Uploader({base,done,close,forget,hasBase}:{base:BaseResume,done:(d:BaseResume)=>void,close:()=>void,forget:()=>void,hasBase:boolean}){
 const [reading,setBusy]=useState(false),[status,setStatus]=useState(''),[next,set]=useState<BaseResume>({name:'Pasted résumé',text:'',notices:[]})
 const skills=useMemo(()=>resumeInventory(inspectResume(next.text)),[next.text])
 async function load(file?:File){
 if(!file)return
 setBusy(true);setStatus('Reading your résumé…')
 try{const doc=await readResume(file);set({...doc,name:file.name});setStatus('Check the extracted text and line breaks before you continue.')}
 catch(e){set({name:'Pasted résumé',text:'',notices:[]});setStatus(e instanceof Error?e.message:'Unable to read this document. Paste the text instead.')}
 finally{setBusy(false)}
 }
 return <Modal title="Choose a résumé" close={close}><div className="stack">
 <p>Upload or paste the résumé you want to score. The coach keeps text on this device. The original file stays here and is never sent to employers by this tool.</p>
 <label className="file drop"><Upload/>Upload résumé<small>PDF, DOCX or TXT · 5 MB</small><input aria-label="Upload résumé file" type="file" accept=".docx,.pdf,.txt" disabled={reading} onChange={e=>load(e.target.files?.[0])}/></label>
 {status&&<small role="status">{status}</small>}{next.notices.map(n=><small key={n}>{n}</small>)}
 <label>{next.text?next.name:'Or paste your résumé'}<textarea maxLength={36000} disabled={reading} rows={8} value={next.text} placeholder="Your name, experience, skills, education…" onChange={e=>set({...next,text:e.target.value})}/></label>
 {!!next.text.trim()&&<details className="preview-terms"><summary>{skills.length} skills detected</summary><p>{skills.length?skills.map(r=>r.skill).join(' · '):'Check that the text includes your experience and skills.'}</p></details>}
 <button className="primary" disabled={reading||next.text.trim().split(/\s+/).length<24} onClick={()=>done({...next,text:next.text.trim()})}>Use as base résumé</button>
 <small>Use at least 24 words. This replaces the base for new jobs and starts a fresh draft for this role. Existing tailored drafts for other jobs stay separate.</small>
 <button className="secondary" onClick={()=>set(base)}><FileText/>Edit current base</button>
 {hasBase&&<button className="text" onClick={forget}>Clear local résumé and all drafts</button>}
 </div></Modal>
}
export function JobPicker({pool,history,close,pick,add,drafts}:{drafts:Set<string>,pool:Role[],history:Track[],close:()=>void,pick:(j:Role)=>void,add:()=>void}){
 const [term,query]=useState(''),[view,setView]=useState('All jobs'),[shown,show]=useState(24)
 const useful=new Set(history.filter(v=>v.saved||v.stage).map(v=>v.job.id))
 const jobs=pool.filter(j=>(view==='All jobs'||(view==='My drafts'?drafts.has(j.id):view==='Reviewed'?j.checked:useful.has(j.id)))&&term.trim().toLowerCase().split(/\s+/).every(w=>(j.title+' '+j.company+' '+j.location).toLowerCase().includes(w)))
 return <Modal title="Choose a target job" close={close}><div className="stack">
 <button className="secondary" onClick={add}><Plus/>Paste a job description</button>
 <label>Search openings<input type="search" placeholder="Company, job title or city" value={term} onChange={e=>{query(e.target.value);show(24)}}/></label>
 <div className="line"><small>{jobs.length} openings</small><Select value={view} options={['All jobs','Saved & tracked','Reviewed','My drafts']} label="Which openings" change={setView}/></div>
 <div className="job-picker">{jobs.slice(0,shown).map(j=><button key={j.id} onClick={()=>pick(j)}><Brand job={j}/><span>{j.title}<small>{j.company} · {j.location}</small></span></button>)}</div>
 {jobs.length>shown&&<button className="secondary" onClick={()=>show(shown+24)}>Show more openings</button>}
 {!jobs.length&&<p>No openings match. Try another search or paste the job above.</p>}
 </div></Modal>
}
export function Compare({pool,history,base,pick,close}:{pool:Role[],history:Track[],base:string,pick:(v:Role)=>void,close:()=>void}){
 const saved=new Set(history.filter(t=>t.saved||t.stage==='Preparing').map(t=>t.job.id))
 const [mode,view]=useState(saved.size?'Saved jobs':'Top matches')
 const list=useMemo(()=>pool.filter(j=>mode==='Saved jobs'?saved.has(j.id):mode==='Reviewed jobs'?j.checked:true).slice(0,mode==='Top matches'?12:40),[mode,pool,history])
 const {results,trends}=useMemo(()=>evaluateJobs(list,base),[list,base])
 return <Modal title="Compare your opportunities" close={close}><div className="stack">
 <p>Compare one base résumé across roles. Scores use the original requirements so every job is measured the same way.</p>
 <Select label="Compare jobs" options={['Top matches','Saved jobs','Reviewed jobs']} value={mode} change={view}/>
 <small>Comparing {list.length} jobs · Up to {mode==='Top matches'?12:40} per view</small>
 {!!trends.length&&<div className="tip"><h4><Lightbulb/>Where to focus</h4><p>{trends[0][0]} is missing from your base résumé and comes up in {trends[0][1]} of these {list.length} roles. {trends[0][1]>1?'A single relevant project could strengthen several applications.':'Check whether it is required before investing time.'}</p><div className="chips missing">{trends.slice(1).map(([label,n])=><span key={label}>{label} · {n}</span>)}</div></div>}
 {results.length?<div className="job-picker">{results.map(r=><button key={r.job.id} onClick={()=>pick(r.job)}><span className="compare-number">{r.score??'—'}</span><span>{r.job.title}<small>{r.job.company} · {r.job.location}</small><small>{r.topGap?'Check '+r.topGap:'Review requirements'}</small></span></button>)}</div>:<small>Save some active jobs in Discover, or choose another view.</small>}
 </div></Modal>
}
export function Builder({text,parsed,skill,commit,close}:{text:string,parsed:Parsed,skill:string,commit:(s:string)=>void,close:()=>void}){
 const [position,setPos]=useState(''),[task,setTask]=useState(''),[tool,setTool]=useState(skill),[result,setResult]=useState(''),[after,insert]=useState('')
 const rows=text.split('\n')
 const candidates=parsed.rows.filter(r=>r.line&&!/^.*@.*$/.test(r.line))
 const revise=(i:string)=>{setPos(i);setTask(i?asEvidence(rows[+i]).replace(/[.]$/,''):'');setResult('')}
 const t=task.trim().replace(/[.,;]$/,''),u=tool.trim().replace(/[.]$/,''),outcome=result.trim().replace(/[.]$/,'')
 const value=t+(u&&!t.toLowerCase().includes(u.toLowerCase())?' using '+u:'')+(outcome?'. '+outcome[0].toUpperCase()+outcome.slice(1):'')+'.'
 function save(){
 if(position)rows[+position]='• '+value
 else if(after)rows.splice(Number(after)+1,0,'• '+value)
 else return
 commit(rows.join('\n'))
 }
 return <Modal title="Build an evidence bullet" close={close}><div className="stack">
 <p>Use work you actually did. A result can be a decision, an improvement or a verified number.</p>
 <label>Start from<div className="select"><select value={position} onChange={e=>revise(e.target.value)}><option value="">Add a new bullet</option>{candidates.filter(r=>r.bullet||r.proof).map(r=><option value={r.i} key={r.i}>{clean(r.line).slice(0,96)}</option>)}</select><ChevronDown className="chev"/></div></label>
 {!position&&<label>Insert below<div className="select"><select value={after} onChange={e=>insert(e.target.value)}><option value="">Choose a job or project line</option>{candidates.map(r=><option key={r.i} value={String(r.i)}>{r.i+1}. {r.line.slice(0,96)}</option>)}</select><ChevronDown className="chev"/></div></label>}
 <label>What did you do?<textarea rows={3} placeholder="Investigated a change in identity-match counts" value={task} maxLength={600} onChange={e=>setTask(e.target.value)}/></label>
 <label>Tool or method (optional)<input value={tool} placeholder="BigQuery audit tables" maxLength={90} onChange={e=>setTool(e.target.value)}/></label>
 <label>What changed as a result? (optional)<textarea rows={2} value={result} placeholder="Describe a verified outcome in your own words" maxLength={350} onChange={e=>setResult(e.target.value)}/></label>
 {t&&<div className="tip"><h4>Preview</h4><p>{value}</p></div>}
 <button className="primary" disabled={t.length<10||!position&&!after} onClick={save}>{position?'Replace bullet':'Insert bullet'}</button>
 </div></Modal>
}
export function Messages({j,p,report,parsed,close,initial='Referral'}:{j:Role,p:Profile,report:Analysis,parsed:Parsed,close:()=>void,initial?:string}){
 const [mode,setMode]=useState(initial),[edits,set]=useState<Record<string,string>>({}),[status,hint]=useState('')
 const name=parsed.rows.find(r=>r.line)?.line||p.name
 const body=edits[mode]??draftMessage(mode,j,/[@|:]|\d/.test(name)||name.length>60?p.name:name,report,parsed)
 return <Modal title="Outreach drafts" close={close}><div className="stack">
 <div className="questions">{['Referral','Cover letter','Introduction','Follow-up'].map(m=><button key={m} className={m===mode?'chosen':''} onClick={()=>{hint('');setMode(m)}}>{m}</button>)}</div>
 <label>{j.company} · {j.title}<textarea rows={11} value={body} onChange={e=>set({...edits,[mode]:e.target.value})}/></label>
 <small>{mode==='Follow-up'?'Only use this after you have submitted an application. ':''}Check the name, role and claims before using this draft. Nothing is sent.</small>
 <div className="actions"><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(body);hint('Copied to clipboard.')}catch{hint('Select the draft and copy it manually.')}}}><Clipboard/>Copy draft</button><button className="secondary" onClick={()=>download('Career-Atlas-'+mode.replace(' ','-')+'.txt',body)}><Download/>Download</button></div>
 {status&&<small role="status">{status}</small>}
 {mode==='Referral'&&<a className="text" target="_blank" rel="noreferrer" href={'https://www.linkedin.com/search/results/people/?keywords='+encodeURIComponent(j.company+' recruiter')}>Search LinkedIn for recruiters at {j.company}</a>}</div></Modal>
}
export function Ask({j,p,report,parsed,close}:{j:Role,p:Profile,report:Analysis,parsed:Parsed,close:()=>void}){
 const [q,type]=useState(''),[response,answer]=useState('')
 const examples=['What should I improve first?','Do I meet the experience requirement?','Which example should I lead with?','Give me an interview question','What should I build?']
 function ask(prompt:string){
 type(prompt)
 const s=prompt.toLowerCase()
 const term=report.evidence.find(e=>e.keys.some(k=>k.length>1&&s.includes(k.toLowerCase())))
 const best=proofRank(parsed,report).find(r=>r.relevance)
 const plan=portfolio(j,report),topic=term?.keys[0]||report.missing[0]?.keys[0]
 const qs=practice(j),sample=qs.find(x=>x.topic===topic)||qs.find(x=>x.topic==='Company case')||qs[1]
 let a=''
 if(/interview|test me|question|practi[cs]e/.test(s))a=sample.question+'\n\n'+sample.tip
 else if(/portfolio|sample|project|build/.test(s))a=plan.title+'\n\n'+plan.steps.join(' ')
 else if(term)a=skillLabel(term)+' · '+term.state+'\n\nThe job says “'+term.context+'”\n\n'+(term.line?'Your résumé says “'+term.line+'”':'No matching evidence was found in your text.')+'\n\n'+(term.state==='Listed'?'Add one example of using this skill for a concrete task.':term.state==='Proven'?'Prepare to explain your contribution and how you checked the result.':'If you have no experience with it, practise first and keep it off your skills list.')
 else if(/experience|qualify|eligible|years|should i apply/.test(s))a=(j.years.min==null?'No clear minimum years were found.':'Your profile lists '+p.years+' years. The posting mentions '+j.years.text+'. '+(j.years.min>p.years?'This may be a stretch.':'Your total years meet the detected minimum.'))+' Check the original for role-specific experience, qualifications and location. The estimate cannot establish eligibility.'
 else if(/example|strong|lead with|highlight/.test(s))a=best?'Start with this example from your résumé.\n\n“'+clean(best.line)+'”\n\nExplain what you personally did, how you checked your work and who used the result.':'No strong example was found. Add a true work or project bullet related to a listed requirement.'
 else if(/gap|miss|improve|score|weak|first|prioriti/.test(s))a=(report.listed.length?'Add a real work example for '+skillLabel(report.listed[0])+'. ':'')+(report.missing.length?'Review '+report.missing.slice(0,4).map(skillLabel).join(', ')+'. ':'')+(parsed.quantified?'Use a concrete outcome where it helps explain your contribution.':'Look for a real number that documents your impact.')+' '+(parsed.checks.find(c=>!c.pass)?.fix||'')
 else if(/salary|ctc|pay range|package/.test(s))a=j.description.split(/[.\n]/).find(x=>/₹|LPA|INR\s*[0-9]/i.test(x))||'I couldn’t identify an INR salary in the description. Ask the recruiter about the fixed and variable parts of the CTC.'
 else a='Ask about a skill in this listing, your strongest example, experience, missing skills or interview preparation. I use the current résumé, job and profile only.'
 answer(a)
 }
 return <Modal title="Ask your coach" close={close}><div className="stack"><p>{j.title} · {j.company}</p>
 <div className="questions">{examples.map(x=><button key={x} className={x===q?'chosen':''} onClick={()=>ask(x)}>{x}</button>)}</div>
 <form className="stack" onSubmit={e=>{e.preventDefault();ask(q)}}><label>Ask about this application<input value={q} maxLength={400} onChange={e=>type(e.target.value)} placeholder="How do I show my SQL experience?"/></label>
 <button disabled={!q.trim()} className="primary"><MessageCircle/>Ask coach</button></form>
 {response&&<div className="tip" role="status"><p style={{whiteSpace:'pre-line'}}>{response}</p></div>}
 <small>Answers use local rules and excerpts from your job, profile and résumé. Check the original before applying.</small></div></Modal>
}
