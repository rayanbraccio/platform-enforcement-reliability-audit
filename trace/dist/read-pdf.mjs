import {recognize} from './ocr.mjs'
const $=q=>document.querySelector('#dialog '+q)
export function pageText(items){
 let value='',y=null
 for(const item of items){
  if(typeof item.str!=='string')continue
  const next=item.transform?.[5]
  if(value&&!value.endsWith('\n')&&y!=null&&Math.abs(next-y)>Math.max(3,Math.abs(item.height)*.65))value+='\n'
  if(value&&!/\s$/.test(value)&&!/^\s/.test(item.str))value+=' '
  value+=item.str+(item.hasEOL?'\n':'')
  y=next
 }
 return value.trim()
}
async function scan(page,lang,signal){
 const raw=page.getViewport({scale:1}),canvas=document.createElement('canvas')
 const scale=Math.min(3,2300/Math.max(raw.width,raw.height))
 const viewport=page.getViewport({scale})
 canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
 try{
  const job=page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport})
  const abort=()=>job.cancel()
  signal.addEventListener('abort',abort,{once:true})
  try{await job.promise}finally{signal.removeEventListener('abort',abort)}
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png'))
  return (await recognize(blob,lang,()=>{},signal)).text
 }finally{canvas.width=canvas.height=0}
}
export async function readPDF(file,{lang,t,modal,esc,bt,attach}){
 if(!file.size||file.size>12582912)return modal('PDF',t('Choisissez un PDF de 12 Mo maximum.','Choose a PDF up to 12 MB.'))
 modal(file.name,`<div class="studio pdfReader"><p id="pdfPhase" role="status">${t('Ouverture du PDF sur votre appareil…','Opening PDF on this device…')}</p><div id="pdfOptions"></div><div class="issue" id="pdfError" role="alert"></div></div>`)
 const root=$('.pdfReader'),dia=root.parentElement
 const active=()=>root.isConnected&&dia.open
 const controller=new AbortController()
 let job,processing=false
 function close(){
  if(active())return
  dia.removeEventListener('close',close)
  controller.abort();job?.destroy()?.catch(()=>{})
 }
 dia.addEventListener('close',close)
 try{
  const pdfjs=await import('./vendor/pdfjs/pdf.min.mjs')
  const data=new Uint8Array(await file.arrayBuffer())
  if(!active())return
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.min.mjs',import.meta.url).href
  job=pdfjs.getDocument({data,isEvalSupported:false,useSystemFonts:true,useWasm:false,maxImageSize:16000000,enableXfa:false,stopAtErrors:false})
  const doc=await job.promise
  if(!active())return
  const count=doc.numPages
  $('#pdfPhase').textContent=count+' '+t('page(s) · sélectionnez jusqu’à 8 pages par extrait.','page(s) · choose up to 8 pages per excerpt.')
  $('#pdfOptions').innerHTML=`<div class="two">${['first','last'].map((id,i)=>`<label>${i?t('Dernière page','Last page'):t('Première page','First page')}<input type="number" id="${id}" min="1" max="${count}" value="${i?Math.min(8,count):1}"></label>`).join('')}</div>
    <label class="inline"><input type="checkbox" id="forceOcr">${t('Lire chaque page comme une image','Read every page as an image')}</label>
    <p class="hint">${t('Les pages sans texte sont lues par reconnaissance optique. Vérifiez les chiffres et les tableaux avant envoi. Seul le texte choisi sera joint à la question.','Pages without text use optical character recognition. Check tables and figures before sending. Only the selected text will be attached.')}</p>
    <button class="primary" id="pdfGo">${t('Extraire le texte','Extract text')}</button>
    <div id="pdfPreview"></div>`
  $('#first').onchange=()=>{$('#last').value=Math.min(count,Number($('#first').value)+7)}
  $('#pdfGo').onclick=async()=>{
   if(processing)return
   const first=+$('#first').value,last=+$('#last').value,force=$('#forceOcr').checked
   const err=$('#pdfError'),preview=$('#pdfPreview')
   preview.innerHTML='';err.textContent=''
   if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>count||last<first||last-first>=8){
    err.textContent=t('Choisissez de 1 à 8 pages consécutives du document.','Select 1–8 consecutive pages from the document.');return
   }
   processing=true
   const fields=[...root.querySelectorAll('input,#pdfGo')]
   fields.forEach(x=>x.disabled=true)
   let scanned=0,raw=[],blank=[]
   try{
    for(let i=first;i<=last;i++){
     if(!active())return
     const phase=$('#pdfPhase')
     phase.textContent='Page '+i+' / '+last
     const page=await doc.getPage(i)
     try{
      let part=force?'':pageText((await page.getTextContent()).items)
      if(!part){
       scanned++
       phase.textContent+=' · '+t('Reconnaissance optique…','Optical character recognition…')
       part=await scan(page,lang,controller.signal)
      }
      if(!part)blank.push(i)
      else raw.push('[Page '+i+']\n'+part)
     }finally{page.cleanup()}
    }
    if(!active())return
    const text=raw.join('\n\n')
    $('#pdfPhase').textContent='PDF · '+count+' page(s) · '+scanned+' OCR'
    if(!text){err.textContent=t('Aucun texte lisible sur ces pages. Essayez une capture d’écran.','No readable text on these pages. Try a screenshot.');return}
    if(blank.length)err.textContent=t('Pages sans texte détecté · ','Pages without detected text · ')+blank.join(', ')
    preview.innerHTML=`<label>${t('Extrait modifiable','Editable excerpt')}<textarea id="pdfText" rows="8"></textarea></label><p class="hint" id="pdfLength"></p><button id="pdfAdd" class="primary">${t('Joindre cet extrait','Attach excerpt')}</button>`
    const box=$('#pdfText'),add=$('#pdfAdd')
    box.value=text
    box.oninput=()=>{
     const n=box.value.trim().length
     add.disabled=n<1||n>14000
     $('#pdfLength').textContent=n+' / 14 000'+(n>14000?t(' · Réduisez le texte ou choisissez moins de pages.',' · Shorten the excerpt or select fewer pages.'):'')
    }
    box.oninput()
    add.onclick=()=>{if(!add.disabled)attach([],box.value.trim(),'',file.name+' · p. '+first+'–'+last)}
    box.scrollIntoView({block:'nearest'})
   }catch(e){if(active())err.textContent=t('Lecture impossible. Essayez une autre page ou une capture.','Reading failed. Select a different page or a screenshot.')}
   finally{processing=false;fields.forEach(x=>x.disabled=false)}
  }
 }catch(e){
  if(active()){
   $('#pdfPhase').textContent=t('Ouverture impossible','Cannot open document')
   $('#pdfError').textContent=e.name==='PasswordException'?t('Ce fichier est protégé par mot de passe.','Password-protected file.'):t('Vérifiez votre PDF ou utilisez un navigateur récent.','Check your PDF or use a recent browser.')
  }
 }
}
