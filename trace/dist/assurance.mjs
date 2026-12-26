// Rules shared with simulations. A count is eligible only inside an explicit cohort.
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9
const lex=lang=>({
 t:(fr,en)=>lang.startsWith('fr')?fr:en,
 n:x=>x.toLocaleString(lang,{maximumFractionDigits:2}),
 pct:x=>x.toLocaleString(lang,{maximumFractionDigits:2})+' %'
})
function result(title,summary,facts,actions,questions=[]){
 return {title,summary,facts,actions,questions,draft:[summary,...facts,...questions,...actions].join('\n'),verified:true}
}

// Handle a minimum percentage, integer sample, and disjoint unobserved subset.
export function bounds(total,yes,unknown,goal,lang='fr',timing=''){
 if(![total,yes,unknown].every(count)||!total||yes+unknown>total||!Number.isFinite(goal)||goal<0||goal>100||!/^\d+(?:\.\d{1,4})?$/.test(String(goal)))return null
 const {t,n,pct}=lex(lang)
 // Basis 1/10000 percentage point. Round only the final display.
 const required=Math.ceil(total*Math.round(goal*1e4)/1e6)
 const lower=100*yes/total,upper=100*(yes+unknown)/total
 const need=required-yes
 const verdict=need<=0?t('Objectif atteint','Target met'):need>unknown?t('Objectif impossible sur ce relevé','Target impossible in this snapshot'):t('Objectif encore indéterminé','Target still uncertain')
 const summary=verdict+t(`. Le taux se situe entre ${pct(lower)} et ${pct(upper)}.`,`. The rate lies between ${pct(lower)} and ${pct(upper)}.`)
 const facts=[
   t(`${n(yes)} cas confirmés sur ${n(total)}. Au mieux, ${n(yes+unknown)} si les ${n(unknown)} inconnus sont tous favorables.`,`${n(yes)} confirmed out of ${n(total)}. At most ${n(yes+unknown)} if all ${n(unknown)} unknowns are favourable.`),
   t(`Il faut au moins ${n(required)} cas favorables pour atteindre ${pct(goal)}.`,`At least ${n(required)} favourable cases are needed to reach ${pct(goal)}.`)
 ]
 if(need>0&&need<=unknown)facts.push(t(`Au moins ${n(need)} des ${n(unknown)} inconnus doivent être favorables.`,`At least ${n(need)} of the ${n(unknown)} unknowns must be favourable.`))
 if(need>unknown)facts.push(t(`Même dans le meilleur cas, il manque ${n(need-unknown)} cas favorable${need-unknown>1?'s':''}.`,`Even in the best case, the gap is ${n(need-unknown)} case${need-unknown>1?'s':''}.`))
 const actions=[unknown?t('Retrouvez les statuts manquants par identifiant, à la date du relevé.','Recover missing statuses by ID as of the snapshot date.'):t('Vérifiez que chaque cas est compté une seule fois.','Verify each case is counted once.')]
 if(timing){
  facts.push(t(`Le relevé ne prouve pas une réactivation sous ${timing} h. Une tâche cochée ne date pas la remise en service.`,`The snapshot cannot prove reactivation within ${timing} h. A checked task does not date the reactivation.`))
  actions.push(t('Rapprochez pour chaque compte les horodatages de la décision et de la réactivation effective, avec leur fuseau horaire.','Match the decision and actual reactivation timestamps for each account, including time zones.'))
 }
 return result(t('Objectif et données manquantes','Target and missing data'),summary,facts,actions)
}

