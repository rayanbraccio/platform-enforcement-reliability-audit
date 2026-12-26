import {cohortProof} from './cohort-proof.mjs'
import {audit} from './assurance.mjs'
import {brief} from './brief.mjs'
import {workload,clarifyDaily} from './workload-followup.mjs'
import {numeric,normalize} from './data.mjs'

// Only a single, explicit target change can inherit a previous cohort.
// No answer from a generative model is ever parsed as source evidence.
export function calc(text,lang='fr',previous=''){
  const grouped=cohortProof(text,lang)
  if(grouped)return grouped
  const flow=workload(text,lang,previous)
  if(flow)return flow
  let b
  const change=text.trim().toLowerCase().match(/^(?:et (?:à |pour |si (?:notre |l[’'])?(?:objectif|cible) (?:passait à|était de|était fixé à) )?|what (?:about |if (?:the |our )?(?:target|goal) (?:is|were|was) )?|(?:objectif|target|goal) *(?:de |of |: *)?)(\d+(?:[,.]\d+)?) *% *[?.!]*$/)
  if(change&&typeof previous==='string'&&previous.match(/%/g)?.length===1){
    const base=audit(previous,lang)
    if(base&&['Objectif et données manquantes','Target and missing data'].includes(base.title)){
      b=audit(previous.replace(/\d+(?:[,.]\d+)? *%/,change[1]+' %'),lang)
      if(b)b.facts.unshift(lang==='fr'?'Même population que dans la demande précédente.':'Same population as the previous request.')
    }
  }
  b??=brief(text,lang)
  const clarification=clarifyDaily(text,lang,b)
  if(clarification)return clarification
  if(b.verified||['Rythme nécessaire','Required pace','Taux global','Overall rate'].includes(b.title))return {b,proof:[b.summary,...b.facts,...b.questions].join(' ')}
  const checked=['Charge de travail','Workload','Évolution','Change','Objectif','Target','Part du total','Share of total'].includes(b.title)
  return {b,proof:checked?[b.summary,...b.facts].join(' '):''}
}

// User-editable summaries. Never include a spreadsheet cell containing free text or a sample ID.
export function overview(tables,lang){
  const t=(fr,en)=>lang==='fr'?fr:en, n=x=>x.toLocaleString(lang,{maximumFractionDigits:3})
  return tables.map(({headers,rows,map},i)=>{
    const parts=[t('Tableau ','Table ')+(i+1)+' · '+n(rows.length)+t(' lignes',' rows')]
    for(let j=0;j<headers.length&&parts.length<10;j++){
      const label=headers[j].trim().slice(0,65)
      if(!label||map?.id===j||/\b(id|ids|identifiant|code|postal|phone|tel|email|telephone|numero|reference|date|annee|year|zip|account|compte|iban|ref)\b/.test(normalize(label)))continue
      let min=Infinity,max=-Infinity,total=0,count=0,skip=false,unit
      for(const row of rows){
        const raw=String(row[j]??'').trim()
        if(!raw)continue
        const u=raw.match(/[%€$£]/)?.[0]||''
        const x=numeric(raw.replace(/%$/,''))
        if(x==null||!Number.isFinite(x)||Math.abs(x)>1e12||unit!=null&&u!==unit){skip=true;break}
        unit=u;min=Math.min(min,x);max=Math.max(max,x);total+=x;count++
      }
      if(!skip&&count>=2)parts.push(label+' · n='+n(count)+' · min '+n(min)+unit+' · max '+n(max)+unit+t(' · moyenne simple ',' · simple mean ')+n(total/count)+unit)
    }
    if(parts.length===1)parts.push(t('Aucune mesure numérique utilisable.','No usable numeric measure.'))
    return parts.join('\n')
  }).join('\n\n')
}

export function asTable(text){
  const lines=text.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  if(lines.length<2)return ''
  for(const re of [/\t+/,/\s*;\s*/,/\s*\|\s*/,/\s{2,}/,/\s*,\s*/,/\s+/]){
    const rows=lines.map(l=>l.split(re))
    if(rows[0].length>=2&&rows[0].length<=30&&rows.every(r=>r.length===rows[0].length)){
      return rows.map(row=>row.map(x=>x.trim()).join('\t')).join('\n')
    }
  }
  return ''
}

export async function picture(file){
  // Re-encode to strip EXIF and avoid sending the original file or file name.
  const source=new Image(),url=URL.createObjectURL(file)
  try{
    source.src=url;await source.decode()
    const w=source.naturalWidth,h=source.naturalHeight
    if(!w||!h||w*h>40000000||Math.max(w,h)>24000)throw Error('image')
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
    for(const max of [1440,1120,900]){
      const scale=Math.min(1,max/Math.max(w,h))
      canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high'
      ctx.drawImage(source,0,0,canvas.width,canvas.height)
      const image=canvas.toDataURL('image/jpeg',.89)
      if(image.startsWith('data:image/jpeg;base64,')&&image.length<=1200000)return image
    }
    throw Error('image')
  }finally{URL.revokeObjectURL(url)}
}

// Best effort, local and per request. Review the exact transformed payload before approval.
export function maskRequest(data){
  const tokens=new Map()
  const token=(kind,value)=>{
    const key=kind+'|'+value.toLowerCase()
    if(!tokens.has(key))tokens.set(key,'['+kind+'-'+(tokens.size+1)+']')
    return tokens.get(key)
  }
  const clean=s=>s
    .replace(/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}/gu,m=>token('EMAIL',m))
    .replace(/(?<!\w)(?:(?:\+|00)\d{1,3}[\s().-]?(?:\(0\))?|0)[\d ().-]{7,20}\d(?!\w)|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/g,m=>m.replace(/\D/g,'').length>=9?token('TEL',m):m)
    .replace(/(\b(?:id|identifiant|r[eé]f(?:[eé]rence)?|reference|ticket|compte|dossier|case|account)\b\s*[:=#-]?\s*|#)([\w-]*\d[\w-]*)\b/gi,(_,label,id)=>label+token('ID',id))
  const {image,...out}=data
  for(const name of ['question','transcript','history','proof'])if(out[name])out[name]=clean(out[name])
  return out
}
