'use client'
import {useState,useEffect,useMemo,useRef,useCallback} from 'react'
import {Compass,Bookmark,BriefcaseBusiness,GraduationCap,ChevronDown,Zap,Search,MapPin,Building2,SlidersHorizontal,Plus,RefreshCw,Check,FileText,Sparkles,Pencil,ChevronLeft,EyeOff,Globe2,Lightbulb,CircleCheck,TriangleAlert,Mail,Clock3,Layers,BookmarkCheck,Bot,Info,X,LayoutList} from 'lucide-react'
import {defaults,blankProfile,initial,ids,boards,searchBoards,applyEmail,safeLink,portals,type Profile,type Job,type Track} from '@/lib/jobs'
import {ranker,practice,type Role} from '@/lib/match'
import Coach from './coach'
import ITMatches,{type Criteria} from './it-matches'
import {BrainCircuit,ExternalLink} from 'lucide-react'
import Insights from './insights'
import {BarChart3,LogOut,UserRound as UserRoundLocal} from 'lucide-react'
import {sheet,calendar} from '@/lib/agent'
import {download} from '@/lib/resume-io'
import {ScanText,CalendarDays,Download} from 'lucide-react'
import {Brand,Select,Modal,Place,ProfileForm,ImportForm,Practice,Draft,Auto} from './widgets'
const nav=['Discover','Saved','Applications','Interview prep','ATS coach','Insights','IT matches']
const icons=[Compass,Bookmark,BriefcaseBusiness,GraduationCap,ScanText,BarChart3,BrainCircuit]
const stages=['Not tracked','Preparing','Applied','Interview','Offer','Rejected','Withdrawn']
const tabs=['Overview','Skill gaps','Interview prep']
import {base,applied,byDate,goes,searchTerms,ages,levels,scores,orders,emptySearch,savedSchema,type Query,type SavedSearch} from '@/lib/discovery'
type SourceState={jobs:Job[],termKey?:string,at?:number,failed?:boolean}
type Data={profile?:Profile}&Record<string,any>
const cleanTitle=(s:string)=>s.replace(/[^\p{L}\p{M}\p{N}]/gu,'').toLowerCase()
function removeRole(j:Role):Job{
 const {years,matched,missing,score,boost,target,rank,...job}=j
 return job
}
const getTrack=(data:Data,j:Job)=>data['job:'+j.id] as Track|undefined
function Score({j}:{j:Role}){return <div className={'ring '+(j.score<60?'amber':'')} style={{'--score':j.score+'%'} as any}><div><b>{j.score}%</b><span>Match</span></div></div>}
function Badge({j}:{j:Role}){return <span className={'badge '+(j.score<60?'amber':'')}><Sparkles/>{j.score}% match</span>}
function Source({j}:{j:Role}){
return j.source==='Himalayas'?<a href="https://himalayas.app" rel="noreferrer" target="_blank" className="text">Sourced from Himalayas</a>:<>{j.source}</>
}
function Freshness({j}:{j:Role}){
 if(j.expired)return <>No longer in feed</>
 if(j.posted&&!j.snapshot)return <>Posted {dateLabel(j.posted)}</>
 if(j.checked&&!j.snapshot)return <>Reviewed {new Date(j.checked).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</>
 if(j.imported)return <>Added by you</>
 if(j.snapshot)return <>Snapshot · Verify opening</>
 return <>{j.posted?'Posted '+new Date(j.posted).toLocaleDateString('en-IN',{month:'short',day:'numeric',year:'numeric'}):'From latest feed'}</>
}
function insight(j:Role,p:Profile){
 const match=j.matched.slice(0,3)
 const gap=j.missing.slice(0,2).map(s=>s.length>1&&s[1]===s[1].toLowerCase()&&!['Python','Tableau','Looker','Excel','Power BI','BigQuery','Salesforce','Java','Scala','Pandas','Snowflake','Oracle','Agile','Metabase'].includes(s)?s[0].toLowerCase()+s.slice(1):s)
 const names=(xs:string[])=>xs.length>1?xs.slice(0,-1).join(', ')+' and '+xs.at(-1):xs[0]
 const gapText=gap.length?'Review '+names(gap)+' before the interview.':'Prepare a specific example of how you used these skills.'
 if(!j.matched.length)return 'Your profile shows no clear overlap with the skills detected here. Compare the full listing with your experience before applying.'
 if((j.years.min||0)>p.years)return 'Your background includes '+names(match)+'. The role asks for at least '+j.years.min+' years, above the '+p.years+' years in your profile.'
 return 'Your experience with '+names(match)+' fits this role. '+gapText
}
function Skills({j}:{j:Role}){return <>
 <div className="skill-block"><h4>Matching skills <span>{j.matched.length}</span></h4><div className="chips">{j.matched.map(x=><span key={x}><Check/>{x}</span>)}{!j.matched.length&&<small>No overlapping skills detected.</small>}</div></div>
 <div className="skill-block"><h4>Missing from your profile <span>{j.missing.length}</span></h4><div className="chips missing">{j.missing.map(x=><span key={x}>{x}</span>)}{!j.missing.length&&<small>No additional terms detected. Check the complete description.</small>}</div></div></>}
function dateLabel(ms:number){
 return new Date(ms).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
}
export default function Home(){
 const [criteria,fillCriteria]=useState<Criteria|null>(null),[itSource,switchSource]=useState('My search')
 const [pinned,pin]=useState<Role|null>(null)
 const local=typeof document!=='undefined'&&!!document.documentElement.dataset.scope
 const offline=local&&document.documentElement.dataset.offline==='yes'
 const prefix=local?document.documentElement.dataset.scope+'rw:':'rw:'
 const [uploaded,upload]=useState<Job[]>([]),[dataset,setDataset]=useState(offline?'Sample data':'Job feed')
 const [page,setPage]=useState(offline?5:0),[chosen,choose]=useState(''),[tab,setTab]=useState(0),[popup,show]=useState(''),[mobile,setMobile]=useState(false)
 const [data,setData]=useState<Data>({}),[sync,setSync]=useState('loading')
 const [q,setQ]=useState<Query>(base),[draft,setDraft]=useState<Query>(base),[filters,setFilters]=useState<Query>(base)
 const [sort,setSort]=useState<string>('Newest first'),[stage,setStage]=useState('All stages'),[count,more]=useState(30)
 const [curated,storeCurated]=useState<Job[]>([]),[stale,flag]=useState(false)
 const [batches,fill]=useState<Record<string,SourceState>>({}),[updating,working]=useState(true)
 const [message,notice]=useState(''),[autoId,pre]=useState(''),[portalQuery,setPortalQuery]=useState('')
 const ref=useRef<HTMLElement>(null),busy=useRef(false),timer=useRef<any>(0),writes=useRef(Promise.resolve())
 const p=data.profile||blankProfile
 const active=useRef<SavedSearch>(emptySearch),readySearch=useRef(false),edited=useRef(false),currentPage=useRef(page)
 const [remoteBusy,setRemoteBusy]=useState(false),remoteId=useRef(0)
 const [savingSearch,setSavingSearch]=useState(false),lastWrite=useRef(0)
 const [now,clock]=useState(()=>Date.now())
 function toast(s:string){notice(s);clearTimeout(timer.current);timer.current=setTimeout(()=>notice(''),3700)}
 function persist(key:string,v:any){
 setData(prev=>{const d={...prev};if(v===null)delete d[key];else d[key]=v;return d})
 if(sync==='online'||local||key==='discovery'){
 const write=key==='discovery'?++lastWrite.current:0
 if(write)setSavingSearch(true)
 writes.current=writes.current.then(async()=>{
 try{const r=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,value:v})});if(!r.ok)throw Error();if(write&&write===lastWrite.current)setSync('online')}
 catch{setSync('error');toast(local?'Save failed. Keep this tab open and check the server.':'Changes are on this device only. Sync failed.')}
 finally{if(write&&write===lastWrite.current)setSavingSearch(false)}
 })
 }
 if(!local)try{if(v===null)localStorage.removeItem(prefix+key);else localStorage.setItem(prefix+key,JSON.stringify(v))}
 catch{if(sync!=='online')toast('Storage unavailable. Keep this page open.')}
 }
 function change(j:Role,v:Partial<Track>){
 const key='job:'+j.id
 const t={...data[key],...v,job:removeRole(j)}
 persist(key,!t.job.imported&&!t.interest&&!t.saved&&!t.hidden&&!t.stage&&!t.answers&&!t.note&&!t.memo&&!t.followUp?null:t)
 }
 const searchRemote=useCallback(async(search:Query)=>{
 if(offline)return
 const request=++remoteId.current
 setRemoteBusy(true)
 await Promise.all(searchBoards.map(async board=>{
 const terms=searchTerms(search,board),termKey=JSON.stringify(terms)
 fill(prev=>{
 if(!prev[board]||prev[board].termKey===termKey)return prev
 const next={...prev};delete next[board];return next
 })
 if(!terms.length)return
 const jobs=new Map<string,Job>()
 let fails=0
 for(const term of terms){
 if(request!==remoteId.current)return
 try{
 const res=await fetch('/api/jobs?board='+board+'&q='+encodeURIComponent(term),{signal:AbortSignal.timeout(16000),cache:'no-store'})
 if(!res.ok)throw Error()
 const reply=await res.json() as SourceState
 if(!Array.isArray(reply.jobs))throw Error()
 for(const job of reply.jobs)jobs.set(job.id,job)
 }catch{fails++}
 }
 if(request!==remoteId.current)return
 fill(prev=>({...prev,[board]:{jobs:jobs.size||!fails?[...jobs.values()]:(prev[board]?.termKey===termKey?prev[board].jobs:[]),at:fails===terms.length?prev[board]?.at:Date.now(),termKey,failed:!!fails}}))
 }))
 if(request!==remoteId.current)return
 setRemoteBusy(false)
 },[offline])
 const refresh=useCallback(async()=>{
 clock(Date.now())
 if(offline){working(false);return}
 if(readySearch.current)searchRemote(active.current.query)
 if(busy.current)return
 busy.current=true;working(true)
 if(!local)fetch('/api/curated',{cache:'no-store',signal:AbortSignal.timeout(12000)}).then(async r=>{
 if(!r.ok)throw Error()
 const data=await r.json() as {jobs:Job[]}
 if(!Array.isArray(data.jobs))throw Error()
 storeCurated(data.jobs);flag(false)
 }).catch(()=>flag(true))
 const queue=ids.filter(k=>!searchBoards.includes(k))
 const result:Record<string,SourceState>={}
 let firstPaint=false
 async function worker(){
 while(queue.length){
 const b=queue.shift()!
 try{
 const res=await fetch('/api/jobs?board='+encodeURIComponent(b),{signal:AbortSignal.timeout(16000),cache:'no-store'})
 if(!res.ok)throw Error()
 const {jobs,at}=await res.json() as SourceState;if(!Array.isArray(jobs))throw Error()
 result[b]={jobs,at}
 if(!firstPaint&&Object.keys(result).length>=3){firstPaint=true;const partial=Object.fromEntries(Object.entries(result).filter(([,v])=>!v.failed));fill(prev=>({...prev,...partial}))}
 }catch{result[b]={jobs:[],failed:true}}
 }
 }
 await Promise.all(Array.from({length:5},worker))
 fill(prev=>{for(const b of Object.keys(result))if(result[b].failed&&prev[b]?.at)result[b]={...prev[b],failed:true};return {...prev,...result}})
 working(false);busy.current=false
 },[searchRemote,local,offline])
 useEffect(()=>{
 let cancel=false
 async function start(){
 let cached:Data={},saved:unknown
 if(!local)try{for(const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix)))cached[key.slice(prefix.length)]=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 try{
 const r=await fetch('/api/workspace',{cache:'no-store',signal:AbortSignal.timeout(7000)})
 if(!r.ok)throw Error()
 const server=await r.json() as Data;saved=server.discovery;if(!cancel){setData(v=>({...server,...v}));setSync('online')}
 }catch{saved=cached.discovery;if(!cancel){setData(prev=>({...cached,...prev}));setSync('local')}}
 if(cancel)return
 const restored=savedSchema.safeParse(saved)
 if(!readySearch.current&&restored.success){
 active.current=restored.data
 if(currentPage.current===0){setQ(restored.data.query);setSort(restored.data.order);if(!edited.current)setDraft(restored.data.query)}
 }
 readySearch.current=true
 searchRemote(active.current.query)
 }
 start();refresh()
 const loop=setInterval(()=>{if(!document.hidden)refresh()},3600000)
 const tick=setInterval(()=>clock(Date.now()),60000)
 return ()=>{cancel=true;clearInterval(loop);clearInterval(tick);remoteId.current++}
 },[refresh,searchRemote])
 const history=useMemo(()=>Object.entries(data).filter(([key])=>key.startsWith('job:')).map(([,v])=>v as Track),[data])
 const pool=useMemo(()=>{
 const all=new Map<string,Job>()
 for(const j of initial){const b=batches[j.board];if((!b||b.failed)&&Date.now()<Date.UTC(2027,0,10))all.set(j.id,j)}
 for(const [k,batch] of Object.entries(batches))for(const j of batch.jobs){if(k!=='himalayas'||!Array.from(all.values()).some(x=>cleanTitle(x.title+x.company)===cleanTitle(j.title+j.company)))all.set(j.id,batch.failed?{...j,snapshot:true}:j)}
 const urls=new Map(Array.from(all.values()).map(j=>[j.url.split('?')[0]+'|'+cleanTitle(j.title),j]))
 for(const v of curated){
 const dup=urls.get(v.url.split('?')[0]+'|'+cleanTitle(v.title))
 if(dup)all.set(dup.id,{...v,id:dup.id,board:dup.board,source:dup.source,posted:v.posted||dup.posted,mode:v.mode||dup.mode})
 else all.set(v.id,v)
 }
 for(const t of history){
 if(all.has(t.job.id)||t.interest&&!t.saved&&!t.stage&&!t.hidden&&!t.job.imported&&!t.answers&&!t.memo&&!t.note&&!t.followUp)continue
 const current=batches[t.job.board]
 all.set(t.job.id,{...t.job,expired:(t.job.board==='daily'&&!stale)||!!current&&!current.failed&&!searchBoards.includes(t.job.board),snapshot:t.job.imported?false:true})
 }
 return Array.from(all.values()).map(ranker(p,history)).sort((a,b)=>Number(b.target)-Number(a.target)||b.rank-a.rank||(b.matched.length-a.matched.length)||(b.posted||0)-(a.posted||0))
 },[history,p,batches,curated,stale])
 const liveQ=active.current.query
 const labPool=useMemo(()=>pool.filter(v=>!v.expired&&!getTrack(data,v)?.hidden&&goes(liveQ,v,now)),[pool,data,liveQ,now])
 const cities=useMemo(()=>Array.from(new Set(pool.flatMap(j=>j.location.split(/\s*(?:,|\/|;|\bor\b|\|)\s*/).map(x=>x.trim())).filter(x=>x.length>1&&x.length<45&&!/^india$|^remote$/i.test(x)))).sort(),[pool])
 const sources=Array.from(new Set(['Greenhouse','Ashby','Lever','Himalayas','Youth4work','JobsForce India',...pool.map(j=>j.source),...(filters.source!==base.source&&filters.source!=='Reviewed jobs'?[filters.source]:[])])).sort()
 const matches=(f:Query)=>pool.filter(v=>(f.hidden?getTrack(data,v)?.hidden:!getTrack(data,v)?.hidden&&!v.expired)&&goes(f,v,now)).length
 const filtered=pool.filter(j=>{
 const t=getTrack(data,j)
 if(page===1&&!t?.saved||page===2&&(!t?.stage||stage!=='All stages'&&t.stage!==stage))return false
 if(page===0&&(q.hidden?!t?.hidden:!!t?.hidden||j.expired))return false
 if((page===3||page===4)&&(t?.hidden||j.expired))return false
 return goes(q,j,now)
 })
 if(sort==='Newest first')filtered.sort(byDate)
 if(sort==='Company A–Z')filtered.sort((a,b)=>a.company.localeCompare(b.company))
 if(page===2)filtered.sort((a,b)=>(getTrack(data,b)?.time||0)-(getTrack(data,a)?.time||0))
 const j=filtered.find(job=>job.id===chosen)||filtered[0]
 useEffect(()=>{if(j&&(tab!==0||popup==='draft'||popup==='track')&&!chosen)choose(j.id)},[j,tab,chosen,popup])
 const t=j&&getTrack(data,j),activeFilters=applied(q).length
 const live=Object.values(batches).filter(b=>!b.failed).length
 const lastReview=Math.max(0,...curated.map(j=>j.checked||0))
 const last=Math.max(...Object.values(batches).map(b=>b.at||0),0)
 const close=()=>show('')
 function setQuery(v:Query){
 setQ(v);setDraft(v);more(30);choose('');setMobile(false);setTab(page===3?2:0)
 }
 function remember(v:Query,order:string){
 active.current={query:{...v,hidden:false},order};readySearch.current=true
 persist('discovery',active.current)
 }
 function applyFilters(next:Query){
 const v={...next,search:next.search.trim(),titles:next.titles.trim(),skills:next.skills.trim(),company:next.company.trim(),city:next.city.trim()||base.city}
 setQuery(v);clock(Date.now())
 if(page===0){remember(v,sort);searchRemote(v)}
 }
 function go(i:number){
 currentPage.current=i;setPage(i);setQuery(i===0?active.current.query:base);setSort(i===0?active.current.order:orders[0]);setStage('All stages');setTab(i===3?2:0);window.scrollTo({top:0});close()
 }
 function select(id:string,tabNumber=page===3?2:0){choose(id);setTab(tabNumber);setMobile(true);if(window.matchMedia('(max-width:800px)').matches)window.scrollTo({top:0});else if(ref.current&&ref.current.getBoundingClientRect().top<0)ref.current.scrollIntoView({block:'start'})}
 function save(job:Role){const prev=getTrack(data,job)?.saved;change(job,{saved:!prev});toast(prev?'Removed from saved jobs':'Job saved');if(page===1&&prev)setMobile(false);else choose(job.id)}
 function openSources(){setPortalQuery([liveQ.titles.split(',')[0],liveQ.search,liveQ.skills].filter(Boolean).join(' ').slice(0,100)||liveQ.company);show('sources')}
 const currentTitle=['Discover jobs','Saved jobs','Applications','Interview prep','ATS coach','Insights','IT matches'][page]
 const headings=['Search across India by role, location and posting date.','Return to the roles you’ve bookmarked.','Keep track of the applications you’re working on.','Practise questions tailored to each job description.']
 const enroll=(job:Role,value:string)=>{change(job,{stage:value===stages[0]?'':value,time:Date.now()});toast(value===stages[0]?'Removed from applications':'Application updated to '+value);if(page===2&&value===stages[0])setMobile(false);else choose(job.id)}
 const queue=(id='')=>{if(offline){toast('Email sending is disabled in offline mode.');return}if(!data.profile){toast('Create your profile before applying by email.');show('profile');return}pre(id);show('auto')}
 function add(job:Job){
 const dup=pool.find(v=>(page!==4||job.description.trim()===v.description.trim())&&(job.url&&job.url===v.url&&cleanTitle(job.title)===cleanTitle(v.title)||cleanTitle(job.company+job.title)===cleanTitle(v.company+v.title)&&job.location===v.location))
 if(dup){change(dup,{saved:true,hidden:false});toast('Already in your matches. Original saved.')}
 else{persist('job:'+job.id,{job,saved:true});toast('Added to saved jobs')}
 if(page===4&&!dup){coaching(ranker(p,history)(job));return}
 if(page===4&&dup){coaching(dup);return}
 if(page===5||page===6){setDataset('Job feed');coaching(dup||ranker(p,history)(job));return}
 go(1);select(dup?.id||job.id,1)
 }
 const cj=pool.find(x=>x.id===pinned?.id)||pinned||j
 useEffect(()=>{if(page===4&&cj&&!pinned)pin(cj)},[cj,pinned,page])
 function coaching(job:Role){pin(job);go(4)}
 function inspect(job:Role,prep:boolean){
 if(!pool.some(v=>v.id===job.id&&!v.expired)||getTrack(data,job)?.hidden){toast('This job is no longer in Discover. Check the original listing.');return}
 go(prep?3:0);select(job.id,prep?2:0)
 }
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
 const upcoming=history.filter(t=>t.followUp&&t.stage&&!['Offer','Rejected','Withdrawn'].includes(t.stage)).sort((a,b)=>a.followUp!.localeCompare(b.followUp!))
 const stats=history.filter(h=>h.saved).length
 return <>
 <header><div className="shell bar">
 <button className="wordmark" onClick={()=>go(0)}><img width="37" height="37" src="/favicon.svg" alt=""/>Career Atlas</button>
 <nav aria-label="Workspace">{[0,6,4,1,2,3,5].map(i=>{const n=nav[i],Icon=icons[i];return <button className={page===i?'active':''} key={n} onClick={()=>i===4&&j&&page!==4?coaching(j):go(i)}><Icon/><span>{n}</span>{i===1&&stats>0&&<b>{stats}</b>}</button>})}</nav>
 <div className="account"><button className="auto" onClick={()=>offline?show('profile'):queue()}>{offline?<><UserRoundLocal/>Account</>:<><Zap/>Auto-apply</>}</button>
 <button className="avatar" onClick={()=>show('profile')} aria-label="Edit profile"><b>{!p.name?<UserRoundLocal/>:p.name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</b><ChevronDown/></button></div>
 </div></header>
 {page===6?<ITMatches sources={openSources} feedState={offline?'Offline mode':updating||remoteBusy||live?'':'Live feeds unavailable'} criteria={criteria} update={fillCriteria} source={itSource} switchSource={switchSource} profile={data.profile} jobs={labPool} history={history} search={applied(liveQ).map(f=>f.text).join(' · ')} busy={updating||remoteBusy} refresh={()=>refresh()} discover={()=>go(0)} edit={()=>show('profile')} vote={(v,n)=>change(v,{interest:n,voted:n?Date.now():undefined})} save={save} coach={v=>{if(v.imported&&!getTrack(data,v))change(v,{saved:true});coaching(v)}} details={v=>inspect(v,false)} add={()=>show('import')} uploaded={uploaded} upload={upload}/>:page===5?<Insights profile={dataset==='Sample data'&&!data.profile?defaults:p} jobs={labPool} searchLabel={applied(liveQ).map(f=>f.text).join(' · ')} discover={()=>go(0)} history={history} edit={()=>show('profile')} save={save} coach={v=>{if(v.imported&&!getTrack(data,v))change(v,{saved:true});coaching(v)}} track={()=>go(2)} details={v=>inspect(v,false)} add={()=>show('import')} sources={openSources} busy={updating||remoteBusy} uploaded={uploaded} upload={upload} dataset={dataset} switchData={setDataset}/>:page===4&&cj?<Coach key={cj.id} j={cj} pool={filtered} p={p} history={history} pick={coaching} add={()=>show('import')} goJob={prep=>inspect(cj,prep)} answer={v=>{if(!cj.example)change(cj,v)}} notify={toast} save={()=>{if(!cj.example)save(cj)}}/>:page===4?<main className="shell empty"><h2>Analyse a job description</h2><p>Choose an opening from Discover or paste one directly.</p><button className="primary" onClick={()=>show('import')}>Paste job</button></main>:<div className={'dashboard '+(mobile&&j?'detail-open':'')}>
 <section className="hero"><div className="shell">
 <h1>{currentTitle}</h1>{page!==0&&!data.profile&&<button style={{marginTop:8}} className="text" onClick={()=>show('profile')}>Create a profile for match scores</button>}<p>{headings[page]} {page===0&&<button className="edit" onClick={()=>show('profile')}>{data.profile?'Edit profile':'Create profile'}<Pencil/></button>}</p>
 <form className="find" onSubmit={e=>{e.preventDefault();applyFilters(draft)}}>
 <label className="search"><Search/><input type="search" placeholder="Job title, company or skill" aria-label="Search jobs" maxLength={100} value={draft.search} onChange={e=>{edited.current=true;setDraft({...draft,search:e.target.value})}}/></label>
 <label className="select city-search"><MapPin/><input aria-label="Location" type="search" placeholder="All locations" list="job-cities" maxLength={140} value={draft.city===base.city?'':draft.city} onChange={e=>{edited.current=true;setDraft({...draft,city:e.target.value||base.city})}}/><datalist id="job-cities">{[...new Set(['Delhi NCR','Bengaluru','Hyderabad','Mumbai','Chennai','Pune','Gurugram','Noida','Kolkata',...cities])].map(city=><option key={city} value={city}/>)}</datalist></label>
 <Select label="Work mode" icon={<Building2/>} value={draft.mode} options={[base.mode,'On-site','Hybrid','Remote']} change={s=>{edited.current=true;setDraft({...draft,mode:s})}}/>
 <button type="button" className="filters" aria-label="Filters" onClick={()=>{setFilters(draft);show('filters')}}><SlidersHorizontal/>Filters{activeFilters>0&&<b>{activeFilters}</b>}</button>
 <button className="primary findbutton">Search jobs</button>
 </form>
 </div></section>
 <main className="shell">
 <div className="tools">
 <div className="line"><h2>{page===0?q.hidden?'Hidden jobs':activeFilters?'Search results':'All jobs':page===1?'Saved':page===2?'Tracked jobs':'Choose a job'} <span>{filtered.length}</span></h2>
 {page===2?<Select value={stage} label="Filter by stage" options={['All stages',...stages.slice(1)]} change={setStage}/>:<Select value={sort} label="Sort results" options={data.profile?[...orders]:orders.filter(x=>x!=='Best match')} change={v=>{setSort(v);choose('');if(page===0)remember(q,v)}}/>}</div>
 <div className="toolright"><button className="last" onClick={openSources} title="View feed status">{updating||remoteBusy?<><RefreshCw className="spin"/>Checking feeds</>:live?<><Clock3/>Updated {new Date(last).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})}</>:lastReview?<><Clock3/>Reviewed {new Date(lastReview).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}</>:<><Clock3/>Saved listings · Verify openings</>}</button><button className="soft" onClick={openSources}><Layers/>Job sources</button>
 <button className="icon refresh" disabled={updating} aria-label="Refresh job feeds" title="Refresh job feeds" onClick={()=>refresh()}><RefreshCw className={updating?'spin':''}/></button>
 <button className="secondary" onClick={()=>show('import')}><Plus/>Add job</button></div>
 </div>
 {page===2&&history.some(t=>t.stage)&&<div className="trackingline"><button className="soft" onClick={()=>show('followups')}><CalendarDays/>{upcoming.length?upcoming.length+' follow-ups · '+upcoming.filter(t=>t.followUp!<=today).length+' due':'Plan a follow-up'}</button><button className="secondary" onClick={()=>download('Career-Atlas-Applications.csv',sheet(history.filter(t=>!!t.stage)))}><Download/>Export CSV</button></div>}
 {page===0&&<div className="date-strip" aria-label="Posted date"><span><Clock3/>Date posted</span>{ages.map(age=><button type="button" key={age} aria-pressed={q.age===age} onClick={()=>applyFilters({...draft,age})}>{age}</button>)}</div>}
 {page===0&&<div className="itjump"><button className="primary" onClick={()=>{switchSource('My search');go(6)}}><BrainCircuit/>Rank IT matches</button><small>Search on</small>{portals([q.titles.split(',')[0],q.search,q.skills].filter(Boolean).join(' ')||q.company,q.city===base.city?'':q.city.split(',')[0],q.age,q.mode).slice(0,3).map(([name,url])=><a key={name} href={url} target="_blank" rel="noreferrer">{name}<ExternalLink/></a>)}<button className="text" onClick={openSources}>More sites</button></div>}
 {page===0&&!!data.discovery&&<small role="status" className="search-sync">{savingSearch?'Saving search…':sync==='online'?(local?'Search saved to this account':'Search synced · Daily check at 8 am IST'):sync==='loading'?'Loading search…':local?'Search not synced. Check the local server.':'Device only · The daily check uses the last synced search.'}</small>}
 {activeFilters>0&&<div className="applied selection"><div>{applied(q).map(({key,text})=><button key={key} aria-label={'Remove '+text} onClick={()=>applyFilters({...q,[key]:base[key]})}>{text}<X/></button>)}</div><button className="text" onClick={()=>applyFilters(base)}>Clear filters</button></div>}
 {!j?<div className="empty"><div className="emptylogo">{page===1?<Bookmark/>:page===2?<BriefcaseBusiness/>:<Search/>}</div><h2>{page===1&&!activeFilters?'No saved jobs yet':page===2&&!activeFilters&&stage==='All stages'?'No applications yet':'No jobs match these filters'}</h2><p>{page===1&&!activeFilters?'Use the bookmark on any job to find it here.':page===2&&!activeFilters&&stage==='All stages'?'Choose a job and update its application status to track it here.':'Try a broader search or bring in a job from another site.'}</p><div className="actions"><button className="primary" onClick={()=>{if(!activeFilters&&stage==='All stages')go(0);else{setStage('All stages');applyFilters(base)}}}>{activeFilters||stage!=='All stages'?'Reset filters':'Discover jobs'}</button><button className="secondary" onClick={openSources}>Job sources</button></div></div>:
 <div className="split">
 <section className="list" aria-label="Job results">
 {filtered.slice(0,count).map(v=>{
 const tr=getTrack(data,v)
 return <article key={v.id} className={'job '+(j.id===v.id?'selected':'')}>
 <button className="job-hit" aria-label={v.title+' at '+v.company} onClick={()=>select(v.id)}/>
 <div className="jobtop"><Brand job={v}/><div className="jobtext"><h3>{v.title}</h3><p>{v.company}</p></div>
 <button aria-label={(tr?.saved?'Unsave ':'Save ')+v.title} onClick={()=>save(v)} className={'icon save '+(tr?.saved?'saved':'')}><Bookmark fill={tr?.saved?'currentColor':'none'}/></button></div>
 <Place j={v}/>
 <div className="bottom">{data.profile&&<Badge j={v}/>}<span className="listed-on">{v.posted?dateLabel(v.posted):v.checked?'Reviewed '+dateLabel(v.checked):v.snapshot?'Snapshot':'Date unavailable'}</span>{tr?.stage&&<span className="stage">{tr.stage}</span>}<span className="source">{v.expired?'Unavailable':v.source}</span></div>
 </article>})}
 {filtered.length>count&&<button className="secondary" onClick={()=>more(count+30)}>Show more jobs</button>}
 <button className="soft other" onClick={openSources}><Globe2/>Explore other job sites</button>
 </section>
 <article className="detail" ref={ref} key={j.id}>
 <button className="back" onClick={()=>{setMobile(false);window.scrollTo({top:0})}}><ChevronLeft/>Back to jobs</button>
 <div className="detailhead">
 <div className="jobtop"><Brand job={j}/><div className="jobtext"><h2>{j.title}</h2><p>{j.company}</p></div>{data.profile&&<Score j={j}/>}</div>
 <Place j={j}/>
 <div className="actions">
 {applyEmail(j)&&!j.expired&&!t?.stage?<button className="primary" onClick={()=>queue(j.id)}><Mail/>Apply by email</button>:safeLink(j.url)?<a className="primary" target="_blank" rel="noreferrer" onClick={()=>{if(!t?.stage)enroll(j,'Preparing')}} href={safeLink(j.url)}>{j.expired?'Check listing':t?.stage?'View posting':'Apply now'}</a>:<button className="primary" onClick={()=>show('track')}><BriefcaseBusiness/>Track job</button>}
 <button className="secondary" onClick={()=>save(j)}>{t?.saved?<BookmarkCheck/>:<Bookmark/>}{t?.saved?'Saved':'Save job'}</button>
 <button className="secondary" onClick={()=>show('draft')}><FileText/>Cover letter</button>
 <button className="icon manage" aria-label="Application status and job options" title="Application status and job options" onClick={()=>show('track')}><span>•••</span></button>
 </div>
 {t?.stage&&<div className="status"><span><CircleCheck/> {t.stage}</span>{t.stage==='Preparing'&&<button className="text" onClick={()=>enroll(j,'Applied')}>Mark as applied</button>}<button className="text" onClick={()=>show('track')}>Update status</button></div>}
 </div>
 <div className="coachlink"><button onClick={()=>coaching(j)}><ScanText/>Check ATS score & tailor résumé</button><button onClick={()=>show('track')}>{t?.followUp?'Follow-up · '+t.followUp:'Track & add notes'}</button></div>
 <div className="tabs">{tabs.map((s,i)=><button key={s} className={tab===i?'active':''} onClick={()=>setTab(i)}>{s}{i===1&&data.profile&&j.missing.length>0&&<b>{j.missing.length}</b>}</button>)}</div>
 <div className="content">
 {tab===0?<>{data.profile&&<><div className="insight"><h3><Sparkles/>Match insights</h3><p>{insight(j,p)}</p></div>
 <Skills j={j}/></>}
 <div className="about"><h3>{j.snapshot&&!j.imported?'About the role':'Job description'}</h3>
 <div className="sourceline"><span><Source j={j}/></span><span><Freshness j={j}/></span></div>
 {j.description.split('\n').filter(Boolean).map((s,i)=><p key={i}>{s}</p>)}
 {safeLink(j.url)&&<a className="text" href={safeLink(j.url)} rel="noreferrer" target="_blank">Read original listing</a>}</div>
 </>:tab===1&&!data.profile?<div className="stack"><p>Create a profile to compare your skills with this job. Your search filters stay the same.</p><button className="secondary" onClick={()=>show('profile')}>Create profile</button></div>:tab===1?<div className="stack"><h3>How your experience compares</h3>
 <p>{j.years.min===null?'No clear minimum experience detected.':(j.years.min>p.years?'This role asks for more experience than your profile shows. ':'Your profile meets the minimum years detected. ')+j.years.text+' listed · '+p.years+' years in your profile.'}</p>
 <Skills j={j}/>
 <h3>What to prepare</h3>
 {practice(j).filter(task=>j.missing.includes(task.topic)).slice(0,4).map(task=><div className="item" key={task.topic}><h4>{task.topic}</h4><p>{task.tip}</p></div>)}
 {!j.missing.length&&<p>Pick two requirements from the original description. Prepare a project, a measurable outcome and an example of what you would improve for each.</p>}
 <button className="primary" onClick={()=>setTab(2)}><GraduationCap/>Practise interview questions</button>
 <details><summary>How this score works</summary><p>Best match lists target roles first. Skill coverage contributes 60 points, experience up to 20 and a target title match 20. When years are unknown, 11 points are used. Your saves and hidden jobs train a local preference model that adjusts ranking by up to six points without changing the displayed match. It has adjusted this job by {j.boost} points.</p><p>Skills are identified by keywords, including optional qualifications and alternatives. A missing term means it was absent from your profile. Check the original for eligibility, degree and industry requirements. This score does not predict hiring.</p></details></div>:
 <Practice key={j.id} j={j} t={t} update={v=>change(j,v)}/>}
 </div>
 </article>
 </div>}
 <footer><span>{sync==='online'?(local?'Local workspace · Saved on this computer':'Private workspace · Synced'):sync==='loading'?'Loading profile…':'Device storage only · Sync unavailable'}</span><button className="text" onClick={openSources}>{updating?'Checking job feeds…':live?live+' direct feeds refreshed':lastReview?'Curated and saved listings · Feed status':'Showing saved listings · Check sources'}</button></footer>
 </main></div>}
 {popup==='profile'&&<Modal title={data.profile?'Your profile':'Create your profile'} close={close}>{local&&<div className="line" style={{marginBottom:14}}><small>Local account · {document.documentElement.dataset.user}</small><button className="text" onClick={()=>window.dispatchEvent(new Event('career-atlas-logout'))}><LogOut/>Sign out</button></div>}<ProfileForm p={data.profile||blankProfile} done={v=>{persist('profile',v);choose('');close();if(page===5&&dataset==='Sample data'&&labPool.length&&!offline)setDataset('Job feed');toast('Profile updated. Matches recalculated.')}}/></Modal>}
 {popup==='import'&&<Modal title="Add a job" close={close}><ImportForm done={add}/></Modal>}
 {popup==='filters'&&<Modal title="Job filters" close={close}><div className="stack">
 <label>Job titles<input maxLength={180} value={filters.titles} placeholder="Sales executive, account manager" onChange={e=>setFilters({...filters,titles:e.target.value})}/><small>Separate alternatives with commas. Any one title can match.</small></label>
 <div className="pair"><label>Skills required<input maxLength={180} value={filters.skills} placeholder="Excel, Salesforce" onChange={e=>setFilters({...filters,skills:e.target.value})}/><small>All terms must appear.</small></label>
 <label>Company<input maxLength={100} value={filters.company} placeholder="Any employer" onChange={e=>setFilters({...filters,company:e.target.value})}/></label></div>
 <div className="pair"><label>Experience<Select label="Experience" value={filters.experience} options={[...levels]} change={v=>setFilters({...filters,experience:v})}/></label>
 <label>Date posted<Select label="Date posted" value={filters.age} options={[...ages]} change={v=>setFilters({...filters,age:v})}/></label></div>
 <small>Dates use India time. Jobs with unknown dates or experience are excluded when you filter on that field.</small>
 {data.profile&&<label>Minimum match<Select label="Score" value={filters.score} options={[...scores]} change={v=>setFilters({...filters,score:v})}/></label>}
 <label>Source<Select label="Source" value={filters.source} options={[base.source,'Reviewed jobs',...sources]} change={v=>setFilters({...filters,source:v})}/></label>
 <label className="rowcheck"><input type="checkbox" checked={filters.email} onChange={e=>setFilters({...filters,email:e.target.checked})}/>Accepts applications by email</label>
 {page===0&&<label className="rowcheck"><input type="checkbox" checked={filters.hidden} onChange={e=>setFilters({...filters,hidden:e.target.checked})}/>Show hidden jobs only</label>}
 {page===0&&<small role="status">{matches(filters)} jobs currently match. {local?'Your search is saved to this account.':'Your last synced search also guides the private daily job search.'} Separate cities with commas in Location.</small>}
 <div className="line"><button className="text" onClick={()=>setFilters(base)}>Reset all</button><button className="primary" onClick={()=>{applyFilters(filters);close()}}>Apply filters</button></div>
 </div></Modal>}
 {popup==='sources'&&<Modal title="Job sources" close={close}><div className="stack">
 {!local&&<><h3>Curated job search</h3><p>Scheduled for 8:00 am IST each day. It uses your last synced Discover search, or all roles across India if you clear it. It never submits applications.</p>
 <p>{lastReview?curated.length+' employer listings reviewed, most recently '+new Date(lastReview).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST. Each has a job-specific case in Interview prep. Listings leave this collection after 21 days without a new review.':'No reviewed additions yet.'} {stale?'Could not refresh this collection.':''}</p>
 </>}{offline&&<p className="caution">Offline mode is on. Restart without --offline to refresh job feeds.</p>}<h3>Direct job feeds</h3>
 <p>{updating?'Refreshing…':live+' of '+ids.filter(k=>!searchBoards.includes(k)||searchTerms(liveQ,k).length).length+' eligible feeds responded.'} {last?'Last successful update '+new Date(last).toLocaleString('en-IN')+'. ':''}Feeds refresh on opening and hourly while this page is active. Youth4work, JobsForce India and Himalayas receive job search terms only. Each returns its first page for up to six alternative titles. Open the original for full requirements. If a feed fails, earlier listings may remain. Check availability on the employer’s website.</p>
 <button className="secondary" disabled={updating} onClick={()=>refresh()}><RefreshCw className={updating?'spin':''}/>Refresh feeds</button>
 {['Greenhouse','Lever','Ashby','Himalayas','Youth4work','JobsForce India'].map(s=><details key={s}><summary>{s} · {ids.filter(k=>boards[k][1]===s).length} {['Himalayas','Youth4work','JobsForce India'].includes(s)?'search':'boards'}</summary>
 {ids.filter(k=>boards[k][1]===s).map(k=><div className="line fetch" key={k}><span>{boards[k][0]}</span><small>{searchBoards.includes(k)&&!searchTerms(liveQ,k).length?'Outside search':batches[k]?.failed?'Unavailable':batches[k]?batches[k].jobs.length+' jobs':offline?'Offline':'Checking…'}</small></div>)}
 {s==='Himalayas'&&<p>First page of remote jobs sourced from <a className="text" href="https://himalayas.app" target="_blank" rel="noreferrer">Himalayas</a> for your search in India.</p>}</details>)}
 <small>Initial summaries come from employer listings reviewed on 19 Dec 2026. Static company listings and manually added jobs don’t auto-refresh.</small>
 <h3>Search {portals('','').length} job and career sites</h3><p>Search links open in a new tab. Supported filters vary by site. We use your first city and first title. Some sites open their jobs homepage. Paste a description into Add job for analysis.</p>
 <label>Search term<input value={portalQuery} onChange={e=>setPortalQuery(e.target.value)} maxLength={80}/></label>
 <div className="portals">{portals(portalQuery,liveQ.city===base.city?'':liveQ.city.split(',')[0],liveQ.age,liveQ.mode).map(([name,url])=><a className="secondary" target="_blank" rel="noreferrer" key={name} href={url}>{name}</a>)}</div>
 <button className="primary" onClick={()=>show('import')}><Plus/>Add job</button>
 </div></Modal>}
 {popup==='followups'&&<Modal title="Follow-ups" close={close}><div className="stack">{upcoming.length?upcoming.map(r=><button className="taskrow" key={r.job.id} onClick={()=>{setStage('All stages');setQuery(base);select(r.job.id);close()}}><CalendarDays/><span>{r.job.company} · {r.job.title}<small>{r.followUp} {r.followUp!<=today?'· Due':''}</small></span></button>):<><p>Open Track & add notes on an application to set a follow-up date. Download a calendar event to add it to your calendar.</p>{j&&<button className="primary" onClick={()=>show('track')}>Plan for {j.company}</button>}</>}</div></Modal>}
 {popup==='track'&&j&&<Modal title="Manage job" close={close}><div className="stack"><h3>{j.title} · {j.company}</h3>
 <label>Application status<Select label="Application status" value={t?.stage||stages[0]} options={stages} change={v=>{enroll(j,v);close()}}/></label>
 <p>Opening an employer form only marks it as Preparing. After submitting the form, update its status to Applied.</p>
 {t?.note&&<small>{t.note}</small>}
 <form className="stack" onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);change(j,{stage:t?.stage||'Preparing',time:t?.time||Date.now(),memo:String(form.get('memo')||''),followUp:String(form.get('date')||'')});close();toast('Saved to Applications.')}}>
 <label>Follow-up date<input type="date" name="date" defaultValue={t?.followUp||''}/></label>
 <label>Recruiter and application notes<textarea name="memo" rows={3} maxLength={2000} defaultValue={t?.memo||''} placeholder="Next steps, recruiter, salary discussed…"/></label>
 <button className="primary">Save to applications</button>
 {t?.followUp&&<button className="secondary" type="button" onClick={()=>download('Career-Atlas-follow-up.ics',calendar(j,t.followUp!))}>Download saved calendar event</button>}
 </form>
 <button className="secondary" onClick={()=>{change(j,{hidden:!t?.hidden});close();setMobile(false);toast(t?.hidden?'Job restored':'Job hidden from Discover')}}><EyeOff/>{t?.hidden?'Restore job':'Hide from Discover'}</button>
 {j.imported&&<button className="text" onClick={()=>{if(window.confirm('Delete this imported job, practice answers and tracking history?')){persist('job:'+j.id,null);close();setMobile(false)}}}>Delete imported job</button>}</div></Modal>}
 {popup==='draft'&&j&&<Modal title="Cover letter" close={close}><Draft j={j} p={p} queue={()=>queue(j.id)}/></Modal>}
 {popup==='auto'&&<Auto pre={autoId} close={close} p={p} jobs={pool.filter(v=>{const r=getTrack(data,v);return (autoId?v.id===autoId:goes(liveQ,v,now))&&!v.expired&&!r?.hidden&&(!r?.stage||r.stage==='Preparing')})} cloud={sync==='online'} update={change}/>}
 {message&&<output role="status" className="toast">{message}</output>}
 </>
}
