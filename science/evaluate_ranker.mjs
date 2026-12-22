// Explicit relevance judgments for 10 fictional skill profiles. No application records.
import {writeFileSync} from 'node:fs'
import {practiceIT} from '../lib/practice.ts'
import {ranker} from '../lib/match.ts'
import {blankProfile} from '../lib/jobs.ts'
import {classify,knownSkills,preferences,recommend} from '../lib/it.ts'
const pool=practiceIT.map(ranker(blankProfile,[]))
const scenarios=[
 ['Reporting analyst','SQL, Excel, Power BI, DAX, Tableau',2,[1,0],[2,4]],
 ['ETL developer','Python, SQL, Spark, Git, AWS, Airflow',3,[3,4],[0,5,12]],
 ['ML engineer','Python, PyTorch, FastAPI, MLflow, scikit-learn, Statistics, Docker',3,[6,5],[7,3]],
 ['API developer','Java, Spring Boot, Redis, SQL, Git, REST APIs',2,[8],[9,11,15]],
 ['Mobile developer','Kotlin, Android, Java, JavaScript, Git, REST APIs',2,[11],[10,8]],
 ['DevOps engineer','Linux, Terraform, AWS, Prometheus, Kubernetes, Grafana',4,[12,13],[17,19]],
 ['Test engineer','Selenium, Java, Manual testing, Postman, TestNG, Jira, CI/CD',2,[14,15],[8]],
 ['Security analyst','Linux, SIEM, IAM, Splunk, Incident response, AWS',3,[16,17],[12,19]],
 ['IT service desk','Active Directory, DNS, ITIL, SQL, Windows Server, ServiceNow',1,[18,19],[16]],
 ['HCM consultant','SQL, Oracle HCM, OTBI, HDL, Excel',2,[20],[0,1,4]]
]
const mean=a=>a.reduce((p,c)=>p+c,0)/a.length
const dcg=values=>values.slice(0,5).reduce((s,v,i)=>s+(2**v-1)/Math.log2(i+2),0)
const results=[]
for(const [goals,raw,years,ideal,related] of scenarios){
 const skills=knownSkills(raw)
 const graded=pool.map((j,i)=>ideal.includes(i)?2:related.includes(i)?1:0)
 const relevance=r=>graded[pool.indexOf(r.job)]
 const rows=recommend(pool,{skills,goals,years},preferences([]))
 const variants={'Skill overlap':[...rows].sort((a,b)=>b.coverage-a.coverage||a.job.title.localeCompare(b.job.title)),'Career Atlas':rows}
 for(const [method,list] of Object.entries(variants)){
 const y=list.map(relevance)
 results.push({goals,skills,years,method,precision3:y.slice(0,3).filter(Boolean).length/3,
 recall5:y.slice(0,5).filter(Boolean).length/graded.filter(Boolean).length,ndcg5:dcg(y)/dcg([...graded].sort((a,b)=>b-a)),top3:list.slice(0,3).map(x=>x.job.title)})
 }
}
const report={kind:'Fictional ranking exercise',jobs:pool.length,scenarios:scenarios.length,summary:{},results}
for(const key of ['Skill overlap','Career Atlas']){
 const rows=results.filter(r=>r.method===key)
 report.summary[key]=Object.fromEntries(['precision3','recall5','ndcg5'].map(s=>[s,+mean(rows.map(r=>r[s])).toFixed(4)]))
}
console.log(report.summary)
if(process.argv.includes('--write'))writeFileSync(new URL('../model/ranking_results.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
