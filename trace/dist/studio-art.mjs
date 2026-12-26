// Original vector illustrations. Decoration only. The results module draws actual metrics.
const sparkle=(x,y,n,c)=>`<path fill="${c}" transform="translate(${x} ${y}) scale(${n/20})" d="M0 -20C2 -6 6 -2 20 0C6 2 2 6 0 20C-2 6 -6 2 -20 0C-6 -2 -2 -6 0 -20Z"/>`
const palette=[
 ['#63e1d6','#17bcb6','#0588ac','#96f8e1'],
 ['#ffb566','#ff724a','#f65151','#ffce8b'],
 ['#b2a1ff','#8264f9','#6044dc','#d0baff'],
 ['#7777ff','#4745e9','#3431be','#9693ff']
]
export function landscape(){
 const tower=(x,y,i)=>{
  const h=221-y
  return `<g transform="translate(${x} ${y})">
   <g class="tColumn" style="--wait:${.08+i*.105}s">
    <path d="M0 10 Q0 2 9 2 L42 2 L54 -4 L54 ${h} H0Z" fill="url(#ink${i})"/>
    <path d="M42 8Q42 2 36 2L50 -5Q56 -5 56 1V${h}L42 ${h+7}Z" fill="${palette[i][2]}"/>
    <path d="M3 4L13 -2Q17 -5 23 -5H49Q54 -5 55 -2L41 6Q40 2 34 2H10Q5 2 3 4" fill="${palette[i][3]}"/>
    <path d="M42 9V${h}" stroke="#fff" opacity=".23"/>
   </g>
  </g>`
 }
 const line="M18 184C78 190 96 112 157 116S236 132 271 86C310 32 344 112 407 34"
 return `<svg class="tLandscape" viewBox="0 0 495 216" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <defs>
 ${palette.map(([a,b],i)=>`<linearGradient id="ink${i}" x2=".28" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
 <linearGradient id="tCurve" x2="1" y2=".1"><stop stop-color="#6350ef" stop-opacity="0"/><stop offset=".18" stop-color="#6156ea"/><stop offset="1" stop-color="#3c35ce"/></linearGradient>
 <pattern id="tDots" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.15" fill="#6d67eb" opacity=".28"/></pattern>
 <linearGradient id="tSheet" x2=".18" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#f2f0ff"/></linearGradient>
 <linearGradient id="tPlane" x1="0" x2=".9" y1=".5" y2=".5"><stop stop-color="#fff" stop-opacity=".04"/><stop offset=".5" stop-color="#fff" stop-opacity=".68"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/></linearGradient>
 <filter id="tShade" color-interpolation-filters="sRGB" x="-.5" y="-.45" width="2.1" height="2.3"><feDropShadow dx="3" dy="10" stdDeviation="9" flood-color="#372cbc" flood-opacity=".23"/></filter>
 </defs>
 <path d="M46 111C39 51 142 47 209 54S304 25 416 -8H496V205H34Z" fill="url(#tDots)"/>
 <g class="tOrbits" stroke="white" opacity=".78" stroke-width="1.1">
 <path d="M-66 233Q66 226 131 142T302 44Q438 34 489 -36"/>
 <path d="M-59 244Q67 234 140 148T312 54Q448 44 507 -32"/>
 <path d="M81 249Q186 170 320 166T515 58"/>
 </g>
 <path fill="url(#tPlane)" d="M2 215L123 185H540L478 235Z"/>
 <g class="tBars">${[153,127,99,69].map((y,i)=>tower(157+i*69,y,i)).join('')}</g>
 <g transform="translate(-8 4)"><path d="${line}" stroke="#fff" stroke-width="2.5" opacity=".74" class="tLine" pathLength="1" transform="translate(0 3)"/>
 <path d="${line}" stroke="url(#tCurve)" stroke-width="4" class="tLine" stroke-linecap="round" pathLength="1"/>
 ${[[157,116],[271,86],[407,34]].map(([x,y],i)=>`<g transform="translate(${x} ${y})"><g class="tNode" style="--wait:${.4+i*.31}s">${i===2?'<circle r="16" fill="#534ef6" opacity=".15"/>':''}<circle r="${i===2?8:6.4}" fill="white" stroke="#483cdf" stroke-width="4"/></g></g>`).join('')}</g>
 <g transform="translate(47 47) rotate(-12)"><g class="tOrbitSheet">
  <rect x="0" y="0" width="78" height="78" rx="18" fill="url(#tSheet)" stroke="white" stroke-width="2" filter="url(#tShade)"/>
  <g transform="translate(39 39) rotate(-90)" stroke-width="12">
  <circle r="20" pathLength="100" stroke="#514de7" stroke-dasharray="54 46"/>
  <circle r="20" pathLength="100" stroke="#26bfae" stroke-dasharray="23 77" stroke-dashoffset="-56"/>
  <circle r="20" pathLength="100" stroke="#ff905e" stroke-dasharray="17 83" stroke-dashoffset="-81"/></g>
 </g></g>
 <g class="tStars">${sparkle(178,49,14,'#6350e6')}${sparkle(192,35,6,'#a898ff')}${sparkle(455,91,16,'#fff')}${sparkle(62,151,9,'#ff8154')}
 <circle cx="322" cy="24" r="4" fill="#ff8758"/><circle cx="34" cy="90" r="3" fill="#8976fe"/></g>
 </svg>`
}
export const artTile=(type)=>{
 const content={
  checks:`<g transform="rotate(-9 30 30)"><rect x="12" y="6" width="36" height="46" rx="7" fill="#11a897"/><rect x="16" y="11" width="28" height="37" rx="4" fill="#f3fffb"/><rect x="21" y="4" width="18" height="9" rx="3.5" fill="#7be8c6"/><path d="M22 22H37M22 28H33M22 34H29" stroke="#88cfbc" stroke-width="3" stroke-linecap="round"/></g><g class="tBadge"><circle cx="45" cy="41" r="12" fill="#087e75"/><path d="M39 41l4 4 7-8" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  dashboard:`<rect x="6" y="9" width="49" height="42" rx="8" fill="#8572fb"/><path d="M6 17q0-8 8-8h33q8 0 8 8v3H6Z" fill="#513bde"/><g fill="#e0daff"><circle cx="13" cy="14.5" r="1.6"/><circle cx="18" cy="14.5" r="1.6"/></g><g class="tBadge"><rect x="14" y="33" width="7" height="11" rx="2" fill="#d2caff"/><rect x="26" y="27" width="7" height="17" rx="2" fill="#fff"/><rect x="38" y="23" width="7" height="21" rx="2" fill="#ffc77e"/></g>`,
  compare:`<g transform="rotate(-12 25 29)"><rect x="8" y="7" width="32" height="40" rx="6" fill="#ff8f59"/><path d="M14 17H30M14 23H25" stroke="#fff2d6" stroke-width="3" stroke-linecap="round"/></g><g class="tBadge"><rect x="23" y="15" width="31" height="39" rx="6" fill="#ffbe72" stroke="#fff2e5" stroke-width="2"/><path d="M30 25H46M30 32H41M30 39H44" stroke="#c65528" stroke-width="3" stroke-linecap="round"/></g>`,
  target:`<circle cx="29" cy="32" r="23" fill="#3c7ee9"/><circle cx="29" cy="32" r="16" fill="#e7f6ff"/><circle cx="29" cy="32" r="10" fill="#62b7fc"/><circle cx="29" cy="32" r="4" fill="white"/><g class="tBadge"><path d="M29 32L49 12" stroke="#234aba" stroke-width="3.5" stroke-linecap="round"/><path d="M42 10L50 2L51 11L59 12L51 20L42 19Z" fill="#2949bf"/></g>`
 }
 return `<svg viewBox="0 0 64 60" fill="none" aria-hidden="true">${content[type]}</svg>`
}
export const projectArt=()=>`<svg viewBox="0 0 250 177" fill="none" aria-hidden="true" class="tProjectsArt">
 <ellipse cx="123" cy="146" rx="85" ry="12" fill="#6863de" opacity=".12"/>
 <path d="M54 132L48 55Q47 45 58 45H96L109 55H185Q194 55 194 64V137Z" fill="#4233cc"/>
 <g class="tOrbitSheet"><g transform="rotate(10 161 93)"><rect x="97" y="23" width="84" height="99" rx="8" fill="#aba2fd"/><path d="M110 38H164M110 46H150" stroke="#6459d2" stroke-width="4" stroke-linecap="round"/></g>
 <g transform="rotate(-6 101 89)"><rect x="66" y="34" width="90" height="86" rx="8" fill="#fff" stroke="#dcd9ff"/><path d="M79 48H116M79 57H135" stroke="#c7c1ff" stroke-width="4" stroke-linecap="round"/><circle cx="113" cy="90" r="18" stroke="#9283fa" stroke-width="9"/><circle cx="113" cy="90" r="18" stroke="#21c3ae" stroke-width="9" stroke-dasharray="48 100"/></g></g>
 <path d="M53 139L60 91Q61 82 71 82H115L126 73H196Q207 73 205 83L197 135Q196 146 185 146H62Q52 146 53 139Z" fill="#6b5ef7"/><path d="M60 92Q61 82 71 82H115L126 73H196Q207 73 205 83" stroke="#afaaff" stroke-width="3"/>
 <circle cx="185" cy="126" r="20" fill="#18b99c"/><path d="M175 126L182 133L195 119" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>${sparkle(37,76,11,'#ff8953')}${sparkle(211,39,14,'#9179fc')}</svg>`