// Direct standardisation using period 1 weights. Groups must be mutually exclusive.
export function mix(groups,lang='fr'){
 if(groups.length<2||groups.length>100||new Set(groups.map(g=>String(g[0]).trim().toLowerCase())).size!==groups.length)return null
 let a=0,b=0,c=0,d=0,stdSum=0,down=true,up=true
 const {t,n,pct}=lex(lang),facts=[]
 for(const [label,x,y,z,w] of groups){
  if(!String(label).trim()||![x,y,z,w].every(count)||!y||!w||x>y||z>w)return null
  a+=x;b+=y;c+=z;d+=w;stdSum+=y*z/w
  const delta=BigInt(z)*BigInt(y)-BigInt(x)*BigInt(w)
  down&&=delta<0n;up&&=delta>0n
  facts.push(`${label} · ${n(x)}/${n(y)} (${pct(x/y*100)}) → ${n(z)}/${n(w)} (${pct(z/w*100)}).`)
 }
 const old=a/b*100,now=c/d*100,adj=stdSum/b*100
 const reversal=(now>old&&down)||(now<old&&up)
 const change=v=>(v>0?'+':'')+n(v)+' pt'
 const summary=t(`Taux global de ${pct(old)} à ${pct(now)} (${change(now-old)}). À répartition initiale constante, la deuxième période atteint ${pct(adj)} (${change(adj-old)}).`,`Overall rate from ${pct(old)} to ${pct(now)} (${change(now-old)}). At the initial mix, period two reaches ${pct(adj)} (${change(adj-old)}).`)
 if(reversal)facts.unshift(down?t('Paradoxe de Simpson. Le taux global augmente alors qu’il baisse dans chaque groupe.','Simpson’s paradox. The overall rate increases even though it falls in every group.'):t('Paradoxe de Simpson. Le taux global baisse alors qu’il augmente dans chaque groupe.','Simpson’s paradox. The overall rate falls even though it increases in every group.'))
 facts.push(t(`Totaux de ${n(a)}/${n(b)} puis ${n(c)}/${n(d)}. Le taux ajusté applique les taux de la seconde période aux volumes de la première.`,`Totals of ${n(a)}/${n(b)} then ${n(c)}/${n(d)}. Adjusted rate applies second-period rates to first-period volumes.`))
 return result(t('Effet de structure','Mix effect'),summary,facts,[t('Vérifiez que les groupes sont comparables et sans chevauchement. Suivez chaque groupe et le taux ajusté avant de conclure sur la performance.','Check that groups are comparable and disjoint. Track each group and the adjusted rate before concluding on performance.')])
}

