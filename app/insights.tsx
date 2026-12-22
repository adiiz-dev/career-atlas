'use client'
import {useState,useMemo,useRef} from 'react'
import {Upload,Download,Info,TriangleAlert,ScanText,Check,CalendarClock,UserRound,Search,CircleHelp,Plus} from 'lucide-react'
import {Brand,Modal,Select} from './widgets'
import {defaults,blankProfile,type Job,type Profile,type Track} from '@/lib/jobs'
import {ranker,profileSkills,type Role} from '@/lib/match'
import {samples,output,csv,reviewJobs,demand,flagTypes,stalled,type Row} from '@/lib/lab'
import {byDate} from '@/lib/discovery'
import {download} from '@/lib/resume-io'
import evaluation from '../model/evaluation.json'
type Props={jobs:Role[],searchLabel:string,discover:()=>void,history:Track[],profile:Profile,edit:()=>void,save:(j:Role)=>void,coach:(j:Role)=>void,track:()=>void,details:(j:Role)=>void,add:()=>void,sources:()=>void,busy:boolean,uploaded:Job[],upload:(v:Job[])=>void,dataset:string,switchData:(s:string)=>void}
const fmt=(n:number)=>n.toLocaleString('en-IN')
const labels=['Job feed','Sample data','My CSV']
const clean='No flags',review='Needs review'
export default function Insights({jobs,searchLabel,discover,history,profile,edit,save,coach,track,details,add,sources,busy,uploaded,upload,dataset,switchData}:Props){
 const [query,search]=useState(''),[skill,focus]=useState(''),[showGap,gaps]=useState(false),[filter,choose]=useState('All listings'),[order,sort]=useState(dataset==='Job feed'?'Newest first':'Priority'),[limit,more]=useState(12)
 const [notice,note]=useState(''),[dialog,open]=useState(''),[detail,pick]=useState<Row|null>(null)
 const ref=useRef<HTMLElement>(null)
 const demo=dataset===labels[1],own=dataset===labels[2],live=!demo&&!own
 const offline=typeof document!=='undefined'&&document.documentElement.dataset.offline==='yes'
 const rows=useMemo(()=>reviewJobs(live?jobs:(demo?samples:uploaded).map(ranker(profile,[])),profile),[profile,dataset,jobs,uploaded])
 const noProfile=profile===blankProfile
 const tr=stalled(history)
 const skills=profileSkills(profile)
 const lookup=useMemo(()=>rows.filter(v=>query.toLowerCase().trim().split(/\s+/).every(w=>(v.job.title+' '+v.job.company+' '+v.job.location+' '+v.job.mode+' '+v.job.description).toLowerCase().includes(w))),[rows,query])
 const topics=useMemo(()=>demand(lookup),[lookup]),tops=topics.filter(([name])=>!showGap||!skills.includes(name)).slice(0,5)
 const flagged=lookup.filter(v=>v.flags.length).length
 const items=lookup.filter(r=>(!skill||[...r.job.missing,...r.job.matched].includes(skill))&&(filter==='All listings'||(filter===clean?!r.flags.length:filter===review?r.flags.length:r.flags.some(f=>f.kind===filter))))
 if(order==='Text similarity')items.sort((a,b)=>b.similarity-a.similarity)
 if(order==='Most flags')items.sort((a,b)=>b.flags.length-a.flags.length)
 if(order==='Newest first')items.sort((a,b)=>byDate(a.job,b.job))
 if(order==='Salary')items.sort((a,b)=>(b.pay||0)-(a.pay||0))
 const pay=lookup.filter(r=>r.pay!=null).length
 const flaggedTypes=flagTypes.map(kind=>({kind,n:lookup.filter(r=>r.flags.some(f=>f.kind===kind)).length})).filter(s=>s.n).sort((a,b)=>b.n-a.n)
 const scroll=()=>ref.current?.scrollIntoView({block:'start',behavior:'smooth'})
 function select(f:string,k=''){choose(f);focus(k);more(12)}
 function change(s:string){switchData(s);select('All listings');search('');sort(s==='Sample data'?'Priority':'Newest first');gaps(false);note('')}
 const close=()=>{open('');pick(null)}
 async function read(file?:File){
 if(!file)return
 try{if(file.size>2500000)throw Error('Choose a file smaller than 2.5 MB.');const data=csv(await file.text());upload(data);change('My CSV');close()}catch(err){note(err instanceof Error?err.message:'Choose a valid CSV.')}
 }
 const current=detail?.job
 const t=current&&history.find(h=>h.job.id===current.id)
 return <div className="lab">
 <section className="hero labhero"><div className="shell">
 <h1>Job insights</h1><p>Find relevant openings and spot listings worth a closer look.</p>
 <div className="labbar surface">
 <button className="persona" onClick={edit}><span><UserRound/></span><span><small>{profile===defaults?'Example profile':profile===blankProfile?'No profile selected':profile.name}</small><b>{profile.roles.split(',')[0]||'Your profile'}</b></span></button>
 <button className="primary" onClick={edit}>{profile===defaults||profile===blankProfile?'Create profile':'Edit profile'}</button>
 <div className="datatabs">{labels.map(s=><button aria-pressed={dataset===s} onClick={()=>s==='My CSV'&&!uploaded.length?open('csv'):change(s)} key={s}>{s}</button>)}</div>
 <button className="secondary" onClick={()=>open('csv')}><Upload/>Import CSV</button>
 </div></div></section>
 <main className="shell">
 <div className="labline"><div><span className={'pulse '+(live?'':'demo')}/>{demo?'144 fictional jobs · Practice only':own?'Your imported jobs · Temporary dataset':offline?'Offline · Saved jobs and snapshots':busy?'Checking job feeds…':'India · Job feeds and saved listings'}{live&&<button className="text" onClick={sources}>Sources</button>}</div><button className="soft" onClick={()=>open('method')}><CircleHelp/>How it works</button></div>
 {live&&<div className="discovery-banner"><span>{searchLabel||"All India openings"}</span><button className="text" onClick={discover}>Edit in Discover</button></div>}
 <div className="labquery"><label className="search"><Search/><input type="search" aria-label="Search dataset" placeholder="Search by role, city, company or skill" value={query} onChange={e=>{search(e.target.value);select('All listings')}}/></label>
 {live?<button className="secondary" onClick={add}><Plus/>Add job</button>:<button className="secondary" onClick={()=>change('Job feed')}>View job feed</button>}</div>
 <div className="labgrid">
 <section className="surface demand">
 <div className="line"><h2>Skills in demand</h2><button className="switchgap" onClick={()=>noProfile?edit():gaps(!showGap)} aria-pressed={showGap}>{showGap&&<Check/>}My gaps</button></div>
 <small>Share of {fmt(lookup.length)} listings mentioning each skill</small>
 <div className="skillplot">{tops.map(([name,n])=><button key={name} onClick={()=>{select('All listings',skill===name?'':name);scroll()}}><span title={name}>{name}</span><span><i style={{width:(100*n/lookup.length)+'%'}}/></span><b>{Math.round(100*n/lookup.length)}%</b></button>)}
 {!tops.length&&<p>{!lookup.length?'No jobs in this selection. Try a different search, import a CSV or use the sample data.':showGap?'No missing terms detected in this selection.':'No recognised skill terms. Check individual descriptions.'}</p>}</div>
 </section>
 <section className="surface anomalies">
 <div className="line"><h2>Listing anomalies</h2><button className="icon" aria-label="About the anomaly model" onClick={()=>open('method')}><Info/></button></div>
 <small>Checks to review before you apply</small>
 <div className="flagmain">
 <button className="flagdonut" style={{background:'conic-gradient(#ed6948 '+(lookup.length?flagged*100/lookup.length:0)+'%, #eaeef3 0)'}} onClick={()=>{select(review);scroll()}}><span><b>{fmt(flagged)}</b>Flagged</span></button>
 <div className="flaglabels">{flaggedTypes.map(({kind,n})=><button key={kind} onClick={()=>{select(kind);scroll()}}><span>{kind}</span><b>{n}</b></button>)}{!flagged&&<p>No alerts in this selection. Verify employers independently.</p>}</div>
 </div>
 <button className="text" disabled={!flagged} onClick={()=>{select(review);scroll()}}>Review flagged listings</button>
 </section>
 <section className="surface trackerbox">
 <div className="line"><h2>My applications</h2><CalendarClock/></div>
 <small>Based on your saved stages</small>
 <div className="trackerlist">{[['Awaiting response',tr.submitted.length],['Waiting 14+ days',tr.alerts.length],['Overdue follow-ups',tr.overdue.length],['In interviews',history.filter(t=>t.stage==='Interview').length]].map(([n,v])=><button onClick={()=>open('tracker')} key={n}><span>{n}</span><b>{v}</b></button>)}</div>
 <button className="text" onClick={()=>open('tracker')}>Review follow-ups</button>
 </section>
 </div>
 <section className="surface shortlist" ref={ref}>
 <div className="labcontrols"><div><h2>{noProfile?'Job listings':'Ranked jobs'} <small>{fmt(items.length)}</small></h2><small>{demo?'Synthetic examples':own?'CSV analysis':'Job feed'} · {pay} with salary data{live&&lookup.some(v=>v.job.snapshot)?' · Verify snapshots':''}</small></div>
 <div className="labfilters"><Select value={filter} label="Review filter" options={['All listings',review,clean,...flagTypes]} change={v=>select(v,skill)}/>
 <Select label="Sort ranked jobs" value={order} options={noProfile?['Newest first','Most flags','Salary']:['Newest first','Priority','Text similarity','Most flags','Salary']} change={sort}/>
 <button className="soft" disabled={!items.length} onClick={()=>download('Career-Atlas-'+(demo?'examples':'insights')+'.csv',output(items))}><Download/>Export CSV</button></div></div>
 {skill&&<button className="selectedskill" onClick={()=>focus('')}>{skill} ×</button>}
 {items.length?<><div className="ranking colnames"><span>Opening</span><span>Location</span><span>Pay in LPA</span><span>Review</span><span>{noProfile?'Posted':'Priority'}</span></div>
 {items.slice(0,limit).map(row=>{
 const {job:j,rank,flags,pay}=row
 return <button className="ranking resultrow" key={j.id} onClick={()=>pick(row)}>
 <span className="resulttitle"><Brand job={j}/><span><b>{j.title}</b><small>{j.company}{j.snapshot?' · Snapshot':''}</small></span></span>
 <span className="resultplace">{j.location}{j.mode&&<small>{j.mode}</small>}</span><span className="resultpay">{pay?'₹'+Number(pay.toFixed(2))+' LPA':'Undisclosed'}</span>
 <span className={'flagpill '+(flags.length?'alert':'')}>{flags.length?<><TriangleAlert/>{flags[0].kind}{flags.length>1?' +'+(flags.length-1):''}</>:'No flags'}</span>
 <span className="resultscore">{noProfile?<small>{j.posted?new Date(j.posted).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'}):'Unknown'}</small>:<><b>{rank}</b><small>/100</small></>}</span>
 </button>})}
 {items.length>limit&&<button className="secondary morejobs" onClick={()=>more(limit+20)}>Show more jobs</button>}</>:<div className="empty"><h3>{busy&&live?'Checking available listings…':'No jobs here yet'}</h3><p>Try another filter, paste a job in Discover or explore the sample dataset.</p><div className="actions"><button className="secondary" onClick={()=>change(dataset)}>Clear filters</button><button className="primary" onClick={()=>change('Sample data')}>Explore sample data</button></div></div>}
 </section>
 <p className="labfoot">{noProfile?'Create a profile for relevance scores.':'Priority ranks relevance to your profile.'} A flag is a prompt to investigate. Unflagged listings can still contain errors.</p>
 </main>
 {detail&&current&&<Modal title="Why this job?" close={close}><div className="stack">
 <h3>{current.title}</h3><small>{current.company} · {current.location} · {current.source}</small>
 {current.example&&<div className="tip">Fictional practice listing. No applications can be sent.</div>}
 {!!detail.flags.length&&detail.flags.map(f=><div className="flagreason" key={f.kind}><h4><TriangleAlert/>{f.kind}</h4><p>{f.why}</p></div>)}
 {!noProfile&&<div className="item"><h4>Priority · {detail.rank} / 100</h4><p>Profile match {current.score}/100 contributes {(current.score*.7).toFixed(1)} points. Text similarity {(detail.similarity*100).toFixed(1)}% contributes {(30*detail.similarity).toFixed(1)}. Preference adjustment {current.boost}.</p>
 {detail.terms.length>0&&<small>Top overlapping words · {detail.terms.join(', ')}</small>}</div>}
 {current.matched.length>0&&<p><b>Matching skills</b> · {current.matched.join(', ')}</p>}
 {current.missing.length>0&&<p><b>Check these skills</b> · {current.missing.join(', ')}</p>}
 <div className="actions"><button className="primary" onClick={()=>{coach(current);close()}}><ScanText/>Check ATS score</button>
 {!current.example&&<><button className="secondary" onClick={()=>save(current)}>{t?.saved?'Unsave':'Save job'}</button>
 {live&&<button className="secondary" onClick={()=>details(current)}>Job details</button>}</>}</div>
 {own&&<small>Saving or opening in ATS coach stores this job in your workspace.</small>}
 <p style={{whiteSpace:'pre-line',overflowWrap:'anywhere'}}>{current.description}</p></div></Modal>}
 {dialog==='tracker'&&<Modal title="Follow-up review" close={close}><div className="stack">
 <p>Check for replies before contacting an employer. Waiting time starts when you last set the stage to Applied. An overdue follow-up has a planned date before today in India.</p>
 {tr.alerts.map(t=><div className="item" key={t.job.id}><h4>{t.job.company} · {t.job.title}</h4><p>{Math.floor((Date.now()-t.time!)/86400000)} days since marking Applied</p></div>)}
 {tr.overdue.map(t=><div className="item" key={t.job.id}><h4>{t.job.company}</h4><p>Follow-up due {t.followUp} · {t.job.title}</p></div>)}
 {!tr.alerts.length&&!tr.overdue.length&&<p>No overdue items. Set a stage and date under Track & add notes on a real listing.</p>}
 <button className="primary" onClick={track}>Open applications</button>
 </div></Modal>}
 {dialog==='csv'&&<Modal title="Analyse your own CSV" close={close}><div className="stack"><p>Import up to 500 rows for comparison. The CSV stays in this tab. Save individual openings to keep them in your workspace.</p>
 <div className="item"><h4>Required columns</h4><p>title, company, description</p><h4>Optional columns</h4><p>location, mode, url, salary_lpa, posted</p><small>Use HTTPS links, annual salary in ₹ lakh and dates in YYYY-MM-DD format. Save the file as UTF-8.</small></div>
 <label className="file"><Upload/>Choose a CSV file<input type="file" accept=".csv,text/csv" onChange={e=>{read(e.target.files?.[0]);e.target.value=''}}/></label>
 {notice&&<p role="alert">{notice}</p>}
 <button className="text" onClick={()=>download('Career-Atlas-template.csv','title,company,description,location,mode,url,salary_lpa,posted\r\n')}>Download blank template</button>
 {uploaded.length>0&&<button className="secondary" onClick={()=>{upload([]);change('Job feed');close()}}>Remove CSV from this tab</button>}
 </div></Modal>}
 {dialog==='method'&&<Modal title="How the analysis works" close={close}><div className="stack">
 <div className="item"><h4>Ranking</h4><p>70 points come from skill overlap, role titles and experience. Up to 30 come from TF-IDF cosine similarity between your profile text and each listing, with the job title repeated for emphasis. Your saved, tracked and hidden jobs can adjust feed priority by up to six points. Priorities are rounded and bounded at 0–100.</p><p>These numbers describe text relevance. They cannot predict an employer’s decision. ATS coach checks the separate résumé you give it.</p></div>
 <div className="item"><h4>Unusual wording</h4><p>A 64-tree Isolation Forest checks capital letters, repeated phrases, exclamation marks, digits and links. It needs 20 words. A visible feature and an unusually high score must both be present.</p>
 <p>Trained on {evaluation.training_rows} synthetic descriptions. The test found {evaluation.matrix_tn_fp_fn_tp[3]} of 12 seeded style anomalies in 144 fictional listings. Real-world performance is unknown. No model output is a finding of fraud.</p></div>
 <div className="item"><h4>Salary and listing checks</h4><p>Salary uses disclosed annual lakh amounts or range midpoints. Each title needs six unique examples. A robust z-score above 3.5 in either direction triggers a check. When median absolute deviation is zero, the difference must exceed ₹2 LPA and 50% of the median. Experience and city differences can explain the result.</p><p>Rules also check text or URL duplicates, fee language, junior titles mentioning five or more years and postings over 60 days old. Skill shares include duplicates. Multiple flags can apply to a listing.</p></div>
 </div></Modal>}
 </div>
}
