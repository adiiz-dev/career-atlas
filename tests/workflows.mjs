// node --experimental-strip-types --test tests/workflows.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import ts from 'typescript'
import * as jobs from '../lib/jobs.ts'
import {ranker,practice,experience,extract} from '../lib/match.ts'
const require=createRequire(import.meta.url)
function route(path,fetch,overrides={}){
 const source=readFileSync(new URL('../app/api/'+path+'/route.ts',import.meta.url),'utf8')
 const mod=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}})
 const modules={'@/lib/jobs':jobs,...overrides},out={}
 Function('exports','require','fetch',mod.outputText)(out,x=>modules[x]||require(x),fetch)
 return out
}
test('links allow HTTPS only, board IDs are unique',()=>{
 const ids=jobs.initial.map(j=>j.id)
 assert.equal(new Set(ids).size,ids.length)
 assert(jobs.initial.every(j=>jobs.safeLink(j.url)))
 for(const bad of ['javascript:alert(1)','data:,test','http://a.invalid','https://a:b@example.com/'])assert(!jobs.safeLink(bad))
})
test('matching, practice tasks and feedback-based ranking',()=>{
 const employer=jobs.initial[0],r=ranker(jobs.defaults,[])(employer)
 assert(r.missing.includes('Python')&&r.matched.includes('SQL'))
 assert(experience('Experience of 2-5 years required').max===5)
 assert(extract('Excel, Python, SQL').length===3)
 assert(practice(r).some(x=>x.topic==='Role exercise'))
 assert(practice(r).some(x=>x.topic==='Python'))
 assert(ranker(jobs.defaults,[{job:employer,saved:true}])(employer).boost>0)
 assert(ranker(jobs.defaults,[{job:employer,hidden:true}])(employer).boost<0)
 assert(ranker({...jobs.defaults,skills:jobs.defaults.skills+', Python'},[])(employer).score>r.score)
})
test('only explicit, unambiguous application recipients',()=>{
 for(const s of ['Support requests to support@example.com','Apply by email to privacy@example.com for questions.','Please do not send your resume to hr@example.org.','Send your CV to apply@example.org or jobs@example.org.','Email support@example.org for a disability accommodation.'])assert.equal(jobs.applyEmail({description:s}),'')
 assert.equal(jobs.applyEmail({description:'Send your CV to jobs@example.org.'}),'jobs@example.org')
})
test('India filtering, unlisted roles, source adapters and errors',async()=>{
 const fixtures=[
 [{id:'one',text:'Analyst',hostedUrl:'https://example.org/1',categories:{location:'Bangalore, Karnataka'},descriptionPlain:'SQL'},{id:2,text:'Analyst',hostedUrl:'https://example.org/2',categories:{location:'Shanghai'}}],
 {jobs:[{id:3,title:'Analyst',absolute_url:'https://example.org/3',location:{name:'Noida, India'},content:'&lt;p&gt;SQL&lt;/p&gt;'}]},
 {jobs:[{title:'Analyst',location:'Remote India',jobUrl:'https://example.org/4',descriptionPlain:'SQL'},{title:'Hidden',isListed:false,location:'India',jobUrl:'https://example.org/5'}]},
 {jobs:[{title:'Analyst',companyName:'Example',applicationLink:'https://example.org/6',description:'SQL'}]}
 ]
 const api=route('jobs',async(url,options)=>{assert.equal(options.redirect,'manual');if(!fixtures.length)throw Error();return Response.json(fixtures.shift())})
 const req=b=>api.GET(new Request('https://site.invalid/api/jobs?board='+b))
 for(const b of ['paytm','aidashinc','Tekion','himalayas']){
 const v=await (await req(b)).json()
 assert.equal(v.jobs.length,1);assert.equal(v.jobs[0].description,'SQL')
 }
 assert.equal((await req('paytm')).status,502)
 assert.equal((await req('unknown')).status,404)
})
test('email submission with fake adapter only, explicit approval, identity, deduplication and pending receipts',async()=>{
 let user=null,receipt='',sent=0
 const db={insert:()=>db,values:()=>db,onConflictDoNothing:()=>db,returning:()=>{if(receipt)return [];receipt='pending';return [1]},select:()=>db,from:()=>({where:()=>[{receipt}]}),update:()=>db,set:r=>({where(){receipt=r.receipt}})}
 const api=route('apply',async(url,o)=>{sent++;assert.equal(o.redirect,'manual');const v=JSON.parse(o.body);assert.equal(v.to.length,1);assert.equal(v.attachment[0].name,'Resume.pdf');return Response.json({messageId:'test-only'},{status:201})},
 {'../../chatgpt-auth':{getChatGPTUser:async()=>user},'@/db':{getDb:()=>db},'@/db/schema':{deliveries:{}},'drizzle-orm':{and:()=>true,eq:()=>true}})
 const make=(v={},origin='https://site.invalid')=>api.POST(new Request('https://site.invalid/api/apply',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({name:'Example Applicant',from:'applicant@example.org',to:'jobs@example.org',key:'test-only-mocked-transport',title:'Analyst',company:'Example',description:'Send your resume to jobs@example.org',letter:'Testing with mock transport',resume:'JVBERi0xLjQ=',approved:true,...v})}))
 assert.equal((await make()).status,403)
 user={userId:'test'}
 assert.equal((await make({},'https://other.invalid')).status,403)
 assert.equal((await make({approved:false})).status,400)
 assert.equal((await make({to:'someone@example.org'})).status,400)
 assert.equal(sent,0)
 assert.equal((await make()).status,201)
 assert.equal((await make()).status,409)
 receipt='pending'
 assert.equal((await make()).status,409)
 assert.equal(sent,1)
})
test('India board adapters parse first pages, enforce URL hosts, respect employer privacy and discard expired roles',async()=>{
 const y={id:123,company:'Example',title:'Junior QA',city:'Bangalore',type:'work-from-home',skills:'SQL, Jira',experienceYears:'1 - 3',posted:'2025-01-05',url:'https://www.cos.youth4work.com/example/jobs/123'}
 const f={id:'job-42',hiring:{type:'agency',name:'agency',employer:'redacted'},location:{country:'IN',city:'Gurgaon'},title:'IT Support',work_mode:'hybrid',summary:'Resolve support tickets',experience:{label:'2 yrs'},posted_date:'2025-01-05',url:'https://jobsforceindia.com/jobs/job-42'}
 const api=route('jobs',async(url,opts)=>{
 if(url.includes('youth4work.com')){
 assert.equal(url,'https://mcp.youth4work.com/api/v1/public/tools/search_jobs')
 assert.deepEqual(JSON.parse(opts.body),{query:'QA',page:1})
 return Response.json({results:[y,{...y,url:'https://example.org'},{...y,url:'https://evilyouth4work.com/job'}]})
 }
 assert(url.startsWith('https://jobsforceindia.com/api/public/v1/jobs?'))
 return Response.json({results:[f,{...f,valid_through:'2021-01-01'},{...f,location:{country:'US'}}]})
 })
 for(const key of ['youth4work','jobsforce']){
 const data=await (await api.GET(new Request('https://app.invalid/api/jobs?board='+key+'&q=QA'))).json()
 assert.equal(data.jobs.length,1)
 const job=data.jobs[0]
 assert.equal(new Date(job.posted).toISOString(),'2025-01-04T18:30:00.000Z')
 assert.equal(job.mode,key==='youth4work'?'Remote':'Hybrid')
 if(key==='jobsforce')assert.equal(job.company,'Confidential employer via JobsForce India')
 }
})
