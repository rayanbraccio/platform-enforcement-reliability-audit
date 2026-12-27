// Workload thresholds are inclusive. Change one variable at a time.
// The model selects a risk, it never gets to move a computed boundary.
const choices={
 volume:[
  ['Un pic d’arrivées peut aggraver le retard ou réduire la marge disponible.','Comparez les arrivées des jours de pointe avec le maximum calculé.'],
  ['An intake spike can increase delays or reduce the available buffer.','Compare peak-day intake with the calculated maximum.']],
 staff:[
  ['Une absence peut réduire la capacité réelle.','Vérifiez les présences et la capacité effective de l’équipe pour chaque journée.'],
  ['An absence can reduce actual capacity.','Check attendance and effective capacity for each day.']],
 mix:[
  ['Les dossiers les plus longs peuvent ralentir le traitement.','Comparez le rythme observé sur les dossiers complexes au minimum nécessaire.'],
  ['Time-consuming cases can slow processing.','Compare observed throughput on complex cases with the required minimum.']],
 cutoff:[
  ['Les derniers dossiers peuvent arriver après la fin du service.','Vérifiez l’heure des dernières arrivées et la disponibilité de l’équipe avant de vous engager.'],
  ['The last cases might arrive after the shift ends.','Check the timing of the final arrivals and staff availability before committing.']]
}
export function riskInstruction(lang){
 return lang==='fr'
  ? 'Trace vérifie les chiffres et les hypothèses. Donnez le meilleur argument contre un engagement ferme en deux lignes. Écrivez uniquement le risque principal sur la première (Volume, Absences, Complexité ou Horaires), puis une question à poser à l’équipe. Aucun chiffre ni calcul.'
  : 'Trace checks the figures and assumptions. Give the strongest objection to a firm commitment in two lines. On the first, write just the main risk (Volume, Staffing, Complexity or Timing). On the second, ask the team one practical question. No figures or calculations.'
}
export function limits(s,lang){
 const {backlog,arrivals,processed,days}=s
 const total=backlog+arrivals*days,minimum=Math.ceil(total/days)
 const limit=processed-Math.ceil(backlog/days),miss=total-(minimum-1)*days
 const fr=lang==='fr',t=(a,b)=>fr?a:b,n=v=>v.toLocaleString(fr?'fr-FR':'en-US')
 const pace=t(`Avec ${n(arrivals)} arrivées par jour, le délai tient à ${n(minimum)} traitements par jour. À ${n(minimum-1)}, il en reste ${n(miss)} à l’échéance.`,
    `With ${n(arrivals)} arrivals per day, ${n(minimum)} processed daily meets the deadline. At ${n(minimum-1)}, ${n(miss)} remain at the deadline.`)
 const intake=limit>=0?t(`À ${n(processed)} traitements par jour, jusqu’à ${n(limit)} arrivées quotidiennes sont compatibles avec le délai. Dès ${n(limit+1)}, il est dépassé.`,
     `At ${n(processed)} processed per day, up to ${n(limit)} daily arrivals are feasible. At ${n(limit+1)} the deadline is missed.`)
   :t(`Même sans nouvelle arrivée, il en resterait ${n(backlog-days*processed)}.`,`Even without new arrivals, ${n(backlog-days*processed)} would remain.`)
 return [pace,intake].join('\n')
}
export function checkedReply(raw,{guarded,review,lang}){
 if(!guarded)return raw
 const fr=lang==='fr',t=(a,b)=>fr?a:b
 const notice=t('Trace a écarté le commentaire de l’IA. Seuls le calcul et le conseil local sont affichés.','Trace discarded the AI comment. Only the calculation and on-device guidance are shown.')
 if(guarded==='groups'||guarded==='missing'){
  const text=raw.normalize('NFKC').replace(/^\s*\d{1,2}[.)]\s+/gm,'')
  if(!/[\p{N}%=<>±]/u.test(text))return raw
  const reason=t('Trace a écarté un commentaire chiffré de l’IA pour conserver le calcul local.','Trace withheld a numerical AI comment to keep the local calculation separate.')
  return reason+'\n'+(guarded==='groups'
   ?t('Vérifiez que les critères sont stables et que les groupes ne se chevauchent pas.','Check for consistent criteria and overlapping groups.')
   :t('Rapprochez les statuts manquants de la liste de départ avant de décider.','Match missing statuses to the original list before deciding.'))
 }
 if(!review)return /[\p{N}%=<>±]/u.test(raw.replace(/^\s*\d+[.)]\s+/gm,''))?notice+'\n'+choices.staff[fr?0:1][1]:raw
 // Accept a single unambiguous risk even if the model adds a heading or
 // explanation. Only the risk class survives, never the numerical commentary.
 const lines=raw.replaceAll('**','').split(/\n+/).map(x=>x.trim()).filter(Boolean)
 const topics=[['volume',/\b(?:volumes?|afflux|intake|influx|arrivees?|arrivals?|demand|spikes?)\b/],
  ['staff',/\b(?:absences?|absenteisme|absenteeism|staff(?:ing)?|effectifs?|disponibilite|availability)\b/],
  ['mix',/\b(?:mix|complexite|complexity|heterogeneite)\b/],
  ['cutoff',/\b(?:horaires?|timing|cutoff|tardives?|shifts?)\b/]]
 let code
 for(const line of lines.slice(0,3)){
   const head=line.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
   if(head.length>280||head.includes('?')||/\b(?:pas|aucun|sans|not|no|never)\b/.test(head))continue
   const labels=topics.filter(([,re])=>re.test(head))
   if(labels.length>1)break
   if(labels.length===1){code=labels[0][0];break}
 }
 if(!Object.hasOwn(choices,code))return notice+'\n'+choices.cutoff[fr?0:1][1]
 const [risk,check]=choices[code][fr?0:1]
 // Only retain a short qualitative evidence question. Reject quantitative
 // reinterpretations, links, additional conclusions and multi-sentence text.
 const question=(lines.find(l=>l.endsWith('?'))||'').replace(/^[-•] +/,'').replace(/^(?:question|vérification|check)\s*[:–-]\s*/i,'')
 const usable=question.length<=195&&/^(?:quel|comment|qui |quand |avez-vous |pouvez-vous |à quelle |est-ce que |how |which |do |can |when |who |what |have |are |is )[^.?!:\p{N}%=<>±]*\?$/iu.test(question)
  &&!/(?:seuil|[ée]chou|insuffisant|intenable|impossible|dépass|dépasse|manqu.*délai|threshold|miss|fail|exceed|impossible|break.even|guarantee)/i.test(question)
 return ['## '+t('Risque à vérifier','Risk to check'),risk,check,...(usable?[question]:[])].join('\n')
}
