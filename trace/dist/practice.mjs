import {combine,guess} from './data.mjs'
import {prepare,analyze} from './engine.mjs'

// A new, isolated dataset for each attempt. Only the real import UI can add
// a file to a workspace. The same mapping, join and rules run here as there.
export function checkDeadlines(h){
 const headers=['ID','Durée en heures']
 const rows=[['A01','18'],['A02','32'],['A03','12']]
 const {cases}=combine([{name:'Exemple',headers,rows,map:guess(headers)}])
 prepare(cases,Date.now())
 const result=analyze(cases,'delay',h)
 return result.data.sort((a,b)=>a.c.primaryIndex-b.c.primaryIndex)
}
export function practice({t,modal,bt,ic}){
 const options=[12,24,32]
 modal(t('Ma première analyse','My first analysis'),`<div class="practice">
  <div class="prIntro"><span>${ic('clock')}</span><div><b data-intro>${t('Quel dossier dépasse le délai ?','Which case is past its deadline?')}</b>
  <p>${t('Trois dossiers fictifs, un délai de 24 heures. Touchez le dossier qui vous semble en retard.','Three fictional cases have a 24-hour limit. Pick the one you think is late.')}</p></div></div>
  <div class="prRows">${checkDeadlines(24).map(({c})=>`<button type="button" class="prRow" data-case="${c.id}"><strong>${c.id}</strong><span aria-hidden="true"><i style="width:${c.elapsed/36*100}%"></i></span><b>${c.elapsed} h</b><em>${t('Choisir','Pick')}</em></button>`).join('')}</div>
  <div class="prLive" role="status" aria-live="polite" aria-atomic="true"></div>
  <div class="prExplore" hidden>
   <div class="prThreshold"><b>${t('Changez le délai','Change the limit')}</b><div role="group" aria-label="${t('Délai en heures','Time limit in hours')}">${options.map(n=>`<button type="button" data-limit="${n}">${n} h</button>`).join('')}</div></div>
   <div class="prNext"><b>${t('Avec vos données','Use your own data')}</b><p>${t('Importez un tableau avec une référence et une durée en heures par ligne. Choisissez « Délais dépassés », vérifiez les deux colonnes puis lancez l’analyse.','Import a table with a case ID and a duration in hours on each row. Choose “Missed deadlines”, check both columns, then run the analysis.')}</p>
   <div>${bt('paste',t('Coller un tableau','Paste a table'),'copy','light')}${bt('upload',t('Importer un fichier','Import a file'),'upload','primary')}</div></div>
  </div>
  <div class="prFoot">${bt('learn',t('Aide et exemples','Help and examples'),'info','text')}${bt('film:setup',t('Voir le tutoriel','Watch tutorial'),'play9','text')}</div>
 </div>`)
 const root=document.querySelector('#dialog .practice')
 const rows=[...root.querySelectorAll('[data-case]')],limits=[...root.querySelectorAll('[data-limit]')]
 const say=root.querySelector('.prLive')
 function draw(h,choice){
  const found=checkDeadlines(h),late=found.filter(x=>x.bucket==='flag')
  rows.forEach((node,i)=>{
   const {bucket,c}=found[i],over=bucket==='flag'
   node.dataset.mark=over?'late':'ok'
   node.setAttribute('aria-disabled','true')
   node.tabIndex=-1
   node.querySelector('em').textContent=over?'+'+(c.elapsed-h)+' h':t('À temps','On time')
   node.querySelector('span').style.setProperty('--pin',h/36*100+'%')
  })
  const hit=late.some(({c})=>c.id===choice)
  const intro=choice?(hit?t('Bien vu ! ','Exactly! '):t(choice+' est dans les temps. ',choice+' is on time. ')):''
  const details=late.length?late.map(({c})=>t(c.id+' dépasse le délai de '+(c.elapsed-h)+' h.',c.id+' is '+(c.elapsed-h)+' h over the limit.')).join(' '):t('À 32 h pile, A02 reste dans les temps. Seul un dépassement déclenche une alerte.','At exactly 32 hours, A02 is still on time. Only cases above the limit are flagged.')
  root.querySelector('[data-intro]').textContent=t('Délais dépassés','Missed deadlines')+' · '+h+' h'
  root.querySelector('.prIntro p').textContent=t('La barre indique la durée de traitement. Le trait vertical marque la limite choisie.','Each bar shows processing time. The vertical line marks your chosen limit.')
  say.textContent=intro+details
  limits.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.limit===h)))
  root.querySelector('.prExplore').hidden=false
 }
 rows.forEach(b=>b.onclick=()=>{if(!b.dataset.mark)draw(24,b.dataset.case)})
 limits.forEach(b=>b.onclick=()=>draw(+b.dataset.limit))
}
