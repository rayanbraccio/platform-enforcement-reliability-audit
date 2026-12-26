// Direct standardisation. Counts must refer to the same event, measured in
// disjoint groups. Change the group rates first, then the group weights.
const fields=['before','totalBefore','after','totalAfter']
const count=x=>typeof x==='string'&&/^\d+$/.test(x.trim())?Number(x):x
const valid=x=>Number.isSafeInteger(x)&&x>=0
const pct=(x,total)=>total?(100*x)/total:null
const ceil=(a,b)=>Number((a+b-1n)/b)
function gcd(a,b){
 while(b)[a,b]=[b,a%b]
 return a
}
// Avoid Infinity/Infinity for unlike denominators across many groups.
function ratio(a,b){
 if(Number.isFinite(Number(a))&&Number.isFinite(Number(b)))return Number(a)/Number(b)
 return Number((a<<256n)/b)/2**256
}
function lex(lang){
 const fr=lang.startsWith('fr')
 const format=new Intl.NumberFormat(fr?'fr-FR':'en-US',{maximumFractionDigits:2})
 const n=x=>format.format(x)
 const t=(a,b)=>fr?a:b
 const percent=x=>x==null?'—':(x>0&&x<.01?'<'+n(.01):x>99.99&&x<100?'>'+n(99.99):n(x))+t(' %','%')
 const points=x=>x&&Math.abs(x)<.01?t((x>0?'hausse':'baisse')+' de moins de 0,01 pt',(x>0?'rise':'fall')+' of less than 0.01 pp')
   :(x>0?'+':x<0?'−':'')+n(Math.abs(x))+t(' pt',' pp')
 return {n,t,percent,points}
}

function check(input,t){
 const names=new Map(),errors=[],rows=[]
 if(!Array.isArray(input)||!input.length)return {errors:[t('Ajoutez un groupe et ses résultats sur les deux périodes.','Add a group and its counts for both periods.')]}
 for(const [index,entry] of input.entries()){
  const line=t('Ligne ','Row ')+(index+1)+' · '
  const name=typeof entry?.name==='string'?entry.name.trim().replace(/\s+/gu,' '):''
  const key=name.normalize('NFKC').toLowerCase()
  if(!name)errors.push(line+t('Donnez un nom au groupe.','Enter a group name.'))
  else if(names.has(key))errors.push(line+t('Ce groupe figure déjà à la ligne ','This group is already on row ')+names.get(key)+'.')
  else names.set(key,index+1)
  const values=fields.map(k=>count(entry?.[k]))
  if(!values.every(valid)){
   errors.push(line+t('Entrez quatre nombres entiers positifs ou nuls. Une case vide ne vaut pas zéro.','Enter four non-negative whole numbers. A blank cell is not zero.'))
   continue
  }
  const [before,totalBefore,after,totalAfter]=values
  if(before>totalBefore||after>totalAfter)errors.push(line+t('Le nombre de cas dépasse le total de la période.','The event count exceeds its period total.'))
  else if(!totalBefore&&!totalAfter)errors.push(line+t('Ce groupe est vide aux deux périodes. Retirez-le ou renseignez les volumes.','This group is empty in both periods. Remove it or add the volumes.'))
  rows.push({index,name,before,totalBefore,after,totalAfter})
 }
 if(errors.length)return {errors}
 const totals=Object.fromEntries(fields.map(key=>[key,rows.reduce((s,row)=>s+row[key],0)]))
 if(!Object.values(totals).every(valid))errors.push(t('Les totaux dépassent la précision numérique prise en charge.','Totals exceed the supported integer range.'))
 if(!totals.totalBefore||!totals.totalAfter)errors.push(t('Chaque période doit comporter au moins une observation.','Both periods need at least one observation.'))
 return {rows,totals,errors}
}

