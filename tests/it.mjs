import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import metrics from '../model/role_metrics.json' with {type:'json'}
import checks from '../model/role_checks.json' with {type:'json'}
import {practiceIT,interviewCase} from '../lib/practice.ts'
import {prepareJobs,classify,preferences,recommend,opportunities,shortlistCSV,knownSkills,itSkills,meets} from '../lib/it.ts'
import {blankProfile,portals} from '../lib/jobs.ts'
import {searchTerms,goes,base} from '../lib/discovery.ts'
import {ranker} from '../lib/match.ts'
const profile={skills:['SQL','Python'],years:2,goals:'Data analyst'}
const jobs=practiceIT.map(ranker(blankProfile,[]))
const run=(pool=jobs,p=profile,h=[])=>recommend(pool,p,preferences(h))
test('Every distinct title has matching sklearn and browser decision scores',()=>{
 assert.equal(checks.length,metrics.distinct)
 const labels=readFileSync(new URL('../science/title_labels.csv',import.meta.url))
 assert.equal(createHash('sha256').update(labels).digest('hex'),metrics.sha256)
 for(const f of checks){
 const x=classify(f.title)
 assert.equal(x.label,f.label)
 for(let i=0;i<x.scores.length;i++)assert(Math.abs(x.scores[i]-f.scores[i])<.00001)
 }
 assert.equal(classify('⚙').group,'unsure')
 assert.equal(classify('Backend Engineer').group,'software')
 assert.equal(classify('Data Analyst').group,'analytics')
 assert.equal(classify('Cloud Engineer').group,'cloud')
})
test('Index uses skills, respects empty inputs, and never reintroduces excluded jobs',()=>{
 assert.equal(run()[0].job.title,'Data Analyst')
 assert(run(jobs,{skills:[],years:null,goals:''}).every(x=>x.score===null))
 assert.equal(run([{...jobs[0],expired:true},{...jobs[1],description:'Pay a processing fee'},{...jobs[2]},jobs[2]]).length,1)
 const scoped=jobs.filter(j=>goes({...base,city:'Pune'},j))
 assert(run(scoped).every(x=>x.job.location==='Pune'))
 assert.equal(run(jobs,profile)[0].experience,true)
 assert(run().some(r=>r.experience===false))
})
test('Each extra skill preview counts exact threshold crossings without editing input',()=>{
 const original=JSON.stringify(profile)
 const rows=run(),ideas=opportunities(rows)
 assert(ideas[0].gain>0)
 for(const item of ideas){
 const next=run(jobs,{...profile,skills:[...profile.skills,item.name]})
 assert.equal(next.filter(r=>meets(r)).length-rows.filter(r=>meets(r)).length,item.gain)
 }
 assert.equal(original,JSON.stringify(profile))
})
test('Preference learning requires opposite choices, gives bounded influence, and stays account-specific',()=>{
 const positive={job:jobs[0],interest:1},negative={job:jobs[11],interest:-1}
 const a=preferences([positive,negative]),b=preferences([]),c=preferences([positive])
 assert(a.active&&!b.active&&!c.active)
 assert(a.boost(jobs[1])>a.boost(jobs[11]))
 assert.equal(b.boost(jobs[1]),0)
 assert(jobs.every(j=>Math.abs(a.boost(j))<=10))
 assert(!preferences([positive,{...negative,interest:0}]).active)
})
test('Résumé tools and spreadsheet safety',()=>{
 const tags=itSkills('SQL, Python, Tableau. Currently learning Java.',true)
 assert(tags.includes('Python')&&!tags.includes('Java'))
 assert(knownSkills('C++, C#, Airflow, custom pipeline, c++').includes('custom pipeline'))
 assert(shortlistCSV(run([{...jobs[0],title:'=SUM(1,3)'}])).includes("'=SUM"))
 assert(jobs.every(x=>x.example&&!x.url))
})
test('Portal links keep India and date intent. Region feeds are separate from remote-only search',()=>{
 const links=Object.fromEntries(portals('QA & Testing','Pune','Last 3 days','Hybrid'))
 assert.equal(new URL(links.LinkedIn).searchParams.get('f_TPR'),'r259200')
 assert.equal(new URL(links.LinkedIn).searchParams.get('keywords'),'QA & Testing')
 assert.equal(new URL(links.Naukri).searchParams.get('jobAge'),'3')
 assert.equal(new URL(links.Naukri).hostname,'www.naukri.com')
 assert(Object.values(links).every(h=>new URL(h).protocol==='https:'))
 for(const board of ['youth4work','jobsforce']){
 assert.deepEqual(searchTerms({...base,mode:'On-site',titles:'SDET, QA'},board),['SDET','QA'])
 assert.deepEqual(searchTerms({...base,source:'Lever'},board),[])
 assert.deepEqual(searchTerms({...base,search:'name@example.org'},board),[])
 }
})
test('Interview practice handles uncertain categories and preserves a curated case',()=>{
 const pairs = jobs.map(j=>interviewCase(j,classify(j.title).group))
 assert(pairs.every(x=>x.prompt.endsWith('?')&&x.guide.length>85))
 assert(new Set(pairs.map(x=>x.prompt)).size>=9)
 assert(interviewCase(jobs[0],'unsure').guide.includes('work sample'))
 assert.deepEqual(interviewCase({...jobs[0],question:'Selected?',guidance:'Editorial guidance'},'analytics'),{prompt:'Selected?',guide:'Editorial guidance'})
})
test('Repeated ranking preserves the index, filters and each new query',()=>{
 const search=prepareJobs(jobs)
 const alt={skills:['Redis','Java','Spring Boot'],goals:'Backend Engineer',years:1}
 const before=search(profile,preferences([]))
 assert.equal(search(alt,preferences([]))[0].job.title,'Backend Engineer')
 assert.deepEqual(search(profile,preferences([])),before)
 assert(!knownSkills('Java, user@example.org, 9000000000').some(s=>s.includes('@')||s.includes('00000')))
})
