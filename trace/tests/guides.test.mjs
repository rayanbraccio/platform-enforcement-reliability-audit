import test from 'node:test'
import assert from 'node:assert/strict'
import {guideInfo,openGuide} from '../dist/guides.mjs'
import {lessons} from '../dist/lessons.mjs'

const keys=['home','setup','results','projects','simulation','documents','connections','routines']
const fr=a=>a,en=(a,b)=>b

test('The gallery matches all eight lessons, with bilingual six-second steps',()=>{
 const first=lessons(fr),second=lessons(en)
 assert.deepEqual(Object.keys(first),keys)
 for(const key of keys){
  const n=first[key].steps.length
  assert.ok(n>=4&&n<=6)
  assert.equal(second[key].steps.length,n)
  for(const t of [fr,en]){
   const {title,steps,cta,action}=lessons(t)[key]
   assert.ok(title&&cta&&action)
   assert.deepEqual(guideInfo(key,t),{title,duration:n*6})
   for(const [label,caption] of steps)assert.ok(label&&caption)
  }
 }
 for(const trial of ['__proto__','toString','../','other',null])assert.deepEqual(guideInfo(trial,fr),guideInfo('home',fr))
})

// Exercise media events without a browser, a network connection or stored data.
function harness(t,{reduced=false,key='home',translate=fr}={}){
 const node=()=>Object.assign(new EventTarget(),{
  dataset:{},hidden:false,
  setAttribute(k,v){this[k]=String(v)},removeAttribute(k){delete this[k]},
  fire(type){this.dispatchEvent(new Event(type))}
 })
 const nodes=new Map()
 const get=q=>{if(!nodes.has(q))nodes.set(q,node());return nodes.get(q)}
 const lesson=lessons(translate)[key]||lessons(translate).home
 const doc=node(),main=node(),motion=node()
 motion.matches=reduced
 const tabs=lesson.steps.map(node),ticks=lesson.steps.map(node)
 main.querySelector=get
 main.querySelectorAll=q=>q==='.lessonStep'?tabs:ticks
 const cues=[]
 const video=Object.assign(get('#lessonVideo'),{
  currentTime:0,readyState:0,playing:false,top:120,
  getBoundingClientRect(){return {top:this.top}},
  scrollIntoView(){this.shown=true},focus(){this.focused=true},
  play(){this.playing=true;return Promise.resolve()},
  pause(){this.playing=false},
  load(){this.released=true},
  addTextTrack(){return {addCue:cue=>cues.push(cue)}}
 })
 const previous=new Map()
 const win={matchMedia:()=>motion,VTTCue:class{constructor(start,end,text){Object.assign(this,{start,end,text})}}}
 for(const [k,value] of Object.entries({window:win,document:doc})){
  previous.set(k,globalThis[k]);globalThis[k]=value
 }
 let cleanup
 t.after(()=>{
  cleanup?.()
  for(const [k,v] of previous)if(v===undefined)delete globalThis[k];else globalThis[k]=v
 })
 const launch=(autoplay=false)=>{cleanup=openGuide(key,{t:translate,main},autoplay);return cleanup}
 const ready=()=>{video.readyState=1;video.fire('loadedmetadata')}
 return {launch,main,get,video,ready,tabs,ticks,cues,doc,motion,lesson}
}

