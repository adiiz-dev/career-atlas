'use client'
import {useMemo,useState} from 'react'
import {Upload,Bookmark,ScanText,ThumbsUp,ThumbsDown,ChartNoAxesCombined,Download,RefreshCw,SlidersHorizontal,Check,ExternalLink,GraduationCap,Info,BookOpen,Plus} from 'lucide-react'
import type {Role} from '@/lib/match'
import {ranker} from '@/lib/match'
import {blankProfile,safeLink,type Profile,type Track,type Job} from '@/lib/jobs'
import {tracks,classify,itSkills,knownSkills,preferences,prepareJobs,opportunities,meets,shortlistCSV,type PickRow} from '@/lib/it'
import {practiceIT,interviewCase} from '@/lib/practice'
import {csv} from '@/lib/lab'
import {readResume,download} from '@/lib/resume-io'
import {Brand,Select,Modal,Place} from './widgets'
import {planFor,resource} from '@/lib/learning'
import ranking from '../model/ranking_results.json'
import metrics from '../model/role_metrics.json'

const fmt=(n:number)=>(100*n).toFixed(1)+'%'
const label=(n:number)=>n===1?'job':'jobs'
const names=['My search','Practice','My CSV']
export type Criteria={skills:string,years:string,goals:string}
type Props={feedState:string,sources:()=>void,jobs:Role[],profile?:Profile,history:Track[],search:string,busy:boolean,refresh:()=>void,discover:()=>void,edit:()=>void,
 save:(j:Role)=>void,coach:(j:Role)=>void,details:(j:Role)=>void,vote:(j:Role,n:number)=>void,add:()=>void,
 uploaded:Job[],upload:(v:Job[])=>void,criteria:Criteria|null,update:(v:Criteria|null)=>void,source:string,switchSource:(s:string)=>void}
