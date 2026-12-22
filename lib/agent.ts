import type {Job,Track,Profile} from './jobs'
import {inspectResume,scoreResume,clean,proofRank,skillLabel,requirements,type Analysis,type Parsed} from './ats'
import {extract,practice,type Role} from './match'
const fmt=(s:string)=>s.trim().replace(/[. ]*$/,'.')
function usefulLine(s:string){return !/@|https?:|\b\d{10,}\b|\[\w+\]/i.test(s)&&s.length<=340}
export function draftMessage(kind:string,j:Job,name:string,a:Analysis,p:Parsed){
 const row=proofRank(p,a).find(r=>r.relevance&&usefulLine(r.line))
 const proof=row?fmt(clean(row.line)):''
 const hook=proof?'A relevant example from my work\n'+proof+'\n\n':''
 const related=a.proven.flatMap(t=>t.keys.filter(s=>p.rows.some(r=>r.proof&&r.keys.includes(s)))).slice(0,3)
 const relevant=related.map(s=>['Dashboards','Data analysis','Reporting','Data quality','Automation','Data validation','Data modelling','Statistics','Sales','Data migration','APIs'].includes(s)&&s!=='APIs'?s.toLowerCase():s)
 const joined=new Intl.ListFormat('en-IN',{style:'long',type:'conjunction'}).format(relevant)
 const link=j.url?'\n\n'+j.url:''
 const intro='Hello,\n\n'
 if(kind==='Referral')return intro+'I’m interested in the '+j.title+' opening at '+j.company+'. '+(relevant.length?'My experience includes '+joined+'. ':'')+'What does your team look for in a strong application? If you think my experience is relevant, would you be comfortable referring me?'+link+'\n\nThank you,\n'+name
 if(kind==='Follow-up')return intro+'I’m following up on my application for the '+j.title+' role at '+j.company+'. I’m still interested and would be happy to share more detail about my work'+(relevant.length?' with '+relevant.slice(0,2).join(' and '):'')+'. Is there an update on next steps?\n\nThank you,\n'+name
 if(kind==='Introduction')return 'I’m '+name+'. I’m interested in the '+j.title+' role at '+j.company+'. '+(relevant.length?'My relevant experience includes '+joined+'. ':'')+(proof?'One example from my résumé is this.\n\n'+proof+'\n\n':'')+'I’d like to understand which problem your team needs this hire to solve first.'
 return 'Dear '+j.company+' hiring team,\n\nI’m applying for the '+j.title+' position. '+(relevant.length?'My experience includes '+joined+'. ':'')+'\n\n'+hook+'I’d appreciate the opportunity to walk through my approach and discuss the team’s priorities. Thank you for considering my application.\n\nBest regards,\n'+name
}
export function portfolio(j:Role,a:Analysis){
 const domain=(j.title+' '+j.description).toLowerCase()
 const focus=a.missing[0]?.keys[0]||a.listed[0]?.keys[0]||a.proven[0]?.keys[0]
 const resource=practice(j).find(t=>t.topic===focus)
 const sample=/paytm|payment|settlement|transaction|up[i]\b|fintech/.test(domain)||j.company==='Paytm'?
 ['Reconcile a payment batch','Create two small, synthetic tables for transactions and bank settlements. Include duplicates, refunds and one delayed payment.','Match IDs and compare daily counts and values. Explain each variance and decide which cases need investigation.','Publish a reconciliation summary, your query or workbook and a short note on how you verified the totals.']:
 /oracle hcm|hr analytics|human resources|payroll/.test(domain)?
 ['Audit a workforce migration','Create synthetic employee and assignment files with one unmatched worker, a duplicate key and conflicting dates.','Define checks for missing parents, ranges and duplicate assignments. Separate invalid records and explain how to retry safely.','Share the validation rules, a before-and-after reconciliation and one slide explaining the risk.']:
 /data|analytics|reporting|business analyst|power bi/.test(domain)?
 ['Explain a sudden drop in a KPI','Build a small synthetic dataset of daily events. Simulate a 20% fall by delaying one input file.','Compare row counts, unique IDs and load times by source. Separate a pipeline issue from a genuine change in usage.','Share a query, a one-page chart and a short recommendation. Include two tests that would have caught the issue.']:
 ['Demonstrate one core responsibility','Choose one concrete task in the job description. Define the audience, constraints and expected result using a fictional case.','Build a small work sample and test two ways it might fail. Explain how you made a trade-off.','Write a one-page case study with the brief, your approach, an example output and a way to check quality.']
 return {title:sample[0],steps:sample.slice(1),focus,tip:resource?.tip||''}
}
export function calendar(j:Job,day:string){
 const data=day.replaceAll('-','')
 const escape=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([;,])/g,'\\$1')
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Career Atlas//Tracker//EN','BEGIN:VEVENT','UID:'+j.id+'-'+data+'@career-atlas.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART;VALUE=DATE:'+data,'SUMMARY:'+escape('Follow up with '+j.company+' for '+j.title),'DESCRIPTION:'+escape(j.url||'Check application status in Career Atlas.'),'END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
export function sheet(rows:Track[]){
 const quote=(s:string)=>'"'+(/^[\s]*[=+@\-\t\r]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 return '\ufeff'+[['Company','Role','Location','Stage','Last update','Follow-up','Notes','Listing'],...rows.map(r=>[r.job.company,r.job.title,r.job.location,r.stage||'Saved',r.time?new Date(r.time).toISOString().slice(0,10):'',r.followUp||'',r.memo||'',r.job.url])].map(line=>line.map(quote).join(',')).join('\r\n')
}
export function priorities(p:Parsed,a:Analysis,j:Role,profile:Profile){
 const lines:{label:string,reason:string,mode:string,skill?:string}[]=[]
 const contact=p.checks.slice(0,2).filter(c=>!c.pass).map(c=>c.name.toLowerCase())
 if(contact.length)lines.push({label:'Add your '+contact.join(' and '),reason:'Keep contact details in the main text so a recruiter can reach you.',mode:'Edit résumé'})
 if(j.years.min!=null&&j.years.min>profile.years)lines.push({label:'Check the experience requirement',reason:'This listing mentions '+j.years.text+'. Your profile has '+profile.years+' years. Check whether the minimum applies to this position.',mode:'Job details'})
 const missing=a.missing.find(t=>t.tier==='Required')
 if(missing)lines.push({label:'Check the '+skillLabel(missing)+' requirement',reason:missing.context,mode:'Review skills',skill:skillLabel(missing)})
 const listed=a.listed[0]
 if(listed)lines.push({label:'Show how you used '+skillLabel(listed),reason:'The term appears without a clear example. Add the task, your contribution and the outcome if you did this work.',mode:'Build bullet',skill:listed.keys.find(x=>extract(listed.line).includes(x))||listed.keys[0]})
 if(!p.quantified)lines.push({label:'Document one measurable result',reason:'Use a real volume, duration or outcome you can explain. Never estimate a number just to fill a gap.',mode:'Build bullet'})
 if(a.missing.length)lines.push({label:'Prepare a work sample',reason:'Practise '+skillLabel(a.missing[0])+' and use a link to show your work after you finish it.',mode:'Work sample'})
 const heading=p.checks.slice(2).find(c=>!c.pass)
 if(heading)lines.push({label:'Improve the text structure',reason:heading.fix,mode:'Edit résumé'})
 lines.push({label:'Prepare a personal introduction',reason:'Rehearse a 60-second explanation of your most relevant work for '+j.company+'.',mode:'Outreach'})
 return lines
}
export type Candidate={job:Role,score:number|null,topGap:string,lead:string}
export function evaluateJobs(roles:Role[],resume:string){
 const p=inspectResume(resume),trends=new Map<string,number>()
 const results:Candidate[]=roles.map(job=>{
 const a=scoreResume(p,requirements(job))
 for(const term of a.missing)trends.set(skillLabel(term),(trends.get(skillLabel(term))||0)+1)
 return {job,score:a.score,topGap:a.missing[0]?skillLabel(a.missing[0]):'',lead:clean(proofRank(p,a).find(r=>r.relevance)?.line||'')}
 })
 results.sort((a,b)=>(b.score??-1)-(a.score??-1))
 return {results,trends:Array.from(trends).sort((x,y)=>y[1]-x[1]).slice(0,5)}
}

export function interviewFeedback(answer:string,topic:string,role:Role){
 const text=answer.trim(), words=text?text.split(/\s+/).length:0
 const personal=topic==='Role fit'||topic==='Behavioural'
 const terms=extract(text)
 const related=[...role.matched,...role.missing].filter(t=>terms.includes(t))
 const context=/\b(when|during|problem|issue|task|client|project|before|needed|because|goal|challenge|noticed|team|asked|incident)\b/i.test(text)
 const action=/\b(i|my|mine)\b/i.test(text)&&/\b(would|will|used|ran|wrote|helped|built|checked|analysed|analyzed|led|tested|found|identified|queried|investigated|created|supported|reviewed|compared|explained|shared|reported|changed|prepared|designed|validated|implemented|automated|made|did|developed|presented|resolved|decided|recommended|managed)\b/i.test(text)
 const verify=/\b(validat\w*|compar\w*|cross.check\w*|check\w*|test\w*|verif\w*|reconcil\w*|monitor\w*|control|sanity|duplicate\w*|incorrect|error\w*|edge case|exception\w*|risk\w*)\b/i.test(text)
 const result=/\b(result\w*|impact|improv\w*|reduc\w*|save\w*|decision|decided|changed|increas\w*|resolv\w*|outcome|deliver\w*|success|faster|prevent\w*|enabled|avoid\w*|led to|so that)\b|\d\s*%/i.test(text)
 const onTopic=terms.includes(topic)||!!topic&&text.toLowerCase().includes(topic.toLowerCase())
 const communication=/\b(walked|present\w*|told|shared|explain\w*|communicat\w*|discuss\w*|show\w*|briefed|clarif\w*)\b/i.test(text)
 const checks=[
 {pass:context,label:'Context',tip:'Briefly explain the problem, who needed help and what was at stake.'},
 {pass:action,label:'Your role',tip:personal?'Use “I” to explain one decision or action you took.':'Describe the first step you would take and why.'},
 topic==='Behavioural'?{pass:communication,label:'Communication',tip:'How did you explain the finding to the person who needed to act?'}:personal?{pass:related.length>0||text.toLowerCase().includes(role.company.toLowerCase()),label:'Role connection',tip:'Connect your example to a responsibility in this job description.'}:{pass:verify,label:'Validation',tip:'Which check would catch an incorrect result or an unusual case?'},
 {pass:result,label:'Outcome',tip:personal?'What changed as a result? Include a number only if you can verify it.':'How would you know your approach worked? Give a success measure.'}
 ]
 if(!personal&&!['Company case','Role exercise'].includes(topic))checks.push({pass:onTopic,label:'Topic',tip:'Describe where '+topic+' fits into your approach.'})
 const next=checks.find(c=>!c.pass)?.tip||(words>180?'Try a shorter version. Keep one clear example and the outcome.':'Try a follow-up. What would you change if your first approach failed?')
 return {checks,words,seconds:Math.round(words*60/130),next}
}