test('Page includes a native muted MP4 player, full written steps and an action without a popup',t=>{
 const {main,video,launch,cues,lesson}=harness(t,{key:'setup',translate:en})
 const cleanup=launch()
 assert.equal(typeof cleanup,'function')
 assert.match(main.innerHTML,/<video [^>]+playsinline muted controls/)
 assert.match(main.innerHTML,/data-act="reels"/)
 assert.ok(main.innerHTML.includes('data-act="'+lesson.action+'"'))
 assert.doesNotMatch(main.innerHTML,/<(dialog|details|summary|foreignObject)[ >]|undefined|NaN/)
 assert.equal(video.src,'./films/setup.mp4')
 assert.equal(video.muted,true)
 assert.equal(video.playing,false)
 assert.equal(cues.length,lesson.steps.length)
 cues.forEach(({start,end,text},i)=>{
  assert.equal(start,i*6)
  assert.equal(end,start+6)
  assert.equal(text,lesson.steps[i][1])
  assert.ok(main.innerHTML.includes(text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')))
 })
})

test('Native scrubbing and chapter selection stay in sync, and early seeks wait for metadata',t=>{
 const {launch,get,video,ready,tabs,ticks,lesson}=harness(t)
 const stop=launch(true)
 assert.equal(video.playing,true)
 assert.equal(tabs[0]['aria-current'],'step')
 assert.equal(get('.lessonPrev')['aria-disabled'],'true')
 tabs[2].fire('click')
 assert.equal(video.currentTime,0)
 ready()
 assert.equal(video.currentTime,12)
 assert.equal(get('.lessonCurrent span').textContent,lesson.steps[2][1])
 assert.equal(ticks[1].dataset.state,'past')
 assert.equal(ticks[2].dataset.state,'current')
 assert.equal(ticks[3].dataset.state,'upcoming')
 video.currentTime=5.998
 video.fire('seeking')
 assert.equal(tabs[0]['aria-current'],'step')
 video.currentTime=6
 video.fire('timeupdate')
 assert.equal(tabs[1]['aria-current'],'step')
 assert.equal(tabs[0]['aria-current'],undefined)
 video.top=-210
 tabs[1].fire('click')
 assert.ok(video.focused&&video.shown)
 video.pause()
 get('.lessonNext').fire('click')
 assert.equal(video.currentTime,12)
 get('.lessonPrev').fire('click')
 assert.equal(video.currentTime,6)
 assert.equal(video.playing,false)
 video.fire('ended')
 assert.equal(tabs.at(-1)['aria-current'],'step')
 assert.equal(get('.lessonNext')['aria-disabled'],'true')
 get('.lessonReplay').fire('click')
 assert.equal(video.currentTime,0)
 assert.equal(video.playing,true)
 stop()
 stop()
 assert.equal(video.released,true)
 assert.equal(video.src,undefined)
 assert.equal(video.playing,false)
 get('.lessonReplay').fire('click')
 assert.equal(video.playing,false)
})

test('Reduced motion defers playback and leaving the page pauses it',t=>{
 const {launch,get,video,doc,motion}=harness(t,{reduced:true})
 launch(true)
 assert.equal(video.playing,false)
 get('.lessonReplay').fire('click')
 assert.equal(video.playing,true)
 doc.hidden=true
 doc.fire('visibilitychange')
 assert.equal(video.playing,false)
 doc.hidden=false
 get('.lessonReplay').fire('click')
 motion.fire('change')
 assert.equal(video.playing,false)
})

test('A missing movie leaves a complete, navigable text guide',t=>{
 const {launch,get,video,tabs,lesson}=harness(t)
 launch()
 video.fire('error')
 assert.ok(video.hidden&&get('.lessonReplay').hidden)
 assert.equal(get('.lessonError').hidden,false)
 get('.lessonNext').fire('click')
 assert.equal(tabs[1]['aria-current'],'step')
 assert.equal(get('.lessonCurrent span').textContent,lesson.steps[1][1])
 assert.equal(video.currentTime,0)
})

test('The selected short MP4 is seekable without HTTP range support and is released on exit',async t=>{
 const {launch,video,ready,tabs}=harness(t)
 let released,signal
 window.fetch=async (path,options)=>{
  assert.equal(path,'./films/home.mp4')
  signal=options.signal
  return new Response('capture',{headers:{'Content-Type':'application/octet-stream'}})
 }
 window.URL={createObjectURL(file){assert.equal(file.type,'video/mp4');return 'blob:lesson'},revokeObjectURL(url){released=url}}
 const cleanup=launch(true)
 tabs[3].fire('click')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(video.src,'blob:lesson')
 ready()
 assert.equal(video.currentTime,18)
 assert.ok(video.playing)
 cleanup()
 assert.ok(signal.aborted)
 assert.equal(released,'blob:lesson')
})

test('Navigating away while the film loads never starts detached playback',async t=>{
 const {launch,video}=harness(t)
 window.fetch=async()=>new Response('capture')
 let leaked=false
 window.URL={createObjectURL(){leaked=true;return 'blob:unused'}}
 launch(true)()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(leaked,false)
 assert.equal(video.playing,false)
})
