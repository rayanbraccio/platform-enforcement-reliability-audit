import test from 'node:test'
import assert from 'node:assert/strict'
import {extraction,transcription,differences,comparisonHint,visualEditor,imageInstruction} from '../dist/image-review.mjs'
import {snapshot,restoreText,archiveText,toText} from '../dist/archive.mjs'
import {prepareReview} from '../dist/guidance.mjs'
import {chatReport} from '../dist/reports.mjs'
import {checkedReply} from '../dist/decision-guard.mjs'
import {input} from '../api/assistant.mjs'
import {createAssistant} from '../dist/assistant.mjs'

const fr=(a,b)=>a,en=(a,b)=>b
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(key,text)=>`<button data-act="${key}">${text}</button>`
const image='data:image/jpeg;base64,'+Buffer.from([255,216,255,192,0,9,8,0,12,0,10,1,1,0,0,255,217]).toString('base64')

test('The first request has no chat, OCR, filename or other attachment',()=>{
 for(const lang of ['fr','en']){
  const data=extraction(lang)
  assert.deepEqual(Object.keys(data).sort(),['deep','lang','question'])
  assert.match(input({...data,image}).model,/gemma-4/)
  assert.match(imageInstruction(lang,true),lang==='fr'?/sans l’image/:/not the image/)
 }
 assert.throws(()=>extraction('uk'))
})

test('Ambiguous, missing, repeated and out-of-order figures prompt a manual check',()=>{
 assert.deepEqual(differences('7 7 11 15%','7 8 11 15 %'),{local:['7'],visual:['8'],order:true,empty:false})
 assert.deepEqual(differences('−3.5% 2','2 -3.5%'),{local:[],visual:[],order:true,empty:false})
 assert.match(comparisonHint('12 14','14 12',fr,escape),/ordre différent/)
 assert.match(comparisonHint('−2 %','-2%',fr,escape),/Même suite/)
 assert.match(comparisonHint('','78',en,escape),/no numbers/)
 assert.deepEqual(differences('95%','95').local,['95%'])
 assert.deepEqual(differences('50','-50').visual,['-50'])
 assert.deepEqual(differences('2.25','2.26').local,['2.25'])
})
test('Incomplete or visually deceptive transcriptions cannot move to the next step',()=>{
 for(const x of [undefined,{}, {truncated:true,answer:'12'}, {answer:'\u202e12'}, {answer:'  '}, {answer:'a'.repeat(8001)}])
   assert.equal(transcription(x),'')
 assert.equal(transcription({answer:'  \r\nA\r\nB '}),'A\nB')
})
test('The review form escapes vendor content, local readings and filenames',()=>{
 const bad='</textarea><img src=x onerror=alert(1)>'
 const html=visualEditor({pic:{url:'blob:example',name:bad,text:bad},original:bad,text:bad},en,button,escape)
 assert.doesNotMatch(html,/<img src=x/)
 assert.match(html,/&lt;img/)
 assert.match(html,/Confirm and preview/)
 assert.match(html,/Analyse on device/)
})
test('Archived and exported visual analyses identify both roles without storing raw transcriptions',()=>{
 const item={q:'Check the figures',at:Date.now(),online:true,picture:true,dual:true,deep:true,visualReview:true,src:'PRIVATE SCREENSHOT',answer:'Check the scope.'}
 const raw=archiveText([{id:crypto.randomUUID(),title:'QA',updated:item.at,turns:[item]}])
 const got=restoreText(raw)[0].turns[0]
 assert.equal(got.visualReview,true)
 assert.equal(snapshot({...item,picture:false}).visualReview,undefined)
 assert.doesNotMatch(raw,/PRIVATE/)
 assert.match(toText([got],'en'),/Gemma 4.*transcript.*GPT-OSS/)
 assert.match(chatReport([got],'fr').sections[0].heading,/transcription relue/)
})
test('A group comparison or an incomplete cohort gets a local numerical guard in both analysis modes',()=>{
 for(const q of ['La qualité progresse-t-elle ?\nA : 38/40 puis 135/150\nB : 42/60 puis 30/50',
   '18 comptes au total. 12 actifs, 4 bloqués et 2 absents du fichier. Notre objectif est de 75 % de comptes actifs. Peut-on conclure ?']){
  for(const review of [true,false]){
   const {guarded,data}=prepareReview({q,src:'',lang:'fr',review})
   assert.ok(guarded)
   assert.ok(data.proof)
   const check=answer=>checkedReply(answer,{guarded,review,lang:'fr'})
   assert.doesNotMatch(check('Je confirme 98 %.'),/98/)
   assert.match(check('1. Contrôlez les statuts.'),/Contrôlez/)
   assert.doesNotMatch(check('Passage à ９９ dossiers.'),/９９/)
  }
 }
})

