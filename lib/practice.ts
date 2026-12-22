import type {Job} from './jobs'
// Independent practice records for exploring the UI. Never mixed into the feed or used to train.
const scenarios:[string,string,string,string,string][]=[
 ['Data Analyst','Pune','1–3','SQL, Excel, Tableau, Python','Reconcile subscription revenue against refunds and explain weekly retention to the product team.'],
 ['BI Analyst','Bengaluru','2–4','SQL, Power BI, DAX, Excel','Audit inconsistent customer counts and rebuild a regional dashboard.'],
 ['Product Analyst','Mumbai','1–2','SQL, Python, A/B testing, BigQuery','Evaluate a change to onboarding with an experiment and measure repeat usage.'],
 ['Data Engineer','Hyderabad','2–4','Python, SQL, Spark, Airflow, AWS','Load late events into daily partitions without double counting.'],
 ['Analytics Engineer','Gurugram','1–3','SQL, dbt, Snowflake, Git','Build incremental models and reconcile totals with the finance ledger.'],
 ['Data Scientist','Bengaluru','1–3','Python, SQL, Statistics, scikit-learn','Predict churn using time-based validation and compare against a simple baseline.'],
 ['Machine Learning Engineer','Chennai','3–5','Python, PyTorch, Docker, MLflow, FastAPI','Track inference latency and model drift after a recommendation release.'],
 ['AI Engineer','Noida','2–4','Python, RAG, Hugging Face, LLM evaluation','Build a support assistant and test grounded answers on a held-out question set.'],
 ['Backend Engineer','Kochi','0–2','Java, Spring Boot, SQL, Redis','Design an idempotent order endpoint and document expected error cases.'],
 ['Python Developer','Pune','1–3','Python, Django, PostgreSQL, REST APIs','Add a search endpoint, index its main table and compare query plans.'],
 ['Frontend Engineer','Ahmedabad','0–2','JavaScript, React, CSS, TypeScript','Improve keyboard navigation and load times for a customer portal.'],
 ['Android Engineer','Jaipur','2–3','Kotlin, Android, Git, REST APIs','Support offline drafts with conflict resolution when a device reconnects.'],
 ['Cloud Engineer','Delhi','1–3','AWS, Linux, Terraform, Python','Create repeatable infrastructure and measure the cost of a test environment.'],
 ['Site Reliability Engineer','Mumbai','3–5','Linux, Kubernetes, Prometheus, Grafana','Investigate intermittent service failures and improve alert quality.'],
 ['QA Engineer','Chennai','0–1','Manual testing, SQL, Jira, Postman','Reproduce a failed refund and document the steps for developers.'],
 ['SDET','Indore','2–4','Java, Selenium, TestNG, CI/CD','Remove timing errors from a flaky automated checkout test.'],
 ['SOC Analyst','Bengaluru','1–3','SIEM, Splunk, Incident response, Linux','Triage suspicious sign-in alerts, record findings and escalate confirmed incidents.'],
 ['Security Engineer','Pune','3–5','IAM, AWS, Python, Vulnerability management','Review access exceptions and build reports for quarterly access reviews.'],
 ['IT Support Engineer','Kolkata','0–2','Windows Server, Active Directory, DNS, ServiceNow','Diagnose employee sign-in failures and improve the help desk knowledge base.'],
 ['Application Support Analyst','Nagpur','1–3','Linux, SQL, ITIL, Grafana','Investigate failed scheduled exports and agree on recovery checks.'],
 ['Oracle Fusion Cloud HCM Analyst','Hyderabad','1–3','Oracle HCM, SQL, HDL, OTBI','Validate employee migration and explain differences in headcount reports.'],
 ['Salesforce Developer','Gurugram','2–4','Salesforce, Apex, SOQL, JavaScript','Build a case routing rule with automated verification for reassignment.']
]
export const practiceIT:Job[]=scenarios.map(([title,location,years,skills,task],i)=>({
 id:'practice-it-'+i,board:'practice',title,company:'Practice team '+(i+1),source:'Fictional',mode:['Hybrid','Remote','On-site'][i%3],location,
 description:task+' Experience required '+years+' years. Skills include '+skills+'.',example:true,url:''
}))

// Fictional exercises. Preserve an editor's case when one accompanies the opening.
const scenariosByFamily:Record<string,[string,string]>={
 analytics:['A dashboard reports 12,600 active customers while billing reports 11,900. What would you show the business by noon?',
 'Define “active” and the date window in both systems. Match customer IDs, split the 700 net difference into opposing unmatched groups, and verify duplicates. Present a reconciliation and flag any unresolved records.'],
 pipelines:['A pipeline stopped after writing 60% of a daily partition. Late events are still arriving. How would you restore it?',
 'Confirm the last complete watermark. Rebuild into staging with a stable event key, deduplicate and reconcile against the source. Publish atomically. Rerun the same range twice to prove the totals stay stable.'],
 ai:['An offline classifier has 96% accuracy on data with 4% positive examples. What evidence would justify rolling it out?',
 'An always-negative baseline also scores 96%. Define the cost of missed positives and false alarms. Split by time and entity, check leakage, compare precision and recall at a chosen threshold, and monitor drift during a limited release.'],
 software:['A checkout times out and the customer retries. Two orders appear. How would you prevent a second charge?',
 'Trace both requests using a correlation ID. Use an idempotency key with a unique constraint, persist the outcome and reconcile uncertain payment states. Test simultaneous retries and a delayed response.'],
 interfaces:['A customer edits a draft offline on two devices. Both reconnect and one edit disappears. How should the interface behave?',
 'Model pending, synced and conflicting versions. Keep a durable local draft, use server revisions and offer an accessible comparison before overwriting. Test offline recovery with two devices and interrupted sync.'],
 cloud:['After a deployment, median request time is unchanged but p99 triples. What would you do in the first 15 minutes?',
 'Confirm which users are affected and check the error budget. Compare traces by version, region and dependency. Pause the rollout, roll back if warranted and verify recovery against the prior p99 and error rate.'],
 testing:['One checkout test fails in 3 of 100 CI runs and always passes locally. How would you isolate it?',
 'Keep traces for failed and successful runs. Compare test data, execution order and service timing. Reproduce in isolation and under concurrency, replace fixed waits with state checks and measure the failure rate after the fix.'],
 security:['A monitoring rule reports suspicious sign-ins for 30 staff after a VPN update. How would you triage the alerts?',
 'Check the timeline and affected accounts against the change record. Correlate device and authentication logs through approved tools. Escalate credible incidents, preserve evidence and check false positives before adjusting the rule.'],
 support:['Twenty people lose access just after a scheduled change. What would you tell them and how would you check recovery?',
 'Record impact and priority. Compare one working and one failing user, check status and change history, and escalate with a timeline. Give users a next-update time. Confirm recovery with an affected user before closure.'],
 enterprise:['A migration accepted every record but 40 employees now appear under the wrong manager. How would you reconcile the data?',
 'Compare source and target identifiers, parent keys, effective dates and hierarchy versions. Isolate mismatches with fictional test records, validate a correction in staging, then repeat the reconciliation and access checks.']
}
export function interviewCase(job:Job,family:string){
 if(job.question&&job.guidance)return {prompt:job.question,guide:job.guidance}
 const [prompt,guide]=scenariosByFamily[family]||['Which responsibility in this job would you tackle first? How would you demonstrate progress within two weeks?',
 'Choose one task from the posting. Clarify the intended outcome, describe a small work sample, then show how you would verify its quality and communicate the result.']
 return {prompt,guide}
}
