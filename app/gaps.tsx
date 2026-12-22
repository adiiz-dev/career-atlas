'use client'
import {useState} from 'react'
import {BookOpen,Check,ChevronRight,Download,ExternalLink,FileSearch,GraduationCap,ListChecks,Plus,RotateCcw} from 'lucide-react'
import type {Analysis,Parsed} from '@/lib/ats'
import {categories,checklist,resumeInventory,type Gap,type Selections} from '@/lib/gaps'
import {planFor,resource,type Plan} from '@/lib/learning'
import {download} from '@/lib/resume-io'
import {Modal} from './widgets'

type Props={
 title:string,description:string,parsed:Parsed,gap:Gap,choices:Selections,
 update:(s:Selections)=>void,go:(mode:string,skill?:string)=>void,
 addTerm:(s:string)=>boolean
}

export function GapOverview({gap,show}:{gap:Gap,show:()=>void}){
 const label=gap.percent==null?'Review job skills':gap.percent+'% skill readiness'
 return <button className="gap-link" onClick={show}><span><GraduationCap/>{label}</span>
 <span>{gap.hidden.length?gap.hidden.length+' to document':gap.missing.length?'Plan your learning':'Review skills'}<ChevronRight/></span></button>
}

export function ScoreChecks({parsed,report,close,go}:{parsed:Parsed,report:Analysis,close:()=>void,go:(s:string)=>void}){
 const result=checklist(parsed,report)
 const line=(label:string,list:{key:string}[])=>list.length?<p><strong>{label}</strong> · {list.map(t=>t.key).join(', ')}</p>:null
 return <Modal title="ATS checklist" close={close}><div className="stack checklist">
 <div className="line"><h3>Checklist estimate</h3><strong className="gap-number">{result.score??'—'} / 100</strong></div>
 <p>This second check focuses on keywords and formatting. The main ATS score also rewards evidence in your work examples. Neither estimates your chance of being hired.</p>
 {result.score===null?<p className="caution">Add at least 24 words of résumé text and a core or preferred keyword for this check.</p>:result.limited&&<p className="caution">Only {parsed.words} words found. This total is capped at 20 until at least 100 words can be read.</p>}
 <div className="bars">{result.parts.map(p=><div key={p.label}><div className="line"><span>{p.label}</span><b>{p.n} <i>/ {p.max}</i></b></div><div className="meter"><span style={{width:p.n/p.max*100+'%'}}/></div></div>)}</div>
 <div><h4>Core skills · {result.hit.length} of {result.core.length}</h4>
 {line('Found',result.hit)}{line('Missing',result.missing)}
 {!!result.nice.length&&<><h4>Preferred · {result.bonus.length} of {result.nice.length}</h4>{line('Found',result.bonus)}{line('Missing',result.optional)}</>}
 </div>
 <div><h4>Résumé checks</h4><p>{parsed.words} words · {parsed.starts} action-led examples · {parsed.quantified} measurable examples</p>
 {result.tips.length?<ul>{result.tips.map(t=><li key={t}>{t}</li>)}</ul>:<p>Review your strongest example and confirm your contact details.</p>}</div>
 <details><summary>How the points add up</summary>
 <p>Core keywords count for 80% and preferred keywords for 20% of the 50 keyword points. If only one group exists it takes the full weight. Soft skills and other mentions are excluded. Alternatives count once.</p>
 <p>Four heading checks cover experience, education, skills and projects or summary. Contact points come from email (4), phone (3) and a LinkedIn or GitHub profile (3).</p>
 <p>Each quantified example earns 2 points up to 8. A leading action verb earns 1 per distinct work example up to 7. Readable text earns 4. Length earns 6 for 250–900 words, 3 for 150–249 or 901–1,200, otherwise 0. These are editing guidelines.</p></details>
 <div className="actions"><button className="primary" onClick={()=>{close();go('Edit résumé')}}>Edit résumé</button><button className="secondary" onClick={()=>{close();go('Gaps')}}>Review skill gaps</button></div></div></Modal>
}

