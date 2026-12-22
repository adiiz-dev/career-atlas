'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Award,BookOpen,Bookmark,BriefcaseBusiness,Check,ChevronDown,ChevronRight,CircleCheck,CircleHelp,ClipboardList,Download,FileCheck2,FilePenLine,FileText,FolderOpen,GraduationCap,Info,Layers,Lightbulb,ListChecks,MessageCircle,Minus,PanelTop,PenLine,Plus,Printer,RotateCcw,ScanText,Search,ShieldCheck,Sparkles,Target,TriangleAlert,Undo2,Upload,WandSparkles,X} from 'lucide-react'
import {Modal,Brand,Practice} from './widgets'
import {JobPicker,Compare,Builder,Messages,Ask,Uploader,type BaseResume} from './coach-parts'
import {defaults,type Job,type Track,type Profile,safeLink} from '@/lib/jobs'
import {type Role} from '@/lib/match'
import {clean,inspectResume,isHeading,matchContext,profileDraft,proofRank,requirements,scoreResume,skillLabel,tailor} from '@/lib/ats'
import {priorities,portfolio} from '@/lib/agent'
import {download,wordResume} from '@/lib/resume-io'
import {GapOverview,ScoreChecks,SkillGaps} from './gaps'
import {skillGap,type Selections} from '@/lib/gaps'
import {atsSkills} from '@/lib/skill-lexicon'
type Copy={text:string,choices?:Selections,base:BaseResume,custom:string[],ignore:string[],updated:number}
const views=['Action plan','Keywords','Edit résumé','Stand out','Skill gaps']
const compact=['Plan','Keywords','Edit','Stand out','Skills']
const storeName=typeof document==='undefined'?'career-atlas.ats.':(document.documentElement.dataset.scope||'')+'career-atlas.ats.'
const read=<T,>(k:string):T|undefined=>{try{return JSON.parse(localStorage.getItem(storeName+k)||'null')||undefined}catch{return undefined}}
const saveLocal=(k:string,v:unknown)=>{try{if(v==null)localStorage.removeItem(storeName+k);else localStorage.setItem(storeName+k,JSON.stringify(v));return true}catch{return false}}
type Props={j:Role,p:Profile,pool:Role[],history:Track[],pick:(j:Role)=>void,add:()=>void,goJob:(prep:boolean)=>void,answer:(v:Partial<Track>)=>void,save:()=>void,notify:(msg:string)=>void}
export default function Coach({j,p,pool,history,pick,add,goJob,answer,save,notify}:Props){
 const key='draft.'+j.id
 const starter=useMemo(()=>({text:profileDraft(p),name:p===defaults?'Example résumé':'Profile draft',notices:[]} as BaseResume),[p])
 const [master,setMaster]=useState<BaseResume>(),[copy,setCopy]=useState<Copy>(),[ready,setReady]=useState(false),[localOK,saved]=useState(true)
 const [panel,open]=useState(''),[view,tab]=useState(0),[skill,setSkill]=useState(''),[custom,setCustom]=useState(''),[previous,undo]=useState<string>(),[filterby,filter]=useState('All')
 const [visible,setVisible]=useState(''),[all,showAll]=useState(false)
 const [replacement,setReplacement]=useState<BaseResume>()
 const edit=useRef<HTMLTextAreaElement>(null),main=useRef<HTMLDivElement>(null)
 const modalClose=()=>open('')
 const base=copy?.base||master||starter,text=copy?.text??base.text
 const original=useMemo(()=>inspectResume(base.text),[base.text])
 const parsed=useMemo(()=>text===base.text?original:inspectResume(text),[text,base,original])
 const terms=useMemo(()=>requirements(j,copy?.custom,copy?.ignore),[j,copy?.custom,copy?.ignore])
 const report=useMemo(()=>scoreResume(parsed,terms),[parsed,terms])
 const gap=useMemo(()=>skillGap(report,copy?.choices),[report,copy?.choices])
 const prev=useMemo(()=>scoreResume(original,terms),[original,terms])
 const isChanged=text!==base.text
 const diff=prev.score!==null&&report.score!==null?report.score-prev.score:0
 const tasks=priorities(parsed,report,j,p),proof=proofRank(parsed,report).filter(r=>r.relevance),checks=matchContext(j),idea=portfolio(j,report)
 if(['Example résumé','Profile draft'].includes(base.name)&&!isChanged&&tasks[0]?.label.startsWith('Add your '))tasks[0]={label:'Score your actual résumé',reason:'Upload or paste your résumé to replace the starter text and see your own score.',mode:'Upload'}
 const label=base.name==='Profile draft'&&!isChanged?'Profile draft · Contact details omitted':base.name
 const track=history.find(t=>t.job.id===j.id)
 const safeName=(parsed.rows.find(x=>x.line)?.line||'Resume').replace(/[^a-zA-Z0-9]+/g,'-').slice(0,46)
 const filename=safeName+'-'+j.company.replace(/[^a-zA-Z0-9]+/g,'-')+'-Resume'
 useEffect(()=>{setMaster(read<BaseResume>('base'));setCopy(read<Copy>(key));setReady(true)},[key])
 function change(patch:Partial<Copy>){
 const next={text,base,choices:copy?.choices,custom:copy?.custom||[],ignore:copy?.ignore||[],...patch,updated:Date.now()}
 setCopy(next);saved(saveLocal(key,next))
 }
 function addTerm(value:string){
 const x=value.trim(),canonical=atsSkills(x)
 if(!x||x.length>44||(copy?.custom.length||0)>=24||terms.some(t=>t.keys.some(k=>x.toLowerCase()===k.toLowerCase()||canonical.length===1&&canonical.includes(k)&&x.split(/\s+/).length===1)))return false
 change({custom:[...new Set([...(copy?.custom||[]),x])],ignore:copy?.ignore.filter(k=>k!==x)||[]})
 return true
 }
 function rewrite(v:string){if(v===text)return;undo(text);change({text:v})}
 function switchTab(n:number){tab(n);setVisible('');filter('All');if(main.current&&main.current.getBoundingClientRect().top<0)main.current.scrollIntoView({block:'start'})}
 function reset(){
 undo(text);setCopy(undefined);saved(saveLocal(key,null));modalClose();notify('Restored the current base résumé.')
 }
 function useBase(next:BaseResume){
 setMaster(next);setCopy(undefined);undo(undefined);saved(saveLocal('base',next)&&saveLocal(key,null));setReplacement(undefined);switchTab(0);modalClose();notify('Résumé analysed. Your other drafts are unchanged.')
 }
 function clear(){
 try{for(const key of Object.keys(localStorage))if(key.startsWith(storeName))localStorage.removeItem(key)}catch{notify('Storage unavailable. Check browser settings.')}
 setMaster(undefined);setCopy(undefined);setReplacement(undefined);undo(undefined);modalClose();switchTab(0)
 }
 function go(mode:string,what=''){
 setSkill(what)
 if(mode==='Edit résumé'){switchTab(2);requestAnimationFrame(()=>{edit.current?.focus();edit.current?.setSelectionRange(0,0)})}
 else if(mode==='Gaps')switchTab(4)
 else if(mode==='Work sample'){switchTab(3)}
 else if(mode==='Review skills'){switchTab(1);setVisible(what)}
 else if(mode==='Practice')j.example?open('Practise'):goJob(true)
 else open(mode)
 }
 const state=(report.score??0)>=80?'Strong alignment':(report.score??0)>=60?'Good foundation':'Needs attention'
 const counts=[['Proven',report.proven.length],['Listed',report.listed.length],['Missing',report.missing.length]] as const
 const ordered=[...report.missing,...report.listed,...report.proven].filter(x=>filterby==='All'||x.state===filterby)
 return <div className="coach">
 <section className="hero coach-hero"><div className="shell">
 <h1>ATS résumé coach</h1><p>See how your résumé fits a job and what to improve before you apply.</p>
 <div className="target-bar">
 <button className="docpick" onClick={()=>open('Upload')}><span className="docmark"><FileText/></span><span><small>Your résumé</small><strong>{isChanged?'Tailored draft':base.name}</strong></span><ChevronDown/></button>
 <button className="jobpick" onClick={()=>open('Pick')}><Brand job={j}/><span><small>{j.company} · {j.location}</small><strong>{j.title}</strong></span><ChevronDown/></button>
 <button className="secondary" onClick={add}><Plus/>Paste job</button>
 <button className="primary" onClick={()=>open('Upload')}><Upload/>Upload résumé</button>
 </div>
 </div></section>
 <main className="shell coachmain">
 <div className="coach-grid">
 <aside className="scorecol">
 <section className="surface scorecard">
 <div className="line"><h2>ATS score</h2><button className="icon" aria-label="How is the score calculated?" onClick={()=>open('Scoring')}><CircleHelp/></button></div>
 <div className="dialrow">
 <div className={'dial '+(report.score==null?'noscore':report.score<60?'gold':'')} aria-label={'Estimated score '+(report.score??'unavailable')}>
 <svg viewBox="0 0 200 164" aria-hidden="true"><path d="M30.7 140 A80 80 0 1 1 169.3 140" pathLength="100" className="basearc"/><path d="M30.7 140 A80 80 0 1 1 169.3 140" pathLength="100" style={{strokeDasharray:(report.score||0)+' 100'}} className="scorearc"/></svg>
 <div aria-live="polite"><strong>{report.score??'—'}</strong><span>out of 100</span></div>
 </div>
 <div className="dialnote"><span className={'statustag '+(report.score===null||report.score<60?'gold':'')}>{report.score==null?'More text needed':state}</span>
 {diff!==0&&<b className={diff<0?'fallen':''}>{diff>0?'+':''}{diff} vs. base</b>}
 <p>{report.score==null?(terms.length?'Add at least 24 words to your résumé.':'Add job keywords to start scoring.'):'An estimate based on the selected résumé and job description.'}</p></div>
 </div>
 {parsed.words<100&&report.score!==null&&<p className="score-warning">Short sample · {parsed.words} words. Check that your full résumé was read.</p>}
 <div className="bars">{report.parts.map(part=><div key={part.label}><div className="line"><span>{part.label}</span><b>{report.score==null?'—':part.n}<i> / {part.max}</i></b></div><div className="meter"><span style={{width:(report.score==null?0:100*part.n/part.max)+'%'}}/></div></div>)}</div>
 <button className="secondary checklist-btn" onClick={()=>open('Checklist')}><ListChecks/>ATS checklist</button>
 <button className="how"  onClick={()=>open('Scoring')}><Info/>How scoring works</button>
 </section>
 <section className="surface comparecard"><h3><Layers/>Compare jobs</h3><p>Find roles that fit your résumé and see which skills come up most.</p><button className="secondary" onClick={()=>open('Compare')}>Compare opportunities</button></section>
 </aside>
 <section className="surface workspace" ref={main}>
 <div className="tabs coach-tabs">{[0,4,1,2,3].map(i=><button key={i} aria-label={views[i]} aria-pressed={view===i} className={view===i?'active':''} onClick={()=>switchTab(i)}>{i===0&&<Sparkles/>}<span>{views[i]}</span><span className="brief-tab">{compact[i]}</span></button>)}</div>
 <div className="coachbody">
 {j.example&&<p className="caution">Fictional practice listing. Answers are temporary. Choose a real job to save or apply.</p>}{!j.example&&(j.expired||!pool.some(r=>r.id===j.id))&&<p className="caution">This role is outside the active feed. Verify availability or <button className="text" onClick={()=>open('Pick')}>choose a current job</button>.</p>}
 {!localOK&&<p role="alert" className="caution">Local storage is unavailable. Download your draft before leaving.</p>}
 {copy&&master&&copy.base.text!==master.text&&<div className="caution">This draft uses a previous base résumé. <button className="text" onClick={()=>open('Reset')}>Use latest base</button></div>}
 {view===0&&<>
 <div className="coach-brief">
 <div className="line"><h2>Your next steps</h2><button className="askbtn" onClick={()=>open('Ask')}><MessageCircle/>Ask coach</button></div>
 <p>{report.evidence.length?<>{report.proven.length+report.listed.length} of {report.evidence.length} skill groups appear in your résumé. {report.listed.length?'Show how you used '+(report.listed[0].keys.find(k=>report.listed[0].line.toLowerCase().includes(k.toLowerCase()))||report.listed[0].keys[0])+' in a real task.':report.missing.length?'Check the missing requirements before applying.':'Make sure your strongest example is easy to find.'}</>:'No skill groups recognised. Add job-specific terms in Keywords.'}</p>
 </div>
 <div className="counts">{counts.map(([k,n])=><button key={k} className={k.toLowerCase()} onClick={()=>{switchTab(1);filter(k)}}><span>{k==='Proven'?<CircleCheck/>:k==='Missing'?<Minus/>:<FileText/>}<strong>{n}</strong></span>{k==='Proven'?'In work examples':k==='Listed'?'Mentioned only':'Missing skills'}</button>)}</div>
 <GapOverview gap={gap} show={()=>switchTab(4)}/>
 <div className="tasks">{tasks.slice(0,all?tasks.length:3).map((v,i)=><button className="taskrow" key={v.label} onClick={()=>go(v.mode,v.skill)}>
 <span className="taskicon">{v.mode==='Build bullet'?<PenLine/>:v.mode==='Work sample'?<FolderOpen/>:v.mode==='Outreach'?<MessageCircle/>:v.mode==='Edit résumé'?<FilePenLine/>:<Target/>}</span>
 <span><strong>{v.label}</strong><small>{v.reason}</small></span><ChevronRight/>
 </button>)}</div>
 {tasks.length>3&&<button className="showmore" onClick={()=>showAll(!all)}>{all?'Show fewer actions':'See all '+tasks.length+' actions'}<ChevronDown/></button>}
 {!!proof.length&&<div className="bestproof"><h4><Award/>Lead with this example</h4><p>“{clean(proof[0].line)}”</p><button className="text" onClick={()=>open('Outreach')}>Use in outreach</button></div>}
 <div className="actions coach-actions"><button className="primary" onClick={()=>switchTab(2)}><PenLine/>Edit résumé</button><button className="secondary" onClick={()=>go("Practice")}><GraduationCap/>Interview prep</button></div>
 </>}
 {view===4&&<SkillGaps title={j.title} description={j.description} choices={copy?.choices||{}} update={choices=>change({choices})} go={go} gap={gap} parsed={parsed} addTerm={addTerm}/>}
 {view===1&&<>
 <div className="line"><h2>Keyword evidence</h2><button className="soft" onClick={()=>open('Terms')}><Plus/>Edit terms</button></div>
 <p className="lede">Open any requirement to compare the original wording with the matching line in your résumé. Check optional skills separately.</p>
 <div className="questions">{['All','Missing','Listed','Proven'].map(v=><button key={v} onClick={()=>{filter(v);setVisible('')}} className={filterby===v?'chosen':''}>{v==='Listed'?'Mentioned only':v==='Proven'?'In examples':v} · {v==='All'?terms.length:report.evidence.filter(e=>e.state===v).length}</button>)}</div>
 {!ordered.length&&<div className="noitems">No terms in this group. <button className="text" onClick={()=>open('Terms')}>Manage terms</button></div>}
 {ordered.map(t=>{
 const key=skillLabel(t)
 return <div key={key} className="requirement"><button className="termhead" aria-expanded={visible===key} onClick={()=>setVisible(visible===key?'':key)}><span>{key}<small>{t.tier}</small></span><b className={t.state.toLowerCase()}>{t.state==='Proven'?'In example':t.state==='Listed'?'Mentioned only':'Missing'}</b><ChevronDown/></button>
 {visible===key&&<div className="excerpt"><h4>Job description</h4><p>{t.context}</p><h4>Your résumé</h4><p>{t.line||'No matching term detected. Add it only if your work supports the claim.'}</p>
 <div className="actions"><button className="secondary" onClick={()=>go('Build bullet',t.keys.find(k=>t.line.toLowerCase().includes(k.toLowerCase()))||t.keys[0])}><Plus/>Add evidence</button><button className="text" onClick={()=>go("Practise",t.keys.find(k=>t.line.toLowerCase().includes(k.toLowerCase()))||t.keys[0])}>Practise for interview</button></div></div>}
 </div>})}
 <div className="footnote"><Info/>The labels follow the wording around each skill. Check the listing for alternatives, exceptions and required credentials.</div>
 </>}
 {view===2&&<>
 <div className="line"><h2>Tailor this résumé</h2><button className="soft" onClick={()=>open('Export')}><Download/>Export</button></div>
 <p className="lede">{label} · {parsed.words} words</p>
 <div className="edittools">
 <button onClick={()=>open('Tailor')}><WandSparkles/>Auto-tailor</button><button onClick={()=>go('Build bullet')}><Plus/>Build bullet</button>
 <button disabled={previous===undefined} onClick={()=>{if(previous!==undefined){change({text:previous});undo(undefined)}}}><Undo2/>Undo edit</button>
 <button disabled={!copy} onClick={()=>open('Reset')}><RotateCcw/>Reset</button>
 </div>
 <textarea className="papereditor" aria-label="Edit résumé text" disabled={!ready} ref={edit} rows={17} maxLength={36000} value={text} onChange={e=>{if(previous===undefined)undo(text);change({text:e.target.value})}}/>
 <div className="line underedit"><small>{localOK?'Job-specific edits stay on this device.':'Not saved. Download your changes.'}</small><strong>Base {prev.score??'—'} · Current {report.score??'—'}</strong></div>
 <div className="actions coach-actions"><button className="primary" disabled={parsed.words<24} onClick={()=>open('Export')}><Download/>Download résumé</button><button className="secondary" onClick={()=>open('Promote')} disabled={!isChanged||parsed.words<24}>Use as base</button></div>
 <h3 className="checktitle">Readability checks</h3>
 <div className="readchecks">{parsed.checks.map(v=><div className={v.pass?'yes':'no'} key={v.name}>{v.pass?<CircleCheck/>:<TriangleAlert/>}<span>{v.pass?v.name:v.fix}</span></div>)}</div>
 {[...base.notices,...parsed.warnings].map(w=><p className="caution" key={w}>{w}</p>)}
 <small>Review the extracted text and original layout. An image-only PDF needs a text copy.</small>
 </>}
 {view===3&&<>
 <div className="line"><h2>Make your work visible</h2><button className="askbtn" onClick={()=>open('Ask')}><MessageCircle/>Ask coach</button></div>
 <p className="lede">Build a relevant example you can share with {j.company}. Use synthetic data and label it as a personal project.</p>
 <div className="bestproof project"><h4><Lightbulb/>{idea.title}</h4><ol>{idea.steps.map(s=><li key={s}>{s}</li>)}</ol>
 {idea.focus&&<p><b>Skill to practise · {idea.focus}</b></p>}{idea.tip&&<p>{idea.tip}</p>}
 <button className="text" onClick={()=>download('Work-sample-brief.txt',[j.title,j.company,idea.title,...idea.steps,idea.tip].join('\n\n'))}><Download/>Save project brief</button></div>
 <h3 className="checktitle">Prepare your application</h3>
 {[
 ['Outreach','Write a personal message','Draft a referral request, cover letter, introduction or follow-up.'],
 ['Practice','Rehearse the interview','Answer role-specific questions and save your practice notes.'],
 ['Job details','Check qualifications','Review the original listing and verify any experience or education cutoffs.']
 ].map(([mode,title,why])=><button className="taskrow" key={title} onClick={()=>go(mode)}><span className="taskicon">{mode==='Practice'?<GraduationCap/>:mode==='Outreach'?<MessageCircle/>:<ClipboardList/>}</span><span><strong>{title}</strong><small>{why}</small></span><ChevronRight/></button>)}
 </>}
 </div>
 </section>
 </div>
 <div className="coachfoot"><button className="soft" onClick={()=>open('Job details')}><BriefcaseBusiness/>Job details</button>{!j.example&&<button className="soft" onClick={save}><Bookmark fill={track?.saved?'currentColor':'none'}/>{track?.saved?'Saved':'Save job'}</button>}
 <button className="soft" onClick={()=>open('Compare')}><Layers/>Compare jobs</button>
 <button className="soft" onClick={()=>open('Export')}><Download/>Export résumé</button>
 <button className="primary" onClick={()=>j.example?open('Pick'):goJob(false)}>{j.example?'Choose a real job':'Review application'}</button></div>
 <div className="privacy"><ShieldCheck/>Résumé text and drafts stay in this browser. {master||copy?<button onClick={()=>open('Erase')} className="text">Clear local drafts</button>:<span>Upload your actual résumé for the most useful score.</span>}</div>
 </main>
 {panel==='Upload'&&<Uploader base={master||starter} hasBase={!!master||!!copy} forget={()=>open('Erase')} done={v=>{if(copy&&isChanged){setReplacement(v);open('Replace')}else useBase(v)}} close={modalClose}/>}
 {panel==='Compare'&&<Compare pool={pool} history={history} pick={v=>{modalClose();pick(v)}} base={(master||starter).text} close={modalClose}/>}
 {panel==='Pick'&&<JobPicker pool={pool} drafts={(()=>{try{return new Set(Object.keys(localStorage).filter(k=>k.startsWith(storeName+'draft.')).map(k=>k.slice((storeName+'draft.').length)))}catch{return new Set<string>()}})()} history={history} close={modalClose} pick={v=>{modalClose();pick(v)}} add={()=>{modalClose();add()}}/>}
 {panel==='Build bullet'&&<Builder parsed={parsed} text={text} skill={skill} close={modalClose} commit={v=>{if(v.length>36000){notify('The draft is too long. Shorten it before adding this bullet.');return}rewrite(v);switchTab(2);modalClose();notify('Bullet added to this draft. Review the new score.')}}/>}
 {panel==='Practise'&&<Modal title={(skill||'Interview')+' practice'} close={modalClose}><Practice j={j} t={track} focus={skill} update={answer}/></Modal>}
 {panel==='Outreach'&&<Messages j={j} p={p} parsed={parsed} report={report} close={modalClose}/>}
 {panel==='Ask'&&<Ask j={j} p={p} report={report} parsed={parsed} close={modalClose}/>}
 {panel==='Checklist'&&<ScoreChecks parsed={parsed} report={report} close={modalClose} go={go}/>}
 {panel==='Scoring'&&<Modal title="How scoring works" close={modalClose}><div className="stack"><p>Career Atlas estimates how well this text addresses this job. Recruiters can use other criteria and weights. The score cannot predict a shortlist or reveal a company’s ATS result.</p>
 <div className="item"><h4>45 points · Job keywords</h4><p>Coverage of skill groups from the description. Required groups weigh 3, general or custom groups 2 and preferred groups 1. Repeating a keyword gives no extra credit.</p></div>
 <div className="item"><h4>25 points · Evidence in context</h4><p>Weighted coverage in experience or project lines with an action verb and at least five words. A list alone earns no evidence points. Review every claim for accuracy.</p></div>
 <div className="item"><h4>15 points · Impact</h4><p>Duplicate statements count once. Up to five points each for action statements (two per line), outcome wording (three per line) and numbers with units (three per line). You have {parsed.count} action lines, {parsed.results} outcome lines and {parsed.quantified} quantified examples.</p></div>
 <div className="item"><h4>15 points · Structure</h4><p>Six equal checks for email, phone, experience or project heading, skills, education and work dates. Scores are rounded by section.</p></div>
 <p>Discover uses your applied filters. Profile matching is optional. The coach reads your résumé and the selected description. Review extracted keywords and the employer’s actual eligibility rules before applying.</p><button className="secondary" onClick={()=>{modalClose();switchTab(1)}}>Review keywords</button></div></Modal>}
 {panel==='Job details'&&<Modal title="Job details" close={modalClose}><div className="stack"><h3>{j.title}</h3><small>{j.company} · {j.location} · {j.source}</small>
 {j.snapshot&&<p className="caution">Saved listing. Verify availability on the employer’s page.</p>}
 {checks.length>0&&<div className="tip"><h4>Check eligibility</h4>{checks.map(x=><p key={x}>{x}</p>)}</div>}
 {safeLink(j.url)&&<a href={safeLink(j.url)} rel="noreferrer" target="_blank" className="secondary">Check original listing</a>}
 <p style={{whiteSpace:'pre-line'}}>{j.description}</p></div></Modal>}
 {panel==='Terms'&&<Modal title="Edit job requirements" close={modalClose}><div className="stack"><p>Correct a misread term or add a keyword from the job description. This changes the scoring rules only for this role. Your résumé stays unchanged.</p>
 <form onSubmit={e=>{e.preventDefault();if(!addTerm(custom)){notify('That term is already present or the 24-term limit has been reached.');return}setCustom('')}} className="stack">
 <label>Additional term<input value={custom} onChange={e=>setCustom(e.target.value)} maxLength={44} placeholder="For example, Workday Studio"/></label>
 <button disabled={!custom.trim()||(copy?.custom.length||0)>=24} className="secondary">Add keyword</button></form>
 <div className="questions">{terms.map(t=><button key={skillLabel(t)} onClick={()=>change({ignore:[...(copy?.ignore||[]),...t.keys]})}>{skillLabel(t)}<X/></button>)}</div>
 <small>Click a group to exclude it. Exclude only requirements that do not apply.</small>
 <div className="line"><button className="text" onClick={()=>change({custom:[],ignore:[]})}>Restore detected terms</button><button className="primary" onClick={()=>{modalClose();filter('All')}}>Done</button></div></div></Modal>}
 {panel==='Tailor'&&<Modal title="Tailor without adding claims" close={modalClose}><div className="stack"><p>Relevant skills move first. Bullets are reordered only inside their own list so they stay under the right job. Reordering alone may leave the score unchanged.</p>
 <label>Preview<textarea readOnly rows={12} value={tailor(text,report)}/></label>
 {tailor(text,report)===text?<p>Your lists are already in the suggested order, or there are no grouped bullets to move.</p>:<button className="primary" onClick={()=>{rewrite(tailor(text,report));modalClose();notify('Draft reordered. You can undo this edit.')}}>Apply new order</button>}</div></Modal>}
 {panel==='Export'&&<Modal title="Export this résumé" close={modalClose}><div className="stack">
 <p>{j.title} · {j.company}</p>
 {parsed.checks.slice(0,2).some(v=>!v.pass)&&<div className="tip"><h4>Check your contact details</h4><p>{parsed.checks.slice(0,2).filter(v=>!v.pass).map(v=>v.fix).join(' ')}</p><button className="text" onClick={()=>{modalClose();go('Edit résumé')}}>Edit now</button></div>}
 <small>Review this single-column version. Downloading does not submit it. In the print menu you can choose Save as PDF.</small>
 <label>Final text<textarea rows={9} value={text} readOnly/></label>
 <div className="actions"><button className="primary" disabled={parsed.words<24} onClick={()=>download(filename+'.docx',wordResume(text))}><Download/>Word file</button><button className="secondary" disabled={parsed.words<24} onClick={()=>{modalClose();setTimeout(()=>window.print(),150)}}><Printer/>Print / PDF</button><button className="secondary" disabled={!text.trim()} onClick={()=>download(filename+'.txt',text)}>Text file</button></div>
 </div></Modal>}
 {['Reset','Promote','Erase','Replace'].includes(panel)&&<Modal title={panel==='Erase'?'Clear local résumés?':panel==='Promote'?'Make this your base résumé?':panel==='Replace'?'Replace this job draft?':'Reset this draft?'} close={modalClose}><div className="stack"><p>{panel==='Erase'?'This removes the uploaded résumé text and every job-specific draft from this browser. Saved jobs and tracker notes stay intact.':panel==='Reset'?'Your edits, skill checks and keyword adjustments for this job will be replaced by the current base.':'This replaces the base and the current job draft. Other tailored drafts will not change.'}</p><div className="actions"><button className="secondary" onClick={modalClose}>Cancel</button><button className="primary" onClick={()=>panel==='Erase'?clear():panel==='Reset'?reset():panel==='Replace'&&replacement?useBase(replacement):useBase({name:'My résumé',text,notices:[]})}>Confirm</button></div></div></Modal>}
 <div className="resume-print">{text.split('\n').map((line,i)=>i===0?<h1 key={i}>{line}</h1>:isHeading(line)?<h2 key={i}>{line}</h2>:line.trim()?<p key={i}>{line}</p>:null)}</div>
 </div>
}
