import {cohortProof} from './cohort-proof.mjs'

// Interpolate group weights while holding each second-period rate fixed.
// At the endpoints these are exactly the standardised and observed rates.
export function interpolateMix({fixed,current,before,after},percent){
 if (![fixed,current,before,after,percent].every(x=>Number.isFinite(x)&&x>=0&&x<=100))return null
 const blend=(a,b)=>percent===0?a:percent===100?b:a+(b-a)*percent/100
 const first=blend(before,after)
 return {first,other:100-first,rate:blend(fixed,current)}
}
function words(lang){
 const fr=lang.startsWith('fr')
 const fmt=new Intl.NumberFormat(fr?'fr-FR':'en-US',{maximumFractionDigits:2})
 return {t:(a,b)=>fr?a:b,pct:x=>(x>0&&x<.01?'<'+fmt.format(.01):x>99.99&&x<100?'>'+fmt.format(99.99):fmt.format(x))+(fr?' %':'%')}
}
export function mixView(turn,index,lang,esc){
 // Rebuild only from the user's own counts. Never interpret a model reply
 // as input. If masking or a missing file prevents a match, show text only.
 const q=turn.q||'',src=turn.src||''
 if(!/\d/.test(q+src))return ''
 const result=cohortProof([q,src].join('\n'),lang)
 const r=result?.comparison
 if(!r?.comparable||!Number.isFinite(r.adjusted))return ''
 if(turn.online?turn.proof!==result.proof:!turn.answer?.startsWith(result.b.summary))return ''
 const {pct,t}=words(lang)
 const bar=(label,value)=>`<div><span>${label}</span><b>${pct(value)}</b><svg viewBox="0 0 100 3" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="3" rx="1.5"/><rect width="${value}" height="3" rx="1.5"/></svg></div>`
 const [a,b]=r.rows
 const interactive=r.rows.length===2&&Math.abs(a.weightBefore-a.weightAfter)>=.01
 const id='blend15-'+index
 return `<section class="mix15">
 <h3>${r.headline}</h3>
 <div class="meters15">
 ${bar(t('Avant','Before'),r.rateBefore)}
 ${bar(t('Après','After'),r.rateAfter)}
 ${bar(t('Après, à répartition initiale','After, at the original mix'),r.adjusted)}
 </div>
 ${interactive?`<div class="lab15">
 <div class="mixHeader15"><label for="${id}">${t('Et si la répartition changeait ?','What if the mix changed?')}</label><output for="${id}">${pct(r.adjusted)}</output></div>
 <div class="weights15"><span>${esc(a.name)} <b>${pct(a.weightBefore)}</b></span><span>${esc(b.name)} <b>${pct(100-a.weightBefore)}</b></span></div>
 <input id="${id}" aria-describedby="${id}-hint" type="range" min="0" max="100" value="0" step="1" data-split15 data-before="${a.weightBefore}" data-after="${a.weightAfter}" data-fixed="${r.adjusted}" data-current="${r.rateAfter}" aria-valuetext="${t('Répartition initiale','Original mix')}">
 <div class="ends15"><span>${t('Répartition initiale','Original mix')}</span><span>${t('Répartition actuelle','Current mix')}</span></div>
 <p id="${id}-hint">${t('Déplacez le curseur pour modifier la part de chaque groupe. Les taux de la seconde période restent fixes.','Move the slider to vary the share of each group. The second-period rates stay fixed.')}</p>
 </div>`:''}
 <p class="assume15"><b>${t('À confirmer','Check first')}</b> ${t('Chaque dossier appartient à un seul groupe et les critères de mesure restent les mêmes sur les deux périodes.','Each case belongs to just one group and the same criteria apply to both periods.')}</p>
 </section>`
}
export function changeMix(input,lang){
 const box=input.closest('.lab15')
 if(!box)return
 const {before,after,fixed,current}=input.dataset
 const mix=interpolateMix({before:+before,after:+after,fixed:+fixed,current:+current},input.valueAsNumber)
 if(!mix)return
 const {pct,t}=words(lang)
 const weights=box.querySelectorAll('.weights15 b')
 weights[0].textContent=pct(mix.first)
 weights[1].textContent=pct(mix.other)
 box.querySelector('output').textContent=pct(mix.rate)
 input.setAttribute('aria-valuetext',Array.from(box.querySelectorAll('.weights15 span'),el=>el.textContent).join(', ')+t(', taux simulé ',', simulated rate ')+pct(mix.rate))
}
