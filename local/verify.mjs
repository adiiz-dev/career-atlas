// Prebuilt edition smoke tests. Uses an in-memory database and no third-party traffic.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
process.env.CAREER_ATLAS_TEST='1'
process.env.CAREER_ATLAS_OFFLINE='1'
const {dispatch,origin}=await import('../dist/server.mjs')
const make=(path,token='',body=undefined,site=origin)=>dispatch(new Request(origin+'/api/'+path,{method:body?'POST':'GET',headers:{Origin:site,'Content-Type':'application/json',authorization:'Bearer '+token},body:body&&JSON.stringify(body)}))
const credentials=()=>({login:'demo-'+randomUUID().slice(0,10),password:randomUUID()})
async function register(c){const reply=await make('register','',c);assert.equal(reply.status,200);return (await reply.json()).token}
test('Prebuilt files contain the client, worker and styles',()=>{
 const html=readFileSync(new URL('../dist/web/index.html',import.meta.url),'utf8')
 for(const k of ['app.css','app.js','dm.woff2','flight.svg','pdf.worker.min.mjs'])assert.ok(existsSync(new URL('../dist/web/'+k,import.meta.url)))
 assert.match(html,/app\.js/)
})
test('A local account can restore saved entries and sign out',async()=>{
 const c=credentials(),t=await register(c)
 assert.equal((await make('register','',c)).status,409)
 assert.equal((await make('login','',{...c,password:randomUUID()})).status,401)
 const doc={key:'job:one',value:{stage:'Preparing',job:{title:'QA'},memo:'personal'}}
 assert.equal((await make('workspace',t,doc)).status,200)
 assert.equal((await make('logout',t,{})).status,200)
 assert.equal((await make('workspace',t)).status,401)
 const again=(await (await make('login','',c)).json()).token
 assert.deepEqual(await (await make('workspace',again)).json(),{[doc.key]:doc.value})
 assert.equal((await make('workspace',again,{key:doc.key,value:null})).status,200)
 assert.deepEqual(await (await make('workspace',again)).json(),{})
})
test('Same keys remain isolated when two users update profiles and notes concurrently',async()=>{
 const a=await register(credentials()),b=await register(credentials())
 const store=(t,key,value)=>make('workspace',t,{key,value})
 for(const key of ['profile','job:matching-id']){
 const replies=await Promise.all([store(a,key,{name:'Alpha'}),store(b,key,{name:'Beta'})])
 assert.deepEqual(replies.map(r=>r.status),[200,200])
 assert.equal((await (await make('workspace',a)).json())[key].name,'Alpha')
 assert.equal((await (await make('workspace',b)).json())[key].name,'Beta')
 }
 await store(b,'profile',null)
 assert.equal((await (await make('workspace',a)).json()).profile.name,'Alpha')
})
test('Reject unknown sessions and origin mismatches. Offline blocks feeds and sending',async()=>{
 const a=await register(credentials())
 assert.equal((await make('workspace')).status,401)
 assert.equal((await make('workspace',a,{key:'profile',value:{}},'https://example.org')).status,403)
 assert.equal((await make('apply',a,{})).status,503)
 assert.equal((await make('jobs?board=paytm',a)).status,503)
})
test('Learning API enforces the same session and origin checks as the workspace',async()=>{
 const a=await register(credentials())
 assert.equal((await make('learning','',{skill:'Python'})).status,401)
 assert.equal((await make('learning',a,{skill:'Python'},'https://example.org')).status,403)
 assert.equal((await make('learning',a,{skill:'SQL',resume:'unrelated content'})).status,400)
})
test('Optional local model uses the fixed loopback endpoint, deduplicates, grounds skills and validates plans',async()=>{
 const {learning}=await import('./ollama.mjs')
 const send=(input,output)=>learning(new Request(origin,{method:'POST',body:JSON.stringify(input)}),async(url,opts)=>{
 assert.equal(url,'http://127.0.0.1:11434/api/generate')
 assert.equal(opts.redirect,'error')
 const o=JSON.parse(opts.body)
 assert.equal(o.model,'qwen2.5:3b')
 assert.deepEqual(JSON.parse(o.prompt),input)
 return Response.json({response:JSON.stringify(output)})
 })
 const data=await send({description:'Requires SQL, JavaScript and Tableau.'},{must_have:['SQL','sql',null,'Java','Fake Tool'],tools_and_tech:['SQL','Tableau']})
 assert.deepEqual(await data.json(),[{name:'SQL',group:'Must have'},{name:'Tableau',group:'Tool'}])
 const plan=await send({skill:'SQL'},{weeks:10,steps:['Practice joins','Check totals','Build a report']})
 assert.deepEqual(await plan.json(),{weeks:8,steps:['Practice joins','Check totals','Mini project · Build a report']})
 assert.equal((await send({skill:'SQL'},{weeks:1,steps:'bad data'})).status,502)
 const unavailable=await learning(new Request(origin,{method:'POST',body:JSON.stringify({skill:'Excel'})}),async()=>{throw Error('connection refused')})
 assert.equal(unavailable.status,503)
})
test('Two users keep their own applied filters after signing out and clearing a search',async()=>{
 const ac=credentials(),a=await register(ac),b=await register(credentials())
 const value=(titles,city)=>({order:'Newest first',query:{search:'',titles,city,mode:'Work mode',experience:'Any experience',company:'',skills:'',score:'Any match',source:'All sources',age:'Last 3 days',hidden:false,email:false}})
 const store=(t,value)=>make('workspace',t,{key:'discovery',value})
 const read=async t=>(await (await make('workspace',t)).json()).discovery
 const v1=value('Teacher','Bengaluru'),v2=value('Engineer','Jaipur')
 assert.equal((await store(a,v1)).status,200)
 assert.equal((await store(b,v2)).status,200)
 assert.equal((await store(b,{query:'invalid'})).status,400)
 await make('logout',a,{})
 const again=(await (await make('login','',ac)).json()).token
 assert.deepEqual(await read(again),v1)
 await store(again,null)
 assert.equal(await read(again),undefined)
 assert.deepEqual(await read(b),v2)
})
test('Private preferences can be reversed independently on the same opening',async()=>{
 const a=await register(credentials()),b=await register(credentials())
 const key='job:sample-it', job={title:'Support Engineer',id:'sample-it'}
 for(const [token,interest] of [[a,1],[b,-1]]){
 const r=await make('workspace',token,{key,value:{job,interest,voted:1700000000000}})
 assert.equal(r.status,200)
 }
 const read=async token=>(await (await make('workspace',token)).json())[key]?.interest
 assert.equal(await read(a),1)
 assert.equal(await read(b),-1)
 await make('workspace',a,{key,value:null})
 assert.equal(await read(a),undefined)
 assert.equal(await read(b),-1)
})
