import {brief} from './brief.mjs'
import {numeric,normalize} from './data.mjs'

export function calc(text,lang){
  const b=brief(text,lang)
  if(['Rythme nécessaire','Required pace','Taux global','Overall rate'].includes(b.title))return {b,proof:[b.summary,...b.facts,...b.questions].join(' ')}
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
