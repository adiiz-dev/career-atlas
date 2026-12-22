"""Deterministic data generator, training and export. No network, CVs or private accounts."""
from pathlib import Path
import json, random, csv, re, statistics
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'model'
SEED=43
# All roles, salaries, examples and company names below are fictional.
FAMILIES=[
 ('Data Analyst','SQL, Excel, Tableau, Python, Power BI, BigQuery, Looker, data quality','Investigate a drop in order volume and explain the result to the operations team','weekly dashboards',8),
 ('Software Engineer','Java, React, TypeScript, Git, Docker, AWS, JavaScript, REST APIs','Develop a booking service and test edge cases with an engineering partner','release checks',12),
 ('HR Executive','Recruitment, Onboarding, Excel, Payroll, Employee relations, Workday, HR analytics','Coordinate interviews and simplify the process for new employees','hiring reports',5),
 ('Sales Executive','Sales, Lead generation, Salesforce, CRM, B2B, Negotiation, HubSpot','Identify prospective customers and prepare proposals for regional accounts','pipeline reviews',6),
 ('Finance Associate','Tally, GST, Financial reporting, Accounting, Excel, Budgeting, Auditing','Reconcile ledgers and resolve differences before the month closes','budget summaries',7),
 ('UX Designer','Figma, UX design, User research, Prototyping, Illustrator, Photoshop, UX research','Test a checkout prototype with users and improve navigation','usability studies',9),
 ('Marketing Specialist','SEO, Content writing, Copywriting, Social media, Google Analytics, GA4, Digital marketing','Plan a campaign and compare audience acquisition across channels','campaign reviews',7),
 ('Operations Coordinator','Procurement, Supply chain, Vendor management, Inventory management, Excel, Lean manufacturing','Coordinate dispatches and resolve shortages with suppliers','stock counts',6),
 ('Support Associate','Customer support, ServiceNow, ITIL, Incident management, Communication skills, Jira','Investigate incoming customer requests and document the resolution','ticket reviews',5),
 ('Civil Engineer','AutoCAD, Revit, Project management, Quality assurance, Procurement, Risk assessment','Check site drawings and coordinate quality inspections with contractors','project schedules',8),
 ('Data Engineer','SQL, Airflow, dbt, Python, Spark, Snowflake, Kafka, ETL','Design robust pipelines and alert the team when source data arrives late','warehouse loads',13),
 ('Teacher','Lesson planning, Classroom management, Curriculum design, Assessment, Tutoring, Google Classroom','Plan lessons and adapt practice exercises to support different learning needs','student progress reviews',5)]
CITIES=['Pune','Bengaluru','Noida','Kochi','Jaipur','Chennai','Hyderabad','Mumbai','Ahmedabad','Kolkata','Delhi','Indore']
INTRO=['Work with a small team to improve day-to-day service.', 'Collaborate with colleagues across two regions.', 'Our team needs someone to handle the following responsibilities.', 'This role includes a practical case discussion.', 'Join the regional office and work with project leads.', '']
EXTRA=['Report findings to the team lead each week.', 'Document decisions and keep clear records.', 'Agree on one measurable outcome with the team.', 'Follow up on exceptions and propose improvements.', 'Present one example of your previous work.', 'Review results with colleagues twice a month.','']
def description(r,fam):
    title,skills,task,output,_=fam
    terms=r.sample(skills.split(', '),r.randint(3,5)); years=r.choice([0,1,1,2,2,3,4])
    items=[r.choice(INTRO),task+'.',f'Help prepare {output}.',
           f'Required skills: {", ".join(terms[:2])}.',
           f'Preferred: {", ".join(terms[2:])}.',
           f'{years}–{years+2} years of experience.',r.choice(EXTRA)]
    if r.random()<0.45: items.extend(r.sample(EXTRA,2))
    if r.random()<0.28: items.append(f'Manage {r.randint(2,40)} tasks within a {r.randint(3,20)}-day cycle.')
    if r.random()<0.14: items.append('Details at https://example.invalid/role.')
    if r.random()<0.18: items.append('Join our next open day!')
    if r.random()<0.18: items.append('INDIA TEAM | ROLE SUMMARY AND QUALIFICATIONS')
    r.shuffle(items)
    return ' '.join(item for item in items if item)
def features(text):
    words=re.findall('[a-z0-9]+',text.lower())
    letters=re.findall('[A-Za-z]',text)
    triplets=list(zip(words,words[1:],words[2:]))
    return [sum(c.isupper() for c in letters)/max(len(letters),1),
            (len(triplets)-len(set(triplets)))/max(1,len(triplets)),
            text.count('!')/max(len(words),1),
            len(re.findall('[0-9]',text))/max(1,len(text)),
            len(re.findall('https?://',text.lower()))/max(1,len(words))]
