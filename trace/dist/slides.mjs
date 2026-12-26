// Browser-side PowerPoint export. All text, charts, tables and logo paths remain editable.
const INK='18191E', TEAL='3847F9', MINT='CED3FF', MUTED='60647A', WHITE='FFFFFF'
const EDGE=.72, WIDTH=13.33333-2*EDGE, FONT='Arial'
const MIME='application/vnd.openxmlformats-officedocument.presentationml.presentation'

// Only XML 1.0 text is accepted by PowerPoint. Preserve supplementary characters.
const clean = value => String(value??'').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').trim()
const flat = value => clean(value).replace(/\s+/gu,' ')
const glyph = c => /[\s.,:;!|ilIjtfr’'()\[\]]/u.test(c) ? .35 : /[mwMW@%]/u.test(c) ? .97 :
  /[A-ZÀ-Þ]/u.test(c) ? .78 : /[^\u0000-\u024f\u2000-\u206f]/u.test(c) ? 1.1 : .6

// Conservative widths in em, without relying on fonts installed on the user's device.
function wrap(value,width,size,limit=1){
  const max=width*72/size, lines=[]
  for(const p of clean(value).split(/[\r\n]+/)){
    let row='', length=0
    for(const word of p.split(/\s+/u)){
      if(!word) continue
      let n=0
      for(const c of word) n+=glyph(c)
      if(row&&length+n+.35>max){ lines.push(row); row=''; length=0 }
      if(lines.length>=limit) return lines.concat('…')
      if(row){ row+=' '; length+=.35 }
      for(const c of word){
        if(length+glyph(c)>max){
          lines.push(row)
          if(lines.length>=limit) return lines.concat('…')
          row=''; length=0
        }
        row+=c
        length+=glyph(c)
      }
    }
    if(row) lines.push(row)
    if(lines.length>limit) break
  }
  return lines
}
function clipped(lines,limit){
  if(lines.length<=limit) return lines.join('\n')
  const rows=lines.slice(0,limit)
  rows[limit-1]=[...rows[limit-1]].slice(0,-2).join('').trimEnd()+'…'
  return rows.join('\n')
}
function text(slide,value,x,y,w,h,size,options={}){
  const str=clean(value)
  if(!str) return
  slide.addText(str,{x,y,w,h,fontFace:FONT,fontSize:size,color:INK,margin:0,align:'left',
    valign:'middle',paraSpaceAfter:0,paraSpaceBefore:0,fit:'shrink',breakLine:false,...options})
}
function fit(slide,value,x,y,w,h,start,min,lines,options={}){
  let size=start, rows
  do {
    rows=wrap(flat(value),w,size,lines)
    if(rows.length<=lines||size===min) break
    size=Math.max(min,size-1)
  } while(true)
  text(slide,clipped(rows,lines),x,y,w,h,size,options)
}
function rule(slide,x,y,w,color){
  slide.addShape('line',{x,y,w,h:0,line:{color,width:.85}})
}

// Three native vector pieces retain the logo and link on all slides.
function mark(slide,x,y,d,url,dark=false){
  const palette=Array(3).fill(dark?'FFFFFF':'3847F9')
  const curve=(a,b,c,h)=>Array.from({length:16},(_,i)=>{
    const t=(i+1)/16,u=1-t
    return a.map((n,k)=>u*u*u*n+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*h[k])
  })
  const paths=[
   [[1,16],[1,8],[32,8],[32,16],[1,16]],
   [[6,0],[15,0],[15,31],...curve([15,31],[15,37],[17,37],[21,35]),[21,43],...curve([21,43],[10,46],[6,42],[6,34]),[6,0]],
   [[23,8],[32,8],[32,13],...curve([32,13],[35,8],[41,6],[47,8]),[44,17],...curve([44,17],[36,15],[33,19],[33,25]),[33,44],[23,44],[23,8]]
  ]
  paths.forEach((path,i)=>slide.addShape('custGeom',{x,y,w:d,h:d,points:path.map(([a,b])=>({x:a*d/48,y:b*d/48})),
    line:{color:palette[i],transparency:100,width:0},fill:{color:palette[i]},hyperlink:{url,tooltip:'Trace'}}))
}

function narrative(sections,t,chat){
  const parts=[], subset=chat?sections.slice(-12):sections.slice(0,12)
  let partial=subset.length<sections.length
  for(const {heading,body} of subset){
    let raw=String(body??'')
    // chatReport separates the user's request from Trace's reply with a blank line.
    const split=chat?raw.indexOf('\n\n'):-1
    if(split>0){
      const request=wrap(t('Vous','You')+'  ·  '+flat(raw.slice(0,split)),WIDTH-.78,18,3)
      if(request.length>3) partial=true
      raw=clipped(request,3)+'\nTrace  ·  '+raw.slice(split+2)
    }
    const lines=wrap(raw.slice(0,10000),WIDTH-.78,18,18)
    if(!lines.length) continue
    if(lines.length>18||raw.length>10000){
      partial=true
      lines.splice(0,lines.length,...clipped(lines,18).split('\n'))
    }
    const chunk=lines.length>9?Math.ceil(lines.length/2):9
    for(let i=0;i<lines.length;i+=chunk){
      const rows=lines.slice(i,i+chunk)
      parts.push({heading:flat(heading)+(i?t('  ·  suite','  ·  continued'):''),rows,cost:rows.length+2})
    }
  }
  // Pack short sections together and dedicate a full page to longer passages.
  const pages=[]
  for(const part of parts){
    let page=pages.at(-1)
    if(!page||page.length===3||page.reduce((s,p)=>s+p.cost,part.cost)>11) {
      page=[]; pages.push(page)
    }
    page.push(part)
  }
  return {pages,partial}
}

export async function slides(report){
  const {default:PptxGenJS}=await import('./vendor/pptx/pptxgen.mjs')
  const {kpis=[],sections=[],bars=[],actions=[],table,sources=[],kind}=report
  const fr=report.lang==='fr',t=(a,b)=>fr?a:b
  const locale=t('fr-FR','en-US'),url='https://trace.nurturingravioli64.chatgpt.site/?lang='+t('fr','en')
  const brand=t('Exporté avec Trace','Exported with Trace')
  const fmt=value=>typeof value==='number'?value.toLocaleString(locale,{maximumSignificantDigits:15}):flat(value)
  const date=new Date(report.created)
  const stamp=Number.isFinite(date.getTime())?date.toLocaleDateString(locale,{dateStyle:'long'}):''
  const label={
    chat:t('Conversation','Conversation'),audit:t('Qualité des données','Data quality'),
    compare:t('Comparaison','Comparison'),overview:t('Vue d’ensemble','Overview'),template:t('Modèle','Template')
  }[kind]||'Trace'
  const deck=new PptxGenJS()
  deck.layout='LAYOUT_WIDE'
  deck.author='Trace'
  deck.company='Trace'
  deck.subject=label
  deck.title=flat(report.title)||label
  deck.theme={headFontFace:FONT,bodyFontFace:FONT,lang:locale}

  function page(eyebrow,title){
    const slide=deck.addSlide()
    slide.background={color:WHITE}
    text(slide,eyebrow.toUpperCase(),EDGE,.48,7,.25,12,{color:TEAL,bold:true,charSpacing:1.55})
    text(slide,stamp,8.2,.48,WIDTH+EDGE-8.2,.25,12,{color:MUTED,align:'right'})
    fit(slide,title,EDGE,.89,WIDTH,.63,32,20,1,{bold:true})
    return slide
  }
  function note(slide,s){
    fit(slide,s,EDGE,6.17,WIDTH,.35,13,11,1,{color:MUTED})
  }

  const cover=deck.addSlide()
  cover.background={color:INK}
  const top=kpis.length ? .72 : 1.5
  text(cover,[label,stamp].filter(Boolean).join('     /     ').toUpperCase(),EDGE,top,9,.31,13,
    {color:MINT,bold:true,charSpacing:1.15})
  mark(cover,9.96,top+.37,2.52,url,true)
  fit(cover,deck.title,EDGE,top+.56,8.8,1.94,48,29,2,{color:WHITE,bold:true})
  fit(cover,report.subtitle,EDGE,top+2.67,8.8,.89,18,15,2,{color:'D4E7E8'})
  if(kpis.length){
    rule(cover,EDGE,4.59,WIDTH,'3B555B')
    const width=WIDTH/kpis.length
    kpis.forEach(({label,value,note},i)=>{
      const x=EDGE+i*width,w=width-.21
      fit(cover,label,x,4.86,w,.31,14,11,1,{color:'CCE0E4'})
      fit(cover,fmt(value),x,5.25,w,.68,33,16,1,{color:MINT,bold:true})
      fit(cover,note,x,5.99,w,.48,12,11,2,{color:'D4E7E8',valign:'top'})
    })
  }
  const metrics=bars.filter(b=>Number.isFinite(b.value)).slice(0,8)
  if(metrics.length){
    const slide=page(label,flat(report.chartTitle)||t('Indicateurs','Metrics'))
    const values=metrics.map(b=>b.value),low=Math.min(...values,0),high=Math.max(...values,0)
    const span=high-low||1
    const names=metrics.map((b,i)=>clipped(wrap(flat(b.label),3,14),1)||String(i+1))
    if(kind==='overview'&&table?.rows?.length>metrics.length)
      note(slide,t(`Aperçu de ${metrics.length} groupes sur ${fmt(table.rows.length)}. Consultez le classeur Excel pour les détails.`,
        `Showing ${metrics.length} of ${fmt(table.rows.length)} groups. Refer to the Excel workbook for details.`))
    slide.addChart(deck.ChartType.bar,[{name:t('Valeur','Value'),labels:names,values}],{
      x:EDGE,y:1.85,w:WIDTH,h:4.22,barDir:'bar',barGrouping:'clustered',gapSizePct:83,
      showLegend:false,showTitle:false,showValue:true,showBorder:false,
      chartColors:[TEAL],invertedColors:['BA593D'],catAxisOrientation:'maxMin',
      catAxisLabelPos:'low',catAxisLabelFontFace:FONT,catAxisLabelFontSize:14,catAxisLabelColor:INK,
      catAxisLineColor:'B8CDCC',catAxisMajorTickMark:'none',catAxisMinorTickMark:'none',
      catAxisLabelFrequency:1,catAxisLabelRotate:0,
      valAxisMinVal:low<0?low-span*.17:0,valAxisMaxVal:high>0?high+span*.17:low<0?0:1,
      valAxisLabelPos:'none',valAxisLineShow:false,valAxisMajorTickMark:'none',valAxisMinorTickMark:'none',
      catAxisLineShow:true,catAxisLineSize:1,catAxisCrossAt:0,
      valGridLine:{style:'none'},catGridLine:{style:'none'},
      dataLabelFormatCode:'General',dataLabelPosition:'outEnd',dataLabelColor:INK,dataLabelFormatBold:true,
      dataLabelFormatFontFace:FONT,dataLabelFormatFontSize:14
    })
  }

  const {pages,partial}=narrative(sections,t,kind==='chat')
  const copy=t('Extraits de la conversation. Consultez le PDF pour lire la totalité des échanges.',
    'Conversation excerpts. The PDF contains the full conversation.')
  let index=0
  for(const group of pages){
    const single=group.length===1
    const slide=page(label,single&&group[0].heading?group[0].heading:
      kind==='chat'?t('Échanges','Discussion'):t('Points clés','Key findings'))
    let y=1.94
    for(const {heading,rows} of group){
      text(slide,String(++index).padStart(2,'0'),EDGE,y,.55,.37,16,{bold:true,color:TEAL})
      if(!single){
        fit(slide,heading,EDGE+.78,y,WIDTH-.78,.39,19,15,1,{bold:true,color:TEAL})
        y+=.46
      }
      const size=single&&rows.length<=4?22:18
      const value=size>18?clipped(wrap(rows.join('\n'),WIDTH-.78,size,9),9):rows.join('\n')
      const h=single?4.03:rows.length*.35+.05
      text(slide,value,EDGE+.78,y,WIDTH-.78,h,size,{valign:'top'})
      y+=h+.29
    }
    if(partial) note(slide,kind==='chat'?copy:t('Extraits du rapport. Consultez le PDF pour les détails.',
      'Report excerpts. Refer to the PDF for details.'))
  }

  const refs=sources.map(flat).filter(Boolean)
  function grid(name,headers,rows,plan){
    if(!headers.length||(!rows.length&&kind!=='template')) return
    const slide=page(plan?t('Suivi','Follow-up'):t('Données','Data'),name)
    const count=Math.min(6,headers.length), sample=rows.slice(0,7)
    const weights=plan?[.47,.19,.17,.17]:Array(count).fill(1/count)
    const colW=weights.map(w=>w*WIDTH)
    const height=sample.length>5 ? .505 : .64
    let abbreviated=false
    const cells=[headers,...sample].map((row,r)=>Array.from({length:count},(_,i)=>{
      const raw=fmt(row[i])||'—'
      const size=13
      const lines=wrap(raw,colW[i]-.24,size,2)
      if(lines.length>2) abbreviated=true
      return {text:clipped(lines,2),options:{bold:!r||plan&&!i,
        align:typeof row[i]==='number'?'right':'left',color:!r?WHITE:plan&&i===3?TEAL:INK,
        fill:{color:!r?TEAL:r%2?'F1F8F7':WHITE}}}
    }))
    slide.addTable(cells,{x:EDGE,y:1.85,w:WIDTH,colW,rowH:height,
      margin:[.02,.1,.02,.1],fontSize:13,fontFace:FONT,paraSpaceAfter:0,paraSpaceBefore:0,
      border:{type:'none'},autoPage:false,valign:'middle',objectName:plan?'Actions':'Data'})
    const counts=plan
      ? t(`${sample.length} actions sur ${fmt(rows.length)}`,`${sample.length} of ${fmt(rows.length)} actions`)
      : t(`${sample.length} lignes sur ${fmt(rows.length)} et ${count} colonnes sur ${headers.length}`,
          `${sample.length} of ${fmt(rows.length)} rows and ${count} of ${headers.length} columns`)
    const preview=sample.length<rows.length||count<headers.length||abbreviated
      ? t('Aperçu de ','Preview of ')+counts+t('. Consultez le classeur Excel pour les détails.','. See the Excel workbook for details.') : ''
    const sourceLine=refs.join('    /    ')
    if(!plan&&refs.length>0&&refs.length<=2&&wrap(sourceLine,WIDTH,11).length===1) {
      if(preview) text(slide,preview,EDGE,6.01,WIDTH,.25,12,{color:MUTED})
      text(slide,sourceLine,EDGE,6.31,WIDTH,.25,11,{color:TEAL})
      refs.length=0
    } else if (preview) note(slide,preview)
  }
  if(actions.length) grid(t('Plan d’action','Action plan'),[t('Action','Task'),t('Responsable','Owner'),
    t('Échéance','Due date'),t('Statut','Status')],actions.map(a=>[a.task,a.owner,a.due,a.status]),true)
  if(table) grid(flat(table.name)||t('Tableau','Table'),table.headers,table.rows,false)
  if(refs.length){
    const slide=page(label,t('Sources et méthode','Sources and method'))
    refs.slice(0,6).forEach((value,i)=>{
      const y=1.83+i*.69
      text(slide,String(i+1).padStart(2,'0'),EDGE,y,.55,.55,14,{bold:true,color:TEAL})
      fit(slide,value,EDGE+.78,y,WIDTH-.78,.55,16,13,2,{color:INK})
      if(i<Math.min(5,refs.length-1)) rule(slide,EDGE,y+.62,WIDTH,'D9E7E5')
    })
    if(refs.length>6) note(slide,t(`Aperçu de 6 sources sur ${fmt(refs.length)}.`,`Showing 6 of ${fmt(refs.length)} sources.`))
  }
  deck.slides.forEach((slide,i)=>{
    const dark=i===0
    rule(slide,EDGE,6.74,WIDTH,dark?'3B555B':'D6E4E3')
    mark(slide,EDGE,6.956,.285,url,dark)
    text(slide,brand,EDGE+.38,6.941,2.4,.31,12,{bold:true,color:dark?MINT:TEAL,hyperlink:{url,tooltip:'Trace'}})
    text(slide,`${i+1}   /   ${deck.slides.length}`,WIDTH+EDGE-1.6,6.941,1.6,.31,11,
      {align:'right',bold:true,color:dark?'D4E7E8':MUTED})
  })
  return new Blob([await deck.write({outputType:'arraybuffer',compression:true})],{type:MIME})
}
