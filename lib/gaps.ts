import {isHeading,skillLabel,type Analysis,type Evidence,type Parsed} from './ats'
import {soft,tools} from './skill-lexicon'

export type Selections=Record<string,boolean>
export function category(t:Evidence){
 if(t.keys.every(k=>soft.has(k)))return 'Soft skills'
 if(t.tier==='Preferred')return 'Nice to have'
 if(t.keys.every(k=>tools.has(k)))return 'Tools & tech'
 if(t.tier==='Required')return 'Must have'
 if(t.tier==='Custom')return 'Added by you'
 return 'Other mentions'
}
export const categories=['Must have','Tools & tech','Added by you','Nice to have','Soft skills','Other mentions']
export function skillGap(a:Analysis,choices:Selections={}){
 const rows=a.evidence.map(t=>{
 const group=category(t),key=skillLabel(t),onResume=t.state!=='Missing'
 const known=Object.hasOwn(choices,key)?choices[key]:onResume
 return {...t,key,group,known,onResume,core:group==='Tools & tech'||group==='Must have'||group==='Added by you'}
 })
 const core=rows.filter(t=>t.core),missing=core.filter(t=>!t.known),covered=core.length-missing.length
 return {rows,core,missing,covered,percent:core.length?Math.round(100*covered/core.length):null,
 hidden:rows.filter(t=>t.known&&!t.onResume),review:rows.filter(t=>!t.known&&t.onResume)}
}
export type Gap=ReturnType<typeof skillGap>
export function resumeInventory(p:Parsed){
 const seen=new Map<string,Parsed['rows'][number]>()
 for(const row of p.rows){
 if(isHeading(row.line))continue
 for(const key of row.keys)if(!seen.has(key)||(!seen.get(key)?.proof&&row.proof))seen.set(key,row)
 }
 return Array.from(seen,([skill,row])=>({skill,line:row.line,index:row.i,proof:row.proof}))
}
// Optional checklist adapted from the supplied analyser. Its inputs never include self-assessments.
export function checklist(p:Parsed,a:Analysis){
 const {rows,core}=skillGap(a)
 const nice=rows.filter(t=>t.group==='Nice to have')
 const hit=core.filter(t=>t.onResume),bonus=nice.filter(t=>t.onResume)
 const missing=core.filter(t=>!t.onResume),optional=nice.filter(t=>!t.onResume)
 const ratio=core.length&&nice.length ? 0.8*hit.length/core.length+0.2*bonus.length/nice.length : (hit.length+bonus.length)/(core.length+nice.length||1)
 const sections=[
 ['Experience',/experience|employment|work history|internships?/i],
 ['Education',/education|qualifications?|academic background|academics/i],
 ['Skills',/skills|competencies|technologies|tech stack/i],
 ['Projects or summary',/projects?|summary|objective|profile/i]
 ] as const
 const absent=sections.filter(([,re])=>!p.rows.some(r=>isHeading(r.line)&&re.test(r.line))).map(([label])=>label)
 const link=p.rows.some(r=>/(?:^|[^\w.-])(?:www\.)?(?:linkedin\.com\/in|github\.com)\/[\w%-]+/i.test(r.line))
 const email=p.checks[0].pass,phone=p.checks[1].pass
 const clean=p.words>0&&!p.warnings.some(x=>x.includes('garbled'))
 const length=p.words>=250&&p.words<=900?6:p.words>=150&&p.words<=1200?3:0
 const parts=[
 {label:'Job keywords',max:50,n:Math.round(50*ratio)},
 {label:'Standard sections',max:15,n:Math.round(15*(4-absent.length)/4)},
 {label:'Contact & links',max:10,n:(email?4:0)+(phone?3:0)+(link?3:0)},
 {label:'Results & verbs',max:15,n:Math.min(8,2*p.quantified)+Math.min(7,p.starts)},
 {label:'Readability',max:10,n:length+(clean?4:0)}
 ]
 const limited=p.words<100,raw=parts.reduce((v,b)=>v+b.n,0)
 const score=p.words<24||(!nice.length&&!core.length)?null:limited?Math.min(20,raw):raw
 const tips:string[]=[]
 if(limited)tips.push('Check the text preview for missing pages or columns. Paste the full text if your file was scanned.')
 if(!clean&&p.words)tips.push('Review broken characters in the extracted text before relying on this check.')
 if(missing.length)tips.push('Give a real example for '+missing.slice(0,5).map(t=>t.key).join(', ')+' if you have relevant experience.')
 if(absent.length)tips.push('Use clear headings for '+absent.join(', ')+'.')
 if(!email||!phone)tips.push('Put your '+[!email?'email':'',!phone?'phone number':''].filter(Boolean).join(' and ')+' in the main text.')
 if(!link)tips.push('Consider adding a LinkedIn or GitHub profile link if it supports your application.')
 if(p.quantified<3)tips.push('Show the scale or result of a task using numbers you can verify, such as records reviewed or hours saved.')
 if(p.starts<4)tips.push('Start examples with the action you took, such as “Built”, “Compared” or “Automated”.')
 if(p.words>=100&&p.words<250)tips.push('Consider adding a relevant project or internship with an outcome.')
 if(p.words>900)tips.push('Remove repeated details and keep examples relevant to this role.')
 return {parts,score,limited,tips,core,hit,missing,nice,bonus,optional}
}