def make_test(r):
    jobs=[]
    for k,family in enumerate(FAMILIES):
        title=family[0]
        for i in range(12):
            a={'id':f'demo-{k}-{i}','title':title,'company':f'Sample {["Aster","Nimbus","Fern","Atlas","Coral","Quartz","Juniper","Birch","Copper","Delta","Orchid","Indigo"][i]} {k+1}',
               'description':description(r,family),'location':CITIES[(i+3*k)%12],'mode':r.choice(['Hybrid','Remote','On-site']),
               'salary_lpa':round(family[-1]*r.uniform(.76,1.24),1),'scenario':'ordinary'}
            if i==10 and k%2==0: a.update(salary_lpa=family[-1]*6,scenario='salary')
            if i==9 and k%3==1: a.update(description=a['description']+' Pay a registration fee of ₹750 before the interview.',scenario='fee')
            if i==8 and k%3==2: a.update(description=a['description']+' We never charge an application fee.')
            if i==7 and k%3==0: a={**jobs[-1],'id':a['id'],'scenario':'duplicate'}
            if i==11:
                s=a['description']
                s=[s.upper(), (s.split('.')[0]+'. ')*8+s, 'Apply now!!! '*10+s, s+' Visit https://example.invalid/apply '*8][k%4]
                a.update(description=s,scenario='style')
            jobs.append(a)
    return jobs
def train():
    OUT.mkdir(exist_ok=True)
    r=random.Random(SEED)
    train_texts=[description(r,r.choice(FAMILIES)) for _ in range(1200)]
    calibrate=[description(r,r.choice(FAMILIES)) for _ in range(400)]
    demo=make_test(random.Random(458))
    # Only ordinary synthetic descriptions go into the training partition.
    X=np.array([features(s) for s in train_texts])
    model=IsolationForest(n_estimators=64,max_samples=128,random_state=SEED,n_jobs=1).fit(X)
    threshold=float(np.quantile(-model.score_samples([features(s) for s in calibrate]),.975))
    names=['uppercase','repeated trigrams','exclamation marks','digits','links']
    trees=[]
    for tree in model.estimators_:
        t=tree.tree_
        trees.append([[int(f),float(b),int(l),int(u),int(n)] for f,b,l,u,n in zip(t.feature,t.threshold,t.children_left,t.children_right,t.n_node_samples)])
    model_json={'names':names,'threshold':threshold,'samples':model.max_samples_,'trees':trees}
    (OUT/'forest.json').write_text(json.dumps(model_json,separators=(',',':')),encoding='utf-8')
    X_test=[features(s['description']) for s in demo]
    scores=-model.score_samples(X_test)
    # The hybrid check requires a high model score AND a visibly unusual feature.
    actual=[v['scenario']=='style' for v in demo]
    predicted=[int(s>=threshold and any(a>b for a,b in zip(x,[.45,.26,.08,.16,.04]))) for s,x in zip(scores,X_test)]
    labels=[int(y) for y in actual]
    report=classification_report(labels,predicted,output_dict=True,zero_division=0)
    report['matrix_tn_fp_fn_tp']=confusion_matrix(labels,predicted).ravel().tolist()
    report['cutoff']=threshold
    report['training_rows']=len(X);report['calibration_rows']=len(calibrate)
    # Reference retrieval comparison. Nobody in these queries is a real applicant.
    corpus=[j['title']+' '+j['description'] for j in demo]
    vectorizer=TfidfVectorizer(sublinear_tf=True,stop_words='english')
    matrix=vectorizer.fit_transform(corpus)
    metrics=[]
    for title,terms,*_ in FAMILIES:
        query=' '.join(terms.split(', ')[:4])
        ids=cosine_similarity(vectorizer.transform([query]),matrix)[0].argsort()[::-1]
        rel=[demo[i]['title']==title for i in ids]
        metrics.append({'role':title,'query':query,'precision_at_5':sum(rel[:5])/5,'rr':1/(1+rel.index(True))})
    report['reference_retrieval']={'queries':metrics,'mean_precision_at_5':statistics.mean(m['precision_at_5'] for m in metrics),'mrr':statistics.mean(m['rr'] for m in metrics)}
    (OUT/'evaluation.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    (OUT/'demo.json').write_text(json.dumps([{k:v for k,v in row.items() if k!='scenario'} for row in demo],ensure_ascii=False),encoding='utf-8')
    with (OUT/'examples.csv').open('w',newline='',encoding='utf-8') as f:
        w=csv.DictWriter(f,fieldnames=list(demo[0].keys())+['style_score'])
        w.writeheader()
        for j,s in zip(demo,scores): w.writerow({**j,'style_score':float(s)})
    print('Synthetic rows:',len(demo),'Style check TN/FP/FN/TP:',report['matrix_tn_fp_fn_tp'],'Reference P@5:',report['reference_retrieval']['mean_precision_at_5'])
if __name__=='__main__': train()
