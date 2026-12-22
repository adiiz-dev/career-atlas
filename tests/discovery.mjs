import test from 'node:test'
import assert from 'node:assert/strict'
import {base,byDate,goes,listedWithin,remoteTerms,savedSchema,emptySearch,applied} from '../lib/discovery.ts'
import {blankProfile,portals} from '../lib/jobs.ts'
import {ranker} from '../lib/match.ts'
const rank=ranker(blankProfile,[])
const now=Date.parse('2026-12-20T00:01:00+05:30')
const j=(other={})=>rank({id:'one',board:'test',company:'School Plus',source:'Lever',title:'Senior English Teacher',location:'Gurgaon, India',mode:'On-site',description:'Lesson planning and classroom management. Experience of 1.5–3 years.',posted:now-50000,...other})
const match=(q,r={})=>goes({...base,...q},j(r),now)
test('Unfiltered listings across professions. External search has no default candidate',()=>{
 for(const title of ['Sales Executive','Civil Engineer','Nurse','Teacher','Financial Analyst'])assert(match({},{title}))
 assert.deepEqual(remoteTerms(base),['jobs'])
 assert.deepEqual(applied(base),[])
 assert(!JSON.stringify(portals('','')).toLowerCase().includes('analyst'))
 assert.deepEqual(remoteTerms({...base,titles:'Marketing, English Teacher, Marketing'}),['Marketing','English Teacher'])
 assert.deepEqual(remoteTerms({...base,mode:'Hybrid'}),[])
 assert.deepEqual(remoteTerms({...base,skills:'Figma, UX'}),['Figma'])
})
test('Titles, companies and cities can be alternatives, all other criteria intersect',()=>{
 const q={titles:'Copywriter, English Teacher',city:'Mumbai, Delhi NCR',company:'ABC, School',skills:'Lesson planning, Classroom management',search:'English School',mode:'On-site',experience:'1–3 years',age:'Today'}
 assert(match(q))
 for(const [key,value] of Object.entries({titles:'Nurse',city:'Pune',company:'XYZ',skills:'Lesson planning, Figma',search:'School chemistry',mode:'Hybrid',experience:'0–1 years',source:'Ashby',email:true,score:'80% and above'}))assert.equal(match({...q,[key]:value}),false,key)
 assert(match({city:'Gurugram'}))
 assert(match({city:'Bangalore'},{location:'Bengaluru'}))
 assert(!match({skills:'SQL'},{description:'NoSQL'}))
 assert(match({skills:'power bi, C++'},{description:'PowerBI and C++'}))
 assert(match({titles:'शिक्षक'},{title:'हिन्दी शिक्षक'}))
})
test('Experience based on actual requirements, missing ranges excluded',()=>{
 assert.equal(j().years.min,1.5)
 assert(!match({experience:'Fresher'},{description:'Entry role'}))
 assert(match({experience:'Fresher'},{description:'Freshers welcome'}))
 assert(match({experience:'Fresher'},{description:'0-2 years'}))
 assert(match({experience:'8+ years'},{description:'10+ years experience'}))
 assert(!match({experience:'1–3 years'},{description:'Undisclosed'}))
})
test('Posted dates use Indian midnight. Reviewed dates cannot manufacture freshness',()=>{
 assert(listedWithin(now-59000,'Today',now))
 assert(!listedWithin(now-61000,'Today',now))
 assert(!listedWithin(now+1,'Today',now))
 assert(listedWithin(now-2*86400000,'Last 3 days',now))
 assert(!listedWithin(now-3*86400000,'Last 3 days',now))
 assert(!match({age:'Last 30 days'},{posted:undefined,checked:now}))
 assert(match({source:'Reviewed jobs'},{checked:now}))
 assert(match({source:'Greenhouse'},{source:'job-boards.greenhouse.io',board:'daily'}))
 assert(!match({source:'Reviewed jobs'}))
 assert.deepEqual([j({id:'old',posted:now-65000}),j({id:'checked',checked:now,posted:undefined}),j()].sort(byDate).map(v=>v.id),['one','old','checked'])
})
test('Only an explicit score filter can exclude based on profile',()=>{
 const profile={...blankProfile,roles:'Teacher',skills:'Classroom management, Lesson planning',years:2}
 const ranked=ranker(profile,[])(j())
 assert(goes({...base,score:'90% and above'},ranked,now))
 assert(!goes({...base,score:'90% and above'},j(),now))
 assert(goes(base,j(),now))
})
test('Reject invalid search states and avoid persisting hidden-only views',()=>{
 assert(savedSchema.safeParse(emptySearch).success)
 for(const state of [{age:'Ever'},{hidden:true},{skills:'x'.repeat(181)},{name:'private'},{search:'one\ntwo'}])assert(!savedSchema.safeParse({...emptySearch,query:{...base,...state}}).success)
})
