// Only material the user can read in a reply. Do not retain files, OCR sources, previews or drafts.
const idPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
const validTime=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000
const check=(v,limit)=>{if(typeof v!=='string'||v.length>limit)throw Error('invalid');return v}
export function snapshot(turn){
  const {q,answer,proof='',at,online,picture,deep,truncated}=turn
  if(!validTime(at)||!answer?.trim())throw Error('invalid')
  return {q:check(q,6000),answer:check(answer,100000),proof:check(proof,30000),at,
    online:online===true,picture:picture===true,deep:deep===true,...(turn.dual===true&&online===true&&deep===true?{dual:true,...(turn.visualReview===true&&picture===true?{visualReview:true}:{})}:{}),...(turn.review===true&&online===true&&deep===true?{review:true}:{}),truncated:truncated===true}
}
export function archiveText(records){
  return JSON.stringify({format:'trace-conversations-v1',exportedWith:'https://trace.nurturingravioli64.chatgpt.site/',conversations:records.map(r=>({
    id:r.id,title:r.title,updated:r.updated,turns:r.turns.map(snapshot)
  }))},null,2)
}
export function restoreText(raw){
  const {format,conversations}=JSON.parse(raw)
  if(format!=='trace-conversations-v1'||!Array.isArray(conversations)||!conversations.length||conversations.length>5000)throw Error('invalid')
  const seen=new Set()
  return conversations.map(({id,title,updated,turns})=>{
    if(typeof id!=='string'||!idPattern.test(id)||seen.has(id)||!validTime(updated)||!Array.isArray(turns)||!turns.length||turns.length>20000)throw Error('invalid')
    seen.add(id)
    return {id,title:check(title,120),updated,rev:1,turns:turns.map(snapshot)}
  })
}
export function toText(turns,lang){
  return turns.map(x=>[new Date(x.at).toLocaleString(lang)+' · '+(x.online?(x.visualReview?(lang==='fr'?'Gemma 4 · transcription relue puis GPT-OSS 120B':'Gemma 4 · reviewed transcript then GPT-OSS 120B'):x.dual?'Gemma 4 + GPT-OSS 120B':x.deep?'GPT-OSS 120B':'Gemma 4'):(lang==='fr'?'Analyse locale':'On-device analysis')),
    x.q|| (lang==='fr'?'Analyse de pièce jointe':'Attachment analysis'),x.proof,x.answer].filter(Boolean).join('\n\n')).join('\n\n————————\n\n')+'\n\n'+(lang==='fr'?'Exporté avec Trace':'Exported with Trace')+' · https://trace.nurturingravioli64.chatgpt.site/?lang='+lang
}
export function searchable(s){return s.normalize('NFKD').replace(/(?<=\d)\s+(?=\d)/g,'').replace(/\s+/g,' ').replace(/\p{M}/gu,'').toLowerCase()}
export function searchRecords(data,term){
  const needle=searchable(term.trim())
  return data.filter(r=>!needle||searchable(r.title).includes(needle)||r.turns.some(x=>searchable(x.q+'\n'+x.proof+'\n'+x.answer).includes(needle)))
}
let connection
function db(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    const req=indexedDB.open('trace-chats',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('chats',{keyPath:'id'})
    req.onblocked=req.onerror=()=>{connection=null;reject(Error('storage'))}
    req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();connection=null};resolve(d)}
  })
  return connection
}
async function tx(mode,run){
  const d=await db()
  return new Promise((resolve,reject)=>{
    const tr=d.transaction('chats',mode), store=tr.objectStore('chats')
    let value,problem
    tr.oncomplete=()=>resolve(value)
    tr.onabort=()=>reject(problem||tr.error||Error('storage'))
    run(store,x=>value=x,msg=>{problem=Error(msg);tr.abort()})
  })
}
export function listChats(){
  return tx('readonly',(s,done)=>{const q=s.getAll();q.onsuccess=()=>done(q.result.sort((a,b)=>b.updated-a.updated))})
}
// An old tab must not overwrite another edit or bring a deleted conversation back.
export function putChat(chat){
  return tx('readwrite',(s,done,fail)=>{
    const req=s.get(chat.id)
    req.onsuccess=()=>{
      if((req.result?.rev??0)!==chat.rev)return fail('conflict')
      const next={...chat,turns:chat.turns.map(snapshot),rev:chat.rev+1}
      s.put(next);done(next)
    }
  })
}
export function deleteChat(id){
  return tx('readwrite',(s)=>id?s.delete(id):s.clear())
}
export function importChats(list){
  return tx('readwrite',(s,done)=>{
    let added=0
    const keys=s.getAllKeys()
    keys.onsuccess=()=>{
      const used=new Set(keys.result)
      for(const row of list){
        if(used.has(row.id))continue
        s.add(row);used.add(row.id);added++
      }
      done(added)
    }
  })
}
