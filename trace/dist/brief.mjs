import {audit} from './assurance.mjs'
import {capacity} from './capacity.mjs'
// Explicit relationships only. A number near another number is not a comparison.
const fold = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ')
const count = String.raw`(?:\d{1,3}(?:[ ,.]\d{3})+|\d+)`
const unit = '€|£|[$]|%|eur|usd|gbp|euros?|dollars?|tickets?|commandes?|orders?|ventes?|sales|leads?|clients?|customers?|dossiers?|cases?|hours?|heures?|h|minutes?|min|days?|jours?'
const money = String.raw`(?<![\w/.,+\-])((?:[$£€] *)?${count}(?:[.,]\d+)?(?: *[km](?![a-z]))?(?: *(?:${unit})(?![a-z]))?)(?![\w/]|[.,]\d| *[%€$£])`
function read(raw,fr){
  const [,prefix,digits,scale,tail]=raw.replaceAll(' ','').match(/^([$£€]?)([\d.,]+)([km](?!in)|)(.*)$/)
  const u = tail||prefix
  const tag = ['€','eur','euro','euros'].includes(u)?'€':/^(usd|dollars?|\$)$/.test(u)?'$':u==='gbp'?'£':u
  if(prefix&&tail&&tag!==prefix)return [NaN]
  const last = digits.search(/[.,]\d+$/)
  const decimal = last>=0 && (digits.length-last!==4 || digits.startsWith('0') || fr&&digits[last]===',')
  const n = decimal ? digits.slice(0,last).replace(/[.,]/g,'')+'.'+digits.slice(last+1) : digits.replace(/[.,]/g,'')
  return [+n*(scale==='k'?1e3:scale==='m'?1e6:1),tag]
}
const subjects='tickets?|commandes?|orders?|clients?|customers?|dossiers?|cases?|demandes?|requests?|leads?|livraisons?|deliveries|appels?|calls?'
const issues='en retard|sont en retard|retards?|annulees?|remboursees?|reouvert[es]*|erreurs?|rejets?|late|delayed|overdue|cancelled|canceled|refunds?|errors?|reopened'
const periods='(?:par |chaque |per |a |each |/ *)(jour|day|semaine|week|mois|month)\\b'
function rate(s,verbs,after,subject){
  const suffix=String.raw` *(?:${periods})?(?= *[,;.!?]| *$| +(?:and|et|mais|but) )`
  const active=String.raw`\b(?:${verbs}) +(${count})(?![\d%]|[.,]\d| +\d| *[$€£%])(?: +(?:${subjects}))?`
  // Count-first clauses need an explicit boundary. Never pick up the last
  // number of a range, a decimal, or a count of unrelated items.
  const first=String.raw`(^|[;:!?] *|[.,] +|\b(?:et|mais|and|but) )(${count}) ${subject?'(?:'+subject+' )?':''}(?:${after})`
  const rates=[]
  for(const m of s.matchAll(new RegExp(active+suffix,'g')))rates.push([m[1],m[2],m.index])
  for(const m of s.matchAll(new RegExp(first+suffix,'g')))rates.push([m[2],m[3],m.index+m[1].length])
  if(rates.length!==1)return null
  const [raw,period,index]=rates[0],value=+raw.replace(/[ ,.]/g,'')
  return Number.isSafeInteger(value)?[value,period,index]:null
}
export function brief(text,lang='fr'){
  const fr=lang.startsWith('fr'), t=(a,b)=>fr?a:b
  const n=x=>x.toLocaleString(fr?'fr-FR':'en-US',{maximumFractionDigits:2})
  const val=(x,u='')=>n(x)+(u?' '+u:'')
  const raw=String(text??'').trim().slice(0,24000),s=fold(raw)
  const find=r=>s.match(new RegExp(r))
  function result(title,summary,facts,action,question){
    const actions=Array.isArray(action)?action:[action]
    return {title,summary,facts,actions,questions:question?[question]:[],draft:[summary,...facts,actions[0]].filter(Boolean).join('\n')}
  }

  const verified=audit(raw,lang)
  if(verified)return verified
  const plan=capacity(text,lang)
  if(plan)return plan
  // Aggregate disjoint groups using summed denominators, not an average of percentages.
  const groups=[...s.matchAll(/\b(\d+) (retards?|erreurs?|rejets?|delays?|errors?|late orders?) (?:sur|out of|of) (\d+)(?![\d%]|[.,]\d| *%)/g)]
  if(groups.length>1){
    const same=new Set(groups.map(g=>g[2].replace(/s$/,''))).size===1
    const part=groups.reduce((a,g)=>a+Number(g[1]),0),total=groups.reduce((a,g)=>a+Number(g[3]),0)
    if(same&&groups.every(g=>+g[3]>0&&+g[1]<=+g[3])&&Number.isSafeInteger(total)&&/\b(global|combine|total|ensemble|overall|combined)\b/.test(s)){
      return result(t('Taux global','Overall rate'),n(part)+' / '+n(total)+' = '+n(part/total*100)+' %',
        [groups.map(g=>g[1]+' / '+g[3]).join(' · ')],
        t('Ce taux suppose des groupes distincts et le même critère de comptage.','Assumes non-overlapping groups and the same counting criteria.'),null)
    }
    return result(t('Plusieurs groupes','Multiple groups'),t('Plusieurs proportions ont été détectées.','Several rates were detected.'),groups.map(g=>g[0]),t('Vérifiez que les groupes sont comparables.','Check that the groups are comparable.'),t('Voulez-vous les comparer ou les agréger ?','Compare or combine them?'))
  }
  const queue=find('\\b('+count+') +('+subjects+') (?:en attente|ouverts?|a traiter|pending|waiting|open|in (?:the )?backlog)\\b|\\bbacklog *(?:de |of |: *)?('+count+')\\b')
  if(queue){
    const q=+(queue[1]||queue[3]).replace(/[ ,.]/g,'')
    const done=rate(s,'traite|traitons|traiter|resout|cloture|closes?|handle[sd]?|process(?:es)?|resolves?|clear[s]?','(?:est|sont) traite(?:e|es|s)?|(?:is|are) processed',queue[2])
    const added=rate(s,'recoit|recevons|recois|recevoir|receive[s]?|gets?','arrive(?:nt|s)?',queue[2])
    const period=done?.[1]||added?.[1]
    if(done&&added&&period&&(!done[1]||!added[1]||done[1]===added[1])&&
       (done[1]&&added[1]||!/\b(?:par|per|chaque|every|each)\b|[.?!]/.test(s.slice(Math.min(done[2],added[2]),Math.max(done[2],added[2])).replace(new RegExp(periods),'')))){
      const net=done[0]-added[0],d=Math.ceil(q/net)
      const [a,b]=/jour|day/.test(period)?['jour','day']:/week|semaine/.test(period)?['semaine','week']:['mois','month']
      const p=t('par '+a,'per '+b), span=t(a+(a!=='mois'&&d>1?'s':''),b+(d>1?'s':''))
      return result(t('Charge de travail','Workload'),
        net>0?t(`À rythme constant, les ${n(q)} dossiers en attente seraient résorbés en ${n(d)} ${span}.`,`At steady rates, the backlog of ${n(q)} would clear in ${n(d)} ${span}.`):
        net<0?t(`Le stock augmenterait de ${n(-net)} ${p}.`,`The backlog would grow by ${n(-net)} ${p}.`):t('Le stock resterait stable.','The backlog would stay flat.'),
        [...(net>0?[t(`Le stock diminue de ${n(net)} dossiers ${p}.`,`The backlog shrinks by ${n(net)} cases ${p}.`)]:[]),t(`${n(done[0])} sorties et ${n(added[0])} entrées ${p}.`,`${n(done[0])} closed and ${n(added[0])} received ${p}.`)],
        t('Isolez les dossiers déjà en retard, puis ceux proches de leur échéance.','Separate overdue cases first, then cases due soon.'),
        t('Combien de dossiers arrivent à échéance aujourd’hui ?','How many cases are due today?'))
    }
    return result(t('File d’attente','Backlog'),t(n(q)+' dossiers en attente.',n(q)+' cases waiting.'),[],
      t('Comparez entrées et sorties sur la même période.','Compare arrivals and completions over the same period.'),
      t('Combien de dossiers recevez-vous et traitez-vous par jour ?','How many cases arrive and how many close each day?'))
  }

  const share=find('\\b(?:sur|parmi|of|out of) +('+count+') +(?:'+subjects+') *,? *(?:dont |including )?('+count+') +('+issues+')\\b')
  const reverse=find('(?<![\\d.,/])\\b('+count+') +('+issues+') +(?:(?:'+subjects+') )?(?:sur|out of|of) +('+count+')(?![\\d%]|[.,]\\d)\\b')
  if(share||reverse){
    const [,total,num]=share||['',reverse[3],reverse[1]]
    const x=+num.replace(/[ ,.]/g,''),y=+total.replace(/[ ,.]/g,'')
    if(y>0&&x<=y)return result(t('Part du total','Share of total'),`${n(x)} / ${n(y)} = ${n(x/y*100)} %`,[(share||reverse)[0]],
      t('Regroupez ces cas par motif et vérifiez le motif le plus fréquent.','Group these cases by reason and check the most common one.'),
      t('Quel était le taux sur la période précédente ?','What was the rate last period?'))
  }

  const change=find('\\b(?:de|from) +'+money+' +(?:a|to) +'+money)
  const goal='(?:objectif|cible|target|goal) *(?:de |of |: *)?'
  const actual='(?:realise|actuel|actuelle|actual|achieved) *(?:de |of |: *)?'
  const byGoal=find('\\b'+goal+money+' *[,;/]? *'+actual+money)
  const pair=change||find(money+' *(?:pour un |sur un |vs |against (?:a )?|/ |, |;| )'+goal+money)||(byGoal&&['',byGoal[2],byGoal[1]])
  if(pair){
    const [x,a]=read(pair[1],fr),[y,b]=read(pair[2],fr),u=a||b
    const range=change&&(
      (!u&&[x,y].every(v=>v>=1900&&v<=2100)) ||
      (/^(h|heures?|hours?)$/.test(u)&&x<=24&&y<=24&&!/passe|evolue|augmente|baisse|increase|decrease|fell|rose|duree|time/.test(s)) ||
      /^ *(ans?|years?|millions?|milliards?|billions?|h\d|: *\d)\b/.test(s.slice(change.index+change[0].length)))
    if(!range&&(a===b||!a&&b)&&Number.isFinite(x+y)&&Math.max(x,y)<=Number.MAX_SAFE_INTEGER){
      const diff=y-x,delta=val(Math.abs(diff),u==='%'?(Math.abs(diff)===1?'point':'points'):u)
      const facts=[change?t(`Passage de ${val(x,u)} à ${val(y,u)}.`,`Change from ${val(x,u)} to ${val(y,u)}.`):t(`Réalisé ${val(x,u)} sur un objectif de ${val(y,u)}.`,`Actual ${val(x,u)} against a target of ${val(y,u)}.`)]
      let summary=t('Écart','Difference')+' '+delta+'.'
      if(change){
        const direction=diff<0?t('Baisse de ','Decrease of '):t('Hausse de ','Increase of ')
        summary=diff?direction+delta+(x?' ('+n(Math.abs(diff)/x*100)+' %).':'.'):t('Valeur stable.','No change.')
      }else if(y&&u!=='%')summary=t(n(x/y*100)+' % de la cible.',n(x/y*100)+' % of the target.')+' '+summary
      return result(change?t('Évolution','Change'):t('Objectif','Target'),summary,facts,
        t('Vérifiez que les périodes et le périmètre sont comparables.','Check that the time spans and scope match.'),
        change?t('Quel produit ou canal a le plus évolué en valeur absolue ?','Which product or channel changed most in absolute terms?'):t('Quelle échéance et quel rythme reste-t-il à tenir ?','What is the deadline and required pace?'))
    }
  }

  const lines=raw.split(/[\n;•]+/).map(x=>x.replace(/^\s*[-*] */,'').trim()).filter(x=>x&&!x.endsWith('?')&&x.length<180)
  const tasks=lines.flatMap(line=>line.split(/, +(?=[^0-9])/)).filter(x=>!x.endsWith(':')&&!/^(?:priorise|prioritize|classe|resume|summarize)\b/.test(fold(x)))
  if(tasks.length>=2&&/priorit|prioris|taches|tasks|urgent|todo|a faire|to do/.test(s)){
    const urgent=tasks.filter(x=>/\b(urgent[e]?|bloquant[e]?|aujourd'hui|aujourd’hui|today|overdue|asap|blocking|en retard)\b/.test(fold(x)))
    return result(t('Priorités','Priorities'),urgent.length?t('Échéance proche ou blocage signalé.','Near deadline or blocker mentioned.'):t('Éléments à départager.','Items to prioritise.'),(urgent.length?urgent:tasks).slice(0,5),
      t('Confirmez les échéances puis traitez en premier ce qui bloque une autre personne.','Confirm deadlines and start with work that blocks someone else.'),
      t('Quelle tâche peut attendre demain sans conséquence ?','Which task can wait until tomorrow without consequences?'))
  }
  if(/prioris|priorit|organisation|planifi|to.do|organis[e]|plan my/.test(s)){
    return result(t('Priorités','Priorities'),t('Séparez les échéances fixes des tâches déplaçables.','Distinguish fixed deadlines from flexible work.'),tasks.slice(0,3),
      t('Listez une tâche par ligne avec son échéance et les personnes qui en dépendent.','List one task per line with its deadline and who depends on it.'),
      t('Quelle tâche bloquerait une livraison si vous la reportiez ?','Which task would hold up delivery if postponed?'))
  }
  const metrics=lines.filter(x=>/\d/.test(x)).slice(0,5)
  if(/\b(ca|revenue|ventes?|sales|chiffre d.affaires|conversion|marge|margin|prospects?|leads?)\b/.test(s)){
    return result(t('Performance commerciale','Sales performance'),
      t('Il manque une comparaison à périmètre constant.','A like-for-like comparison is missing.'),metrics,
      t('Comparez le volume de ventes et le panier moyen sur deux périodes de même durée.','Compare sales volume and average order value over two periods of equal length.'),
      t('De quelle valeur à quelle autre votre indicateur est-il passé ?','What did the metric change from and to?'))
  }
  if(/\b(tickets?|dossiers?|sla|support|backlog|retard|delays?|incidents?)\b/.test(s)){
    return result(t('Suivi opérationnel','Operations review'),
      t('Il faut distinguer le volume total des dossiers qui dépassent leur délai.','Separate the total volume from cases past their deadline.'),metrics,
      t('Relevez sur la même période le nombre de dossiers suivis et le nombre de retards.','Count all cases and late cases over the same period.'),
      t('Combien de dossiers sont en retard sur le total ?','How many cases are late out of the total?'))
  }
  if(!metrics.length&&/\b(resume|summari[sz]e|compte rendu|bilan|rapport|report|brief|manager|reunion|meeting)\b/.test(s)){
    const facts=lines.filter(x=>!/(rapport|report|brief|resume|summari[sz]e|bilan|compte rendu)/.test(fold(x)))
    return result(t('Point d’équipe','Team update'),
      t('Points à partager avec l’équipe.','Points to share with the team.'),facts.slice(0,4),
      t('Identifiez la décision attendue et le responsable de la prochaine étape.','Identify the decision needed and the owner of the next step.'),
      t('Quel résultat, quel risque et quelle décision faut-il communiquer ?','Which result, risk and decision should be communicated?'))
  }
  return result(t('Préciser la demande','Clarify the request'),metrics.length?t('Chiffres à contextualiser.','Figures need context.'):t('Précisez le résultat que vous visez.','Describe your intended outcome.'),metrics,
    t('Indiquez une valeur actuelle et une cible, ou deux valeurs successives du même indicateur.','Give a current value and a target, or two consecutive values for one metric.'),
    t('Quel indicateur voulez-vous suivre et sur quelle période ?','Which metric and time period should I use?'))
}