export function documentCover(key){
 const notes='<path d="M22 35h31M22 41h24M22 47h29" stroke="currentColor" opacity=".48" stroke-width="2.6" stroke-linecap="round"/>'
 const chart='<path d="M22 52h31" stroke="currentColor" opacity=".45"/><path d="M26 50v-7m8 7V39m8 11V33m8 17V29" stroke="currentColor" stroke-width="4"/>'
 const list=[0,1,2].map(n=>`<g transform="translate(22 ${30+n*9})"><rect y="-1" width="4" height="4" rx="1" stroke="currentColor" fill="none"/><path d="M10 1h16" stroke="currentColor" opacity=".6" stroke-width="2.6" stroke-linecap="round"/></g>`).join('')
 const line='<path d="M22 49l10-9 7 3 14-13" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M22 54h31" stroke="currentColor" opacity=".5"/>'
 const matrix=[1,.5,.28,.8,.36,.25,.5,.28,1].map((o,i)=>`<rect x="${22+i%3*11}" y="${29+Math.floor(i/3)*9}" width="9" height="7" fill="currentColor" opacity="${o}" rx="1"/>`).join('')
 const art=({weekly:line,roadmap:line,kpi:chart,summary:chart,risk:matrix,decision:matrix,corrective:list,audit:list,sop:list,blank:'<path d="M39 32v16M31 40h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'})[key]||notes
 return `<svg viewBox="0 0 74 78" aria-hidden="true" class="docPaper"><g transform="rotate(-8 32 40)"><rect x="11" y="12" width="46" height="58" rx="5" fill="currentColor" opacity=".3"/></g>
 <g transform="rotate(5 42 39)"><rect x="16" y="8" width="46" height="59" rx="4" fill="white" stroke="currentColor" stroke-opacity=".5"/><path d="M23 18H42" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M23 24H36" stroke="currentColor" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>${art}</g></svg>`
}
