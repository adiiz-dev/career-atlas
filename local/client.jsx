import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import '../app/globals.css'
import '../app/coach.css'
import '../app/insights.css'
import '../app/it.css'
import './login.css'
import {LockKeyhole,ChartNoAxesCombined,ScanText,ShieldCheck} from 'lucide-react'
const root=createRoot(document.querySelector('#app'))
let token=sessionStorage.getItem('career-atlas-session')||''
const direct=window.fetch.bind(window)
window.fetch=async (path,options={})=>{
 if(typeof path!=='string'||!path.startsWith('/api/'))return direct(path,options)
 const headers=new Headers(options.headers)
 if(token)headers.set('Authorization','Bearer '+token)
 const r=await direct(path,{...options,headers})
 if(r.status===401&&token&&path!=='/api/session'){token='';sessionStorage.removeItem('career-atlas-session');location.reload()}
 return r
}
async function enter(d){
 token=d.token||token
 sessionStorage.setItem('career-atlas-session',token)
 document.documentElement.dataset.scope='local.'+d.id+'.'
 document.documentElement.dataset.user=d.name
 document.documentElement.dataset.offline=d.offline?'yes':'no'
 const {default:Home}=await import('../app/page.tsx')
 root.render(<Home/>)
}
window.addEventListener('career-atlas-logout',async()=>{
 try{await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})}finally{sessionStorage.removeItem('career-atlas-session');location.reload()}
})
function Login(){
 const [create,set]=useState(true),[msg,error]=useState(''),[busy,working]=useState(false)
 async function submit(e){
 e.preventDefault();working(true);error('')
 const form=new FormData(e.currentTarget)
 try{
 const r=await fetch(create?'/api/register':'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(form))})
 const d=await r.json()
 if(r.ok)return await enter(d)
 error(d.message||'Check your details.')
 }catch{error('Check that the Career Atlas server is still running.')}
 working(false)
 }
 return <div className="signin">
 <div className="shell"><div className="wordmark"><img alt="" width="39" height="39" src="/favicon.svg"/>Career Atlas</div>
 <main><section><h1>Your job search,<br/>in clearer focus.</h1>
 <p>Find openings in India, compare your experience with a job description and build your interview plan.</p>
 <div><ChartNoAxesCombined/> Explore 144 practice listings across 12 careers</div>
 <div><ShieldCheck/> Investigate unusual listings and salary ranges</div>
 <div><ScanText/> Check a résumé against any job description</div>
 </section>
 <form className="stack surface form" onSubmit={submit}>
 <h2>{create?'Create a local account':'Welcome back'}</h2>
 <p>Each person gets a separate profile, job tracker and interview notes on this computer.</p>
 <label>Username<input name="login" minLength={3} maxLength={36} autoComplete="username" required placeholder="Letters, digits, underscores or hyphens"/></label>
 <label>Password<input type="password" minLength={10} maxLength={128} name="password" autoComplete={create?'new-password':'current-password'} required placeholder="At least 10 characters"/></label>
 {msg&&<p role="alert">{msg}</p>}
 <button className="primary" disabled={busy}>{busy?'Opening…':create?'Create account':'Sign in'}</button>
 <button type="button" className="text" onClick={()=>{set(!create);error('')}}>{create?'Already registered? Sign in':'Create a new account'}</button>
 <small><LockKeyhole/> Use a unique password. Local accounts have no email recovery. Use separate computer logins on shared machines.</small>
 </form></main></div></div>
}
async function start(){
 if(token){
 try{const r=await fetch('/api/session');if(r.ok)return enter(await r.json())}catch{}
 token='';sessionStorage.removeItem('career-atlas-session')
 }
 root.render(<Login/>)
}
start()
