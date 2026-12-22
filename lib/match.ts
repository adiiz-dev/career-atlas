import type {Job,Profile,Track} from './jobs'
const aliases:Record<string,string>={
 'SQL':'sql|structured query language','Python':'python|pandas|numpy|python3','Excel':'excel|spreadsheets?','Power BI':'power ?bi','Tableau':'tableau','Looker':'looker','BigQuery':'big ?query','Power Query':'power query','PL/SQL':'pl/sql','Reporting':'reports?|reporting','Dashboards':'dashboards?|dashboarding','Data quality':'data quality|quality checks?','Data validation':'data validation|validate data','Automation':'automation|automate\\w*|automating','Data migration':'data migrations?', 'Reconciliation':'reconcil\\w+','Data lineage':'(?:data )?lineage','Data governance':'(?:data )?governance',
 'Statistics':'statistic(?:al|s)|regression|hypothesis testing','Data modelling':'data model(?:s|l?ing)?|dimensional model\\w*','Data warehousing':'(?:data )?warehous(?:e|es|ing)','Snowflake':'snowflake','Oracle HCM':'oracle (?:fusion )?hcm|oracle human capital management','OIC':'oic|oracle integration cloud','Machine learning':'ml|machine learning|predictive model\\w*','A/B testing':'a/b tests?|a/b testing|experimentation|experiments','ETL':'etl|elt|data pipelines?','E-commerce':'e-?commerce','Anomaly detection':'anomal(?:y|ies)','HR analytics':'workforce analytics|hr analytics','KPI design':'kpi[s]?|metric definitions?','Data cleaning':'data cleaning|data cleansing|clean data|clean it','Business analysis':'business analysis|requirements gathering','Stakeholder management':'stakeholder management|manage stakeholders','Communication':'communication skills|communicate effectively','Presentation':'presentations?|presentation skills',
 'Generative AI':'genai|generative ai|llms?|large language models?','REST APIs':'rest(?:ful)? api[s]?','APIs':'apis?','Google Sheets':'google sheets','Google Cloud':'gcp|google cloud','AWS':'aws|amazon web services','Cohort analysis':'cohort(?:s| analysis)?','Regex':'regex|regular expressions?','Agile':'agile|scrum','Sales':'sales|selling','Lead generation':'lead generation|prospecting','Customer support':'customer support|customer service','JavaScript':'javascript|js','Node.js':'node\\.?js','React':'react(?:js|\\.js)?','Spark':'(?:apache )?spark','Airflow':'(?:apache )?airflow','CI/CD':'ci/cd|continuous integration','Financial analysis':'financial analys\\w*|financial model\\w*|p&l|unit economics', 'Oracle':'oracle','PowerPoint':'powerpoint','Project management':'project management'
}
for(const x of 'Lesson planning|Classroom management|Curriculum design|Assessment|Tutoring|Google Classroom|Patient care|Nursing|Clinical research|Pharmacovigilance|Laboratory testing|Merchandising|Retail|Recruiting|Architecture|Civil engineering|Teaching|Legal research|Compliance|Contracts|Hospitality|Customer relations|Maintenance|Electrical engineering|Welding|Photography|Editing|HubSpot|Vue|Sales operations|Coaching|Prospecting|B2B sales|Account management|Client management|Sales strategy|Market research|Financial reporting|Auditing|Cash flow|Taxation|Risk assessment|GA4|UX research|Prototyping|User research|UX design|Product management|Illustrator|Photoshop|AutoCAD|SolidWorks|Revit|Quality assurance|Lean manufacturing|Inventory management|Vendor management|Sourcing|Onboarding|Employee relations|Tally|GST|KYC|AML|Data analysis|HCM Extracts|BI Publisher|OTBI|HDL|Fast Formulas|SOAP|DAX|Microsoft Fabric|Pandas|NumPy|Metabase|QlikView|MySQL|SQL Server|PostgreSQL|MongoDB|Hive|SAS|SPSS|dbt|Kafka|PySpark|Databricks|Talend|Azure|Grafana|Kibana|Docker|Kubernetes|Linux|Git|Java|Scala|GoLang|TypeScript|Angular|CSS|HTML|FastAPI|Django|Spring Boot|Terraform|Salesforce|CRM|SAP|Workday|Jira|Figma|SEO|Google Analytics|TensorFlow|PyTorch|NLP|RAG|LangChain|Deep learning|Forecasting|Budgeting|Accounting|Payroll|Recruitment|Cloud computing|Testing|Selenium|Manual testing|Procurement|Marketing|Risk management|B2B|B2C|Copywriting|Content writing|Negotiation|Social media|Customer success|Digital marketing|Six Sigma|ServiceNow|ITIL|Incident management|Supply chain|Data mining'.split('|'))aliases[x]=x.toLowerCase()
const tests=Object.entries(aliases).map(([name,pattern])=>[name,new RegExp('\\b(?:'+pattern+')\\b','i')] as const)
export function extract(text:string){
 const s=text.replace(/\b(?:no (?:prior |previous )?(?:experience (?:in|with) )?|without )(\w+)(?: experience)? (?:needed|required)/gi,'')
 const out=tests.filter(t=>t[1].test(s)).map(t=>t[0])
 if(/\bR (?:programming|language)|\bPython (?:or|and) R\b|\bR (?:or|and) Python\b|\b(?:R, Python|Python, R)\b/.test(s))out.push('R')
 if(/(?:^|[ ,])C\+\+/i.test(s))out.push('C++')
 return out
}
export function experience(s:string){
 const m=s.match(/(?:^|[^\d.])(\d{1,2}(?:\.\d+)?)\s*(?:\+|(?:–|—|-|to)\s*(\d{1,2}(?:\.\d+)?)\+?)?\s*(?:years?|yrs?)\b/i)
 if(!m)return {min:null,max:null,text:''}
 return {min:+m[1],max:m[2]?+m[2]:null,text:m[1]+(m[2]?'–'+m[2]:m[0].includes('+')?'+':'')+' yrs'}
}
const norm=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim()
export function profileSkills(p:Profile){
 const extra=p.skills.split(/[,\n;]/).map(s=>s.trim()).filter(s=>s.length>1&&s.length<45&&!extract(s).length)
 return [...new Set([...extract(p.skills+' '+p.summary),...extra,...(p.skills.split(',').some(s=>s.trim()==='R')?['R']:[])])]
}
function features(j:Job,skills:string[]){return new Set([...norm(j.title).split(' ').filter(x=>x.length>2),...skills.map(s=>'skill_'+s),j.company,j.mode||'unknown',norm(j.location).split(' ')[0]])}
// A Bernoulli naive Bayes preference signal, with Laplace smoothing and a bounded contribution.
function learner(history:Track[]){
 const count=[0,0],freq=new Map<string,number[]>()
 for(const r of history){
 if(!r.hidden&&!r.saved&&!r.stage)continue
 const label=r.hidden?0:1
 count[label]++
 for(const term of features(r.job,extract(r.job.description))){const f=freq.get(term)||[0,0];f[label]++;freq.set(term,f)}
 }
 return (j:Job,skills:string[])=>{
 if(count[0]+count[1]===0)return 0
 const terms=features(j,skills)
 let logOdds=0
 for(const t of terms){const f=freq.get(t);if(f)logOdds+=Math.log((f[1]+1)/(count[1]+2))-Math.log((f[0]+1)/(count[0]+2))}
 return Math.round(6*Math.tanh(logOdds/Math.sqrt(terms.size)))
 }
}
const extracted=new WeakMap<Job,{terms:string[],years:ReturnType<typeof experience>}>()
export function ranker(p:Profile,history:Track[]){
 const pref=learner(history),have=profileSkills(p), extra=have.filter(x=>!aliases[x]&&x!=='R'&&x!=='C++')
 return (job:Job)=>{
 const text=job.title+'\n'+job.description
 let entry=extracted.get(job)
 if(!entry){entry={terms:extract(text),years:experience(text)};extracted.set(job,entry)}
 const years=entry.years,req=[...entry.terms],normalText=extra.length?' '+norm(text)+' ':''
 for(const x of extra)if(!req.includes(x)&&norm(x).length>1&&normalText.includes(' '+norm(x)+' '))req.push(x)
 const matched=req.filter(x=>have.includes(x)),missing=req.filter(x=>!have.includes(x))
 const target=p.roles.split(/[,\n]/).map(norm).filter(Boolean).some(t=>norm(job.title).includes(t))
 const yearsFit=years.min===null?0.55:p.years>=years.min?1:Math.max(0,1-(years.min-p.years)*.46)
 const coverage=req.length?matched.length/req.length:0
 const score=Math.min(100,Math.round(60*coverage+20*yearsFit+(target?20:0)))
 const boost=pref(job,req)
 return {...job,years,matched,missing,score,target,boost,rank:score+boost}
 }
}
export type Role=ReturnType<ReturnType<typeof ranker>>
export function letter(j:Role,p:Profile){
const skills=j.matched.filter(x=>!['Automation','Dashboards','Reporting'].includes(x)).slice(0,3)
return 'Dear '+j.company+' hiring team,\n\nI’m applying for the '+j.title+' role. '+(skills.length?'My background includes '+skills.join(', ')+'. ':'')+p.summary.trim()+'\n\nI’d welcome the opportunity to discuss how this experience could support your team. Thank you for considering my application.\n\nBest regards,\n'+p.name
}
const guide:Record<string,[string,string]>={
 'Python':['A daily payment file contains duplicate IDs and blank amounts. How would you calculate reliable totals?','Load a small CSV in pandas. Check types, isolate nulls, decide how to handle duplicate IDs and compare sums before and after cleaning. Explain why blindly dropping rows could undercount revenue.'],
 'SQL':['A join doubled yesterday’s API count. How would you find the cause and correct it?','Define one row per request, count distinct IDs on both sides and test for repeated keys with GROUP BY and HAVING. Aggregate the many side before joining and reconcile the new total.'],
 'Excel':['How would you reconcile two settlement sheets with 50,000 rows each?','Normalise references, flag duplicate IDs with COUNTIF, bring in amounts using XLOOKUP and calculate variances. Use a pivot table to explain missing, late and mismatched payments.'],
 'Financial analysis':['Transaction volume grew by 20% but net revenue fell. What would you investigate?','Write net revenue as payment value times take rate less costs and incentives. Split by merchant, payment method and month. Compare refunds and settlement timing before drawing a conclusion.'],
 'Reconciliation':['A bank’s settlement total is lower than your dashboard. Which payments explain the gap?','Match by transaction ID, currency and settlement date. Use a full outer join, separate unmatched records, fees and reversals, then reconcile counts and amounts to each source.'],
 'Forecasting':['How would you forecast next month’s transactions and test whether your forecast helps?','Start with a seasonal baseline. Use a chronological validation window, compare absolute errors by payment type and explain unusual holiday effects.'],
 'Budgeting':['Spending is above budget. How would you distinguish higher volume from higher unit costs?','Build a short variance bridge. Hold the original rate fixed to isolate volume, then apply the rate change to actual volume and reconcile to total variance.'],
 'Data lineage':['How would you trace a dashboard value back to the raw source?','Draw a path from audit events through SQL filters and aggregations to the dashboard. Record the owner, grain and refresh time at each step, then reconcile one day end to end.'],
 'Data governance':['Two teams publish conflicting active-customer numbers. What should change?','Compare time windows and identity rules. Agree on one metric owner, write a definition and version it, then implement freshness and uniqueness tests.'],
 'Data quality':['Normalised addresses fall by 25% while new identities rise. What do you check first?','Confirm the source volume and date boundary. Segment the change by API and release, inspect rejected rows, and compare valid records with the identity matching rules. Show how you would verify recovery.'],
 'Power BI':['A KPI card looks correct until you filter by region. How do you debug it?','Create a small star schema. Inspect relationship directions, examine filter context in the DAX measure and validate regional subtotals against a separate SQL query.'],
 'Tableau':['How do you keep a customer count correct when users drill down to transactions?','Choose the right level of detail, compare COUNTD with a fixed calculation, and test filters on a customer with several transactions.'],
 'Looker':['How would you validate a Looker dashboard after adding a new join?','Check primary keys and relationship type. Inspect generated SQL, compare totals before and after the join and test different dimensions for fanout.'],
 'BigQuery':['How would you reduce the cost of a query on a year of audit logs?','Select only required fields, filter on the partition column and inspect bytes scanned with a dry run. Reconcile totals with the original result.'],
 'Data cleaning':['What rules would you use to clean a customer file before reporting on it?','Profile missing values, standardise text and dates, and decide what uniquely identifies a customer. Quarantine suspicious rows and reconcile the totals.'],
 'Data warehousing':['Design a warehouse for daily payment reporting. What does one row represent?','Draw a fact table at transaction grain and dimensions for merchant, date and payment method. Explain how to handle refunds and late updates.'],
 'ETL':['A pipeline failed after writing half a batch. How do you rerun it safely?','Stage the batch with a stable key and use a merge or partition replacement. Record the watermark only after validation. Prove that a second run produces identical results.'],
 'Statistics':['How would you decide if a fall in daily volume is unusual?','Compare the same weekday over several weeks. Explain the baseline, variation, a robust threshold and the trade-off between missed incidents and false alarms.'],
 'Machine learning':['How would you predict attrition without leaking future information?','Define the prediction date and label window. Exclude exit-related features, use a time-based split, compare with a baseline and examine recall and precision.'],
 'A/B testing':['How would you test a new checkout flow?','Choose a primary conversion metric and a guardrail for failures. Randomise by user, choose the test duration in advance and discuss effect size and uncertainty.'],
 'Oracle HCM':['How would you validate a worker migration before go-live?','Map keys, test a small batch, compare effective dates and assignments, reconcile rejected records and verify access using test roles.'],
 'Dashboards':['How do you design a dashboard that helps someone make a decision?','Choose an audience and decision first. Define a metric, a baseline and a breakdown. Walk through a real anomaly and state the action the dashboard supports.'],
 'Reporting':['Your weekly report disagrees with the monthly report. How do you resolve it?','Align time zones, filters and definitions. Check whether distinct IDs can appear in multiple weeks and validate both totals against raw events.'],
 'PySpark':['A join is slow and one task runs far longer than others. Where would you look?','Inspect key distribution and the physical plan. Test a broadcast join for a small table or handle skewed keys separately. Compare shuffle size and output counts.'],
 'Metabase':['How would you build a self-service funnel dashboard for a product team?','Create a question for each funnel step, add shared date and cohort filters, and check that the user counts agree with your SQL query.'],
 'HR analytics':['How would you report monthly attrition fairly across departments?','Define voluntary exits and average headcount, handle transfers separately, and suppress very small groups before discussing differences.']
}
export function practice(j:Role){
 const topics=[...j.missing,...j.matched].slice(0,8)
 const sentences=j.description.split(/\n+|[.!?]\s+/).map(x=>x.trim().replace(/^[-•*]\s*/,'' )).filter(x=>x.length>=35&&x.length<=275&&!/@|https?:|apply now|equal opportunity|we are|years of|we're/i.test(x))
 const work=sentences.map(line=>({line,rate:extract(line).length+(/\b(build|create|manage|design|develop|monitor|review|automate|analy[sz]e|track|improve|investigate|support|handle|prepare|validate|use)\b/i.test(line)?5:0)})).sort((a,b)=>b.rate-a.rate)[0]
 const realTask=work&&work.rate>0?[{topic:'Role exercise',question:'The listing says “'+work.line.replace(/[.!]$/,'')+'”. How would you approach this work in your first month?',tip:'Start with the decision or deliverable the team needs. Identify the inputs, clarify a constraint and describe a small first version. '+(j.matched.length?'Explain where '+j.matched[0]+' would help. ':'')+'Finish with a check for accuracy and one success measure.'}]:[]
 const list=topics.map(topic=>{const [question,tip]=guide[topic]||['How would you use '+topic+' to deliver one of the responsibilities in this role?','Pick one task from the listing. Practise it on a small example using '+topic+', document the steps and verify one result independently. Be clear about which steps you have done at work and which you have only practised.'];return {topic,question,tip}})
 return [{topic:'Role fit',question:'Why are you interested in the '+j.title+' role at '+j.company+'?',tip:'Use a 60-second answer. Start with a responsibility from the posting. '+(j.matched.length?'Give a real example using '+j.matched.slice(0,2).join(' or ')+'. ':'Connect it to a project you can demonstrate. ')+'Explain your own contribution, the result and why you want this role.'},...(j.question&&j.guidance?[{topic:'Company case',question:j.question,tip:j.guidance}]:[]),...realTask,...list,{topic:'Behavioural',question:'Tell me about a time you had to explain an unexpected result to a stakeholder.',tip:'Describe the situation and your task briefly. Walk through the checks you performed, what you communicated, and what changed as a result. Use only figures you can verify.'}]
}
