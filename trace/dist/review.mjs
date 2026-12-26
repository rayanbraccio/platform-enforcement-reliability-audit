import {make,action} from './reports.mjs'
function index(s){
 const m=new Map()
 for(const [id,code,n] of s.rows){
  if(!id)continue
  if(m.has(id)){const item=m.get(id);item.lines.push(n);item.state='duplicate';item.label='';continue}
  const [label='',state='unknown']=s.labels[code]||[]
  m.set(id,{id,label,state,lines:[n]})
 }
 return m
}
export function cohort(history=[]){
 const rows=[],initial=history[0],latest=history.at(-1)
 let closed=0,open=0,unknown=0,missing=0,skipped=0
 if(initial&&latest){
  const first=index(initial),last=index(latest)
  skipped=initial.rows.filter(r=>!r[0]).length
  for(const [id,start] of first){
   if(start.state!=='open'){if(start.state!=='closed')skipped+=start.lines.length;continue}
   const end=last.get(id),state=end?.state||'missing'
   if(state==='closed')closed++
   else if(state==='open')open++
   else{unknown++;if(!end)missing++}
   rows.push({id,start,end,state})
  }
 }
 return {rows,closed,open,unknown,missing,total:rows.length,skipped}
}
export function outcome(c,target){
 if(!c.total)return null
 const low=c.closed/c.total*100,high=(c.closed+c.unknown)/c.total*100
 const need=Math.ceil(c.total*target/100-1e-10)
 return {low,high,need,verdict:c.closed>=need?'met':c.closed+c.unknown<need?'missed':'uncertain'}
}
function diagram(c){
 const counts=[c.closed,c.open,c.unknown],n=counts.reduce((sum,v)=>sum+v,0)
 const scale=n<=42?1:39/n,amounts=counts.map(v=>Math.ceil(v*scale))
 const length=amounts.reduce((sum,v)=>sum+v,0)
 let line=0
 const paths=amounts.map((count,i)=>Array.from({length:count},(_,j)=>{
  const y=151+(line++-(length-1)/2)*Math.min(7.1,183/length)
  const z=[79,173,244][i]+(j-(count-1)/2)*Math.min(6.7,(i?52:85)/count)
  return `<path class="strand s${i}" style="animation-delay:${line*11}ms" d="M3 ${y} C230 ${y} 398 ${z} 664 ${z}"/>`
 }).join('')).join('')
 return `<svg viewBox="0 0 667 290" preserveAspectRatio="none" fill="none" aria-hidden="true">${paths}</svg>`
}
const $=q=>document.querySelector(q)
export function reviewUI(ctx,current,save){
 const {t,esc,bt,modal,lang,show,output,attach,note}=ctx
 const day=d=>new Date(d+'T12:00:00').toLocaleDateString(lang(),{day:'numeric',month:'long'})
 const pct=v=>v.toLocaleString(lang(),{maximumFractionDigits:2})+' %'
 const labels=()=>({open:t('Toujours ouverts','Still open'),closed:t('Résolus','Resolved'),missing:t('Absents du relevé','Missing'),unknown:t('État incertain','Unclear'),duplicate:t('Doublon','Duplicate')})
 const next=k=>({open:t('Relancer le responsable','Follow up'),closed:t('Clôturer','Close'),missing:t('Vérifier la source','Check source'),unknown:t('Confirmer le statut','Check status'),duplicate:t('Dédoublonner','Resolve duplicate')})[k]
 const result=(p,c)=>{
  const target=p.memo?.target||0
  const o=outcome(c,target)
  if(!o)return t('Aucun dossier ouvert identifié de façon unique dans le premier relevé.','No uniquely identified open cases in the first snapshot.')
  const range=pct(o.low)+(c.unknown?' – '+pct(o.high):'')
  const verdict={met:t('atteint','met'),missed:t('non atteint','missed'),uncertain:t('indéterminé','uncertain')}[o.verdict]
  return t('Résolution · ','Resolution · ')+range+(target?'   /   '+t('Objectif ','Target ')+pct(target)+' · '+verdict+' ('+o.need+t(' requis)',' required)'):'')
 }
 function build(p,c){
  const a=p.history[0],b=p.history.at(-1),r=make(lang(),'review',p.data.name+' · '+t('Contrôle des résultats','Outcome review'),a.date+' → '+b.date)
  r.kpis=[['total',t('Ouverts au départ','Initially open')],['closed',labels().closed],['open',labels().open],['unknown',t('Non confirmés','Unconfirmed')]].map(([k,label])=>({label,value:c[k]}))
  r.sections=[{heading:result(p,c),body:t('Le contrôle suit les dossiers ouverts avec identifiant unique du premier relevé. Les absences et statuts ambigus restent incertains. Ces deux dates ne prouvent aucun délai de résolution.','This review tracks unique, initially open cases. Missing and ambiguous statuses stay uncertain. Snapshot dates do not prove resolution times.')+' '+t('Lignes initiales ambiguës écartées · ','Ambiguous initial rows excluded · ')+c.skipped}]
  r.table={name:t('Dossiers suivis','Tracked cases'),headers:[t('Dossier','Case'),a.date,b.date,t('Statut','Status'),t('Suite','Next step')],rows:c.rows.map(x=>[x.id,x.start.lines.join(', '),x.end?.lines.join(', ')||'—',x.end?.label||labels()[x.state],next(x.state)])}
  r.sources=[a,b].map(s=>s.date+' · '+s.source+' · '+s.columns.join(' / '))
  r.actions=[...(c.open?[action(t('Relancer les dossiers encore ouverts','Follow up on open cases'),lang())]:[]),...(c.unknown?[action(t('Vérifier les sources manquantes ou ambiguës','Check missing or ambiguous records'),lang())]:[])]
  return r
 }
 function drafts(p,c){
  const parts=[c.rows.filter(r=>r.state==='open'),c.rows.filter(r=>!['open','closed'].includes(r.state))]
  const messages=parts.map((rows,i)=>{
   if(!rows.length)return ''
   const title=i?t('Demande de vérification','Request for verification'):t('Relance des dossiers ouverts','Follow-up on open cases')
   const text=t('Bonjour,\n\nPour le suivi « '+p.data.name+' » du '+p.history.at(-1).date+', ','Hello,\n\nFor the '+p.history.at(-1).date+' review of '+p.data.name+', ')+(i?t('pouvez-vous vérifier la source et confirmer les statuts absents, ambigus ou en doublon pour les dossiers suivants ?','could you check the source and confirm any missing, unclear or duplicate statuses for the following cases?'):t('pouvez-vous confirmer le responsable et la date de résolution prévue pour ces dossiers encore ouverts ?','could you confirm the owner and expected resolution date for these open cases?'))+'\n'+rows.map(x=>x.id).join(', ')+t('\n\nMerci.','\n\nThank you.')
   return `<label>${title} · ${rows.length}<textarea id="revDraft${i}" rows="6">${esc(text)}</textarea></label>${bt('rv-copy:'+i,t('Copier le message','Copy message'),'copy','light')}`
  })
  modal(t('Préparer les relances','Prepare follow-ups'),`<div class="studio"><p>${t('Vérifiez les identifiants avant de copier. Aucun message ne sera envoyé.','Check IDs before copying. No message will be sent.')}</p>${messages.join('')}</div>`,true)
 }
 function render(){
  const p=current()
  if(!p||p.history.length<2)return show('projects')
  const c=cohort(p.history),from=p.history[0],to=p.history.at(-1),pending=c.total-c.closed
  const tasks=p.data.actions,done=tasks.filter(x=>x.status==='done').length
  const title=pending?t(pending+' dossier'+(pending>1?'s':'')+' à vérifier',pending+' case'+(pending>1?'s':'')+' to review'):c.total?t('Tous les dossiers sont résolus','All cases resolved'):t('Périmètre à vérifier','Review the baseline')
  const summary=(tasks.length?t(done+' actions terminées sur '+tasks.length+'. ',done+' of '+tasks.length+' actions completed. '):'')+t(c.closed+' résolutions confirmées sur '+c.total+' dossiers initialement ouverts.',c.closed+' confirmed resolutions out of '+c.total+' initially open cases.')
  const parts=[[c.closed,labels().closed],[c.open,labels().open],[c.unknown,c.unknown===c.missing?labels().missing:t('Non confirmés','Unconfirmed')]]
  $('#main').innerHTML=`<div class="hub rv"><div class="overline">${bt('pj-open:'+p.id,esc(p.data.name))} &nbsp; / &nbsp; ${t('Contrôle des résultats','Outcome review')}</div>
  <div class="homeTop"><div><h1>${title}</h1><p class="intro">${summary}</p></div>${pending?bt('rv-follow',t('Préparer les relances','Prepare follow-ups')+' '+ctx.ic('arrow'),'','primary'):bt('rv-export',t('Exporter','Export'),'download','primary')}</div>
  ${c.total?`<div class="flowPanel">
   <div class="flowStart ${c.total>99?'bigTotal':''}"><time>${day(from.date)}</time><strong>${c.total}</strong><span>${t('dossiers ouverts','open cases')}</span></div>
   <div class="flowLines"><span>${c.total<=42?t('1 trait par dossier','1 line per case'):t('Tracé proportionnel arrondi','Rounded proportions')}</span>${diagram(c)}</div>
   <div class="flowEnd"><time>${day(to.date)}</time>${parts.map(([n,s],i)=>`<div class="s${i}"><strong>${n}</strong><span>${s}</span></div>`).join('')}</div>
  </div>`:''}
  <div class="sectionTop rvTools"><h2>${t('Dossiers à suivre','Cases to follow up')}</h2><span class="hint">Source &nbsp; / &nbsp; ${esc(to.source)}</span></div>
  <div class="rvOptions"><select id="rvFilter" aria-label="${t('Filtrer les résultats','Filter outcomes')}">${[['pending',t('À vérifier','To review')],['all',t('Tous','All')],...Object.entries(labels())].map(([key,title])=>ctx.opt(key,title,pending?'pending':'all')).join('')}</select><input id="rvSearch" type="search" placeholder="${t('Identifiant','Find an ID')}" aria-label="${t('Identifiant','Find an ID')}"></div><div id="rvRows"></div>
  <section class="rvProof"><h2>${result(p,c)}</h2><p>${t('Seuls les identifiants uniques ouverts au départ sont suivis. La borne haute suppose que tous les statuts incertains correspondent à une résolution. Les dates des relevés ne suffisent pas à prouver un délai.','Only unique IDs initially open are tracked. The upper bound assumes every uncertain case was resolved. Snapshot dates alone cannot prove resolution time.')}</p>
  <p>${t('Absents du dernier relevé parmi les dossiers initiaux','Missing now compared with baseline')} · ${c.missing} &nbsp; / &nbsp; ${t('Lignes initiales ambiguës écartées','Ambiguous baseline rows excluded')} · ${c.skipped}</p>
  <div class="projectBtns">${bt('rv-export',t('Exporter','Export'),'download','primary')}${bt('rv-doc',t('Créer un document','Create document'),'notes','light')}${bt('rv-memory',t('Règles et objectif','Rules and target'),'edit','light')}${bt('rv-ask',t('Interroger l’IA','Ask AI'),'ai','light')}</div></section></div>`
  let offset=0
  function redraw(){
   const value=$('#rvFilter').value,q=$('#rvSearch').value.trim().toLowerCase()
   const rows=c.rows.filter(x=>(value==='all'||(value==='pending'?x.state!=='closed':x.state===value))&&x.id.toLowerCase().includes(q))
   const page=rows.slice(offset,offset+50)
   $('#rvRows').innerHTML=`<div class="scroll"><table><thead><tr>${[t('Dossier','Case'),t('État au ','Status on ')+day(to.date),'Source',t('Suite à donner','Next step')].map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${page.map((x,i)=>`<tr><td>${bt('rv-info:'+i,esc(x.id))}</td><td class="s${x.state==='open'?1:x.state==='closed'?0:2}">● ${esc(x.end?.label||labels()[x.state])}</td><td>${bt('rv-info:'+i,x.end?t('Ligne ','Row ')+x.end.lines.slice(0,5).join(', '):t('Aucune ligne trouvée','No matching row'))}</td><td>${next(x.state)}</td></tr>`).join('')}</tbody></table></div><div class="line"><span class="hint">${rows.length?offset+1:0}–${offset+page.length} / ${rows.length}</span>${offset?bt('rv-prev',t('Précédent','Previous'),'','small'):''}${offset+50<rows.length?bt('rv-next',t('Suivant','Next'),'','small'):''}</div>`
   $('#rvRows').onclick=e=>{
    const a=e.target.closest('button')?.dataset.act||''
    if(a==='rv-next'||a==='rv-prev'){offset+=a==='rv-next'?50:-50;redraw();$('.rvTools').scrollIntoView();return}
    if(!a.startsWith('rv-info:'))return
    const id=page[+a.split(':')[1]].id
    const timeline=p.history.map(s=>{
     const x=index(s).get(id)
     return `<li><strong>${s.date}</strong> · ${esc(s.source)}<p>${x?t('Ligne ','Row ')+x.lines.join(', ')+' · '+esc(x.label||labels()[x.state]):labels().missing}</p></li>`
    }).join('')
    modal(id,`<ol>${timeline}</ol>`)
   }
  }
  $('#rvFilter').onchange=$('#rvSearch').oninput=()=>{offset=0;redraw()};redraw()
 }
 function memory(p){
  const m=p.memo||{},events=m.events||[]
  const area=(k,title,max)=>`<label>${title}<textarea id="mem${k}" maxlength="${max}" rows="3">${esc(m[k]||'')}</textarea></label>`
  modal(t('Mémoire privée du projet','Private project memory'),`<form class="studio" id="memForm"><p>${t('Les membres du projet ne voient pas ces notes. Vous choisissez les extraits à joindre à une question.','Team members cannot see these notes. Choose the excerpts to attach to a question.')}</p>
  <label>${t('Objectif de résolution en % · 0 pour désactiver','Resolution target in % · 0 to disable')}<input type="number" step="0.01" min="0" max="100" id="memTarget" value="${m.target||0}"></label>
  ${area('definitions',t('Définition des indicateurs','Metric definitions'),4000)}${area('rules',t('Règles et exceptions','Rules and exceptions'),12000)}${area('procedure',t('Procédure et version applicable','Procedure and current version'),24000)}
  <label>${t('Ajouter une décision datée','Log a decision')}<textarea id="memEvent" maxlength="2000" rows="2"></textarea></label>
  ${events.length?`<details><summary>${t('Décisions et modifications','Decisions and changes')} · ${events.length}</summary>${[...events].reverse().map(e=>`<p><b>${new Date(e.at).toLocaleString(lang())}</b><br>${esc(e.text)}</p>`).join('')}</details>`:''}
  <button type="submit" class="primary">${t('Enregistrer','Save')}</button></form>`,true)
  $('#memForm').onsubmit=async e=>{
   e.preventDefault()
   if(p!==current())return
   const target=Number($('#memTarget').value),rules=$('#memrules').value,procedure=$('#memprocedure').value,definitions=$('#memdefinitions').value
   const log=[...events]
   if(procedure!==(m.procedure||''))log.push({at:Date.now(),text:t('Procédure modifiée. Version précédente · ','Procedure changed. Prior excerpt · ')+(m.procedure||'—').slice(0,1900)})
   const text=$('#memEvent').value.trim()
   if(text)log.push({at:Date.now(),text})
   const isReview=!!$('.rv')
   if(await save({target,rules,definitions,procedure,events:log.slice(-100)})){
    if(isReview)show('review',false)
    note(t('Mémoire enregistrée','Memory saved'))
   }
  }
 }
 function dispatch(a,x){
  if(!['rv-follow','rv-doc','rv-export','rv-copy','rv-memory','rv-ask'].includes(a))return false
  const p=current()
  if(!p)return true
  if(a==='rv-memory'){memory(p);return true}
  if(a==='rv-copy'){
   const f=$('#revDraft'+x);f.select()
   navigator.clipboard?.writeText(f.value).then(()=>note(t('Message copié','Message copied'))).catch(()=>note(t('Copiez le texte sélectionné','Copy selected text')))
   return true
  }
  const c=cohort(p.history)
  if(a==='rv-follow'){drafts(p,c);return true}
  const report=p.history.length>1?build(p,c):null
  if(a==='rv-export')output(report)
  if(a==='rv-doc')ctx.document(report)
  if(a==='rv-ask'){
   const m=p.memo||{}
   const body=[p.data.name,p.data.goal,report?[report.subtitle,...report.kpis.map(k=>k.label+' · '+k.value),report.sections[0].heading].join('\n'):'',m.definitions,m.rules,m.procedure,...(m.events||[]).slice(-5).map(e=>e.text)].filter(Boolean).join('\n\n')
   modal(t('Contexte à joindre','Context to attach'),`<div class="studio"><p>${t('Vérifiez le texte avant de le joindre.','Review before attaching.')} ${body.length>14000?t('Extrait limité à 14 000 caractères.','Excerpt limited to 14,000 characters.'):''}</p><textarea id="memExcerpt" aria-label="Extrait" maxlength="14000" rows="12">${esc(body.slice(0,14000))}</textarea><button type="button" class="primary" id="memAttach">${t('Joindre au chat','Attach to chat')}</button></div>`,true)
   $('#memAttach').onclick=()=>attach([],$('#memExcerpt').value,t('Confronte les résultats aux règles, cite les passages utiles et signale les preuves manquantes.','Check outcomes against the rules, cite the relevant text and identify missing evidence.'),p.data.name)
  }
  return true
 }
 return {render,dispatch}
}
