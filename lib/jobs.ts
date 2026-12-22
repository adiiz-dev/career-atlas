export type Job={id:string,company:string,title:string,location:string,mode:string,source:string,url:string,description:string,board:string,posted?:number,snapshot?:boolean,imported?:boolean,expired?:boolean,salary?:number,example?:boolean,checked?:number,question?:string,guidance?:string}
export type Profile={name:string,skills:string,years:number,roles:string,summary:string}
export type Track={job:Job,interest?:number,voted?:number,saved?:boolean,hidden?:boolean,stage?:string,time?:number,answers?:Record<string,string>,note?:string,followUp?:string,memo?:string}
export const defaults:Profile={name:'Example candidate',years:2,roles:'Data Analyst, Reporting Analyst',skills:'SQL, Excel, Tableau, Reporting, Data quality, Power BI',summary:'I prepared weekly reports and used SQL to check data quality and explain changes in order volume.'}
export const blankProfile:Profile={name:'',years:0,roles:'',skills:'',summary:''}
export const boards:Record<string,[string,string]>={
 paytm:['Paytm','Lever'],paytmpayments:['Paytm Payments Services','Lever'],fampay:['Fam','Lever'],watchguard:['WatchGuard','Lever'],shyftlabs:['ShyftLabs','Lever'],pditechnologies:['PDI Technologies','Lever'],meesho:['Meesho','Lever'],dnb:['Dun & Bradstreet','Lever'],cred:['CRED','Lever'],zeta:['Zeta','Lever'],Sprinto:['Sprinto','Lever'],
 futurestandard:['Future Standard','Greenhouse'],alphasenseindia:['AlphaSense','Greenhouse'],aidashinc:['AiDASH','Greenhouse'],arcanaanalytics:['Arcana','Greenhouse'],capco:['Capco','Greenhouse'],zetaglobal:['Zeta Global','Greenhouse'],razorpaysoftwareprivatelimited:['Razorpay','Greenhouse'],twilio:['Twilio','Greenhouse'],zscaler:['Zscaler','Greenhouse'],groww:['Groww','Greenhouse'],zinnov:['Zinnov','Greenhouse'],clearviewhealthcarepartners:['ClearView','Greenhouse'],
 certifyos:['CertifyOS','Ashby'],Tekion:['Tekion','Ashby'],parker:['Parker','Ashby'],'valerie-group':['Valerie Group','Ashby'],deel:['Deel','Ashby'],himalayas:['Remote jobs in India','Himalayas'],
 youth4work:['Jobs and internships','Youth4work'],jobsforce:['New listings in India','JobsForce India'],
 inmobi:['InMobi','Greenhouse'],tide:['Tide','Greenhouse'],cloudsek:['CloudSEK','Greenhouse'],newrelic:['New Relic','Greenhouse'],doordashindia:['DoorDash India','Greenhouse'],zenoti:['Zenoti','Greenhouse'],
 hevodata:['Hevo Data','Lever'],saviynt:['Saviynt','Lever'],dozee:['Dozee','Lever'],
 headout:['Headout','Ashby'],sarvam:['Sarvam','Ashby'],signoz:['SigNoz','Ashby']
}
export const ids=Object.keys(boards)
export function safeLink(s:string){try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''}
export function jobId(board:string,id:string){return (board+'-'+id).replace(/[^a-z0-9_-]/gi,'').slice(0,145)}
function listing(board:string,id:string,title:string,location:string,mode:string,description:string):Job{
 const [company,source]=boards[board]
 const url=source==='Lever'?'https://jobs.lever.co/'+board+'/'+id:'https://job-boards.greenhouse.io/'+board+'/jobs/'+id
 return {id:jobId(board,id),title,location,mode,description,url,board,company,source,snapshot:true}
}
const email='Email your resume to careers@analytixdata.com.'
function direct(key:string,title:string,location:string,mode:string,description:string):Job{
return {id:key,title,location,mode,description:description+'\n'+email,company:'Analytix Data',url:'https://www.analytixdata.com/careers',board:'company',source:'Company site',snapshot:true}
}
export const initial:Job[]=[
listing('paytm','c6d3b167-4763-4710-921c-3c6c197742f8','Data Analyst – Finance','Bengaluru','On-site','Analyse payment transactions, margins and operating costs. Help the finance team reconcile bank settlements and turn recurring reports into automated workflows.\nTrack revenue and transaction volume in Power BI or Tableau. Use SQL to explain cost trends, then automate Excel reporting with Python.\nThe team asks for 2–4 years in finance, payments or fintech analytics, a relevant degree, and knowledge of P&L, settlements and unit economics.'),
listing('futurestandard','8561753002','Senior Analyst/Associate – Data Analyst','Bengaluru','','Improve the reliability of operations data by investigating discrepancies and maintaining quality checks. Trace each metric from its source to the final dashboard and report risks to the operations team.\nThe role asks for 1–4 years in data analysis, reporting or data quality. Strong SQL and advanced Excel are expected. Document data lineage and support data governance. Power BI or Tableau is a plus.'),
{id:'creuto-analyst',company:'Creuto',source:'Company site',board:'company',title:'Data Analyst',location:'India',mode:'',url:'https://www.creuto.com/careers/data-analyst',snapshot:true,description:'Investigate where users drop out of the product and help growth and marketing teams agree on metrics. Query product and warehouse data with SQL, clean it, and build reports and dashboards with Looker, Tableau or Metabase.\nThe role is full-time and targets 1–3 years in analytics.'},
listing('aidashinc','4392561009','Business Analyst – Customer Success','Gurugram','','Work with clients to measure how analytics models affect utility operations and costs. Explain findings to the customer success team and recommend next steps.\nThe team asks for 1–3 years in business analytics. Python, SQL and Excel are a plus. Experience using machine learning models is preferred.'),
listing('alphasenseindia','8857605002','Business Analyst II','Bengaluru','','Review data feeds, investigate issues with content and present findings to product and business teams. This role involves financial and corporate datasets.\nAt least 3 years in analytics, business intelligence and due diligence. Strong Excel and presentation skills are expected. SQL, Python, Tableau, Looker or Power BI are useful. Agile experience is preferred.'),
listing('paytmpayments','29290505-3350-492e-a797-1275e89f5ab3','Business Analyst – DM','Noida','On-site','Build reporting systems for business finance. Design data models and ETL pipelines, track quality and turn business questions into reusable dashboards.\n2–5 years in analytics or BI. The listing mentions SQL, Python, Tableau, Power BI, data warehousing, QlikView, MySQL and statistics.'),
listing('arcanaanalytics','4110676009','Data Analyst','Coimbatore / Bengaluru','Remote','Investigate errors in large investment datasets. Build reconciliation checks, dashboards and reports, and escalate recurring data quality failures.\nRequires strong SQL, Python, statistics and data validation. The employer specifies a CGPA of 8 or above and prefers finance experience. Verify the academic cutoff before applying.'),
listing('capco','7101713','Senior Data Analyst','Bengaluru / Pune','','Map banking data between systems and plan data migration. Identify inconsistencies and document how datasets relate to each other.\nAt least 4 years with Python and PySpark. The team also looks for SQL, Hive, data models, banking knowledge, and familiarity with data quality and governance.'),
listing('zetaglobal','6008972004','Senior Data Analyst','Hyderabad','On-site','Analyse marketing campaigns and help design A/B tests and holdout experiments. Translate findings into decisions on where to invest. Use SQL, Excel and BI tools for reporting and investigation.\nThe advertised shift is 6 pm to 2 am IST for collaboration with US teams.'),
listing('paytm','2dacc825-d862-41d0-bba5-0c2136727b5f','Product Analytics – UPI','Noida / Bengaluru','On-site','Study UPI payment behaviour. Design funnels, cohort analysis and experiments to help product and engineering teams understand changes in transactions.\nThe posting targets 3–5 years of experience.'),
direct('analytix-hr','HR Analytics Specialist','India','Remote','Use workforce analytics and predictive modeling to improve HR processes. The role asks for 2–3 years of experience.'),
direct('analytix-bi','Business Intelligence Consultant','Jaipur / Delhi','','Design client dashboards and deliver business intelligence solutions using Power BI and Tableau. The listing asks for 4–6 years of experience.'),
direct('analytix-py','Python Developer','Delhi','Remote','Build data pipelines and analytics systems using Python. The role asks for 2–4 years of experience.'),
{company:'Bold Analytics',id:'bold-engineer',board:'company',title:'Data Engineer',location:'Pune',mode:'',source:'Company site',url:'https://www.boldanalytics.in/careers',description:'Design data warehouse models, ELT pipelines and data quality monitoring. The team looks for 2–4 years of experience with SQL, ETL, Talend and cloud platforms such as AWS or GCP. Apply through the careers page.',snapshot:true}
]
export const searchBoards=['himalayas','youth4work','jobsforce']
export function portals(term:string,city:string,age='Any date',mode='Work mode'){
 const slug=(v:string)=>v.toLowerCase().replace(/c\+\+/g,'cplusplus').replace(/c#/g,'c-sharp').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
 const k=slug(term),loc=slug(city)||'india'
 const days=age==='Today'?1:Number(age.match(/\d+/)?.[0]||0)
 const params=(items:Record<string,string|number>)=>new URLSearchParams(Object.entries(items).filter(([,v])=>!!v).map(([k,v])=>[k,String(v)])).toString()
 const q=term.trim(),l=city.trim()||'India'
 const wt=mode==='Remote'?2:mode==='Hybrid'?3:mode==='On-site'?1:0
 return Object.entries({
 'Naukri':'https://www.naukri.com/'+(k?k+'-':'')+'jobs-in-'+loc+'?'+params({k:q,l:city,jobAge:days,sort:'date'}),
 'LinkedIn':'https://www.linkedin.com/jobs/search/?'+params({keywords:q,location:l==='India'?l:l+', India',sortBy:'DD',f_TPR:days?'r'+(days*86400):'',f_WT:wt}),
 'Indeed India':'https://in.indeed.com/jobs?'+params({q,l,sort:'date',fromage:days}),
 'Foundit':'https://www.foundit.in/search/'+(k?k+'-':'')+'jobs'+(city?'-in-'+loc:''),
 'Shine':'https://www.shine.com/job-search/'+(k?k+'-':'')+'jobs'+(city?'-in-'+loc:''),
 'Internshala':'https://internshala.com/jobs/'+(k?k+'-jobs'+(city?'-in-'+loc:'')+'/':''),
 'TimesJobs':'https://www.timesjobs.com/candidate/job-search.html?'+params({searchType:'personalizedSearch',txtKeywords:q,txtLocation:l}),
 'Apna':'https://apna.co/jobs','Job Hai':'https://www.jobhai.com/','WorkIndia':'https://www.workindia.in/jobs/',
 'Instahyre':'https://www.instahyre.com/search-jobs/','Cutshort':'https://cutshort.io/jobs','Wellfound':'https://wellfound.com/location/india','Hirist':'https://www.hirist.com/','iimjobs':'https://www.iimjobs.com/','Weekday':'https://www.weekday.works/jobs','YC startups':'https://www.ycombinator.com/jobs/location/india','Built In Bengaluru':'https://builtinbengaluru.in/jobs','Built In Pune':'https://builtinpune.in/jobs',
 'Freshersworld':'https://www.freshersworld.com/','Unstop':'https://unstop.com/jobs','AICTE internships':'https://internship.aicte-india.org/','NATS':'https://nats.education.gov.in/','Apprenticeship India':'https://www.apprenticeshipindia.gov.in/','National Career Service':'https://www.ncs.gov.in/','Employment News':'https://employmentnews.gov.in/','Youth4work':'https://www.cos.youth4work.com/jobs','JobsForce India':'https://jobsforceindia.com/','Amazon India':'https://www.amazon.jobs/en/search?'+params({base_query:q,loc_query:l,'country[]':'IND'}),'Wipro':'https://careers.wipro.com/search/?'+params({q,locationsearch:l}),'Capgemini':'https://careers.capgemini.com/search/?'+params({q,locationsearch:l}),'Microsoft':'https://apply.careers.microsoft.com/careers?'+params({query:q,location:l}),'Google':'https://www.google.com/about/careers/applications/jobs/results/?'+params({q,location:l}),'TCS':'https://www.tcs.com/careers/india','Infosys':'https://www.infosys.com/careers/apply.html'
 })
}
export function paymentWarning(text:string){
 for(const line of text.split(/[\n!?]|[.]\s+/)){
 const m=line.match(/\b(?:application (?:fee|payment)|registration (?:fee|charge)|processing fee|security deposit|refundable deposit|upfront (?:payment|fee)|pay (?:a |an )?(?:fee|deposit)|training fee|interview (?:fee|charge)|send money|pay (?:us )?(?:₹|rs\.?|inr)\s*\d)/i)
 if(!m||/\b(?:never|do not|does not|don't|no|without|won't|will not|not required|not charge|no need|not ask)\b/i.test(line.slice(Math.max(0,m.index!-75),m.index))||/^(?:s)?\s+(?:is |are )?(?:not required|waived|zero|not charged)/i.test(line.slice(m.index!+m[0].length)))continue
 return line.slice(Math.max(0,m.index!-40),m.index!+105).trim()
 }
 return ''
}
export function applyEmail(j:Job){
 if(j.example||paymentWarning(j.description))return ''
 const text=j.description
 const addr=/[a-z0-9_.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/ig
 const deny=/\b(?:do not|don't|never|cannot|no applications?|not (?:accepting|monitored)|accommodations?|accessibility|disabilit(?:y|ies)|privacy|fraud|support@|no-?reply|unsubscribe|fees? required|application fee)\b/i
 const emailLines=text.split(/[\n!?]|[.]\s+/).filter(x=>x.includes('@'))
 const options=emailLines.filter(x=>!deny.test(x)&&/(?:\b(?:send|submit|share|forward|mail|email|apply)\b.{0,90}\b(?:resum[eé]s?|cvs?|application[s]?|via email|by email)|\bapply\s+(?:at|to|via|by)\b|\b(?:resum[eé]s?|cvs?|applications?)\b.{0,50}\b(?:to|at)\b)/i.test(x)).flatMap(x=>x.match(addr)||[])
 if(deny.test(emailLines.join(' '))||new Set(options).size!==1||!/^[a-z0-9_.+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(options[0])) return ''
 return options[0].toLowerCase()
}