// At fixed denominators, changing one current record shifts the standardised
// count by totalBefore / totalAfter in that group. Largest leverage first is
// the minimum possible number of changes, not a forecast of likely errors.
function sensitivity(rows,score,scale,{n,t}){
 if(score===0n)return null
 const plan=[],down=score>0n
 let need=down?score:-score,minimum=0
 const ordered=rows.slice().sort((x,y)=>Number(BigInt(y.totalBefore)*BigInt(x.totalAfter)-BigInt(x.totalBefore)*BigInt(y.totalAfter)))
 for(const {name,index,totalBefore,totalAfter,after} of ordered){
  const available=down?after:totalAfter-after
  if(!available)continue
  const factor=BigInt(totalBefore)*(scale/BigInt(totalAfter))
  const take=BigInt(available)*factor<need?available:ceil(need,factor)
  plan.push({index,name,count:take})
  minimum+=take
  need-=BigInt(take)*factor
  if(need<=0n)break
 }
 const text=minimum===1
  ?t(`Reclasser un seul dossier dans « ${plan[0].name} » suffirait à annuler ou inverser la tendance ajustée.`,`Reclassifying a single case in “${plan[0].name}” could erase or reverse the adjusted trend.`)
  :t(`À volumes fixes, il faudrait reclasser au moins ${n(minimum)} dossiers du second relevé pour annuler ou inverser la tendance ajustée.`,`At fixed volumes, at least ${n(minimum)} cases in the second period would need reclassification to erase or reverse the adjusted trend.`)
 return {minimum,plan,text}
}

