import {lessons} from './lessons.mjs'

// The same clock drives the native video, written steps and optional captions.
const interval=6
const validNames=['home','setup','results','projects','simulation','documents','connections','routines']
const topic=key=>validNames.includes(key)?key:'home'
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const clean=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

export function guideInfo(key,t){
 const {title,steps}=lessons(t)[topic(key)]
 return {title,duration:steps.length*interval}
}

export function openGuide(key,ctx,autoplay=false){
 const main=ctx.main||document.querySelector('#main')
 const {t,esc=clean,ic=()=>''}=ctx
 const name=topic(key)
 const {title,action,cta,steps}=lessons(t)[name]
 const stamp=i=>clock(i*interval)
 const count=i=>t(`Étape ${i+1} sur ${steps.length}`,`Step ${i+1} of ${steps.length}`)
 const buttons=steps.map(([label,caption],i)=>`<li>
   <button type="button" class="lessonStep" data-chapter="${i}" aria-controls="lessonVideo">
    <span class="lessonNo" aria-hidden="true">${i+1}</span><b>${esc(label)}</b><small>${stamp(i)}</small><span class="lessonText">${esc(caption)}</span>
   </button>
  </li>`).join('')
 const change=(which,label)=>`<button type="button" class="lesson${which}" aria-label="${label}" title="${label}" aria-controls="lessonVideo">${ic('arrow')}</button>`
 const mediaLabel=t('Vidéo sans son','French screen recording, no audio')
 main.innerHTML=`<div class="hub filmPage">
   <div class="lessonMeta">
    <button data-act="reels" type="button">${ic('arrow')}${t('Tous les tutoriels','All tutorials')}</button>
    <span>${stamp(steps.length)} · ${mediaLabel}</span>
   </div>
   <h1>${esc(title)}</h1>
   <div class="lessonLayout">
    <div class="lessonStage">
     <video id="lessonVideo" width="960" height="540" playsinline muted controls preload="auto"
      aria-label="${esc(title)} · ${mediaLabel}" aria-details="lessonSteps"></video>
     <p class="lessonError" role="status" hidden>${ic('info')}<span>${t('La vidéo est indisponible. Vous pouvez suivre toutes les étapes écrites sur cette page.','The video is unavailable. Follow the written steps on this page.')}</span></p>
     <div class="lessonControls">
      <div class="lessonCounter">
       ${change('Prev',t('Étape précédente','Previous step'))}
       <strong></strong>
       ${change('Next',t('Étape suivante','Next step'))}
      </div>
      <button class="lessonReplay" type="button" aria-controls="lessonVideo" aria-label="${t('Revoir du début','Replay from start')}">${ic('reset')}${t('Revoir','Replay')}</button>
     </div>
     <div class="lessonCue">
      <div aria-hidden="true" class="lessonTimeline">${steps.map(()=>'<i></i>').join('')}</div>
      <div class="lessonCurrent" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
      <button class="primary" data-act="${esc(action)}" type="button">${esc(cta)}${ic('arrow')}</button>
     </div>
    </div>
    <section class="lessonNotes" aria-labelledby="lessonTranscript">
     <h2 id="lessonTranscript">${t('Étapes du tutoriel','Tutorial steps')}</h2>
     <ol id="lessonSteps">${buttons}</ol>
    </section>
   </div>
  </div>`

 const find=q=>main.querySelector(q)
 const video=find('#lessonVideo'),error=find('.lessonError')
 const prev=find('.lessonPrev'),next=find('.lessonNext'),replay=find('.lessonReplay')
 const counter=find('.lessonCounter strong'),label=find('.lessonCurrent b'),detail=find('.lessonCurrent span')
 const chapters=Array.from(main.querySelectorAll('.lessonStep'))
 const ticks=Array.from(main.querySelectorAll('.lessonTimeline i'))
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')
 let active=-1,disposed=false,unavailable=false,pending=null
 const listeners=[]
 function on(el,event,fn){
  if(!el?.addEventListener)return
  el.addEventListener(event,fn)
  listeners.push(()=>el.removeEventListener(event,fn))
 }
 function select(i){
  if(disposed||active===i||!steps[i])return
  active=i
  counter.textContent=count(i)
  label.textContent=steps[i][0]
  detail.textContent=steps[i][1]
  prev.setAttribute('aria-disabled',String(i===0))
  next.setAttribute('aria-disabled',String(i===steps.length-1))
  chapters.forEach((button,j)=>{
   if(j===i)button.setAttribute('aria-current','step')
   else button.removeAttribute('aria-current')
   ticks[j].dataset.state=j<i?'past':j===i?'current':'upcoming'
  })
 }
 function sync(){
  if(!unavailable&&pending===null)select(Math.min(steps.length-1,Math.floor(video.currentTime/interval)))
 }
 function jump(i){
  if(!steps[i])return
  select(i)
  if(unavailable)return
  // Seek as soon as the movie is ready. A paused video stays paused.
  if(video.readyState===0){pending=i;return}
  pending=null
  video.currentTime=i*interval
 }
 function play(){
  // Browsers may withhold autoplay. The native play button remains available.
  if(!disposed&&!unavailable&&!document.hidden)video.play().catch(()=>{})
 }
 function fail(){
  if(disposed||unavailable)return
  unavailable=true
  video.hidden=replay.hidden=true
  error.hidden=false
 }

 // Captions can be enabled in native full screen. The full translation is also
 // readable alongside the movie in browsers without support for text tracks.
 if(video.addTextTrack&&window.VTTCue){
  try{
   const track=video.addTextTrack('captions',t('Français','English'),t('fr','en'))
   track.mode='disabled'
   steps.forEach(([,caption],i)=>track.addCue(new window.VTTCue(i*interval,(i+1)*interval,caption)))
  }catch{/* The page transcript is always available. */}
 }
 chapters.forEach((button,i)=>on(button,'click',()=>{
  jump(i)
  // On phones, a selected chapter can be far below the movie. Only move
  // the page after an explicit selection, never during normal playback.
  if(!unavailable&&video.getBoundingClientRect().top<0){
   video.focus({preventScroll:true})
   video.scrollIntoView({block:'start'})
  }
 }))
 on(prev,'click',()=>jump(active-1))
 on(next,'click',()=>jump(active+1))
 on(replay,'click',()=>{jump(0);play()})
 on(video,'loadedmetadata',()=>{if(pending!==null)jump(pending)})
 on(video,'timeupdate',sync)
 on(video,'seeking',sync)
 on(video,'ended',()=>select(steps.length-1))
 on(video,'error',fail)
 on(document,'visibilitychange',()=>{if(document.hidden)video.pause()})
 on(reduced,'change',()=>{if(reduced.matches)video.pause()})
 select(0)
 video.muted=true
 // The static host may serve a full 200 response for byte-range requests.
 // Each guide is under 500 KB. Buffer just this one so native seeking works
 // even on such hosts, and release the object URL when leaving the lesson.
 const path='./films/'+name+'.mp4'
 const loading=new AbortController()
 let localURL=null
 function mount(src){
  if(disposed)return
  video.src=src
  if(autoplay&&!reduced?.matches)play()
 }
 if(window.fetch&&window.URL?.createObjectURL){
  window.fetch(path,{signal:loading.signal,mode:'same-origin'}).then(async response=>{
   if(!response.ok)throw Error('video unavailable')
   const file=await response.blob()
   if(disposed)return
   if(!file.size)throw Error('empty video')
   localURL=window.URL.createObjectURL(file.type==='video/mp4'?file:file.slice(0,file.size,'video/mp4'))
   mount(localURL)
  }).catch(()=>{if(!disposed)mount(path)})
 }else mount(path)
 return ()=>{
  if(disposed)return
  disposed=true
  listeners.forEach(release=>release())
  video.pause()
  video.removeAttribute('src')
  loading.abort()
  video.load()
  if(localURL)window.URL.revokeObjectURL(localURL)
 }
}