// Run the public controller with synthetic file and inference adapters. No remote calls.
function harness(t,{reject=false}={}){
 const nodes=new Map(),events={},calls=[]
 const element=()=>({dataset:{},focus(){},scrollIntoView(){},replaceChildren(){this.innerHTML=''},remove(){},style:{},hidden:true})
 const lookup=s=>{
  if(['#paste','#drop .fallback18','#modes16'].includes(s))return null
  if(!nodes.has(s))nodes.set(s,element())
  return nodes.get(s)
 }
 const globals={document:{querySelector:lookup,querySelectorAll:()=>[],addEventListener:(k,fn)=>events[k]=fn,createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}}),toDataURL:()=>image})},
   localStorage:{getItem:()=> 'no'},Image:class {naturalWidth=20; naturalHeight=20; async decode(){}},
   fetch:async(_,init)=>{
    const payload=JSON.parse(init.body)
    calls.push(payload)
    if(reject)return Response.json({error:'day'},{status:429})
    return Response.json({answer:payload.deep?'Vérifiez les ressources.':'Données à corriger 915'})
   }}
 for(const [k,v] of Object.entries(globals)){
  const desc=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{value:v,configurable:true})
  t.after(()=>desc?Object.defineProperty(globalThis,k,desc):delete globalThis[k])
 }
 let html=''
 const app=createAssistant({studio:{request:()=>false},t:fr,lang:()=>'fr',esc:escape,bt:button,ic:()=>'',sq:()=>'',brow:x=>x,modal:()=>{},note:()=>{},refresh:()=>{html=app.home()},visible:()=>true,hasTables:()=>false})
 t.after(()=>app.reset())
 const update=obj=>events.input({target:{matches:()=>false,dataset:{},...obj}})
 const dispatch=(name,x)=>app.dispatch(name,x)
 const settle=async()=>{for(let i=0;i<30&&app.pending();i++)await new Promise(r=>setImmediate(r));assert.equal(app.pending(),false)}
 async function attach(){
  const file=new File(['invalid OCR header'],'secret-user.jpg',{type:'image/jpeg'})
  app.attach([file])
  for(let i=0;i<100&&!lookup('#attached').innerHTML;i++)await new Promise(r=>setTimeout(r,5))
  await settle()
  update({dataset:{content:'0'},value:'PRIVATE OCR 1234'})
  update({dataset:{visual:'0'},checked:true})
  update({id:'prompt',value:'Peut-on tout finir en 5 jours ?'})
  dispatch('mode16','dual')
  dispatch('analyse11')
 }
 return {attach,settle,dispatch,update,calls,get html(){return html},review:()=>lookup('#review13')}
}
for(const local of [false,true])test('Image controller waits for review, then uses only the corrected text '+(local?'on device':'with explicit consent'),async t=>{
 const h=harness(t)
 await h.attach()
 assert.match(h.review().innerHTML,/Lire la capture avec Gemma/)
 assert.equal(h.calls.length,0)
 h.dispatch('confirm-ai')
 await h.settle()
 assert.equal(h.calls.length,1)
 assert.match(h.html,/Vérifier la capture/)
 assert.equal(h.calls[0].image,image)
 assert.doesNotMatch(JSON.stringify(h.calls[0]),/PRIVATE|secret-user|Peut-on/)
 const corrected='120 tickets en attente. On en traite 30 par jour et on en reçoit 20.'
 h.update({id:'source18',value:corrected})
 if(local){
  h.dispatch('local18');await h.settle()
  assert.equal(h.calls.length,1)
  assert.match(h.html,/Analyse locale/)
 }else{
  h.dispatch('next18')
  assert.match(h.review().innerHTML,/GPT-OSS 120B/)
  assert.doesNotMatch(h.review().innerHTML,/PRIVATE|915|<img /)
  assert.equal(h.calls.length,1)
  h.update({id:'source18',value:corrected.replace('30','31')})
  h.dispatch('confirm-ai')
  assert.equal(h.calls.length,1)
  h.update({id:'source18',value:corrected})
  h.dispatch('next18');h.dispatch('confirm-ai');await h.settle()
  assert.equal(h.calls.length,2)
  assert.equal(h.calls[1].transcript,corrected)
  assert.match(input(h.calls[1]).model,/gpt-oss-120b/)
  assert.doesNotMatch(JSON.stringify(h.calls[1]),/PRIVATE|915|secret-user|image\/jpeg/)
  assert.match(h.html,/Capture relue par vous/)
 }
 assert.match(h.html,/70/)
 assert.doesNotMatch(h.html,/PRIVATE|915/)
})
test('An unavailable service leaves the verified calculation accessible with no additional request',async t=>{
 const h=harness(t,{reject:true})
 h.update({id:'prompt',value:'120 tickets en attente. On en traite 30 par jour et on en reçoit 20. Peut-on finir en 5 jours ?'})
 h.dispatch('analyse11');h.dispatch('confirm-ai');await h.settle()
 assert.match(h.html,/Continuer avec le calcul/)
 h.dispatch('fallback18')
 assert.match(h.html,/Analyse locale/)
 assert.match(h.html,/70/)
 assert.equal(h.calls.length,1)
})