export function impact(input,lang='fr',higher=true){
 const l=lex(lang),{t,n,percent,points}=l
 const {rows,totals,errors}=check(input,t)
 if(errors.length)return {ok:false,errors}
 const {before,totalBefore,after,totalAfter}=totals
 const rateBefore=pct(before,totalBefore),rateAfter=pct(after,totalAfter)
 const T=BigInt(totalBefore),U=BigInt(totalAfter)
 const raw=BigInt(after)*T-BigInt(before)*U
 const rawDelta=ratio(100n*raw,T*U)
 const volumeDelta=totalAfter-totalBefore,volumePct=pct(volumeDelta,totalBefore)
 const comparable=rows.every(r=>r.totalBefore&&r.totalAfter)
 const warnings=[],evidence=[]
 const caveat=t('Vérifiez que les groupes sont distincts et les critères inchangés. Cette comparaison ne prouve pas l’effet de l’action.','Check for overlapping groups and changed definitions. This comparison cannot establish that the action caused the change.')
 // Use integer units for all threshold decisions, even at exact ties.
 // scale is a common multiple of the second-period denominators.
 let scale=1n,score=0n,priority=null,worst=0n,allUp=true,allDown=true
 if(comparable)for(const r of rows){
  const u=BigInt(r.totalAfter)
  scale*=u/gcd(scale,u)
 }
 for(const r of rows){
  const a=BigInt(r.before),b=BigInt(r.after),x=BigInt(r.totalBefore),y=BigInt(r.totalAfter)
  const delta=b*x-a*y
  const adverse=higher?-delta:delta
  r.rateBefore=pct(r.before,r.totalBefore)
  r.rateAfter=pct(r.after,r.totalAfter)
  r.weightBefore=pct(r.totalBefore,totalBefore)
  r.weightAfter=pct(r.totalAfter,totalAfter)
  r.volumeDelta=r.totalAfter-r.totalBefore
  r.delta=x&&y?ratio(100n*delta,x*y):null
  r.recoverable=x&&y?ceil(adverse>0n?adverse:0n,x):null
  r.performance=r.mix=null
  if(comparable){
   const contribution=delta*(scale/y)
   score+=contribution
   r.performance=ratio(100n*delta,T*y)
   r.mix=ratio(100n*b*(y*T-x*U),y*T*U)
   if(delta>=0n)allDown=false
   if(delta<=0n)allUp=false
   const loss=higher?-contribution:contribution
   if(loss>worst){priority=r;worst=loss}
  }
  if(!x||!y)warnings.push(r.name+' · '+(!x?t('Groupe absent du premier relevé.','No observations in the first period.'):t('Groupe absent du second relevé.','No observations in the second period.')))
  const pair=(v,total,rate)=>total?n(v)+'/'+n(total)+' ('+percent(rate)+')':t('aucune observation','no observations')
  r.evidence=r.name+' · '+pair(r.before,r.totalBefore,r.rateBefore)+t(' puis ',' then ')+pair(r.after,r.totalAfter,r.rateAfter)
  if(comparable)r.evidence+=' · '+points(r.performance)+t(' sur le taux ajusté',' toward the adjusted change')
  evidence.push(r.evidence)
 }
 const fixed=BigInt(before)*scale+score
 const adjusted=comparable?ratio(100n*fixed,T*scale):null
 const performance=comparable?ratio(100n*score,T*scale):null
 const mix=comparable?ratio(100n*(raw*scale-score*U),T*U*scale):null
 const reversal=comparable&&raw*score<0n
 const simpson=reversal&&(allDown||allUp)
 const trend=higher?score:-score
 const headline=!comparable?t('Les groupes ont changé','Group coverage changed')
  :reversal?trend<0n?t('Le bilan global masque une dégradation','The overall result hides a decline'):t('Le bilan global masque un progrès','The overall result hides progress')
  :trend<0n?t('Recul à répartition constante','Decline at the original mix')
  :trend>0n?t('Progrès à répartition constante','Improvement at the original mix')
  :t('Taux stable à répartition constante','No change at the original mix')
 const gross=t(`Le taux global passe de ${percent(rateBefore)} à ${percent(rateAfter)}.`,`The overall rate moves from ${percent(rateBefore)} to ${percent(rateAfter)}.`)
 let summary=gross+' '+(comparable
  ?t(`Avec la répartition initiale, il serait de ${percent(adjusted)} (${points(performance)}). Le changement de répartition représente ${points(mix)}.`,`At the original mix, it would be ${percent(adjusted)} (${points(performance)}). Changes in group shares account for ${points(mix)}.`)
  :t('Un groupe manque sur au moins une période. On ne peut pas isoler le changement de performance.','Some groups are missing from one period. The performance change cannot be isolated.'))
 if(simpson)summary+=' '+(allDown?t('Le taux baisse dans chaque groupe malgré la hausse globale.','Every group rate declines despite the overall rise.'):t('Le taux augmente dans chaque groupe malgré la baisse globale.','Every group rate rises despite the overall decline.'))
 const test=comparable?sensitivity(rows,score,scale,l):null
 if(test?.minimum===1)warnings.push(test.text)
 let action=comparable
  ?t('Contrôlez le prochain relevé avec les mêmes groupes et les mêmes critères.','Check the next snapshot using the same groups and definitions.')
  :t('Vérifiez les libellés et les volumes manquants avant de comparer les périodes.','Reconcile group names and missing volumes before comparing periods.')
 if(priority){
  const {name,recoverable:k,after:observed,totalAfter:volume}=priority
  const target=n(higher?observed+k:observed-k)
  const threshold=higher?t('au moins','at least'):t('au plus','at most')
  const change=higher?t('de plus','more'):t('de moins','fewer')
  const cases=t('cas',target==='1'?'case':'cases')
  action=t(`Vérifiez d’abord « ${name} ». Pour retrouver le niveau initial de ce groupe, il faudrait compter ${threshold} ${target} cas sur ${n(volume)}, soit ${n(k)} ${change}.`,`Check “${name}” first. To match or beat its original rate, this group needs ${threshold} ${target} ${cases} out of ${n(volume)}, or ${n(k)} ${change}.`)
 }
 return {ok:true,comparable,...totals,rateBefore,rateAfter,adjusted,rawDelta,performance,mix,
  volumeDelta,volumePct,reversal,simpson,rows,priority,headline,summary,action,warnings,evidence,caveat,sensitivity:test}
}
