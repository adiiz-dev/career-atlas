const resources:Record<string,[string,string]>={
 "python": [
  "Official Python tutorial",
  "https://docs.python.org/3/tutorial/"
 ],
 "sql": [
  "SQLBolt interactive lessons",
  "https://sqlbolt.com/"
 ],
 "pandas": [
  "Pandas: 10 minutes to pandas",
  "https://pandas.pydata.org/docs/user_guide/10min.html"
 ],
 "numpy": [
  "NumPy absolute beginners guide",
  "https://numpy.org/doc/stable/user/absolute_beginners.html"
 ],
 "git": [
  "Pro Git book",
  "https://git-scm.com/book/en/v2"
 ],
 "docker": [
  "Docker getting started",
  "https://docs.docker.com/get-started/"
 ],
 "kubernetes": [
  "Kubernetes basics tutorial",
  "https://kubernetes.io/docs/tutorials/kubernetes-basics/"
 ],
 "pytorch": [
  "PyTorch official tutorials",
  "https://pytorch.org/tutorials/"
 ],
 "tensorflow": [
  "TensorFlow tutorials",
  "https://www.tensorflow.org/tutorials"
 ],
 "scikit-learn": [
  "scikit-learn user guide",
  "https://scikit-learn.org/stable/user_guide.html"
 ],
 "machine learning": [
  "Google Machine Learning Crash Course",
  "https://developers.google.com/machine-learning/crash-course"
 ],
 "hugging face": [
  "Hugging Face LLM course",
  "https://huggingface.co/learn"
 ],
 "fastapi": [
  "FastAPI tutorial",
  "https://fastapi.tiangolo.com/tutorial/"
 ],
 "flask": [
  "Flask quickstart",
  "https://flask.palletsprojects.com/en/stable/quickstart/"
 ],
 "streamlit": [
  "Streamlit get started",
  "https://docs.streamlit.io/get-started"
 ],
 "linux": [
  "Linux Journey",
  "https://linuxjourney.com/"
 ],
 "javascript": [
  "MDN JavaScript guide",
  "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"
 ],
 "react": [
  "React official learn",
  "https://react.dev/learn"
 ],
 "langchain": [
  "LangChain documentation",
  "https://python.langchain.com/docs/introduction/"
 ],
 "aws": [
  "AWS Skill Builder free digital training",
  "https://explore.skillbuilder.aws/learn"
 ],
 "statistics": [
  "Khan Academy statistics and probability",
  "https://www.khanacademy.org/math/statistics-probability"
 ],
 "power bi": [
  "Power BI learning resources",
  "https://learn.microsoft.com/en-us/training/powerplatform/power-bi/"
 ],
 "power query": [
  "Power Query learning resources",
  "https://learn.microsoft.com/en-us/power-query/"
 ],
 "dax": [
  "DAX learning resources",
  "https://learn.microsoft.com/en-us/dax/"
 ],
 "excel": [
  "Excel learning resources",
  "https://support.microsoft.com/en-us/excel"
 ],
 "looker": [
  "Looker learning resources",
  "https://cloud.google.com/looker/docs"
 ],
 "bigquery": [
  "BigQuery learning resources",
  "https://cloud.google.com/bigquery/docs/quickstarts"
 ],
 "oracle hcm": [
  "Oracle HCM learning resources",
  "https://docs.oracle.com/en/cloud/saas/human-resources/"
 ]
}
const aliases:Record<string,string>={"py": "python", "scikit learn": "scikit-learn", "sklearn": "scikit-learn", "ml": "machine learning", "huggingface": "hugging face", "postgresql": "sql", "mysql": "sql", "node.js": "javascript", "amazon web services": "aws", "k8s": "kubernetes", "github": "git"}
export function resource(skill:string){
 const k=skill.toLowerCase().trim(), alias=Object.hasOwn(aliases,k)?aliases[k]:k
 const id=Object.keys(resources).find(a=>a===alias)||Object.keys(resources).find(a=>alias.startsWith(a+' '))
 return id?{name:resources[id][0],url:resources[id][1]}:{name:'Find a beginner tutorial',url:'https://www.google.com/search?q='+encodeURIComponent(skill+' tutorial for beginners')}
}
export type Plan={weeks:number,steps:string[]}
const tasks:Record<string,[number,string,string,string]>={
 'SQL':[2,'Filter orders by date, then group counts and revenue by customer.','Join payments to orders and find duplicate matches using GROUP BY and HAVING.','Reconcile an order ledger to payment totals and document any differences.'],
 'Python':[3,'Read an example CSV, parse dates and convert amounts to numbers.','Write functions for missing values and duplicate IDs. Test them on five tricky rows.','Build a script that produces a monthly summary and a separate file of rejected records.'],
 'Excel':[2,'Clean a sales sheet, fix data types and use COUNTIF to identify duplicates.','Match two sheets with XLOOKUP and reconcile totals using a PivotTable.','Build a refreshable weekly variance report with one chart and a note for managers.'],
 'Power BI':[3,'Import orders and products with Power Query. Set types and remove invalid rows.','Connect a product dimension to orders. Write DAX measures for sales and margin and verify a filtered total.','Create an interactive margin dashboard. Reconcile it to the raw orders for one region.'],
 'BigQuery':[2,'Explore a small table and pick only the fields needed to answer a question.','Compare partition filters with dry runs. Deduplicate daily events using a window function.','Produce a table of daily anomalies and record the bytes scanned before and after tuning.'],
 'Oracle HCM':[3,'Map people, work relationships and assignments on a mock HR dataset.','Check effective dates, missing managers and invalid records before a sample migration.','Build a migration reconciliation report from two fictional HR extracts and document rejected rows.'],
 'Machine learning':[4,'Choose a prediction target and separate historical training data from a later test period.','Compare a simple baseline with one model and inspect false positives for leakage.','Share a reproducible notebook with held-out metrics and three examples of errors.'],
 'Data analysis':[2,'Turn one business question into a measure with a clear denominator.','Check missing values, compare groups and verify one result manually.','Write a one-page analysis of a change in weekly demand with a chart and one recommendation.']
}
export function planFor(skill:string,title:string):Plan{
 const task=Object.hasOwn(tasks,skill)?tasks[skill]:null
 if(task)return {weeks:task[0],steps:[task[1],task[2],'Mini project · '+task[3]]}
 const kind=/dashboard|tableau|looker|power query|pivot|reporting|dax|visualisation|metabase|kpi/i.test(skill)?'report':
 /quality|warehouse|warehousing|cleaning|data|etl|sql|airflow|validation|pandas|numpy|spark|snowflake|bigquery|reconciliation/i.test(skill)?'data':'general'
 const steps=kind==='report'?['Define a measure and the decision it should support.','Use '+skill+' to break the measure down by week and region. Check a subtotal by hand.','Present a one-page report explaining a sudden drop in the measure.']:
 kind==='data'?['Choose a sample dataset and define what one row represents.','Practise '+skill+' with a duplicate key, missing value and late update.','Build a repeatable check with before-and-after totals and a log of rejected records.']:
 ['Learn the purpose of '+skill+' and outline a task for a '+title+' role that uses it.','Reproduce a worked example, then change one input and explain what happens.','Create a small '+skill+' work sample for this role. Include your steps, one quality check and the result.']
 steps[2]='Mini project · '+steps[2]
 return {weeks:2,steps}
}
