import {test} from 'node:test'
import assert from 'node:assert/strict'
import {requirements,scoreResume,inspectResume} from '../lib/ats.ts'
import {skillGap,checklist,resumeInventory} from '../lib/gaps.ts'
import {resource,planFor} from '../lib/learning.ts'
import {atsSkills,resumeSkills} from '../lib/skill-lexicon.ts'
const job=description=>({title:'Analyst',description})
const listing=job('Must have: SQL, Excel, Python or R, data quality.\nNice to have: Tableau, Power BI.\nSoft skills: Teamwork and communication.\nJava is not required.')
const resume='Case Study\nperson@example.org\n+91 99000 00001\nlinkedin.com/in/example\nSkills\nPostgres, Excel, k8s, sklearn, PowerBI\nExperience\n• Built weekly reports in Excel for 5 teams.\n• Improved data quality by checking 1,000 records.\nEducation\nSample College\nProjects\n'+('sample project using practice data with a partner team. '.repeat(26))
const parsed=inspectResume(resume),a=scoreResume(parsed,requirements(listing))
test('Skill checkboxes move readiness only. A single alternative is enough',()=>{
 const start=skillGap(a),result=checklist(parsed,a)
 assert.equal(start.core.length,4)
 assert.equal(start.percent,75)
 assert.equal(start.rows.filter(t=>t.group==='Soft skills').length,2)
 assert.equal(start.rows.filter(t=>t.group==='Nice to have').length,2)
 assert.equal(start.missing[0].key,'Python or R')
 const checked=skillGap(a,{'Python or R':true,Communication:true,Tableau:true})
 assert.equal(checked.percent,100)
 assert.equal(checked.hidden.length,3)
 assert.equal(skillGap(a,{Excel:false}).review.length,1)
 assert.deepEqual(checklist(parsed,a),result)
 assert.equal(a.missing.some(t=>t.keys.includes('Python')),true)
 assert.equal(skillGap(scoreResume(inspectResume(resume+'\nR'),requirements(listing))).percent,100)
})
test('Checklist gives core and preferred skills 80/20, excludes soft skills and caps short inputs',()=>{
 const result=checklist(parsed,a)
 assert.deepEqual(result.parts.map(v=>v.max),[50,15,10,15,10])
 assert.deepEqual(result.parts.map(v=>v.n),[35,15,10,6,10])
 assert.equal(result.score,76)
 const short=inspectResume(resume.split('sample project')[0])
 assert.equal(checklist(short,scoreResume(short,requirements(listing))).score,20)
 const onlySoft=scoreResume(parsed,requirements(job('Soft skills: teamwork and communication')))
 assert.equal(skillGap(onlySoft).percent,null)
 assert.equal(checklist(parsed,onlySoft).score,null)
 const preferred=scoreResume(parsed,requirements(job('Preferred: Excel, Power BI')))
 assert.equal(skillGap(preferred).percent,null)
 assert.equal(checklist(parsed,preferred).parts[0].n,50)
})
test('Aliases are directional and whole terms. Names in links, exclusions and future study do not count',()=>{
 const got=resumeInventory(parsed).map(r=>r.skill)
 for(const s of ['PostgreSQL','SQL','scikit-learn','Kubernetes','Power BI'])assert.ok(got.includes(s))
 assert.ok(!resumeSkills('SQL').includes('PostgreSQL'))
 assert.ok(!resumeSkills('JavaScript and React').includes('Java'))
 assert.deepEqual(resumeSkills('No experience with Java. Currently learning Python.'),[])
 assert.deepEqual(resumeSkills('https://github.com/sample/sql'),[])
 assert.deepEqual(atsSkills('Oracle Fusion HCM'),['Oracle HCM'])
 assert.deepEqual(atsSkills('SQL Server'),['SQL Server'])
 assert.deepEqual(atsSkills('scikit learn, sklearn, scikit-learn'),['scikit-learn'])
 assert.ok(resumeInventory(parsed).find(t=>t.skill==='Excel').proof)
})
test('List qualifiers and explicit exclusions survive parsing',()=>{
 const tier=s=>Object.fromEntries(requirements(job(s)).map(t=>[t.keys[0],t.tier]))
 assert.deepEqual(tier('SQL, Python required, Excel preferred'),{SQL:'Required',Python:'Required',Excel:'Preferred'})
 assert.deepEqual(tier('Tableau, Excel preferred'),{Excel:'Preferred',Tableau:'Preferred'})
 assert.deepEqual(tier('Required: SQL and Power BI. Preferred: Python and Git.'),{SQL:'Required','Power BI':'Required',Python:'Preferred',Git:'Preferred'})
 assert.deepEqual(tier('SQL required but Java is not required.'),{SQL:'Required'})
})
test('Plans end with a project and resources are fixed or URL-encoded',()=>{
 for(const k of ['SQL','Excel','Python','Custom 100% ?','constructor','__proto__']){
 const plan=planFor(k,'Analyst')
 assert.ok(plan.weeks>=1&&plan.weeks<=8)
 assert.match(plan.steps.at(-1),/Mini project/)
 assert.ok(resource(k).url.startsWith('https://'))
 }
 assert.equal(resource('sklearn').url,resource('scikit-learn').url)
 assert.equal(new URL(resource('A&B #C').url).searchParams.get('q'),'A&B #C tutorial for beginners')
})
