import test from 'node:test'
import assert from 'node:assert/strict'
import {guideInfo,guideScenes,openGuide} from '../dist/guides.mjs'
const keys=['home','setup','results','projects','simulation','documents','connections','routines']
const fr=a=>a,en=(a,b)=>b

test('each bilingual tutorial has four timed, offline scenes with its own examples and captions',()=>{
 const seen=new Set()
 for(const key of keys)for(const t of [fr,en]){
  const {title,duration}=guideInfo(key,t),steps=guideScenes(key,t)
  assert.ok(title&&duration===24&&steps.length===4)
  for(const {label,caption,art,keys} of steps){
   assert.ok(label&&caption.length>40)
   assert.ok(!seen.has(caption))
   seen.add(caption)
   assert.match(art,/<text /)
   assert.doesNotMatch(art,/<a |href=|<script|<foreignObject|<image|undefined|NaN/)
   let last=0
   for(const [at,x,y] of keys){
    assert.ok(at>last&&at<duration/steps.length&&x>0&&x<640&&y>0&&y<338)
    last=at
   }
  }
 }
 assert.equal(seen.size,64)
 assert.deepEqual(guideInfo('__proto__',fr),guideInfo('home',fr))
})

// Exercise the same time and event handling as the page, without writing to storage.
function harness(t,reduced=false){
 let now=0,frame=null
 const node=()=>Object.assign(new EventTarget(),{
  style:{setProperty(){}},querySelectorAll:()=>[],setAttribute(k,v){this[k]=String(v)},
  removeAttribute(k){delete this[k]},isConnected:true
 })
 const nodes=new Map()
 const get=q=>{if(!nodes.has(q))nodes.set(q,node());return nodes.get(q)}
 const doc=node(),dialog=node(),root=node(),media=node()
 doc.getElementById=()=>dialog
 dialog.open=true
 dialog.querySelector=()=>root
 root.querySelector=get
 root.querySelectorAll=()=>[0,1,2,3].map(i=>get('tab'+i))
 media.matches=reduced
 const globals={window:{matchMedia:()=>media},document:doc,
  requestAnimationFrame:cb=>{frame=cb;return 1},
  cancelAnimationFrame:()=>{frame=null}}
 const prev={}
 for(const [k,value] of Object.entries(globals)){
  prev[k]=globalThis[k]
  globalThis[k]=value
 }
 t.mock.method(performance,'now',()=>now)
 t.after(()=>{
  dialog.open=false
  dialog.dispatchEvent(new Event('close'))
  for(const k of Object.keys(globals))if(prev[k]===undefined)delete globalThis[k];else globalThis[k]=prev[k]
 })
 const launch=()=>openGuide('home',{t:fr,modal:(title,body)=>{
  assert.match(body,/data-act="reels"/)
  assert.equal((body.match(/class="tf-step"/g)||[]).length,4)
 }})
 return {launch,get,dialog,media,doc,active:()=>!!frame,advance:ms=>{now+=ms;const f=frame;frame=null;f?.(now)}}
}
test('tutorial playback supports pause, accurate seek, restart, playback end and cleanup',t=>{
 const {launch,get,dialog,active,advance}=harness(t)
 launch()
 const button=get('.tf-play'),slider=get('.tf-scrub')
 assert.equal(button['aria-label'],'Pause')
 advance(7100)
 assert.equal(get('tab1')['aria-current'],'step')
 button.dispatchEvent(new Event('click'))
 assert.ok(!active())
 slider.value='12.8'
 slider.dispatchEvent(new Event('input'))
 assert.equal(get('tab2')['aria-current'],'step')
 assert.equal(get('output').textContent,'0:12')
 button.dispatchEvent(new Event('click'))
 advance(13200)
 assert.ok(!active())
 assert.equal(button['aria-label'],'Revoir')
 button.dispatchEvent(new Event('click'))
 assert.equal(get('tab0')['aria-current'],'step')
 dialog.open=false
 dialog.dispatchEvent(new Event('close'))
 assert.ok(!active())
 button.dispatchEvent(new Event('click'))
 assert.ok(!active())
})
test('reduced motion waits for explicit playback and backgrounding pauses playback',t=>{
 const {launch,get,active,doc}=harness(t,true)
 launch()
 assert.ok(!active())
 assert.equal(get('.tf-mouse').opacity,'0')
 get('.tf-play').dispatchEvent(new Event('click'))
 assert.ok(active())
 doc.hidden=true
 doc.dispatchEvent(new Event('visibilitychange'))
 assert.ok(!active())
})