const one=(s,re)=>{
 const all=[...s.matchAll(re)]
 return all.length===1?Number(all[0][1].replace(',','.')):null
}
export function audit(raw,lang='fr'){
 const s=String(raw).slice(0,24000).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ')
 const {t}=lex(lang)
 const uncertain=q=>result(t('Vérification nécessaire','Check required'),t('Les données ne permettent pas une conclusion fiable.','The data do not support a reliable conclusion.'),[],[t('Vérifiez le périmètre et les effectifs.','Verify the scope and counts.')],[q])
 const bad=/[−-]\d|\d[.,]\d(?!\d* *%)|\d \d{3}\b|\b(?:environ|approximativement|about|around|roughly|approx)\b/.test(s.replace(/\d+[.,]\d+ *%/g,''))
 // A resolved status is evidence of an outcome, never of the elapsed time.
 if(/\b(?:dossiers?|cas|tickets?|cases?)\b/.test(s)&&/\b(?:absents?|manquants?|inconnus?|missing|unknown|unobserved|unaccounted)\b/.test(s)&&/\b(?:resolus?|clos|fermes?|resolved|closed)\b/.test(s)&&s.includes('%')){
  const total=one(s,/\b(\d+) (?:dossiers?|tickets?|cases?|cas)\b(?! (?:resolus?|clos|fermes?|ouverts?|absents?|manquants?|inconnus?|open|resolved|closed|missing|unknown)\b)/g)
  const yes=one(s,/\b(\d+) (?:(?:dossiers?|tickets?|cases?|cas) )?(?:(?:sont|ont ete|are|were) )?(?:resolus?|clos|fermes?|resolved|closed)\b/g)
  const no=one(s,/\b(\d+) (?:(?:dossiers?|tickets?|cases?|cas) )?(?:(?:sont|restent|are|were|remain) )?(?:(?:toujours|encore|still) )?(?:ouverts?|open)\b/g)
  const missing=one(s,/\b(\d+) (?:(?:dossiers?|tickets?|cases?|cas) )?(?:(?:sont|are|were) )?(?:absents?|manquants?|inconnus?|missing|unknown|unobserved|unaccounted)\b/g)
  const goal=one(s,/\b(\d+(?:[.,]\d+)?) *%/g)
  const hours=one(s,/\b(\d+) *(?:h|heures?|hours?|hrs?)\b/g)
  const goalIsResolution=/\b(?:resolution|resolus?|clos|fermes?|resolved|closed)\b[^.?!]{0,30}\d+ *%|\d+ *%[^.?!]{0,48}\b(?:resolus?|clos|fermes?|resolved|closed)\b/.test(s)
  if(!bad&&goalIsResolution&&!/(?:plus de|more than|moins de|less than|at most|au plus|maximum|strictement|[<>]) *\d/.test(s)&&[total,yes,no,missing,goal].every(v=>v!==null)&&total===yes+no+missing){
   const b=bounds(total,yes,missing,goal,lang)
   if(b){
    const timed=hours||/\b(?:delai|hours?|heures?|jours?|minutes?|days?|sla|within|sous|a temps|on time)\b/.test(s)
    const delay=hours&&!/\d *h *\d/.test(s)?' '+hours+' h':''
    const facts=[...b.facts]
    if(timed){
     facts.push(t('Ces bornes mesurent la résolution sans condition de délai. Pour le respect du délai'+delay+', il faut les horodatages de départ et de résolution de chaque dossier.','These bounds measure resolution regardless of elapsed time. The deadline'+delay+' needs a start and resolution timestamp for each case.'))
     b.actions.push(t('Rapprochez les horodatages par identifiant avant de conclure sur le délai.','Match timestamps by case ID before drawing a conclusion about time.'))
    }
    return result(b.title,t('Résolution hors critère de délai. ','Resolution regardless of timing. ')+b.summary,facts,b.actions)
   }
  }
  return uncertain(t('Précisez le total, les dossiers résolus, ouverts et absents, ainsi que l’objectif minimal de résolution.','Confirm the total, resolved, open and missing counts and minimum resolution target.'))
 }
 if(/\b(?:absents?|manquants?|inconnus?|missing|unknown|unobserved|unaccounted|not found)\b/.test(s)&&/\b(?:comptes?|accounts?)\b/.test(s)&&/%/.test(s)){
  const total=one(s,/\b(\d+) (?:comptes?|accounts?)\b(?! (?:actifs?|bloques?|absents?|inconnus?|manquants?|active|blocked|missing|unknown|(?:are |were |sont )(?:active|blocked|missing|unknown|actifs?|bloques?)))/g)
  const yes=one(s,/\b(\d+) (?:(?:comptes?|accounts?) )?(?:(?:are|were|sont) )?(?:actifs?|active)\b/g)
  const no=one(s,/\b(\d+) (?:(?:comptes?|accounts?) )?(?:(?:are|were|sont|still|encore) )?(?:bloques?|blocked|inactive|inactifs?)\b/g)
  const missing=one(s,/\b(\d+) (?:(?:comptes?|accounts?) )?(?:(?:are|were|sont) )?(?:absents?|manquants?|inconnus?|missing|unknown|unobserved|unaccounted|not found)\b/g)
  const goal=one(s,/\b(\d+(?:[.,]\d+)?) *%/g)
  const h=one(s,/\b(\d+) *(?:h|heures?|hours?|hrs?)\b/g)
  const linked=/(?:vise|objectif|target|goal|at least|au moins|minimum|cible).{0,55}%/.test(s)&&/(?:\d *%[^.?!]{0,40}\b(?:actifs?|active)\b|\b(?:activation|actifs?|active)\b[^.?!]{0,25}\d+ *%)/.test(s)
  if(!bad&&linked&&!/(?:plus de|more than|moins de|less than|at most|au plus|maximum|strictement|[<>]) *\d/.test(s)&&[total,yes,no,missing,goal].every(v=>v!==null)&&total===yes+no+missing){
   const b=bounds(total,yes,missing,goal,lang,h?String(h):'')
   if(b)return b
  }
  return uncertain(t('Quel est le total, combien de comptes sont actifs, bloqués ou inconnus, et quel est le seuil minimal d’activité ?','What are the total, active, blocked and unknown counts and the minimum active rate?'))
 }
 const markers=[...s.matchAll(/\b(?:semaines?|weeks?|periods?|periodes?|mois|months?|s|w|p) *([123])\b/g)]
 if(markers.length>=2&&/\b(?:conformes?|compliant|passed|compliance)\b/.test(s)&&/\b(?:sur|out of|of)\b|\d *\//.test(s)){
  const ask=()=>uncertain(t('Pouvez-vous donner, pour chaque période et chaque groupe, le nombre conforme et le nombre total ?','Could you give compliant and total counts for each period and group?'))
  if(bad||markers.length!==2||markers[0][1]!=='1'||markers[1][1]!=='2')return ask()
  const extract=part=>{
   const rows=new Map()
   const re=/\b(simples?|easy|complex(?:es)?|standard|difficult|routine|[ab])\b *(?:(?:dossiers?|cases?|group|requests?) *)?[:=–-]? *(\d+) *(?:(?:sont |were |are )?(?:conformes?|compliant|passed) *)?(?:sur|out of|of|\/) *(\d+)(?!\d| *%)/g
   const all=[...part.matchAll(re)]
   if(all.length!==[...part.matchAll(/(?:\b(?:sur|out of|of) |\/ *)\d+/g)].length)return rows
   for(const [,label,x,y] of all){
    const key=label.replace(/^(simple|complex)(?:s|es)$/,'$1')
    if(rows.has(key))return new Map()
    rows.set(key,[+x,+y])
   }
   return rows
  }
  const a=extract(s.slice(markers[0].index,markers[1].index)),b=extract(s.slice(markers[1].index))
  if(a.size!==b.size||[...a.keys()].some(k=>!b.has(k)))return ask()
  const names={simple:t('Simples','Simple'),complex:t('Complexes','Complex')}
  return mix([...a].map(([k,v])=>[names[k]||k.toUpperCase(),...v,...b.get(k)]),lang)||ask()
 }
 return null
}