async function localDraft(payload:{description:string}|{skill:string}){
 const response=await fetch('/api/learning',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 if(!response.ok)throw Error('Local model unavailable')
 return response.json()
}

export function SkillGaps({title,description,parsed,gap,choices,update,go,addTerm}:Props){
 const [visible,show]=useState(false),[selected,select]=useState<Record<string,string>>({})
 const [busy,wait]=useState(''),[message,tell]=useState(''),[suggestions,setSuggestions]=useState<{name:string,group:string}[]>([])
 const [generated,save]=useState<Record<string,Plan>>({})
 const local=typeof document!=='undefined'&&!!document.documentElement.dataset.scope
 const extracted=resumeInventory(parsed)
 const path=gap.missing.map(t=>{
 const skill=Object.hasOwn(selected,t.key)&&t.keys.includes(selected[t.key])?selected[t.key]:t.keys[0]
 const gen=Object.hasOwn(generated,skill)?generated[skill]:null
 return {t,skill,gen,plan:gen||planFor(skill,title),link:resource(skill)}
 })
 const weeks=path.reduce((sum,x)=>sum+x.plan.weeks,0)
 const savePlan=()=>download('Career-Atlas-learning-plan.txt',[title, weeks+' weeks of part-time study, estimated',...path.map(({skill,plan,link},i)=>[(i+1)+'. '+skill+' · '+plan.weeks+' weeks',...plan.steps.map((s,j)=>(j+1)+') '+s),link.name,link.url].join('\n'))].join('\n\n'))
 async function draft(skill=''){
 wait(skill||'Reading');tell('')
 try{
 if(skill){const plan=await localDraft({skill}) as Plan;save(x=>({...x,[skill]:plan}));tell('Updated the '+skill+' plan. Review the model’s suggestions before using them.')}
 else {
 const data=await localDraft({description}) as {name:string,group:string}[]
 const known=new Set(gap.rows.flatMap(t=>t.keys.map(x=>x.toLowerCase())))
 const list=data.filter((t:{name:string})=>!known.has(t.name.toLowerCase()))
 setSuggestions(list);tell(list.length?'Review the additional terms. Add only genuine job requirements.':'No additional terms found in the description.')
 }
 }catch{tell('Local AI could not return a usable answer. Check Ollama and qwen2.5:3b. The built-in analysis and plans are still available.')}
 finally{wait('')}
 }
 function reveal(){
 show(true)
 requestAnimationFrame(()=>document.getElementById('skill-path')?.scrollIntoView({block:'start'}))
 }
 return <div className="gaps">
 <div className="line"><h2>Skill gaps</h2><button className="soft" onClick={()=>go('Terms')}><Plus/>Edit terms</button></div>
 <p className="lede">Tick what you can do. We preselect skills found in your résumé. Your choices only affect readiness and the learning plan.</p>
 <section className="gap-progress">
 <div className="line"><div><h3>Skill readiness</h3><p>{gap.core.length?gap.covered+' of '+gap.core.length+' core skill groups':'No core skills identified'}</p></div><strong className="gap-number" aria-live="polite">{gap.percent==null?'—':gap.percent+'%'}</strong></div>
 {gap.percent!=null&&<div className="meter"><span style={{width:gap.percent+'%'}}/></div>}
 <p>Includes must-haves, tools and your added terms. Alternatives count once. Preferred skills, soft skills and other mentions are for review.</p>
 {!!path.length&&<button className="primary" onClick={reveal}><BookOpen/>{visible?'View':'Build'} learning plan</button>}
 {gap.percent===100&&<p><b>All core groups checked.</b> Review the examples you can discuss at interview.</p>}
 </section>
 <details className="inventory"><summary><FileSearch/>Skills on this résumé <b>{extracted.length}</b></summary>
 {extracted.length?<><p>These terms include skills beyond this job. Open a skill to check its source. SQL also covers recognised SQL dialects.</p>
 {extracted.map(r=><details key={r.skill}><summary>{r.skill}<small>{r.proof?'Work example':'Mention'} · Line {r.index+1}</small></summary><p>{r.line}</p></details>)}</>:<p>No recognised skills. Check the uploaded text in the résumé editor.</p>}</details>
 {!!gap.hidden.length&&<div className="gap-note"><h4>Known but missing from your résumé</h4><p>Add an example only if you can explain what you did.</p>
 {gap.hidden.map(t=><div key={t.key} className="line"><strong>{t.key}</strong><button className="text" onClick={()=>t.keys.length===1?go('Build bullet',t.keys[0]):go('Edit résumé')}>Add evidence</button></div>)}</div>}
 {!!gap.review.length&&<p className="caution">Review these résumé mentions before applying. You marked them as unfamiliar. {gap.review.map(t=>t.key).join(', ')}</p>}
 <div className="line gap-top"><h3>Job skills</h3>{!!Object.keys(choices).length&&<button className="text" onClick={()=>update({})}><RotateCcw/>Reset checks</button>}</div>
 {categories.map(group=>{
 const items=gap.rows.filter(t=>t.group===group)
 if(!items.length)return null
 return <fieldset key={group}><legend>{group} · {items.length}</legend>
 {items.map(t=><div className="gap-row" key={t.key}>
 <label><input type="checkbox" checked={t.known} onChange={e=>update({...choices,[t.key]:e.currentTarget.checked})}/><span>{t.key}{t.group==='Tools & tech'&&t.tier==='Required'&&<small className="must-label">Required</small>}{t.group==='Soft skills'&&t.tier!=='Mentioned'&&<small className="must-label">{t.tier}</small>}</span></label>
 <button aria-label={'See evidence for '+t.key} onClick={()=>go('Review skills',t.key)} className={'gap-state '+t.state.toLowerCase()}>{t.state==='Missing'?'Missing':t.state==='Listed'?'Mentioned':'Example'}<ChevronRight/></button>
 </div>)}</fieldset>
 })}
 {!gap.rows.length&&<p className="caution">No skills detected. Use Edit terms to add a requirement from this job.</p>}
 {local&&<details className="local-assist"><summary>Check for more skills with Ollama</summary><p>Optional. Send only the job description to qwen2.5:3b running on this computer. Review each suggestion before adding it as a core term.</p>
 <button disabled={!!busy} className="secondary" onClick={()=>draft()}>{busy==='Reading'?'Reading job…':'Extract additional skills'}</button>
 {suggestions.map(({name,group})=><div className="gap-row" key={name}><span>{name} · {group}</span><button className="text" onClick={()=>{if(addTerm(name))setSuggestions(items=>items.filter(t=>t.name!==name));else tell('Check for a duplicate or the 24 added terms limit.')}}>Add term</button></div>)}</details>}
 {message&&<p role="status" className="gap-msg">{message}</p>}
 {!visible&&!!path.length&&gap.rows.length>6&&<button className="secondary" onClick={reveal}><BookOpen/>Build learning plan</button>}
 {visible&&!!path.length&&<section id="skill-path">
 <div className="line"><h3>Your learning plan</h3><button className="text" onClick={savePlan}><Download/>Save plan</button></div>
 <p>About {weeks} {weeks===1?'week':'weeks'} of part-time study if you work in order. Start with required skills. Tick each skill above when you can demonstrate it.</p>
 {path.map(({t,skill,gen,plan,link},i)=><details key={t.key} open={i===0}><summary>{i+1}. {skill}<small>~{plan.weeks} {plan.weeks===1?'week':'weeks'}</small></summary>
 {t.keys.length>1&&<div className="actions">{t.keys.map(k=><button key={k} className="text" aria-pressed={k===skill} onClick={()=>select({...selected,[t.key]:k})}>{k===skill&&<Check/>}{k}</button>)}</div>}
 <ol>{plan.steps.map((s,n)=><li key={n}>{s}</li>)}</ol>
 <div className="actions"><a className="text" href={link.url} target="_blank" rel="noreferrer">{link.name}<ExternalLink/></a><button className="text" onClick={()=>go('Practise',skill)}>Practise interview</button></div>
 {local&&<button className="text draftplan" disabled={!!busy} onClick={()=>gen?save(v=>Object.fromEntries(Object.entries(v).filter(([k])=>k!==skill))):draft(skill)}>{gen?'Use built-in steps':busy===skill?'Drafting…':'Draft with Ollama · sends skill name only'}</button>}
 </details>)}
 </section>}
 </div>
}
