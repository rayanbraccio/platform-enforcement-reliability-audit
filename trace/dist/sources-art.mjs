import {serviceLogos} from './service-logos.mjs'
import sheets from './sheets-icon.mjs'
const logos=Object.freeze({...serviceLogos,sheets})
export function providerMark(key){
 if(!Object.hasOwn(logos,key)) return ''
 return `<span class="sourceIcon" aria-hidden="true"><img src="${logos[key]}" alt="" width="32" height="32" class="logo-${key}"></span>`
}
// These illustrations are decorative and never show visitor data.
const illustration={
 notion:`<g transform="translate(22 11) rotate(7.5 45 39)">
   <rect x="6" y="8" width="86" height="88" rx="9" fill="#b9b1fd"/><rect width="86" height="88" rx="9" fill="#fff"/>
   <rect x="12" y="12" width="31" height="6" rx="3" fill="#4846e8"/>
   <path d="M14 29h55m-55 9h43m-43 9h25m-3 15h34" stroke="#cbc7fd" stroke-width="4" stroke-linecap="round"/>
   <rect x="12" y="54" rx="4" width="15" height="15" fill="#5ed5ae"/>
   <path class="srcWrite" d="m16 61 2.4 2.5 4.8-5.3" stroke="#144543" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" pathLength="1"/>
  </g>`,
 airtable:`<g transform="translate(8 18) rotate(-6 58 45)">
   <rect width="111" height="83" rx="9" fill="#fff"/>
   <path d="M0 19h111M0 41h111M0 63h111M45 0v87" fill="none" stroke="#ffe0bf" stroke-width="1.5"/>
   <rect x="8" y="7" width="27" height="5" rx="2.5" fill="#dda468"/>
   <rect x="53" y="7" width="16" height="5" rx="2.5" fill="#dda468"/>
   <path stroke="#f6d4ae" stroke-width="4" stroke-linecap="round" d="M10 30h25m-25 22h18m-18 22h24"/>
   <g class="srcRows"><rect x="53" y="24" rx="6" width="39" height="12" fill="#ff9970"/>
   <rect x="53" y="46" rx="6" width="31" height="12" fill="#71cbe9"/>
   <rect x="53" y="68" rx="6" width="48" height="12" fill="#ffc352"/></g>
  </g>`,
 sheets:`<g transform="translate(12 17) rotate(7.5 55 42)">
   <rect width="106" height="80" rx="9" fill="#fff"/>
   <path d="M0 20h106M0 40h106M0 60h106M21 0v80M42 0v80M63 0v80M84 0v80" fill="none" stroke="#c6efdf" stroke-width="1.3"/>
   <path class="srcWrite" pathLength="1" d="M10 55 31 34l22 10 20-21 17-11" fill="none" stroke="#00836d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="90" cy="12" r="5.4" fill="#00836d" stroke="#fff" stroke-width="2"/>
  </g>`,
 trello:`<g transform="translate(7 20) rotate(-7 58 44)">
   <rect width="49" height="83" rx="7" fill="#fff"/><rect width="49" height="83" x="55" rx="7" fill="#fff"/>
   <path d="M10 10h16m39 0h19" stroke="#9bb6ff" stroke-width="4" stroke-linecap="round"/>
   <g class="srcCard"><rect x="6" y="18" width="37" height="23" rx="4" fill="#4879f0"/>
   <path d="M12 25h19m-19 7h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>
   <rect x="6" y="46" width="37" height="21" rx="4" fill="#d0dfff"/>
   <rect x="61" y="18" width="37" height="18" rx="4" fill="#ffa8ae"/>
   <rect x="61" y="42" width="37" height="24" rx="4" fill="#a2c6ff"/>
  </g>`
}
export function providerArt(key){
 return `<div class="sourceCover" aria-hidden="true">${providerMark(key)}<svg class="sourceMini" viewBox="0 0 128 85">${illustration[key]}</svg></div>`
}
export function reviewArt(){
 const grid=Array.from({length:28},(_,n)=>{
  const x=101+n%7*27,y=95+Math.floor(n/7)*28
  if(n%7===2)return `<g class="rDay" style="--beat:${Math.floor(n/7)}"><rect x="${x-10}" y="${y-10}" width="20" height="20" rx="6" fill="#544fed"/><path d="M${x-4} ${y}l3 3 5-6" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>`
  return `<rect x="${x-6}" y="${y-6}" width="12" height="12" rx="4" fill="${n%7>4?'#ebeafa':'#d9d9f9'}"/>`
 }).join('')
 return `<svg class="reviewArt" aria-hidden="true" viewBox="0 0 370 237" width="370" height="237" fill="none">
  <path d="M307 187c40-10 34-51 9-75-21-19-2-53-37-64-30-10-49 14-99-9s-98-28-109 15c-10 44-58 45-46 93 9 35 46 22 70 48 32 35 60 17 95 16 62-2 72-13 117-24Z" fill="var(--runCloud,#dcdafe)"/>
  <g transform="rotate(-6 182 121)">
   <rect x="80" y="48" width="217" height="164" rx="21" fill="#665ee6" opacity=".25"/>
   <rect x="72" y="36" width="220" height="165" rx="19" fill="#fff"/>
   <path d="M72 55q0-19 19-19h182q19 0 19 19v20H72z" fill="#5249ef"/>
   <path d="M113 28v21m138-21v21" stroke="#27275a" stroke-width="9" stroke-linecap="round"/>
   <path d="M100 59h54m12 0h18" stroke="#b3b0ff" stroke-width="5" stroke-linecap="round"/>
   <rect x="142" y="81" width="26" height="112" rx="10" fill="#e1deff"/>
   ${grid}
  </g>
  <g transform="translate(65 149)">
   <circle cx="2" cy="5" r="33" fill="#555cc6" opacity=".18"/>
   <circle r="33" fill="#7ce7c1"/><circle r="25" fill="#c6fce3"/>
   <path d="M0 0-12 5" stroke="#145f56" stroke-width="4" stroke-linecap="round"/>
   <path class="rHand" d="M0 0V-16" stroke="#145f56" stroke-width="4" stroke-linecap="round"/>
   <circle r="3" fill="#145f56"/>
  </g>
  <g transform="translate(292 56) rotate(11)"><g class="rBell">
   <path d="M0-29v-7" stroke="#ab4b24" stroke-width="9" stroke-linecap="round"/>
   <circle cy="20" r="10" fill="#bb4f25"/>
   <path d="M-30 10q8-10 8-20a22 22 0 0 1 44 0q0 10 8 20 6 10-5 10h-50q-11 0-5-10" fill="#ff994c"/>
   <path d="M-14-10q0-10 10-13" stroke="#ffe1a3" stroke-width="4.3" stroke-linecap="round"/>
   <path d="M-29 12h58" stroke="#f87538" stroke-width="3.5" stroke-linecap="round"/>
  </g></g>
  <path d="M40 43v18m-9-9h18M328 117v12m-6-6h12" stroke="#9786fa" stroke-width="4" stroke-linecap="round"/>
  <circle cx="105" cy="16" r="5" fill="#ff9168"/><circle cx="298" cy="203" r="6" fill="#ffa1b0"/>
  <path d="M327 24l7-7m1 18 11-2m-30-17 3-11" stroke="#ff9769" stroke-width="4" stroke-linecap="round"/>
 </svg>`
}