function Model({close}:{close:()=>void}){
 const [s,set]=useState('Machine Learning Engineer')
 const r=classify(s)
 const mis=metrics.confusion.flatMap((row,i)=>row.map((n,j)=>({i,j,n}))).filter(x=>x.i!==x.j&&x.n>0).sort((a,b)=>b.n-a.n)[0]
 const f=(i:number)=>tracks[metrics.families[i].id]
 return <Modal title="How the models work" close={close}><div className="stack itmodel">
 <h3>Try a job title</h3>
 <label>Title<input maxLength={180} value={s} onChange={e=>set(e.target.value)}/></label>
 <div className="itread"><strong>{tracks[r.group]}</strong><p>{r.group==='unsure'?'There is too little evidence to pick one category.':'The top two model scores differ by '+r.gap.toFixed(2)+'.'} Gaps under 0.20 go to Needs review. This difference does not give a probability.</p></div>
 <h3>Title classification</h3><p>We used AI to label {metrics.records} titles from public job pages and removed repeats. Each of the {metrics.distinct} distinct titles was tested once. All titles from a given hiring board stayed together across five folds. There were {metrics.boards} boards after cleaning.</p>
 <table><thead><tr><th>Method</th><th>Accuracy</th><th>Macro F1</th></tr></thead><tbody>{Object.entries(metrics.metrics).map(([k,m])=><tr key={k}><td>{k}</td><td>{fmt(m.accuracy)}</td><td>{m.macroF1.toFixed(3)}</td></tr>)}</tbody></table>
 <p>The linear SVM uses words and short character sequences. Accuracy counts correct categories. Macro F1 gives every category equal weight. The selected titles overrepresent clearly named roles. The model assigns a category to {fmt(metrics.coverage)} of held-out titles at the 0.20 threshold. Accuracy above includes every title. A common error was to label {f(mis.i)} as {f(mis.j)} ({mis.n} cases).</p>
 <details><summary>Results by job family</summary><table><thead><tr><th>Category</th><th>Titles</th><th>F1</th></tr></thead><tbody>{metrics.families.map(m=><tr key={m.id}><td>{tracks[m.id]}</td><td>{m.n}</td><td>{m.f1.toFixed(3)}</td></tr>)}</tbody></table></details>
 <h3>Personal recommendations</h3>
 <p>The index combines skill coverage (60 points), TF-IDF text similarity (15), target role (15) and experience (10). Missing input sections are excluded and remaining weights are rescaled. A related role earns partial credit. Unknown experience requirements get half credit.</p>
 <p>Pairwise logistic regression compares the latest 32 likes and 32 passes by skills, job family and work mode. It can move the index by up to 10 points. The training happens in your browser. A vote never submits an application.</p>
 <h3>Ranking exercise</h3>
 <p>We assigned relevance grades for {ranking.scenarios} invented search profiles and {ranking.jobs} fictional jobs, without any feedback votes. Precision@3 measures the share of the first three results judged relevant. nDCG@5 gives more credit for placing stronger matches near the top.</p>
 <table><thead><tr><th>Method</th><th>Precision@3</th><th>nDCG@5</th></tr></thead><tbody>{Object.entries(ranking.summary).map(([k,m])=><tr key={k}><td>{k}</td><td>{fmt(m.precision3)}</td><td>{m.ndcg5.toFixed(3)}</td></tr>)}</tbody></table>
 <p>These examples test the ranking logic. Real search quality is unmeasured. Neither the match index nor the ATS estimate predicts interviews or offers. Check required skills, alternatives and years on the original posting.</p>
 <button className="secondary" onClick={()=>download('Career-Atlas-evaluation.json',JSON.stringify({classification:metrics,ranking},null,2))}><Download/>Evaluation report</button>
 </div></Modal>
}
export default function ITMatches({feedState,sources,jobs,profile,history,search,busy,refresh,discover,edit,save,coach,details,vote,add,uploaded,upload,criteria,update,source,switchSource}:Props){
 const [family,choose]=useState(''),[skill,simulate]=useState(''),[model,show]=useState(false),[count,more]=useState(8)
 const [message,note]=useState(''),[loading,wait]=useState(false),[practiceVotes,rate]=useState<Track[]>([])
 const [requireYears,enforce]=useState(false),[order,sort]=useState('Best fit'),[feedback,learn]=useState(true)
 const live=source===names[0],demo=source===names[1]
 const form=criteria||{goals:profile?.roles||'',years:profile?String(profile.years):'',skills:profile?[profile.skills,...itSkills(profile.summary,true)].filter(Boolean).join(', '):''}
 const skills=useMemo(()=>knownSkills(form.skills),[form.skills])
 const years=form.years.trim()===''||Number(form.years)>75||Number(form.years)<0?null:Number(form.years)
 const change=(patch:Partial<Criteria>)=>{update({...form,...patch});simulate('');more(8)}
 const items=useMemo(()=>live?jobs:(demo?practiceIT:uploaded).map(ranker(blankProfile,[])),[jobs,source,uploaded])
 const votes=live?history:practiceVotes
 const trained=useMemo(()=>preferences(feedback?votes:[]),[feedback,votes])
 const index=useMemo(()=>new Map(votes.map(t=>[t.job.id,t])),[votes])
 const indexJobs=useMemo(()=>prepareJobs(items),[items])
 const ranked=useMemo(()=>indexJobs({skills,goals:form.goals,years},trained),[indexJobs,skills,form.goals,years,trained])
 const all=ranked.filter(r=>!requireYears||years===null||r.experience===true)
 const buckets=Object.keys(tracks).map(k=>({k,n:all.filter(r=>r.group===k).length})).filter(v=>v.n).sort((a,b)=>b.n-a.n)
 const rows=all.filter(r=>!family||r.group===family)
 const ideas=opportunities(rows)
 const simulated=ideas.find(x=>x.name===skill)
 const baseline=rows.filter(r=>meets(r)).length
 const simulatedRows=simulated?rows.filter(r=>r.missing.includes(skill)):[]
 const plan=simulated?planFor(skill,simulatedRows[0]?.job.title||'this role'):null
 const display=simulated?[...simulatedRows].sort((a,b)=>Number(!meets(b)&&meets(b,skill))-Number(!meets(a)&&meets(a,skill))):[...rows]
 if(order==='Newest first')display.sort((a,b)=>(b.job.posted||0)-(a.job.posted||0))
 if(order==='Fewest gaps')display.sort((a,b)=>(b.terms.length?1:0)-(a.terms.length?1:0)||a.missing.length-b.missing.length)
 const section=(k:string)=>{choose(k);simulate('');more(8)}
 function switchTo(v:string){switchSource(v);rate([]);section('');note('')}
 async function file(f:File|undefined,isCV:boolean){
 if(!f)return
 wait(true);note('')
 try{
 if(isCV){
 const {text,notices}=await readResume(f)
 const tags=itSkills(text,true)
 if(!tags.length)throw Error('No recognised skills. Check the résumé text or enter your skills.')
 change({skills:tags.join(', ')})
 note(tags.length+' skill terms found. Check the list before relying on results. '+notices.join(' '))
 }else{
 if(f.size>2500000)throw Error('Choose a CSV under 2.5 MB.')
 const data=csv(await f.text())
 upload(data);switchTo(names[2]);note(data.length+' rows loaded in this tab.')
 }
 }catch(e){note(e instanceof Error?e.message:'Unable to read this file.')}finally{wait(false)}
 }
 function respond(j:Role,n:number){
 if(live)vote(j,n)
 else rate(a=>[...a.filter(t=>t.job.id!==j.id),{job:j,interest:n,voted:Date.now()}])
 }
 function card(r:PickRow){
 const j=r.job,t=index.get(j.id),info=j.posted?new Date(j.posted).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'}):j.snapshot?'Snapshot · verify':j.example?'Practice only':'Date unknown'
 const exercise=interviewCase(j,r.group)
 return <article className="surface itjob" key={j.id}>
 <div className="itrow"><Brand job={j}/><div className="itidentity"><h3>{j.title}</h3><p>{j.company}</p></div>
 {r.score!==null&&<div className="itnumber"><b>{r.score}</b><small>/100 fit</small></div>}</div>
 <div className="itmeta"><span>{tracks[r.group]}</span><span>{info}</span><span>{j.source==='Himalayas'?<a href="https://himalayas.app" rel="noreferrer" target="_blank">Sourced from Himalayas ↗</a>:j.source}</span></div>
 <Place j={j}/>
 {r.experience===false&&<p className="itwarn">Above your stated experience. Check the minimum on the original listing.</p>}
 <div className="itevidence">{r.matched.map(x=><span key={x}><Check/>{x}</span>)}{r.missing.map(x=><span key={x} className={simulated&&x===skill?'preview':'gap'}>{x}</span>)}
 {!r.terms.length&&<small>No recognised skills. Review the description.</small>}</div>
 {simulated&&<p className="itnote">With {skill}, coverage would rise from {Math.round(100*r.coverage)}% to {Math.round(100*(r.matched.length+1)/r.terms.length)}%. Your skills are unchanged.</p>}
 <details><summary>{r.score===null?'View requirements':'Why this score?'} · {r.matched.length} of {r.terms.length} skills</summary>
 {r.score!==null&&<p>Base {r.base}/100 · Feedback {r.boost>0?'+':''}{r.boost} · {r.title===1?'Title matches':r.title?'Related role':form.goals?'Different title':'Any title'} · {r.experience===null?'Experience unscored or unknown':r.experience?'Meets stated minimum':'Below stated minimum'}{skills.length?' · Text similarity '+fmt(r.similarity):''}</p>}
 {r.overlap.length>0&&<p>Shared terms include {r.overlap.join(', ')}.</p>}<p className="itdescription">{j.description}</p>
 {!!safeLink(j.url)&&<a href={safeLink(j.url)} rel="noopener noreferrer" target="_blank" className="text">Original listing <ExternalLink/></a>}</details>
 <details className="itexercise"><summary>Practise an interview case</summary><p>{exercise.prompt}</p>
 {r.matched.length>0&&!j.question&&<p>Where would {r.matched[0]} help, and what would you check independently?</p>}
 <details><summary>Review your answer</summary><p>{exercise.guide}</p></details><small>Practice scenario for this role. The employer’s questions may differ.</small></details>
 <div className="itactions">{live&&<button className="primary" onClick={()=>details(j)}>View job</button>}
 {!demo&&<button className="secondary" onClick={()=>coach(j)}><ScanText/>ATS coach</button>}
 {live&&<button className="icon" aria-label={(t?.saved?'Unsave ':'Save ')+j.title} aria-pressed={!!t?.saved} onClick={()=>save(j)}><Bookmark/></button>}
 <div className="itvotes">{[1,-1].map(n=><button key={n} aria-pressed={t?.interest===n} onClick={()=>respond(j,t?.interest===n?0:n)} title={n===1?'Show similar jobs higher':'Show similar jobs lower'}>{n===1?<><ThumbsUp/>Like</>:<><ThumbsDown/>Pass</>}</button>)}</div>
 </div></article>
 }
 return <div className="itlab">
 <section className="hero"><div className="shell"><h1>IT matches</h1><p>Rank openings by your skills and see what to learn next.</p>
 <div className="itinput surface">
 <div className="itrow"><h2>Skills &amp; goals</h2><button className="text" onClick={edit}>{profile?'Edit profile':'Create profile'}</button>
 <label className="file"><Upload/>Read résumé<input accept=".txt,.pdf,.docx" type="file" disabled={loading} onChange={e=>{file(e.target.files?.[0],true);e.target.value=''}}/></label></div>
 <div className="itfields"><label>Skills, separated by commas<input maxLength={4000} placeholder="SQL, Python, Power BI" value={form.skills} onChange={e=>change({skills:e.target.value})}/></label>
 <label>Target roles<input placeholder="Any role" maxLength={600} value={form.goals} onChange={e=>change({goals:e.target.value})}/></label>
 <label>Years<input placeholder="Any" min={0} max={75} step={0.1} type="number" value={form.years} onChange={e=>{enforce(false);change({years:e.target.value})}}/></label></div>
 <div className="itrow"><small>{skills.length?skills.length+' skills in use. ':''}Edits stay in this tab. Résumés are read on your device.</small>{criteria&&<button className="text" onClick={()=>{update(null);simulate('');enforce(false);note('')}}>{profile?'Restore profile':'Clear entries'}</button>}</div>
 {message||loading?<p role="status">{loading?'Reading file…':message}</p>:null}
 </div></div></section>
 <main className="shell">
 <div className="itrow itsource"><div className="datatabs">{names.map(v=><button key={v} aria-pressed={source===v} onClick={()=>switchTo(v)}>{v}</button>)}</div>
 {live?<><button className="text" onClick={discover}><SlidersHorizontal/>Edit filters</button><button className="icon" disabled={busy} aria-label="Refresh jobs" onClick={refresh}><RefreshCw className={busy?'spin':''}/></button></>:null}
 <button className="soft" onClick={()=>show(true)}><ChartNoAxesCombined/>Model results</button>
 </div>
 <div className="itrow itdesc">{live?<small>{busy?'Checking feeds… · ':''}{search||'All openings across India'} · {ranked.length} results after duplicate and fee checks</small>:demo?<small>Fictional jobs for practice. Likes and passes here are temporary and separate from your search.</small>:<><small>Choose a CSV with title, company and description. Votes stay in this view. The ATS coach saves a selected job.</small><label className="file"><Upload/>Load CSV<input type="file" accept=".csv" onChange={e=>{file(e.target.files?.[0],false);e.target.value=''}}/></label></>}</div>
  {live&&feedState&&<div className="itrow itread itfeeds"><div><b>{feedState}</b><p>Check dates and availability on the original listings. You can also load a CSV or paste a job.</p></div><button className="text" onClick={sources}>Job sources</button><button className="text" onClick={add}>Add job</button></div>}
 <div className="itskip"><button className="text" onClick={()=>document.getElementById('it-results')?.scrollIntoView()}>Jump to {display.length} {label(display.length)} ↓</button></div>
 <div className="itcolumns"><aside>
 <section className="surface itbox"><h2>Role families</h2><small>Filter by predicted job category.</small>
 <div className="itgroups"><button onClick={()=>section('')} aria-pressed={!family}>All roles <b>{all.length}</b></button>
 {buckets.map(({k,n})=><button key={k} aria-pressed={k===family} onClick={()=>section(k)}>{tracks[k]} <b>{n}</b></button>)}</div>
 <label className="rowcheck"><input type="checkbox" disabled={years===null} checked={requireYears&&years!==null} onChange={e=>{enforce(e.target.checked);section('')}}/>Meets listed minimum</label>
 <small>{years===null?'Enter years to use this filter.':'Excludes jobs without a stated minimum.'}</small></section>
 <section className="surface itbox"><h2><GraduationCap/>What to learn next</h2>
 <p>Try one skill to see which jobs would reach 70% skill coverage.</p>
 <div className="itsim"><b>{baseline}</b><span>of {rows.length} at 70% now</span></div>
 {ideas.length>0?<div className="itideas">{ideas.slice(0,6).map(x=><button key={x.name} aria-pressed={skill===x.name} onClick={()=>{simulate(x.name===skill?'':x.name);more(8)}}><span>{x.name}<i style={{width:(100*x.count/rows.length)+'%'}}/></span><b>{x.count} {label(x.count)}</b><em>+{x.gain}</em></button>)}</div>:<p>{rows.length?'No additional skill terms detected.':'Choose a dataset with listings to compare skills.'}</p>}
 <small>+ shows extra jobs at 70%. This counts skill mentions, including optional tools.</small></section>
 <section className="surface itbox"><h2>Your feedback</h2><p>{trained.likes} {trained.likes===1?'like':'likes'} · {trained.skips} {trained.skips===1?'pass':'passes'}</p><small>{!feedback?'Feedback is paused.':trained.active?'The ranking model has learned from both choices.':'Like one job and pass on another to train the ranking.'} {live?'Your votes are saved with the job. ':''}Tap a vote again to undo.</small>
 <label className="rowcheck"><input type="checkbox" checked={feedback} onChange={e=>learn(e.target.checked)}/>Use feedback for ranking</label></section>
 </aside>
 <div id="it-results" className="itresults"><div className="itrow itheading"><h2>{simulated?skill:family?tracks[family]:'Job matches'} <small>{display.length}</small></h2>
 <Select label="Order matches" value={order} change={sort} options={['Best fit','Newest first','Fewest gaps']}/>
 <button className="soft" aria-label="Export matches" disabled={!display.length} onClick={()=>download('Career-Atlas-matches.csv',shortlistCSV(display))}><Download/>CSV</button></div>
 {simulated&&<div className="itrow itread"><div><b>Try {skill}</b><p>{baseline+simulated.gain} of {rows.length} would reach 70% coverage. Showing jobs that mention this skill.</p>
 {plan&&<details className="itplan"><summary>Practise {skill} · {plan.weeks} weeks</summary><ol>{plan.steps.map(step=><li key={step}>{step}</li>)}</ol><a href={resource(skill).url} rel="noreferrer" target="_blank">{resource(skill).name} ↗</a></details>}</div><button className="text" onClick={()=>simulate('')}>End preview</button></div>}
 <small className="itlegend"><i/>Matched <i/>Review skill · Fit is a ranking index. <button className="text" onClick={()=>show(true)}>How it works</button></small>
 {!skills.length&&display.length>0&&<small>Add your skills above to compare skill coverage and see a more complete match score.</small>}
 {display.slice(0,count).map(card)}
 {!display.length?<section className="surface empty"><BookOpen/><h2>{busy&&live?'Checking for matching roles…':'No matches in this view'}</h2>
 <p>{live?'Keep your filters, edit them in Discover or try the practice jobs.':demo?'Try another role family or change the experience filter.':'Load job descriptions from a CSV or explore practice roles.'}</p>
 <div className="actions">{live&&<><button onClick={discover} className="primary">Discover</button><button className="secondary" onClick={add}><Plus/>Add job</button></>}
 {(family||requireYears)&&<button className="text" onClick={()=>{section('');enforce(false)}}>Reset view</button>}{!demo&&<button className="secondary" onClick={()=>switchTo(names[1])}>Try practice jobs</button>}</div></section>:null}
 {display.length>count&&<button className="secondary" onClick={()=>more(count+12)}>More jobs</button>}
 <p className="itfoot"><Info/>Check the job description for requirements. Category predictions can be wrong, especially for unfamiliar titles.</p></div></div>
 </main>{model&&<Model close={()=>show(false)}/>}</div>
}
