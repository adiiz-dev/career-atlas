import {extract} from './match'

// Keep ATS evidence separate from the broad discovery/ranking vocabulary.
const names:Record<string,string>={
 'Python':'python(?:3)?|py','SQL':'sql|structured query language','PostgreSQL':'postgres(?:ql)?',
 'scikit-learn':'scikit[ -]?learn|sklearn','Hugging Face':'hugging[ -]?face','Flask':'flask',
 'Streamlit':'streamlit','Kubernetes':'k8s|kubernetes','GitHub':'github','GitLab':'gitlab',
 'C#':'c#|c sharp','.NET':'\\.net(?: core)?|dotnet','Node.js':'node[. ]?js',
 'Power BI':'power[ -]?bi','Power Pivot':'power[ -]?pivot','Power Automate':'power automate',
 'PivotTables':'pivot[ -]?tables?','VBA':'vba|visual basic for applications','XLOOKUP':'xlookup',
 'VLOOKUP':'vlookup','Power Apps':'power apps','Looker Studio':'looker studio|google data studio',
 'Oracle HCM':'oracle (?:fusion (?:cloud )?|cloud )?hcm|oracle human capital management',
 'HDL':'hdl|hcm data loader','OTBI':'otbi|oracle transactional business intelligence',
 'Fast Formulas':'fast formulas?','Oracle Recruiting Cloud':'oracle recruiting cloud',
 'Core HR':'core hr','UAT':'user acceptance testing|uat','Airflow':'(?:apache )?airflow',
 'Redshift':'(?:amazon |aws )?redshift','AWS Glue':'aws glue','S3':'(?:aws |amazon )?s3',
 'Azure Data Factory':'azure data factory|adf','Hadoop':'hadoop','Unix':'unix','Shell scripting':'shell scripts?|shell scripting|bash',
 'Data visualisation':'data visuali[sz]ations?|visuali[sz]e data','Data analysis':'data analy(?:sis|tics)',
 'Machine learning':'machine[ -]learning|ml','Generative AI':'generative ai|gen[ -]?ai|llms?|large language models?',
 'Communication':'communication(?: skills)?|communicat(?:e|ing) effectively|written and verbal communication',
 'Teamwork':'team[ -]?work|team player','Collaboration':'collaborat(?:ion|ive|ing|ed|e)',
 'Problem solving':'problem[ -]solving','Attention to detail':'attention to detail|detail[ -]oriented',
 'Time management':'time management','Critical thinking':'critical thinking','Leadership':'leadership',
 'Adaptability':'adaptability|adaptable','Active listening':'active listening','Analytical thinking':'analytical thinking',
 'Stakeholder management':'stakeholder management|manage stakeholders|stakeholder engagement',
 'Presentation':'presentation skills|presentations?','Conflict resolution':'conflict resolution'
}
const patterns=Object.entries(names).map(([name,r])=>[name,new RegExp('(?:^|[^a-z0-9+#])(?:'+r+')(?=$|[^a-z0-9+#])','i')] as const)
export const soft=new Set(['Communication','Teamwork','Collaboration','Problem solving','Attention to detail','Time management','Critical thinking','Leadership','Adaptability','Active listening','Analytical thinking','Stakeholder management','Presentation','Negotiation','Conflict resolution'])
export const tools=new Set('SQL|Python|Excel|Power BI|Tableau|Looker|Looker Studio|BigQuery|Power Query|PL/SQL|Snowflake|Oracle HCM|OIC|Google Sheets|Google Cloud|AWS|Regex|JavaScript|Node.js|React|Spark|Airflow|Oracle|PowerPoint|Google Classroom|HubSpot|Vue|GA4|Illustrator|Photoshop|AutoCAD|SolidWorks|Revit|Tally|HCM Extracts|BI Publisher|OTBI|HDL|Fast Formulas|SOAP|DAX|Microsoft Fabric|Pandas|NumPy|Metabase|QlikView|MySQL|SQL Server|PostgreSQL|MongoDB|Hive|SAS|SPSS|dbt|Kafka|PySpark|Databricks|Talend|Azure|Grafana|Kibana|Docker|Kubernetes|Linux|Git|Java|Scala|GoLang|TypeScript|Angular|CSS|HTML|FastAPI|Django|Spring Boot|Terraform|Salesforce|CRM|SAP|Workday|Jira|Figma|Google Analytics|TensorFlow|PyTorch|LangChain|Selenium|ServiceNow|R|C++|C#|.NET|scikit-learn|Hugging Face|Flask|Streamlit|GitHub|GitLab|Power Pivot|Power Automate|PivotTables|VBA|XLOOKUP|VLOOKUP|Power Apps|Oracle Recruiting Cloud|Core HR|Redshift|AWS Glue|S3|Azure Data Factory|Hadoop|Unix|Shell scripting'.split('|'))
export function atsSkills(raw:string){
 const s=raw.normalize('NFKC').replace(/[‐‑‒–]/g,'-').replace(/https?:\/\/\S+|(?:www\.)?(?:github|linkedin)\.com\/\S+|\S+@\S+\.\S+/gi,' ').replace(/\s+/g,' ').trim()
 if(!s)return []
 const found=new Set(extract(s))
 // A library, employer name or qualified product is not a separate job requirement.
 if(!/\b(?:python3?|py)\b/i.test(s))found.delete('Python')
 for(const [key,pat] of patterns)if(pat.test(s))found.add(key)
 if(!/\b(?:sql|structured query language)\b/i.test(s.replace(/\b(?:pl\/sql|sql server)\b/gi,'')))found.delete('SQL')
 if(!/\boracle\b/i.test(s.replace(/\boracle (?:fusion (?:cloud )?hcm|cloud hcm|hcm|human capital management|integration cloud|transactional business intelligence|recruiting cloud)/gi,'')))found.delete('Oracle')
 if(!/\blooker\b/i.test(s.replace(/\blooker studio\b/gi,'')))found.delete('Looker')
 if(!/\btesting\b/i.test(s.replace(/\b(?:a\/b|hypothesis|manual|user acceptance) testing\b/gi,'')))found.delete('Testing')
 if(!/\bapis?\b/i.test(s.replace(/\brest(?:ful)? apis?\b/gi,'')))found.delete('APIs')
 if(/(?:^|[,;:|/]\s*|\busing |\band |\bor )R(?=$|[,;:|/ .])/.test(s)&&!/\bR\s*&\s*D\b/.test(s))found.add('R')
 if(/(?:^|[^a-z0-9+#])c\+\+(?=$|[^a-z0-9+#])/i.test(s))found.add('C++')
 return [...found]
}
export function resumeSkills(raw:string){
 const s=raw.replace(/\b(?:no (?:prior )?(?:experience|knowledge|proficiency)(?: in| with| of)?|currently learning|plan(?:ning)? to learn|wish to learn|not familiar with|unfamiliar with|never used|no exposure to|no)\s+[^.;\n]+/gi,' ')
 const keys=atsSkills(s)
 // A specific SQL dialect can support generic SQL. The inverse is not true.
 if(keys.some(x=>['PostgreSQL','MySQL','SQL Server','PL/SQL'].includes(x))&&!keys.includes('SQL'))keys.push('SQL')
 return keys
}
