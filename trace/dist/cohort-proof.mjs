import {impact} from './impact.mjs'

// A row must describe one named population at two ordered times. The separate
// period-first parser in assurance.mjs still handles "Week 1 … Week 2 …".
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const event=String.raw`(?:conformes?|compliant|passed|r[eé]ussites?|success(?:es)?|erreurs?|errors?|retards?|late|[eé]checs?|failures?|r[eé]solus?|resolved|conversions?)`
const fraction=String.raw`(\d+)(?: +(${event}))? *(?:\/| sur | out of | of ) *(\d+)`
const pair=new RegExp(String.raw`^(?:(?:avant|before|de|from) *:? *)?${fraction} *,? *(?:→|->|=>|\b(?:puis|ensuite|then|to|apr[eè]s|after)\b|à) *:? *${fraction}$`,'iu')
const ordered=/(?:→|->|=>|\b(?:puis|ensuite|then|to|après|after)\b| à )/iu
const indicator=[
 [true,/\b(?:conformes?|conformite|compliant|compliance|passed|pass rate)\b/],
 [true,/\b(?:reussites?|succes|success(?:es)?)\b/],
 [true,/\b(?:resolus?|resolved|resolutions?)\b/],
 [true,/\bconversions?\b/],
 [true,/\b(?:a temps|on time|dans les delais)\b/],
 [false,/\b(?:erreurs?|errors?)\b/],
 [false,/\b(?:retards?|late|overdue)\b/],
 [false,/\b(?:echecs?|failures?)\b/]
]
const doubt=/\b(?:environ|presque|approximativement|roughly|approx\w*|around|about|overlap\w*|chevauch\w*|doublons?|duplicates?|non|not|sans|without|inconnu\w*|unknown|manquant\w*|missing|notes?|scores?|ratings?|dates?|moyennes?|averages?)\b|[≈~<>≤≥%]/u
const aggregate=/\b(?:ensemble|all|total|totaux|subtotal|overall|global|globaux|tous|toutes|cumul|dont|including|inclus|included)\b/

function parseRow(s){
  const m=s.match(/^(.{1,60}?) *[:=] *(.+)$/u)||
    s.match(/^(\p{L}[\p{L}\p{M} ’'-]{0,59}?) +((?:(?:avant|before|de|from) +)?\d.*)$/iu)
  if(!m)return null
  const name=m[1].trim(), parts=m[2].match(pair)
  if(!parts||name.endsWith('-')||!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'&()-]*$/u.test(name)||!/\p{L}/u.test(name))return null
  const [,before,a,totalBefore,after,b,totalAfter]=parts
  return {row:{name,before,totalBefore,after,totalAfter},terms:[a,b].filter(Boolean)}
}

export function cohortProof(text,lang='fr'){
  if(typeof text!=='string'||text.length>24000||!ordered.test(text))return null
  const t=(fr,en)=>lang.startsWith('fr')?fr:en
  const rows=[],terms=[],notes=[]
  let malformed=false
  const lines=text.replace(/[^\S\r\n]+/gu,' ').split(/[\r\n;!?]+|\. +|(?<=\d), +(?!après\b|after\b|then\b|puis\b|ensuite\b)(?=\p{L})/iu)
  for(const raw of lines){
    let s=raw.trim().replace(/^[-•*] +/,'').replace(/\.$/,'')
    if(!s)continue
    // Accept a single heading preceding the first row on the same line.
    const heading=!rows.length&&s.match(/^([^:\d]+): *([^:]+:.+)$/u)
    if(heading){
      notes.push(heading[1])
      s=heading[2]
    }
    const item=parseRow(s)
    if(!item){
      // Never silently omit a broken third group or a second set of numbers.
      if(/[\d%/]|(?:^|\s)(?:N\/A|ND|NA|null)\b/i.test(s)||rows.length&&/[:=]/.test(s))malformed=true
      notes.push(s)
      continue
    }
    const label=fold(item.row.name)
    if(aggregate.test(label)||doubt.test(label)||indicator.some(([,re])=>re.test(label)))malformed=true
    terms.push(...item.terms)
    rows.push(item.row)
  }
  if(!rows.length)return null
  const clarify=(summary,question)=>{
    const title=t('Comparaison à préciser','Comparison needs clarification')
    return {b:{title,summary,facts:[],actions:[],questions:[question],draft:summary+'\n'+question},proof:''}
  }
  const format=t('Pouvez-vous indiquer pour chaque groupe distinct le nombre de cas et le total avant, puis après ? Par exemple « Équipe A : 8/10 puis 9/12 ».','Can you give the count and total before and after for each separate group? For example, “Team A: 8/10 then 9/12”.')
  if(rows.length<2||rows.length>20||malformed||doubt.test(fold(notes.join(' ')))){
    return clarify(t('Il faut deux à vingt groupes distincts, sans ligne de total, avec deux relevés complets par groupe.','Use two to twenty separate groups with two complete snapshots per group and no total row.'),format)
  }
  const context=fold([...notes,...terms].join(' '))
  const criteria=indicator.filter(([,re])=>re.test(context))
  // For a plain quality question the numerator is an assumption, surfaced
  // alongside both answers. Never combine different kinds of events.
  const quality=/\b(?:qualite|quality)\b/.test(context)
  if(criteria.length>1||(!criteria.length&&!quality)){
    return clarify(t('Le sens du taux reste ambigu.','The meaning of the rate is unclear.'),
      t('Que compte le premier nombre de chaque fraction, des réussites ou des erreurs ? Précisez un seul indicateur commun à tous les groupes.','Does the first number in each fraction count successes or errors? Use the same metric for all groups.'))
  }
  const higher=criteria[0]?.[0]??true
  const report=impact(rows,lang,higher)
  if(!report.ok)return clarify(report.errors[0],format)
  const assumption=criteria.length===0
    ?t('Je suppose que chaque fraction compte les dossiers conformes sur le total.','I assume each fraction counts compliant cases out of all cases.')
    :higher?t('Je suppose qu’un taux plus élevé est préférable.','I assume a higher rate is better.'):t('Je suppose qu’un taux plus bas est préférable.','I assume a lower rate is better.')
  const summary=report.headline+'. '+report.summary
  const n=x=>x.toLocaleString(lang)
  const totals=t('Tous groupes confondus','All groups')+' · '+n(report.before)+'/'+n(report.totalBefore)+t(' puis ',' then ')+n(report.after)+'/'+n(report.totalAfter)
  const facts=[assumption,totals,...report.evidence,...report.warnings,report.caveat]
  const actions=[report.action]
  const b={title:report.headline,summary,facts,actions,questions:[],verified:true,draft:[summary,...facts,...actions].join('\n')}
  // Keep arbitrary group names out of the trusted proof field. The question
  // and transcript follow the usual separate preview and masking flow.
  const safe=impact(rows.map((row,i)=>({...row,name:'G'+(i+1)})),lang,higher)
  const order=t('Groupes numérotés dans l’ordre de saisie.','Groups numbered in input order.')
  const proof=[summary,assumption,totals,order,...safe.evidence,...safe.warnings,safe.caveat,safe.action].join('\n')
  return {b,proof,cohort:true,comparison:report}
}
