'use client'
import {useEffect,useRef,useState, type ReactNode} from 'react'
import {X,Check,ChevronDown,Download,Copy,Upload,MapPin,BriefcaseBusiness,Building2,FileText,Lightbulb,ShieldCheck,Info,Mail} from 'lucide-react'
import {interviewFeedback} from '@/lib/agent'
import {readResume} from "@/lib/resume-io"
import {applyEmail,safeLink,type Job,type Profile,type Track} from '@/lib/jobs'
import {resumeInventory} from '@/lib/gaps'
import {inspectResume} from '@/lib/ats'
import {profileSkills,practice,letter,type Role} from '@/lib/match'
export function Brand({job}:{job:Job}){
 const {company:c}=job
 const colors=['#185067','#292254','#198173','#6d42ae','#2457ce','#162b56']
 const key=Array.from(c).reduce((x,t)=>x+t.charCodeAt(0),0)
 if(c.startsWith('Paytm'))return <span className="logo paytm"><span>pay<b>tm</b></span></span>
 if(c==='Amazon')return <span className="logo" style={{background:'#202c3b'}}><svg viewBox="0 0 40 40"><text x="10" y="25" fontFamily="Arial" fontSize="31" fill="#fff" fontWeight="bold">a</text><path d="M4 27Q19 38 35 28" stroke="#ffae26" strokeWidth="3" fill="none" strokeLinecap="round"/><path fill="#ffae26" d="m28 27 10-1-3 8-1-5z"/></svg></span>
 if(c==='Future Standard')return <span className="logo future"><svg viewBox="0 0 40 40" width="77%" fill="white" aria-hidden><path d="M5 7h30l-5 6H5zm0 10h21l-5 6H5zm0 10h13l-5 6H5z"/></svg></span>
 if(c==='Creuto')return <span className="logo creuto"><svg viewBox="0 0 40 40" width="72%" fill="none" stroke="white" strokeWidth="7" aria-hidden><path d="M33 12a15 15 0 1 0 0 16"/><path d="M27 17a8 8 0 1 0 0 6" stroke="#b9d5ff" strokeWidth="4"/></svg></span>
 if(c==='AlphaSense'||c==='Arcana')return <span className="logo" style={{background:c==='AlphaSense'?'#063bd5':'#111731'}}><svg viewBox="0 0 40 40" width="74%" fill="white"><path d="m2 34 16-28h6L8 34Zm13 0 11-19 11 19h-7l-5-8-4 8Z"/></svg></span>
 return <span className="logo monogram" style={{background:colors[key%colors.length]}}>{c.split(/ +/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span>
}
export function Select({label,value,options,change,icon}:{label:string,value:string,options:string[],change:(s:string)=>void,icon?:ReactNode}){
return <label className="select">{icon}<select aria-label={label} value={value} onChange={e=>change(e.target.value)}>{options.map(t=><option key={t} value={t}>{t}</option>)}</select><ChevronDown size={16} className="chev"/></label>
}
export function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=ref.current!;node.showModal();const saved=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{node.close();document.body.style.overflow=saved}},[])
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();close()}} aria-label={title} onClick={e=>{if(e.target===ref.current)close()}}><div className="modal-inner"><div className="modal-head"><h2>{title}</h2><button className="icon" aria-label="Close dialog" onClick={close}><X/></button></div><div className="form">{children}</div></div></dialog>
}
export function Place({j}:{j:Role}){return <div className="place"><span><MapPin/>{j.location}</span>{j.years.text&&<span><BriefcaseBusiness/>{j.years.text}</span>}{j.mode&&<span><Building2/>{j.mode}</span>}</div>}
export function ProfileForm({p,done}:{p:Profile,done:(p:Profile)=>void}){
 const [x,set]=useState(p),[status,msg]=useState(''),[busy,load]=useState(false)
 async function upload(f?:File){
 if(!f)return
 if(f.size>5*1024**2)return msg('Please use a file under 5 MB.')
 load(true);msg('Reading the résumé on your device…')
 try{const {text}=await readResume(f)
 const skills=resumeInventory(inspectResume(text)).map(t=>t.skill)
 if(skills.length===0)throw Error()
 set(v=>({...v,skills:skills.join(', ')}))
 msg('Found '+skills.length+' skill terms. Check the list, experience and introduction before saving.')
 }catch{msg('Could not extract skills. Use a text-based PDF, DOCX or TXT file, or type your skills below.')}
 load(false)
 }
 return <form className="stack" onSubmit={e=>{e.preventDefault();if(x.name.trim()&&x.skills.trim()&&x.roles.trim())done(x)}}>
 <p>Update the details used for matches and application drafts. Enter any profession. Only the fields below are saved to your private profile. Upload the full résumé separately in ATS coach.</p>
 <label className="file"><Upload/>Read skills from a résumé <small>PDF, DOCX or TXT</small><input type="file" accept=".pdf,.docx,.txt" disabled={busy} onChange={e=>upload(e.target.files?.[0])}/></label>
 {status&&<p role="status">{status}</p>}
 <div className="pair"><label>Full name<input required maxLength={85} placeholder="Your name" value={x.name} onChange={e=>set({...x,name:e.target.value})}/></label><label>Years of experience<input required type="number" min={0} max={75} step={0.1} defaultValue={x.years} onChange={e=>set({...x,years:Number(e.target.value)})}/></label></div>
 <label>Target roles, separated by commas<textarea placeholder="Data Analyst, Business Analyst" rows={3} maxLength={600} required value={x.roles} onChange={e=>set({...x,roles:e.target.value})}/></label>
 <label>Skills and tools<textarea required rows={4} placeholder="For example, recruiting, onboarding, Excel" maxLength={2400} value={x.skills} onChange={e=>set({...x,skills:e.target.value})}/></label>
 <label>Application introduction<textarea rows={4} maxLength={1800} value={x.summary} onChange={e=>set({...x,summary:e.target.value})}/></label>
 <small>Matches use terms from your skills and introduction. Confirm that each claim is accurate.</small>
 <button className="primary" disabled={busy}>Save profile</button></form>
}
export function ImportForm({done}:{done:(j:Job)=>void}){
 const [msg,note]=useState('')
 return <form className="stack" onSubmit={e=>{
 e.preventDefault();const d=new FormData(e.currentTarget),v=(k:string)=>String(d.get(k)||'').trim()
 if(!v('title')||!v('company')||v('body').length<25)return note('Enter a title, employer and at least 25 characters of job details.')
 if(v('url')&&!safeLink(v('url')))return note('Enter a valid HTTPS link or leave it blank.')
 let name='Imported';if(v('url'))name=new URL(v('url')).hostname.replace(/^www\./,'')
 done({id:'manual-'+crypto.randomUUID(),board:'manual',imported:true,company:v('company'),source:name,title:v('title'),location:v('location')||'India',mode:v('mode'),description:v('body'),url:v('url')})
 }}>
 <p>Paste a listing from any job site. Include the required experience, qualifications and application instructions.</p>
 <div className="pair"><label>Job title<input name="title" required maxLength={160} placeholder="Data Analyst"/></label><label>Company<input name="company" required maxLength={110} placeholder="Company name"/></label></div>
 <div className="pair"><label>Location<input name="location" maxLength={85} placeholder="India"/></label><label>Work mode<div className="select"><select name="mode"><option value="">Unspecified</option><option>On-site</option><option>Remote</option><option>Hybrid</option></select><ChevronDown className="chev"/></div></label></div>
 <label>Job link (optional)<input name="url" maxLength={1200} type="url" placeholder="https://…"/></label>
 <label>Job description<textarea required name="body" rows={7} minLength={25} maxLength={18000} placeholder="Paste the job description here…"/></label>
 {msg&&<p role="alert">{msg}</p>}
 <button className="primary">Analyse and save job</button>
 </form>
}
export function Practice({j,t,update,focus=''}:{j:Role,t?:Track,focus?:string,update:(changes:Partial<Track>)=>void}){
 const tasks=practice(j)
 if(focus&&!tasks.some(t=>t.topic===focus))tasks.push({topic:focus,question:'How would you use '+focus+' to complete one responsibility in this job?',tip:'Pick a task from the listing. Explain the inputs, your first step, how to verify the result and what another person could do with it. If this is a practice project, say so.'})
 const [index,pick]=useState(Math.max(0,tasks.findIndex(t=>t.topic===focus)))
 const task=tasks[Math.min(tasks.length-1,index)]
 const [answer,edit]=useState(typeof t?.answers?.[task.topic]==='string'?t.answers[task.topic]:'')
 const fb=interviewFeedback(answer,task.topic,j)
 const [show,toggle]=useState(false)
 function next(i:number){pick(i);edit(typeof t?.answers?.[tasks[i].topic]==='string'?t.answers[tasks[i].topic]:'');toggle(false)}
 return <div className="stack practice">
 <div className="line"><h3>Interview practice</h3><small>{tasks.filter(x=>t?.answers?.[x.topic]).length} of {tasks.length} answered</small></div>
 <div className="questions">{tasks.map((x,i)=><button key={x.topic} onClick={()=>next(i)} className={task.topic===x.topic?'chosen':''}>{t?.answers?.[x.topic]&&<Check/>}{x.topic}</button>)}</div>
 <h3>{task.question}</h3>
 <label><textarea aria-label="Your practice answer" placeholder="Write your answer in your own words…" rows={5} maxLength={1800} value={answer} onChange={e=>edit(e.target.value)}/></label>
 <div className="actions"><button className="secondary" onClick={()=>toggle(!show)}><Lightbulb/>{show?'Hide guidance':'Answer guidance'}</button>
 <button className="primary" disabled={!answer.trim()} onClick={()=>{update({answers:{...t?.answers,[task.topic]:answer.trim()}});toggle(true)}}>{j.example?'Check answer':'Save answer'}</button>
 </div>
  {fb.words>0&&<div className="feedback"><h4>Answer feedback</h4><small>{fb.words} words · About {Math.max(1,fb.seconds)} seconds at 130 words per minute</small>
 <div className="signals">{fb.checks.map(c=><span key={c.label} className={c.pass?'seen':''}>{c.pass?<Check/>:<Info/>}{c.label}</span>)}</div>
 <p>{fb.next}</p><small>These are wording cues. Verify technical accuracy separately. {j.example?'Practice only. Answers are temporary.':'Saved answers go to your private workspace.'}</small></div>}
 {show&&<div className="tip"><h4>What to cover</h4><p>{task.tip}</p></div>}
 <div className="line"><button className="text" disabled={!index} onClick={()=>next(index-1)}>Previous</button><small>Question {index+1} of {tasks.length}</small><button className="text" disabled={index>=tasks.length-1} onClick={()=>next(index+1)}>Next question</button></div>
 </div>
}
export function Draft({j,p,queue}:{j:Role,p:Profile,queue:()=>void}){
 const [body,set]=useState(letter(j,p)), [msg,change]=useState('')
 const email=applyEmail(j)
 return <div className="stack"><p>Review this draft against your real experience. Add an example that addresses an important requirement.</p><label>{j.title} · {j.company}<textarea value={body} onChange={e=>set(e.target.value)} rows={12}/></label>
 <div className="actions">
 <button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(body);change('Copied to clipboard.')}catch{change('Select the text and use Copy on your device.')}}}><Copy/>Copy</button>
 <a className="secondary" download="Application.txt" href={'data:text/plain;charset=utf-8,'+encodeURIComponent(body)}><Download/>Download</a>
 {email&&<a className="secondary" href={'mailto:'+email+'?subject='+encodeURIComponent('Application for '+j.title)+'&body='+encodeURIComponent(body)}><Mail/>Open email</a>}</div>
 {msg&&<small>{msg}</small>}
 {email?<><small>Attach your résumé in your email app. Auto-apply uses separate drafts that you can edit before sending.</small><button className="primary" onClick={queue}>Open auto-apply</button></>:safeLink(j.url)&&<a className="primary" rel="noreferrer" href={safeLink(j.url)} target="_blank">Open application page</a>}
 </div>
}
export function Auto({jobs,p,update,cloud,close,pre}:{jobs:Role[],p:Profile,update:(j:Role,c:Partial<Track>)=>void,cloud:boolean,close:()=>void,pre?:string}){
 const [items]=useState(jobs.filter(j=>applyEmail(j)&&!j.expired))
 const [chosen,choose]=useState<string[]>(pre&&items.some(j=>j.id===pre)?[pre]:[])
 const [letters,setLetters]=useState<Record<string,string>>({})
 const [busy,setBusy]=useState(false),[states,state]=useState<Record<string,string>>({}),[msg,note]=useState('')
 const [minimum,setMin]=useState(60)
 const [approved,approve]=useState(false)
 const selected=items.filter(j=>chosen.includes(j.id)&&!states[j.id])
 async function send(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();if(busy||!cloud||!approved||!selected.length)return
 const form=new FormData(e.currentTarget),file=form.get('pdf') as File
 if(file.size>3*1024**2||file.size<30||await file.slice(0,5).text()!=='%PDF-')return note('Please select a valid PDF résumé up to 3 MB.')
 const data=await new Promise<string>((resolve)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>resolve('');reader.readAsDataURL(file)})
 if(!data)return note('Unable to read the PDF.')
 setBusy(true);note('Sending approved applications. Keep this window open.')
 for(const j of selected){
 try{
 const response=await fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({approved:true,from:form.get('from'),name:p.name,key:form.get('key'),title:j.title,company:j.company,to:applyEmail(j),description:j.description,resume:data,letter:letters[j.id]??letter(j,p)})})
 const result=await response.json() as {message:string,receipt?:string}
 state(v=>({...v,[j.id]:result.message||'Check your account before retrying.'}))
 if(response.ok&&result.receipt)update(j,{stage:'Applied',time:Date.now(),note:'Accepted by Brevo · '+result.receipt})
 if(!response.ok)break
 }catch{state(v=>({...v,[j.id]:'Unconfirmed. Check Brevo before retrying.'}));break}
 }
 note('Check the status next to each job. Any remaining jobs were not sent.');setBusy(false);approve(false)
 }
 return <Modal title="Auto-apply by email" close={()=>{if(!busy)close()}}>
 <form onSubmit={send} className="stack" onChange={e=>{if((e.target as unknown as HTMLInputElement).name!=='confirm')approve(false)}}>
 <p>Career Atlas finds postings that invite email applications and prepares a separate draft for each one. Check the original instructions and select the jobs you want to send together.</p>
 <div className="tip"><h4><ShieldCheck/>You control each batch</h4><p>Employer forms require you to apply on their site. Job alerts, support addresses and unapproved jobs are excluded. Sending only starts when you confirm below.</p></div>
 {!items.length?<p>No eligible email applications. Add a listing with an explicit invitation to send a résumé by email, or open a job and use its application link.</p>:<>
 <div className="line"><h4>{items.length} eligible jobs</h4><button type="button" className="text" onClick={()=>{choose(items.filter(j=>j.score>=minimum&&!states[j.id]).map(j=>j.id));approve(false)}}>Select {minimum}%+ matches</button></div>
 <label>Match threshold · {minimum}%<input type="range" min="0" max="100" step={5} value={minimum} onChange={e=>setMin(+e.target.value)}/></label>
 {items.map(j=><div className="item" key={j.id}>
 <label className="rowcheck"><input type="checkbox" disabled={busy||!!states[j.id]} checked={chosen.includes(j.id)} onChange={()=>choose(chosen.includes(j.id)?chosen.filter(v=>v!==j.id):[...chosen,j.id])}/><span>{j.title} · {j.score}%<small>{j.company} · {applyEmail(j)}</small></span></label>
 {states[j.id]&&<p role="status">{states[j.id]}</p>}
 {chosen.includes(j.id)&&!states[j.id]&&<div className="stack"><p>{j.description.split('\n').find(s=>s.includes('@'))?.slice(0,550)}</p>{safeLink(j.url)&&<a className="text" target="_blank" rel="noreferrer" href={safeLink(j.url)}>Verify listing</a>}<label>Application for {j.title} — {p.name}<textarea required minLength={15} maxLength={4600} rows={8} value={letters[j.id]??letter(j,p)} onChange={e=>setLetters({...letters,[j.id]:e.target.value})}/></label></div>}</div>)}
 <h3><Mail/>Sender setup</h3>
 <small>Use a <a className="text" href="https://app.brevo.com/" target="_blank" rel="noreferrer">Brevo</a> account with a verified sender. Your key and PDF pass through this private app to Brevo for this batch only. Career Atlas stores the submission receipt, never the key or attachment.</small>
 <label>Verified sender email<input name="from" required type="email" placeholder="you@example.com"/></label>
 <label>Brevo API key<input autoComplete="off" name="key" minLength={16} type="password" required placeholder="Enter only in this private form"/></label>
 <label>Résumé PDF · up to 3 MB<input name="pdf" type="file" accept=".pdf" required/></label>
 <label className="rowcheck"><input type="checkbox" name="confirm" checked={approved} onChange={e=>approve(e.target.checked)} required/>I verified these employers and recipients and approve sending each selected draft with my PDF.</label>
 {!cloud&&<p><Info/> Sending requires a signed-in, synced workspace.</p>}
 <button disabled={!selected.length||!approved||busy||!cloud} className="primary">{busy?'Sending…':'Send '+selected.length+' approved application'+(selected.length===1?'':'s')}</button>
 {msg&&<p role="status">{msg}</p>}
 </>}
 </form></Modal>
}
