import {learning} from './ollama.mjs'
import {createServer} from 'node:http'
import {createReadStream,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {owner,sqlite} from './db.mjs'
import * as workspace from '../app/api/workspace/route.ts'
import {GET as jobs} from '../app/api/jobs/route.ts'
import {POST as apply} from '../app/api/apply/route.ts'
const port=Number(process.env.CAREER_ATLAS_PORT||4321)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Set CAREER_ATLAS_PORT to a number from 1024 to 65535.')
export const origin='http://127.0.0.1:'+port
const root=new URL('web/',import.meta.url)
const offline=process.argv.includes('--offline')||process.env.CAREER_ATLAS_OFFLINE==='1'
const sessions=new Map(),cache=new Map()
const hash=promisify(scrypt)
const result=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}})
let attempts=[]
async function login(req,mode){
 const now=Date.now()
 attempts=attempts.filter(n=>now-n<60000)
 if(attempts.length>=25)return result({message:'Wait one minute before trying again.'},429)
 attempts.push(now)
 const {login,password}=await req.json()
 const name=String(login||'').trim().toLowerCase()
 if(!/^[a-z0-9_-]{3,36}$/.test(name)||typeof password!=='string'||password.length<10||password.length>128)return result({message:'Choose a username of 3–36 letters, digits, underscores or hyphens and a password of 10–128 characters.'},400)
 const user=sqlite.prepare('SELECT * FROM users WHERE login=?').get(name)
 const salt=user?.salt||randomBytes(16).toString('hex')
 const digest=await hash(password,salt,64,{N:32768,r:8,p:2,maxmem:67108864})
 const id=user?.id||randomUUID()
 if(mode==='register'){
 const ok=sqlite.prepare('INSERT OR IGNORE INTO users VALUES (?,?,?,?)').run(id,name,salt,digest.toString('hex'))
 if(!ok.changes)return result({message:'That name is taken on this computer. Sign in or choose another username.'},409)
 }else if(!user||!timingSafeEqual(Buffer.from(user.digest,'hex'),digest))return result({message:'Check your local username and password.'},401)
 for(const [id,v] of sessions)if(v.until<=now)sessions.delete(id)
 const token=randomBytes(32).toString('hex')
 sessions.set(token,{userId:id,name,until:now+86400000})
 return result({token,id,name,offline})
}
export async function dispatch(req){
 const u=new URL(req.url),path=u.pathname
 if(u.origin!==origin||req.headers.get('origin')&&req.headers.get('origin')!==origin)return result({},403)
 if(req.method==='POST'&&(req.headers.get('origin')!==origin||!req.headers.get('content-type')?.startsWith('application/json')))return result({},403)
 if(req.method==='POST'&&['/api/login','/api/register'].includes(path))return login(req,path.slice(5))
 const token=req.headers.get('authorization')?.replace(/^Bearer /,'')
 const session=sessions.get(token)
 if(!session||session.until<=Date.now())return result({message:'Sign in again to reopen your local workspace.'},401)
 return owner.run(session,async()=>{
 if(path==='/api/session'&&req.method==='GET')return result({name:session.name,id:session.userId,offline})
 if(path==='/api/logout'&&req.method==='POST'){sessions.delete(token);return result({ok:true})}
 if(path==='/api/learning'&&req.method==='POST')return learning(req)
 if(path==='/api/workspace'&&['POST','GET'].includes(req.method))return workspace[req.method](req)
 if(offline&&['/api/apply','/api/jobs'].includes(path))return result({message:'Offline mode is enabled.'},503)
 if(path==='/api/apply'&&req.method==='POST')return apply(req)
 if(path==='/api/jobs'&&req.method==='GET'){
 const key=(u.searchParams.get('board')||'')+'|'+(u.searchParams.get('q')||'').slice(0,75)
 const v=cache.get(key)
 if(v&&Date.now()-v.time<900000)return result(v.data)
 const r=await jobs(req)
 if(!r.ok)return r
 const data=await r.json()
 if(cache.size>=48)cache.delete(cache.keys().next().value)
 cache.set(key,{data,time:Date.now()})
 return result(data)
 }
 return result({},404)
 })
}
export function serve(){
 const types={js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html; charset=UTF-8',woff2:'font/woff2',svg:'image/svg+xml',txt:'text/plain'}
 const server=createServer(async(req,res)=>{
 const fail=n=>{res.writeHead(n);res.end()}
 try{
 if(req.headers.host!=='127.0.0.1:'+port||!req.url.startsWith('/')||req.url.startsWith('//'))return fail(403)
 const u=new URL(req.url,origin)
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 if(!u.pathname.startsWith('/api/')){
 const name=u.pathname==='/'?'index.html':u.pathname.slice(1)
 const ext=name.split('.').pop()
 if(req.method!=='GET'||!Object.hasOwn(types,ext)||!/^[a-zA-Z0-9._-]+$/.test(name))return fail(404)
 const path=fileURLToPath(new URL(name,root))
 if(!existsSync(path))return fail(404)
 res.writeHead(200,{'Content-Type':types[ext],'Cache-Control':'no-store'})
 return createReadStream(path).pipe(res)
 }
 if(!['GET','POST'].includes(req.method))return fail(405)
 const chunks=[];let total=0
 for await(const chunk of req){total+=chunk.length;if(total>(u.pathname==='/api/apply'?4550000:300000))return fail(413);chunks.push(chunk)}
 const request=new Request(u,{method:req.method,headers:req.headers,body:req.method==='GET'?undefined:Buffer.concat(chunks)})
 const reply=await dispatch(request)
 res.writeHead(reply.status,Object.fromEntries(reply.headers))
 res.end(Buffer.from(await reply.arrayBuffer()))
 }catch{if(!res.headersSent)fail(400);else res.end()}
 })
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port in use. Close the other copy or set CAREER_ATLAS_PORT to another port.':'Server error: '+e.message);process.exitCode=1})
 server.listen(port,'127.0.0.1',()=>console.log('\nCareer Atlas is running. Open '+origin+' in your browser.\n'+(offline?'Offline mode. External feeds and email are disabled.\n':'')+'Leave this window open. Press Ctrl+C to stop.\n'))
 return server
}
