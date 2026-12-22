import {boards,jobId,safeLink,type Job} from '@/lib/jobs'
export const dynamic='force-dynamic'
const india=/\b(?:india|bengaluru|bangalore|hyderabad|delhi|noida|gurgaon|gurugram|mumbai|bombay|pune|chennai|kolkata|chandigarh|coimbatore|trivandrum|thiruvananthapuram|kochi|kerala|ahmedabad|indore|jaipur|vadodara|surat|lucknow|bhubaneswar|nagpur|haryana|maharashtra|uttar pradesh|telangana|tamil nadu|karnataka|gujarat|mohali|mysore|madurai|patna|vijayawada|vizag|ncr|remote - in)\b/i
function plain(s:string){
 return String(s||'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<(?:br|\/(?:p|div|li|h[1-6]))\b[^>]*>/gi,'\n').replace(/<[^>]{1,1200}>/g,'').replace(/&nbsp;/g,' ').replace(/&(?:quot|#34);/g,'"').replace(/&(?:apos|#39|#x27);/g,"'").replace(/&#(\d{1,5});/g,(_,n)=>String.fromCharCode(+n)).replace(/[ \t]+/g,' ').replace(/ *\n[\s\n]*/g,'\n').trim()
}
// Read-only board summaries. No account, profile or application data is sent.
function regional(board:string,r:any):Job|null{
 const y=board==='youth4work',domain=y?'youth4work.com':'jobsforceindia.com'
 const title=plain(r?.title).trim().slice(0,180),url=safeLink(r?.url||'')
 if(!url||!title||!r.id||!r.url||r.closed===true||r.status==='closed')return null
 const host=new URL(url).hostname
 if(host!==domain&&!host.endsWith('.'+domain))return null
 if(!y&&r.location?.country&&!/^(?:in|ind|india)$/i.test(r.location.country))return null
 const date=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)?Date.parse(s+'T00:00:00+05:30'):0
 const expiry=date(r.valid_through)
 if(expiry&&expiry+86400000<=Date.now())return null
 const posted=date(y?r.posted:r.posted_date)
 if(posted>Date.now())return null
 const company=plain(y?r.company:r.hiring?.type==='agency'?'Confidential employer via JobsForce India':r.hiring?.display||r.hiring?.name).trim().slice(0,120)
 if(!company)return null
 const location=plain(y?r.city:[r.location?.city,r.location?.state].filter(Boolean).join(', ')).slice(0,140)||'India'
 const mode=r.type==='work-from-home'||r.location?.remote||r.work_mode==='remote'?'Remote':r.work_mode==='hybrid'?'Hybrid':r.work_mode==='onsite'?'On-site':''
 const experience=y&&r.experienceYears?String(r.experienceYears)+(/year|yr|fresher/i.test(r.experienceYears)?'':' years'):r.experience?.label
 const description=[r.summary,experience&&'Experience '+experience,r.skills&&(Array.isArray(r.skills)?r.skills.join(', '):r.skills),r.job_type||r.type,r.salary?.label].filter(Boolean).map(plain).join('\n').slice(0,6000)
 if(!description)return null
 return {id:jobId(board,String(r.id)),board,source:boards[board][1],company,title,location,mode,url,description,posted:posted||undefined}
}
function transform(board:string,r:any):Job|null{
 const [org,source]=boards[board], h=source==='Himalayas'
 if(r.isListed===false||r.expiryDate&&+r.expiryDate*1000<Date.now())return null
 let place=h?'India':plain(r.categories?.location??r.location?.name??r.location??'')
 if(!india.test(place))return null
 place=place.replace(/Bangalore/gi,'Bengaluru').replace(/,\s*(?:India|Karnataka|Uttar Pradesh|Haryana|Maharashtra|Telangana)/gi,'').replace(/^[ -]+|[ -]+$/g,'')
 const title=plain(r.text||r.title).slice(0,180),company=h?plain(r.companyName):org
 const link=safeLink(r.hostedUrl||r.absolute_url||r.jobUrl||r.applicationLink||r.guid)
 if(!title||!link||!company)return null
 const description=plain(r.content||r.descriptionPlain||r.description||r.excerpt)+'\n'+(r.lists||[]).map((v:any)=>plain(v.text)+'\n'+plain(v.content)).join('\n')+'\n'+plain(r.additionalPlain)
 const modeLabel=h||r.isRemote?'remote':(r.workplaceType||'')+' '+place+' '+title
 const mode=/hybrid/i.test(modeLabel)?'Hybrid':/\bremote\b|work from home/i.test(modeLabel)?'Remote':/on[ -]?site|in[ -]?office/i.test(modeLabel)?'On-site':''
 let posted=r.publishedAt?Date.parse(r.publishedAt):Number(r.createdAt)||Number(r.pubDate)*1000||Date.parse(r.first_published)
 if(!Number.isFinite(posted)||posted>Date.now()||posted<1e12)posted=0
 const id=jobId(board,String(r.id||link.split('?')[0].split('/').filter(Boolean).pop()))
 return {id,board,source,company,title,location:place.slice(0,140),description:description.trim().slice(0,14500),mode,url:link,posted}
}
export async function GET(req:Request){
 const search=new URL(req.url).searchParams,board=search.get('board')||''
 if(!Object.hasOwn(boards,board))return Response.json({}, {status:404})
 const source=boards[board][1]
 const term=(search.get('q')||'').trim().slice(0,75)
 if(/@|https?:|(?:\d[ -]?){8}/i.test(term))return Response.json({}, {status:400})
 const q=encodeURIComponent(term||'jobs')
 const region=board==='youth4work'||board==='jobsforce'
 const url=board==='youth4work'?'https://mcp.youth4work.com/api/v1/public/tools/search_jobs':
 board==='jobsforce'?'https://jobsforceindia.com/api/public/v1/jobs?per_page=20'+(term?'&q='+encodeURIComponent(term):''):
 source==='Greenhouse'?'https://boards-api.greenhouse.io/v1/boards/'+board+'/jobs?content=true':
 source==='Lever'?'https://api.lever.co/v0/postings/'+board+'?mode=json':
 source==='Ashby'?'https://api.ashbyhq.com/posting-api/job-board/'+board:
 'https://himalayas.app/jobs/api/search?country=IN&q='+q+'&sort=recent'
 try{
 const options:RequestInit=board==='youth4work'?{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({query:term||undefined,page:1})}:{headers:{Accept:'application/json'}}
 const r=await fetch(url,{...options,redirect:'manual',signal:AbortSignal.timeout(12500)})
 if(!r.ok)return Response.json({error:'Source unavailable',upstream:r.status},{status:502})
 if(Number(r.headers.get('content-length'))>22000000)return Response.json({error:'Large feed'},{status:502})
 const data:any=await r.json(),raw=region?data?.results:Array.isArray(data)?data:data.jobs
 if(!Array.isArray(raw))throw Error()
 const jobs=raw.map((row:any)=>region?regional(board,row):transform(board,row)).filter(Boolean)
 return Response.json({jobs,at:Date.now()},{headers:{'Cache-Control':'private,max-age=900'}})
 }catch(e){return Response.json({error:'Source unavailable',category:e instanceof Error?e.name:'unavailable'},{status:502})}
}
