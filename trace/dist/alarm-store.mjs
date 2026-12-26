import {nextReviewTime} from './calendar.mjs'
let db
async function open(){
 if(db)return db
 return new Promise((ok,no)=>{
  const req=indexedDB.open('trace-notifications-1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('device')
  req.onsuccess=()=>{db=req.result;db.onversionchange=()=>{db?.close();db=null};ok(db)}
  req.onblocked=req.onerror=()=>no(Error('storage'))
 })
}
async function run(mode,fn){
 const conn=await open()
 return new Promise((ok,no)=>{
  const tx=conn.transaction('device',mode)
  const r=fn(tx.objectStore('device'))
  tx.oncomplete=()=>ok(r.result)
  tx.onabort=tx.onerror=()=>no(Error('storage'))
 })
}
export const loadDevice=()=>run('readonly',s=>s.get('current'))
export const writeDevice=item=>run('readwrite',s=>item?s.put(item,'current'):s.delete('current'))
export const locked=fn=>globalThis.navigator?.locks?.request?navigator.locks.request('trace-reminder-settings-v1',fn):fn()
export function dueJobs(item,now){
 if(!item||item.expires<=now)return []
 return item.jobs.filter(j=>{
  const trigger=nextReviewTime(j.review,Math.max(j.enabledAt,j.last||0,now-3600001))
  return trigger!=null&&trigger<=now+2000
 })
}
export async function receive(now=Date.now()){
 return locked(async()=>{
  const item=await loadDevice(),jobs=dueJobs(item,now)
  if(jobs.length){
   for(const job of jobs)job.last=now+2000
   await writeDevice(item)
  }
  return {jobs,lang:item?.lang||'fr'}
 })
}
