// Run the same functions used by the Insights screen, without a browser.
import {samples,reviewJobs,csv,output} from '../lib/lab.ts'
import {ranker} from '../lib/match.ts'
import reference from '../model/evaluation.json'
import {readFileSync,writeFileSync} from 'node:fs'
const [source,skills,file]=process.argv.slice(2)
function measure(data,skills){
 const profile={name:'',summary:'',roles:'',years:2,skills}
 return reviewJobs(data.map(ranker(profile,[])),profile)
}
if(source){
 if(!skills||!file)throw Error('Usage: node dist/bench.mjs jobs.csv "SQL, Excel" results.csv')
 const jobs=csv(readFileSync(source,'utf8'))
 writeFileSync(file,output(measure(jobs,skills)),{flag:'wx'})
 console.log('Saved '+jobs.length+' rankings to '+file)
}else{
 const precision=(rows,title)=>rows.slice(0,5).filter(r=>r.job.title===title).length/5
 const queries=reference.reference_retrieval.queries.map(({role,query})=>{
 const results=measure(samples,query)
 const tf=[...results].sort((a,b)=>b.similarity-a.similarity)
 const match=[...results].sort((a,b)=>b.job.score-a.job.score||a.job.id.localeCompare(b.job.id))
 return {role,query,hybrid:precision(results,role),tfidf:precision(tf,role),profile:precision(match,role),top:results[0].job.title}
 })
 const avg=k=>queries.reduce((n,row)=>n+row[k],0)/queries.length
 const average={hybrid:avg('hybrid'),tfidf:avg('tfidf'),profile:avg('profile'),random:1/12}
 console.log(JSON.stringify({description:'Synthetic precision at five. Skills-only queries, two years, blank title, no saved jobs. Relevance means the same generated title.',average,queries},null,2))
}
