import {getChatGPTUser} from '../../chatgpt-auth'
import {getDb} from '@/db'
import {deliveries} from '@/db/schema'
import {and,eq} from 'drizzle-orm'
import {applyEmail} from '@/lib/jobs'
import {z} from 'zod'
export const dynamic='force-dynamic'
const input=z.object({
 name:z.string().trim().min(2).max(90).regex(/^[^<>\r\n]+$/),from:z.string().email(),to:z.string().email(),key:z.string().trim().min(16).max(512).regex(/^\S+$/),
 title:z.string().min(1).max(180).regex(/^[^\r\n]+$/),company:z.string().min(1).max(150),description:z.string().max(20000),
 letter:z.string().min(15).max(4800),resume:z.string().max(4200000).regex(/^JVBERi0[A-Za-z0-9+/]+=*$/),approved:z.literal(true)
})
const reply=(message:string,status:number,receipt?:string)=>Response.json({message,receipt},{status,headers:{'Cache-Control':'private,no-store'}})
export async function POST(req:Request){
 const user=await getChatGPTUser()
 if(!user||!req.headers.get('content-type')?.includes('application/json')||req.headers.get('origin')!==new URL(req.url).origin)return reply('Sign in and try again.',403)
 if(+(req.headers.get('content-length')||0)>4500000)return reply('Use a PDF up to 3 MB.',413)
 const p=input.safeParse(await req.json().catch(()=>null))
 if(!p.success)return reply('Check your details, key and PDF.',400)
 const d=p.data
 if(applyEmail(d as any)!==d.to)return reply('The posting needs one explicit application email.',400)
 const owner=user.userId,fingerprint=d.to+'|'+d.title.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
 const db=getDb(),where=and(eq(deliveries.owner,owner),eq(deliveries.fingerprint,fingerprint))
 const reserved=await db.insert(deliveries).values({owner,fingerprint,receipt:'pending'}).onConflictDoNothing().returning()
 if(!reserved.length){
   const [old]=await db.select().from(deliveries).where(where)
   return reply(old&&old.receipt!=='pending'?'Already sent. Check Brevo for delivery.':'Earlier send unconfirmed. Check Brevo before taking further action.',409,old?.receipt)
 }
 try{
  const r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(18000),headers:{'Content-Type':'application/json','api-key':d.key},body:JSON.stringify({
    sender:{name:d.name,email:d.from},replyTo:{email:d.from},to:[{email:d.to}],subject:'Application for '+d.title+' — '+d.name,textContent:d.letter,
    attachment:[{name:'Resume.pdf',content:d.resume}]
  })})
  if([400,401,402,403,404,422,429].includes(r.status)){
   await db.delete(deliveries).where(where)
   return reply('Brevo rejected this send ('+r.status+'). Check your sender, API key and account limits.',422)
  }
  const result=await r.json() as {messageId?:string}
  if(r.status!==201||!result.messageId)throw Error()
  await db.update(deliveries).set({receipt:result.messageId}).where(where)
  return reply('Accepted by Brevo.',201,result.messageId)
 }catch{return reply('Delivery unconfirmed. Check your Brevo logs. Automatic retry is blocked.',502)}
}
