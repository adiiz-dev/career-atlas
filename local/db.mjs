import { DatabaseSync } from 'node:sqlite'
import { AsyncLocalStorage } from 'node:async_hooks'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { drizzle } from 'drizzle-orm/sqlite-proxy'
export const owner=new AsyncLocalStorage()
export async function getChatGPTUser(){return owner.getStore()||null}
const dir=process.env.CAREER_ATLAS_DATA_DIR||join(homedir(),'.career-atlas')
if(process.env.CAREER_ATLAS_TEST!=='1')mkdirSync(dir,{recursive:true,mode:0o700})
export const sqlite=new DatabaseSync(process.env.CAREER_ATLAS_TEST==='1'?':memory:':join(dir,'workspace.sqlite'))
sqlite.exec("PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS records (owner TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(owner,key)); CREATE TABLE IF NOT EXISTS deliveries(owner TEXT NOT NULL,fingerprint TEXT NOT NULL,receipt TEXT NOT NULL,PRIMARY KEY(owner,fingerprint));")
const db=drizzle(async(sql,params,method)=>{
 const q=sqlite.prepare(sql)
 if(method==='run'){q.run(...params);return {rows:[]}}
 q.setReturnArrays(true)
 return {rows:method==='get'?q.get(...params):q.all(...params)}
})
export const getDb=()=>db
