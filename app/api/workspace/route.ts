import {savedSchema} from '@/lib/discovery'
import {getChatGPTUser} from '../../chatgpt-auth'
import {getDb} from '@/db'
import {records} from '@/db/schema'
import {and,eq} from 'drizzle-orm'
export const dynamic='force-dynamic'
const reply=(data:any,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export async function GET(){
 const u=await getChatGPTUser()
 if(!u)return reply({error:'Sign in to sync'},401)
 const rows=await getDb().select().from(records).where(eq(records.owner,u.userId))
 return reply(Object.fromEntries(rows.map(r=>[r.key,JSON.parse(r.value)])))
}
export async function POST(req:Request){
 const u=await getChatGPTUser()
 if(!u||req.headers.get('Origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.includes('application/json'))return reply({},403)
 const {key,value}=await req.json() as {key:string,value:unknown}
 if(typeof key!=='string'||!(/^(?:profile|discovery|job:[a-zA-Z0-9_-]{1,150})$/).test(key)||value===undefined||JSON.stringify(value).length>80000)return reply({},400)
 if(key==='discovery'&&value!==null&&!savedSchema.safeParse(value).success)return reply({},400)
 const db=getDb()
 if(value===null)await db.delete(records).where(and(eq(records.owner,u.userId),eq(records.key,key)))
 else await db.insert(records).values({owner:u.userId,key,value:JSON.stringify(value)}).onConflictDoUpdate({target:[records.owner,records.key],set:{value:JSON.stringify(value)}})
 return reply({ok:true})
}
