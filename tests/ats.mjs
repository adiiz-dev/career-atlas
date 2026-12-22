import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,initial} from '../lib/jobs.ts'
import {ranker} from '../lib/match.ts'
import {profileDraft,requirements,inspectResume,scoreResume,matchContext,tailor} from '../lib/ats.ts'
import {wordResume,xmlContent,readResume} from '../lib/resume-io.ts'
import {evaluateJobs,sheet,calendar,draftMessage,portfolio} from '../lib/agent.ts'
const sample={...initial[0],title:'Analyst',company:'Demo',description:'SQL is required and Python is preferred. Tableau or Power BI required. Java is not required. Equal opportunity employer, SAP. Minimum 2 years of experience. Bachelor degree.'}
const terms=requirements(sample)
const resume='Test Candidate\n+91 99000 00001 sample@example.org\nSkills\nTableau, Excel, SQL\nExperience\nExample | 2022 – 2025\n• Presented quarterly updates to the regional team.\nEducation\nB.Tech in IT'
const bullet='• Built SQL queries to check 100 records and reduced errors by 20%.'
const improved=resume.replace('\nEducation','\n'+bullet+'\nEducation')
const score=(s,t=terms)=>scoreResume(inspectResume(s),t)
test('Recognizes alternatives, preferences and exclusions',()=>{
 assert.deepEqual(terms.map(t=>[t.keys,t.weight]),[[['SQL'],3],[['Tableau','Power BI'],3],[['Python'],1]])
 assert.equal(matchContext(sample).length,2)
 assert.deepEqual(score(resume).missing.map(t=>t.keys),[['Python']])
 assert.deepEqual(requirements({...sample,description:'Required skills\nSQL\nNice to have\nPython'}).map(e=>e.tier),['Required','Preferred'])
})
test('Honest limits and format checks',()=>{
 assert.equal(score('SQL only').score,null)
 assert.equal(score(resume,[]).score,null)
 assert.ok(inspectResume(resume).checks.every(c=>c.pass))
 const draft=inspectResume(profileDraft(defaults))
 assert.deepEqual(draft.checks.slice(0,2).map(v=>v.pass),[false,false])
 assert.equal(score(improved).parts.reduce((n,x)=>n+x.max,0),100)
 assert.match(inspectResume(improved+' [Insert result]').warnings.join(),/placeholder/)
})
test('Repetition cannot buy impact or evidence points',()=>{
 assert.equal(score(resume).score,score(resume.replace('SQL','SQL, SQL, SQL')).score)
 assert.equal(score(resume).proven.length,0)
 assert.ok(score(improved).score>score(resume).score)
 assert.equal(score(improved).score,score(improved.replace(bullet,bullet+'\n'+bullet)).score)
 assert.ok(inspectResume(improved.replace(bullet,bullet+'\n'+bullet)).warnings.join().includes('Repeated'))
 assert.equal(score(improved).proven[0].line,bullet)
 assert.equal(score(improved).parts[1].n,11)
})
test('Adjustable skills and exact custom keyword matches',()=>{
 const t=requirements(sample,['Workday Studio'],['SQL'])
 assert.ok(!t.some(x=>x.keys.includes('SQL')))
 assert.ok(score(resume+' Workday Studios',t).missing.some(x=>x.tier==='Custom'))
 assert.ok(score(resume+' Workday Studio',t).listed.some(x=>x.tier==='Custom'))
})
test('Tailoring preserves bullet content and project boundaries',()=>{
 const src=improved.replace('Education','Company B\n• Queried SQL to check records for inconsistencies.\nEducation')
 const v=tailor(src,score(src))
 assert.ok(v.indexOf('Built SQL')<v.indexOf('Presented quarterly'))
 assert.ok(v.indexOf('Company B')<v.indexOf('Queried SQL'))
 const lines=s=>s.split('\n').filter(x=>x.startsWith('•')).sort()
 assert.deepEqual(lines(src),lines(v))
 assert.equal(score(src).score,score(v).score)
})
test('Comparison finds shared gaps and outreach only surfaces supported work',()=>{
 const r=ranker(defaults,[])
 const a=r(sample),b=r({...sample,id:'two',description:'Python and Java required'})
 const c=evaluateJobs([b,a],improved)
 assert.equal(c.results[0].job.id,sample.id)
 assert.deepEqual(c.trends[0],['Python',2])
 assert.equal(portfolio(a,score(improved)).steps.length,3)
 const letter=draftMessage('Cover letter',a,'Candidate',score(improved),inspectResume(improved))
 assert.match(letter,/Built SQL/)
 assert.doesNotMatch(letter,/Python|sample@example|Tableau/)
})
test('Word text is escaped and blank, huge and wrong file types are rejected',async()=>{
 const xml=xmlContent(wordResume(improved+'\nR&D <examples>'))
 assert.match(xml,/R&amp;D &lt;examples&gt;/)
 assert.match(xml,/Built SQL/)
 assert.doesNotMatch(xml,/<w:tbl>/)
 assert.equal((await readResume(new File([improved],'Test.txt'))).text,improved)
 await assert.rejects(()=>readResume(new File(['a'],'test.txt')),/little text/)
 await assert.rejects(()=>readResume(new File([resume],'test.exe')),/PDF/)
 await assert.rejects(()=>readResume({size:5242881}),/5 MB/)
})
test('Tracker CSV escapes formulas, notes and calendar data',()=>{
 const csv=sheet([{job:sample,memo:'=A1,"details"',stage:'Interview'}])
 assert.ok(csv.includes('"\u0027=A1,""details"""'))
 const ics=calendar({...sample,company:'A, B\nC'},'2026-12-20')
 assert.match(ics,/DTSTART;VALUE=DATE:20261220\r\n/)
 assert.ok(ics.includes('A\\, B\\nC'))
})
import {interviewFeedback} from '../lib/agent.ts'
test('Interview feedback distinguishes unsupported answers and a structured example',()=>{
 const role=ranker(defaults,[])(sample)
 const weak=interviewFeedback('I am a person who likes this role','SQL',role)
 const strong=interviewFeedback('When our client noticed errors, I compared SQL totals against the original records and reduced the number of errors by 30%.','SQL',role)
 assert.ok(weak.checks.every(c=>!c.pass))
 assert.ok(strong.checks.every(c=>c.pass))
 assert.ok(strong.seconds>0)
 assert.match(weak.next,/problem/)
})
