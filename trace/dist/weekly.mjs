// Local snapshots only. Source records, including IDs, never enter the narrative.
import {guess, dateValue} from './data.mjs'
import {parseFile} from './parse.mjs'
import {make, defaultStatus, action} from './reports.mjs'

const MAX_PERIODS=52, MAX_LABELS=100
const text=x=>String(x??'').trim()
const validDay=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&dateValue(s)!=null
const say=lang=>(fr,en)=>lang==='fr'?fr:en
const localDay=(day,lang)=>new Date(day+'T00:00:00Z').toLocaleDateString(lang,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
function dayOf(raw){
  const value=text(raw)
  if(!value)return ''
  // Compare local calendar days. Ignore times and never shift a deadline by timezone.
  const day=value.split(/[T ]/)[0],stamp=dateValue(day)
  return stamp==null?'?':new Date(stamp).toISOString().slice(0,10)
}
const errors={
  full:['Ce suivi contient déjà 52 relevés. Commencez un autre suivi.','This project already has 52 snapshots. Start a new series.'],
  date:['Précisez la date du relevé.','Choose a snapshot date.'],
  order:['La date doit être postérieure au dernier relevé.','Choose a date after the latest snapshot.'],
  columns:['Choisissez des colonnes distinctes pour le dossier, son statut et son éventuelle échéance.','Choose separate columns for ID, status and optional due date.'],
  status:['Plus de 100 statuts différents. Vérifiez la colonne choisie.','More than 100 statuses. Check the selected column.'],
  length:['Un identifiant ou un statut dépasse 256 caractères. Vérifiez les colonnes.','An ID or status exceeds 256 characters. Check the selected columns.'],
  size:['Choisissez une feuille de 1 à 100 000 lignes.','Select a sheet with 1 to 100,000 rows.'],
  empty:['Aucun identifiant unique avec un statut ouvert ou clos. Vérifiez le tableau et les statuts.','No unique ID has an open or closed status. Check the data and status mappings.'],
  file:['Choisissez un fichier CSV, TSV ou Excel.','Choose a CSV, TSV or Excel file.']
}
const message=(key,lang)=>errors[key]?.[lang==='fr'?0:1]||key

// Retain the selected fields only. Trimming ID edges preserves case and leading zeros.
// Store the original status label once for each distinct mapping, not once per record.
export function weeklySnapshot(sheet,{date,id,status,due=-1,classes=new Map()}){
  if(!validDay(date))throw Error('date')
  if(!sheet?.rows?.length||sheet.rows.length>100000)throw Error('size')
  const indexes=due===-1?[id,status]:[id,status,due]
  if(new Set(indexes).size!==indexes.length||indexes.some(i=>!Number.isInteger(i)||i<0||i>=sheet.headers.length))throw Error('columns')
  const codes=new Map(),labels=[]
  const rows=sheet.rows.map((row,i)=>{
    const key=text(row[id]),value=text(row[status])
    if(key.length>256||value.length>256)throw Error('length')
    if(value&&!codes.has(value)){
      if(codes.size===MAX_LABELS)throw Error('status')
      const cls=classes.get(value)??defaultStatus(value)
      codes.set(value,labels.length)
      labels.push([value,['open','closed'].includes(cls)?cls:'unknown'])
    }
    return [key,codes.get(value)??-1,row.sourceRow??i+2,due===-1?'':dayOf(row[due])]
  })
  return {date,source:text(sheet.source||sheet.name).slice(0,512),columns:indexes.map(i=>text(sheet.headers[i]).slice(0,256)),labels,rows}
}

function group(snapshot){
  const grouped=new Map()
  for(const [id,code,n,due] of snapshot.rows){
    const key=id||Symbol()
    const previous=grouped.get(key)
    if(previous){
      previous.lines.push(n)
      previous.status='unknown'
      previous.due=''
      previous.label=''
    }else{
      const [label='',status='unknown']=snapshot.labels[code]||[]
      grouped.set(key,{id,label,status:id?status:'unknown',lines:[n],due})
    }
  }
  return grouped
}

function timeline(history){
  if(history.length>MAX_PERIODS)throw Error('full')
  if(!history.length)throw Error('date')
  const seen=new Set(),trend=[]
  let before=new Map(),after
  for(const [i,snap] of history.entries()){
    if(!validDay(snap.date))throw Error('date')
    if(i&&snap.date<=history[i-1].date)throw Error('order')
    const m={date:snap.date,open:0,closed:0,added:i?0:null,reopened:i?0:null,resolved:i?0:null,
      missing:i?0:null,persistent:0,uncertain:0,overdue:snap.columns.length>2?0:null,
      noDue:0,returned:0,unclassified:0,repeat:0}
    after=group(snap)
    for(const [key,x] of after){
      const prev=before.get(key)
      x.streak=0
      x.reopens=prev?.reopens||0
      if(x.status==='unknown'){
        x.reopens=0
        m.uncertain++
        x.change=!x.id?'blank':x.lines.length>1?'duplicate':'unknown'
      }else{
        m[x.status]++
        if(!i)x.change=x.status
        else if(!prev){
          if(seen.has(key)){x.change='returned';m.returned++}
          else if(x.status==='open'){x.change='added';m.added++}
          else x.change='firstClosed'
        }else if(prev.status==='unknown'){x.change='unclassified';m.unclassified++}
        else if(prev.status===x.status)x.change=x.status==='open'?'still':'closed'
        else if(x.status==='open'){x.change='reopened';m.reopened++;x.reopens++}
        else {x.change='resolved';m.resolved++}
        if(x.status==='open'){
          x.streak=(prev?.streak||0)+1
          if(x.streak>=3)m.persistent++
          if(x.reopens>=2)m.repeat++
          if(m.overdue!=null){
            if(!x.due||x.due==='?')m.noDue++
            else if(x.due<snap.date){x.overdue=true;m.overdue++}
          }
        }
      }
      if(x.id)seen.add(x.id)
    }
    for(const [key,x] of before)if(x.id&&!after.has(key))m.missing++
    trend.push(m)
    if(i<history.length-1)before=after
  }
  return {before,after,trend}
}

export function weeklyReport(history,lang='fr'){
  const t=say(lang),{before,after,trend}=timeline(history)
  const now=trend.at(-1),prev=trend.at(-2),n=trend.length
  if(!now.open&&!now.closed)throw Error('empty')
  const date=d=>localDay(d,lang)
  const report=make(lang,'compare',t('Suivi des dossiers','Case tracking'),
    n===1?t('Point de départ','Baseline')+' · '+date(now.date):
    n+t(' relevés · ',' snapshots · ')+date(trend[0].date)+' – '+date(now.date))
  report.trend=trend
  const labels={
    open:t('Ouverts','Open'),closed:t('Clos','Closed'),still:t('Toujours ouverts','Still open'),
    added:t('Nouveaux ouverts','New open'),reopened:t('Rouverts','Reopened'),resolved:t('Résolus','Resolved'),
    missing:t('Nouveaux absents','Newly missing'),uncertain:t('À vérifier','Review'),returned:t('De retour','Returned'),
    blank:t('Sans identifiant','Missing ID'),duplicate:t('Doublon','Duplicate'),unknown:t('Statut incertain','Unclear status'),
    unclassified:t('Précédent incertain','Prior state unclear'),firstClosed:t('Nouveaux clos','New closed'),
    overdue:t('Hors délai','Overdue')
  }
  const metrics=prev?['open','added','resolved','reopened']:['open','closed','uncertain',...(now.overdue==null?[]:['overdue'])]
  report.kpis=metrics.map(key=>({label:labels[key],value:now[key]}))
  report.chartTitle=n>8?t('Dossiers ouverts · 8 derniers relevés','Open cases · last 8 snapshots'):t('Dossiers ouverts par relevé','Open cases by snapshot')
  report.bars=trend.slice(-8).map(x=>({label:date(x.date),value:x.open}))
  const summary=(heading,...parts)=>report.sections.push({heading,body:parts.filter(Boolean).join(' ')})
  const delta=now.open-(prev?.open||0)
  if(prev){
    const change=delta>0?'+'+delta:String(delta)
    summary(t('Évolution des dossiers ouverts','Change in open cases'),
      t(`Du ${date(prev.date)} au ${date(now.date)}, le nombre de dossiers ouverts confirmés passe de ${prev.open} à ${now.open} (${change}).`,
        `From ${date(prev.date)} to ${date(now.date)}, confirmed open cases changed from ${prev.open} to ${now.open} (${change}).`),
      t(`Nouveaux ouverts · ${now.added}. Résolutions · ${now.resolved}. Réouvertures · ${now.reopened}.`,
        `New open cases · ${now.added}. Resolved · ${now.resolved}. Reopened · ${now.reopened}.`))
  }else{
    summary(t('Première observation','First observation'),t('Ce relevé sert de référence. Ajoutez le suivant pour distinguer les nouveaux dossiers, les résolutions et les réouvertures.','This is your baseline. Add the next snapshot to measure new cases, resolutions and reopenings.'))
  }
  if(n>=3||now.overdue!=null){
    summary(t('Priorités de suivi','Follow-up priorities'),
      n>=3&&t(`Dossiers ouverts sur au moins trois relevés consécutifs · ${now.persistent}.`,`Open across at least three consecutive snapshots · ${now.persistent}.`),
      now.repeat&&t(`Dossiers encore ouverts après au moins deux réouvertures observées sans interruption de suivi · ${now.repeat}.`,`Still open after at least two observed reopenings with no gap in tracking · ${now.repeat}.`),
      now.overdue!=null&&t(`Dossiers ouverts dont l’échéance précède le ${date(now.date)} · ${now.overdue}. Échéances absentes ou illisibles parmi les ouverts · ${now.noDue}.`,
        `Open cases due before ${date(now.date)} · ${now.overdue}. Open cases with missing or invalid deadlines · ${now.noDue}.`))
  }
  summary(t('Fiabilité du suivi','Data quality'),
    t(`Entrées écartées des totaux pour identifiant manquant, doublon ou statut incertain · ${now.uncertain}.`,
      `Entries excluded from totals for missing IDs, duplicate IDs or unclear status · ${now.uncertain}.`),
    prev&&t(`Absents parmi les dossiers du relevé précédent · ${now.missing}. Retours après une absence · ${now.returned}. Transitions depuis un état ambigu · ${now.unclassified}.`,
      `Missing compared with the previous snapshot · ${now.missing}. Back after a gap · ${now.returned}. Transitions from an unclear state · ${now.unclassified}.`),
    prev&&t('Seuls deux états connus sur des relevés successifs prouvent une résolution ou une réouverture.','Resolution and reopening require two known states in consecutive snapshots.'))
  const task=(count,fr,en)=>{if(count)report.actions.push(action(t(fr,en)+' ('+count+')',lang))}
  task(now.overdue,'Traiter les échéances dépassées','Address overdue cases')
  task(now.reopened,'Vérifier les motifs des réouvertures','Review reasons for reopening')
  task(now.persistent,'Revoir les dossiers ouverts depuis au moins trois relevés','Review cases open across three or more snapshots')
  task(now.added,'Attribuer les nouveaux dossiers ouverts','Assign newly opened cases')
  task(now.missing,'Contrôler le périmètre des dossiers absents','Check coverage of missing cases')
  task(now.returned,'Vérifier le parcours des dossiers de retour après une absence','Review case histories after gaps in coverage')
  task(now.uncertain,'Vérifier les identifiants et les statuts ambigus','Check ambiguous IDs and statuses')
  task(now.noDue,'Préciser les échéances manquantes ou invalides','Check missing or invalid deadlines')
  if(!report.actions.length)report.actions.push(action(t('Planifier le prochain relevé','Schedule the next snapshot'),lang))

  const rows=[]
  const status=x=>x?.lines.length>1?labels.duplicate:x?.label||''
  const add=(a,b)=>{
    const change=b?.change||'missing'
    const priority=b?.overdue?0:b?.change==='reopened'?1:b?.streak>=3?2:b?.status==='unknown'?3:!b?4:b.status==='open'?5:6
    const row=[(b||a).id,labels[change],status(a),status(b),b?.streak||0,b?.lines.join(', ')||'',a?.lines.join(', ')||'',b?.reopens??null]
    if(now.overdue!=null)row.push(b?.due==='?'?t('Illisible','Invalid'):b?.due||'',b?.overdue?labels.overdue:'')
    rows.push({row,priority})
  }
  for(const [key,b] of after)add(before.get(key),b)
  for(const [key,a] of before)if(a.id&&!after.has(key))add(a,null)
  rows.sort((a,b)=>a.priority-b.priority)
  report.table={name:t('Détail du dernier relevé','Latest snapshot details'),headers:[
    'ID',t('Évolution','Change'),t('Statut précédent','Previous status'),t('Statut actuel','Current status'),
    t('Relevés ouverts consécutifs','Consecutive open snapshots'),t('Ligne actuelle','Current row'),
    t('Ligne précédente','Previous row'),t('Réouvertures sans rupture de suivi','Reopenings without a gap'),
    ...(now.overdue==null?[]:[t('Échéance','Due date'),t('Alerte','Alert')])
  ],rows:rows.map(r=>r.row)}
  report.sources=history.map(s=>s.date+' · '+s.source+' · '+s.rows.length+t(' lignes · ',' rows · ')+s.columns.join(' / '))
  return report
}

// The caller owns persistence and determines which aggregate fields may be shared.
export function weekly({t,lang,esc,ic,opt,modal,files},history=[],onSave){
  const title=t('Ajouter un relevé','Add a snapshot')
  if(history.length>=MAX_PERIODS){modal(title,'<p>'+message('full',lang())+'</p>');return}
  const previous=history.at(-1),sheets=[...files()]
  const next=previous?new Date(Date.parse(previous.date)+86400000).toISOString().slice(0,10):''
  modal(title,`<div class="studio wk">
    <p>${previous?t('Dernier relevé','Latest snapshot')+' · '+esc(localDay(previous.date,lang())):t('Commencez par le relevé le plus ancien. Chaque ajout permettra de suivre les mêmes dossiers dans le temps.','Start with the oldest snapshot. Add later snapshots to track the same cases over time.')}</p>
    <div class="wk-file">
      <label class="light filepick">${ic('upload')} ${t('Choisir un fichier','Choose file')}<input type="file" id="wkFile" accept=".xlsx,.csv,.tsv"></label>
      <span class="hint" id="wkInfo" role="status">Excel, CSV, TSV · 12 ${t('Mo','MB')}</span>
    </div>
    <div class="two">
      <label>${t('Fichier et feuille','File and sheet')}<select id="wkSheet"></select></label>
      <label>${t('Date du relevé','Snapshot date')}<input type="date" id="wkDate" ${next?'min="'+esc(next)+'"':''} required></label>
    </div>
    <div class="wk-config"></div>
    <div id="wkIssue" class="issue" role="alert"></div>
    <p class="hint wk-note">${ic('lock')}${t('Ce projet conserve localement la date, la source, les identifiants, les statuts, les numéros de ligne et les échéances choisies. Le fichier original reste sur votre appareil.','This project stores the date, source, IDs, statuses, row numbers and selected deadlines locally. The original file stays on this device.')}</p>
    <button class="primary" type="button" id="wkSave" disabled>${ic('check')} ${t('Enregistrer le relevé','Save snapshot')}</button>
  </div>`,true)
  const root=document.querySelector('#dialog .wk')
  const $=q=>root.querySelector(q)
  const picker=$('#wkFile'),save=$('#wkSave'),source=$('#wkSheet'),date=$('#wkDate')
  const config=$('.wk-config'),issue=$('#wkIssue'),info=$('#wkInfo')
  const current=()=>sheets[+source.value]
  const choices=new Map(previous?.labels||[])
  let saving=false,reading=false
  const label=(title,id,items)=>`<label>${title}<select id="${id}">${items}</select></label>`
  function fail(err){issue.textContent=message(err.message||'file',lang())}
  function showSheet(){
    issue.textContent=''
    save.disabled=true
    const s=current()
    if(!s){config.innerHTML='';return}
    const auto=guess(s.headers),column=(name,fallback)=>s.headers.indexOf(name)>=0?s.headers.indexOf(name):fallback
    const id=column(previous?.columns[0],auto.id??0)
    const status=column(previous?.columns[1],auto.status??(id===0?1:0))
    const due=column(previous?.columns[2],-1)
    const columns=selected=>s.headers.map((h,i)=>opt(i,h,selected)).join('')
    config.innerHTML=`<div class="wk-fields">
      ${label(t('Identifiant','Case ID'),'wkID',columns(id))}
      ${label(t('Statut','Status'),'wkStatus',columns(status))}
      ${label(t('Échéance facultative','Optional due date'),'wkDue',opt(-1,t('Aucune','None'),due)+columns(due))}
      </div>
      <p class="hint" id="wkDueHint"></p>
      <div id="wkClasses"></div>`
    $('#wkStatus').onchange=mapStatuses
    $('#wkID').onchange=$('#wkDue').onchange=refresh
    mapStatuses()
  }
  function mapStatuses(){
    const col=+$('#wkStatus').value
    const box=$('#wkClasses'),counts=new Map()
    for(const row of current().rows){
      const s=text(row[col])
      if(s.length>256||counts.size>MAX_LABELS){
        box.innerHTML='';save.disabled=true
        return fail(Error(s.length>256?'length':'status'))
      }
      if(s)counts.set(s,(counts.get(s)||0)+1)
    }
    const names=[...counts.keys()]
    if(counts.size>MAX_LABELS){box.innerHTML='';save.disabled=true;return fail(Error('status'))}
    const categories=[['open',t('Ouvert','Open')],['closed',t('Clos','Closed')],['unknown',t('À vérifier','Review')]]
    box.innerHTML=`<h3>${t('Confirmez les statuts','Confirm status meanings')}</h3>
      <div class="statusGrid">${names.map((s,i)=>{
        if(!choices.has(s))choices.set(s,defaultStatus(s))
        return label(`<span>${esc(s)} <small>${counts.get(s)}</small></span>`,'wkClass'+i,categories.map(([key,name])=>opt(key,name,choices.get(s))).join(''))
      }).join('')}</div>
      <p class="hint" id="wkCount"></p>`
    box.onchange=e=>{choices.set(names[Number(e.target.id.slice(7))],e.target.value);refresh()}
    refresh()
  }
  function selected(){
    return weeklySnapshot(current(),{date:date.value,id:+$('#wkID').value,status:+$('#wkStatus').value,due:+$('#wkDue').value,classes:choices})
  }
  function refresh(){
    issue.textContent=''
    save.disabled=true
    const preview=$('#wkCount')
    if(!preview)return
    preview.textContent=''
    $('#wkDueHint').textContent=+$('#wkDue').value<0?'':t('Un dossier ouvert est en retard si sa date limite précède celle du relevé. Formats acceptés · JJ/MM/AAAA et AAAA-MM-JJ.','Open cases are overdue if due before the snapshot date. Supported formats · DD/MM/YYYY and YYYY-MM-DD.')
    try{
      const indexes=[$('#wkID'),$('#wkStatus'),$('#wkDue')].map(el=>+el.value)
      if(new Set(indexes).size!==3)throw Error('columns')
      if(previous&&date.value&&date.value<=previous.date)throw Error('order')
      const sheet=current()
      const counts={open:0,closed:0,unknown:0}
      const ids=new Map()
      for(const row of sheet.rows){
        const id=text(row[indexes[0]])
        if(id.length>256)throw Error('length')
        if(!id){counts.unknown++;continue}
        ids.set(id,ids.has(id)?'unknown':choices.get(text(row[indexes[1]]))||'unknown')
      }
      for(const cls of ids.values())counts[cls]++
      preview.textContent=t(`Ouverts · ${counts.open}   Clos · ${counts.closed}   À vérifier · ${counts.unknown}`,
        `Open · ${counts.open}   Closed · ${counts.closed}   Review · ${counts.unknown}`)
      if(!counts.open&&!counts.closed)throw Error('empty')
      save.disabled=saving||reading
    }catch(e){fail(e)}
  }
  function list(index=0){
    source.innerHTML=sheets.length?sheets.map((s,i)=>opt(i,(i+1)+' · '+(s.source||s.name),index)).join(''):opt('',t('Aucun fichier','No file'),'')
    source.disabled=!sheets.length
    showSheet()
  }
  date.onchange=refresh
  source.onchange=showSheet
  picker.onchange=async()=>{
    const file=picker.files[0]
    if(!file||saving||reading)return
    reading=true;save.disabled=true;source.disabled=true;picker.disabled=true
    info.textContent=t('Lecture sur cet appareil…','Reading on this device…')
    try{
      const incoming=await parseFile(file,lang())
      if(!root.isConnected||!root.closest('dialog')?.open)return
      const first=sheets.length
      for(const sheet of incoming)sheets.push({...sheet,source:file.name+(/\.xlsx$/i.test(file.name)?' · '+sheet.name:'')})
      reading=false
      list(first)
    }catch(e){fail(e)}
    finally{
      reading=false;picker.value='';picker.disabled=false
      source.disabled=!sheets.length
      info.textContent='Excel, CSV, TSV · 12 '+t('Mo','MB')
    }
  }
  save.onclick=async()=>{
    if(saving||reading||save.disabled)return
    if(!date.reportValidity())return
    try{
      saving=true;save.disabled=true
      const nextHistory=[...history,selected()]
      const report=weeklyReport(nextHistory,lang())
      await onSave(nextHistory,report)
      if(root.isConnected)root.closest('dialog')?.close()
    }catch(e){
      if(root.isConnected){
        fail(e)
        if($('#wkCount'))save.disabled=false
      }
    }finally{saving=false}
  }
  list()
}
