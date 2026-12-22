import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {defaults,paymentWarning,applyEmail} from '../lib/jobs.ts'
import {ranker} from '../lib/match.ts'
import {samples,reviewJobs,isolation,styleFeatures,stalled,output,payLpa,csv,retrieve} from '../lib/lab.ts'
const load=path=>readFileSync(new URL('../model/'+path,import.meta.url),'utf8')
const read=v=>reviewJobs(v.map(ranker(defaults,[])),defaults)
const today=Date.UTC(2026,10,19)
test('All exported tree predictions agree with sklearn on the 144 test cases',()=>{
 const records=load('examples.csv').trim().split(/\r?\n/).slice(1)
 assert.equal(records.length,144)
 samples.forEach((r,i)=>assert.ok(Math.abs(isolation(styleFeatures(r.description))-Number(records[i].split(',').at(-1)))<1e-10,r.id))
 const counts=read(samples).flatMap(r=>r.flags.map(f=>f.kind)).reduce((a,k)=>({...a,[k]:(a[k]||0)+1}),{})
 assert.deepEqual(counts,{'Unusual wording':9,'Pay outlier':6,'Possible duplicate':8,'Check payment':4})
})
test('Relevance can change with non-technical profiles and names never enter retrieval',()=>{
 const profile={name:'One',years:2,roles:'Teacher',skills:'Lesson planning, Classroom management, Curriculum design, Tutoring',summary:''}
 const result=p=>reviewJobs(samples.map(ranker(p,[])),p)
 assert.equal(result(profile)[0].job.title,'Teacher')
 assert.deepEqual(result(profile),result({...profile,name:'Different Person'}))
 assert.ok(result(profile).every(r=>r.rank>=0&&r.rank<=100))
 assert.equal(retrieve(['', 'a and the'],'')[1].similarity,0)
 assert.ok(retrieve(['शिक्षक','नर्स'],'शिक्षक')[0].similarity>.99)
})
test('Salary comparison skips missing units, duplicate employers and small groups',()=>{
 assert.equal(payLpa({description:'₹8–12 LPA for the role'}),10)
 assert.equal(payLpa({description:'2-4 years. INR 50000 per month.'}),null)
 const jobs=samples.slice(0,6).map((r,i)=>({...r,description:'Tasks',salary:i===0?80:8}))
 const flagged=x=>read(x).filter(r=>r.flags.some(f=>f.kind==='Pay outlier'))
 assert.equal(flagged(jobs).length,1)
 assert.equal(flagged(jobs.slice(0,5)).length,0)
 assert.equal(flagged([...jobs.slice(0,5),jobs[2]]).length,0)
})
test('Fee rules exempt common disclaimers and prevent email sends on positive checks',()=>{
 for(const s of ['There is no application fee.','We never charge a processing fee.','Registration fee is waived.'])assert.equal(paymentWarning(s),'')
 const description='Pay a registration fee. Send your resume to contact@example.org.'
 assert.ok(paymentWarning(description))
 assert.equal(applyEmail({description}),'')
 assert.equal(applyEmail({example:true,description:'Send your resume to contact@example.org.'}),'')
})
test('CSV validates URLs, multiline text, fields, pay and dates. Exports escape formulas.',()=>{
 const rows=csv('title,company,description,salary_lpa,posted\n"Junior, data",=formula,"Needs SQL\nwith 5 years of experience",6.2,2024-01-01')
 assert.equal(rows[0].salary,6.2)
 assert.equal(rows[0].description.split('\n').length,2)
 const first=read(rows)[0]
 assert.ok(first.flags.some(f=>f.kind==='Experience conflict'))
 assert.ok(first.flags.some(f=>f.kind==='Old listing'))
 assert.ok(output([first]).includes("'=formula"))
 assert.throws(()=>csv('title,company,description,url\nA,B,C,javascript:bad'))
 assert.throws(()=>csv('title,company,description,posted\nA,B,C,2025-02-31'))
 assert.throws(()=>csv('title,company,description\nA,B,"bad'))
 assert.throws(()=>csv('title,company,description,salary_lpa\nA,B,C,NaN'))
})
test('Tracker flags late action only for relevant application stages',()=>{
 const cases=['Applied','Interview','Rejected','Withdrawn','Offer'].map(stage=>({stage,time:today-86400000*15,followUp:'2026-11-17'}))
 const t=stalled(cases,today)
 assert.equal(t.alerts.length,1)
 assert.equal(t.overdue.length,2)
})
