// Trace's two illustration scales. Navigation symbols are drawn at 24 units.
// Larger objects keep their own depth, highlights and surfaces at 96 units.
const pigments={
  iris:'c7c0ff 8770ff 583be9', grape:'9e82ff 633bf0 352085',
  tide:'b1fff2 43e2cc 0aa5a0', sea:'47e2df 0bb7bf 1168a6',
  poppy:'ffb682 ff755d f63c67', peach:'ffe2a4 ffa962 fa644d',
  lemon:'fff8c4 ffd25c ff9d33', sky:'aae9ff 6ea5ff 3564f6',
  night:'5e5eab 333368 171242', pearl:'ffffff f7f5ff c8c7fb',
  ice:'e3feff a0f9f8 50b5ff', lilac:'ffd6f2 d096ff 9856ff',
  leaf:'b9ffe2 42daa1 00a377', pine:'37cfaf 06a181 046057',
  gold:'c47239 f68629 ffbd3b', rose:'ed4f99 ac4784 8f335f',
  plum:'806ae3 6840d3 3c2892', paper:'ffffff ffffff e0e1fc'
}
let serial=0
function draw(size,name,paint){
 const prefix='tr14'+(++serial)+'-'
 const defs=new Map()
 function ink(tone){
  if(!Object.hasOwn(pigments,tone))return tone
  if(!defs.has(tone)){
   const stops=pigments[tone].split(' ').map((color,i)=>`<stop offset="${i/2}" stop-color="#${color}"/>`).join('')
   defs.set(tone,`<linearGradient id="${prefix+tone}" x1=".25" y1="0" x2=".68" y2="1">${stops}</linearGradient>`)
  }
  return 'url(#'+prefix+tone+')'
 }
 const p=(d,tone,opacity=1)=>`<path fill="${ink(tone)}" opacity="${opacity}" d="${d}"/>`
 const r=(x,y,w,h,rx,tone,opacity=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${ink(tone)}" opacity="${opacity}"/>`
 const c=(x,y,rad,tone,opacity=1)=>`<circle cx="${x}" cy="${y}" r="${rad}" fill="${ink(tone)}" opacity="${opacity}"/>`
 const l=(d,tone,width,opacity=1)=>`<path fill="none" stroke="${ink(tone)}" stroke-width="${width}" opacity="${opacity}" d="${d}"/>`
 const g=(transform,...items)=>`<g transform="${transform}">${items.join('')}</g>`
 const art=paint({p,r,c,l,g}),small=size===24,px=small?24:64
 const classes=small?'icon vivid14 v14-'+name:'art14'
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="${classes}" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}" stroke="none" stroke-linecap="round" stroke-linejoin="round">${defs.size?'<defs>'+[...defs.values()].join('')+'</defs>':''}${art}</svg>`
}

function spark(p,x,y,s,tone){
 return p(`M${x} ${y-s}q${s*.14} ${s*.86} ${s} ${s}q-${s*.86} ${s*.14} -${s} ${s}q-${s*.14} -${s*.86} -${s} -${s}q${s*.86} -${s*.14} ${s} -${s}Z`,tone)
}
function links({g,l}){
 const left='M9.8 7.4H5.9a4.6 4.6 0 0 0 0 9.2h3.9'
 const right='M14.2 7.4h3.9a4.6 4.6 0 0 1 0 9.2h-3.9'
 return g('rotate(-45 12 12)',l(left,'sea',3.3),l(right,'iris',3.3),l('M7.8 12h8.4','#a17dff',3.2))
}
const icons={
 home:({p,r})=>p('M2.4 9.7 10 3a3 3 0 0 1 4 0l7.5 6.7a2 2 0 0 1-.9 3.5v5.1a3 3 0 0 1-3 3H6.4a3 3 0 0 1-3-3v-5.1a2 2 0 0 1-1-3.5Z','iris')+r(9.4,13.4,5.2,8.1,2.4,'pearl'),
 history:({l,c})=>l('M3.3 9A9 9 0 1 1 5 17','sky',3)+l('M12 7v5l3.5 2','#6e92fa',2.2)+c(3,13,1.7,'peach'),
 folder:({p,r})=>p('M1.6 7a3 3 0 0 1 3-3h4.5q1 0 1.8.8l1.8 1.8h6.6a2.6 2.6 0 0 1 2.6 2.6V18q0 2.4-2.6 2.4H5A3.4 3.4 0 0 1 1.6 17Z','poppy')+r(4.5,8,15.4,8,1.8,'#fff5ce')+p('M2 11Q2 9.6 4 9.6h16.4q2.5 0 2 2.5l-.9 5.7q-.4 2.7-3 2.7H5.4q-2.5 0-2.7-2.6Z','lemon'),
 sheet:({l,r})=>r(3.2,2,17.6,20,3.8,'pine')+l('M7 7h10M7 11.6h10M7 16h10M11.5 7v9','#e8fff8',1.8),
 chart:({r})=>r(2,11,5.3,10,2.3,'sky')+r(9.4,3,5.3,18,2.3,'iris')+r(16.8,7.7,5.3,13.3,2.3,'tide'),
 ai:({p})=>spark(p,10.2,13,10.3,'iris')+spark(p,18.7,5.7,5.2,'lemon')+spark(p,20.2,18.4,3.3,'lilac'),
 notes:({p,r,l})=>p('M3.6 5a3 3 0 0 1 3-3H14l6.3 6.3V19a3 3 0 0 1-3 3H6.6a3 3 0 0 1-3-3Z','poppy')+p('M14 2v4.4q0 2 2 2h4.3Z','#ffdeae')+l('M7.8 12H16m-8.2 4H13','#fff',1.8),
 paths9:({p,l})=>l('M10 4H8a5 5 0 0 0-5 5v4M14 20h2a5 5 0 0 0 5-5v-4','sea',2.6)+p('M15 1.5 6.4 12.7q-.8 1.2.7 1.2h4.1l-1.6 8.3q-.2 1.2.9.1L18 10.7q.5-.9-.7-.9h-4L16 2q.4-1.9-1-.5Z','lemon'),
 plugs:links,
 grid9:({r,c,p})=>r(2,2,8.9,8.9,2.6,'iris')+c(17.6,6.5,4.6,'poppy')+p('M2 17.6A4.6 4.6 0 0 1 6.6 13H11v4.6A4.6 4.6 0 0 1 6.4 22H2Z','sea')+r(13.2,13.2,8.8,8.8,2.6,'lemon'),
 scenes:({p,r})=>r(1.5,4.2,21,15.6,4.6,'poppy')+p('M10 8.6q0-.8.8-.4l5 3.2q.8.6 0 1.2l-5 3.2q-.8.4-.8-.4Z','#fff'),
 play9:({c,p})=>c(12,12,10.5,'grape')+p('M9.8 7.8q0-1.1 1.1-.5l6.1 4q.9.7 0 1.4l-6.1 4q-1.1.6-1.1-.5Z','#fff'),
 info:({c,l})=>c(12,12,10,'sky')+l('M8.8 9.1c.2-4.1 6.6-4.1 6.6-.4 0 2.9-3.3 2.7-3.3 5.2','#fff',2.1)+c(12,17.3,1.25,'#fff'),
 shield:({l,p})=>p('M12 1.4 3 5v6.2q0 7.3 9 11.5 9-4.2 9-11.5V5Z','sea')+l('M7.9 11.6l3 3 5.3-5.4','#fff',2.35),
 user:({p,c,l})=>c(12,12,11.8,'grape')+c(12,9.1,4.45,'lemon')+p('M3.3 19.8q1-5.4 8.7-5.4t8.7 5.4a11.65 11.65 0 0 1-17.4 0Z','peach')+l('M5.2 17.5q2.4-2.7 7.1-2.7','#fff6da',.8,.66),
 globe:({c,l})=>c(12,12,10.2,'sky')+l('M2.6 12h18.8m-9.4-9.7a15.4 15.4 0 0 0 0 19.4 15.4 15.4 0 0 0 0-19.4','#c4fbfa',1.65),
 sun:({c,l})=>c(12,12,6,'lemon')+l('M12 1.7v1.5m0 17.6v1.5M1.7 12h1.5m17.6 0h1.5M4.6 4.6l1.2 1.2m12.4 12.4 1.2 1.2M4.6 19.4l1.2-1.2M18.2 5.8l1.2-1.2','#ffad31',2.1),
 moon:({p})=>p('M13 1.9a10.2 10.2 0 1 0 9.2 13A9.8 9.8 0 0 1 13 1.9','iris')+spark(p,17,6.5,4.2,'peach'),
 coach:({p,c,r,l})=>p('M1.2 12.4q0-8.5 10.6-8.5t10.6 8.5q0 8-10.6 8a18 18 0 0 1-2.7-.2L4.2 22q-.9.3-.7-.7l.5-3.1q-2.8-2.2-2.8-5.8Z','ice')+r(4.1,8.2,15.8,8.7,4.3,'night')+r(8,10.3,2.35,4.3,1.175,'#a8ffee')+r(13.8,10.3,2.35,4.3,1.175,'#a8ffee')+spark(p,19.5,4.3,4.4,'lemon'),
 impact:({p,r,l})=>r(2,13,5,8,2.2,'sea')+r(9.3,7,5,14,2.2,'iris')+r(16.6,10,5,11,2.2,'lilac')+spark(p,18.7,4.9,4.6,'lemon')
}
export function vivid(name){
 return Object.hasOwn(icons,name)?draw(24,name,icons[name]):''
}

// Shared material constructions. Every entry has a distinct silhouette.
function sheet({r,l,p},tone='paper',edge='iris',fold='pearl'){
 const outline='M21 25q0-9 9-9h29l16 16v38q0 10-10 10H30q-9 0-9-9Z'
 return `<g transform="translate(-1 4)">${p(outline,edge)}</g>`+p(outline,tone)+
 p('M56 19v10q0 6 6 6h13v-3L59 16Z','#372591',.11)+
 p('M59 16v10q0 6 6 6h10Z',fold)+l('M23 32v-7q0-7 7-7h25','#fff',1.8,.65)
}
function writing({r},tone='iris'){
 return r(30,28,21,6,3,tone)+r(30,42,36,4,2,tone,.72)+r(30,51,31,4,2,tone,.62)+r(30,60,24,4,2,tone,.44)
}
function grid({r,l},tone,y=37){
 return r(29,y,38,33,3,tone,.18)+l(`M30 ${y+10}h36m-36 11h36m-25-20v31m13-31v31`,tone,2,.81)
}
function badge({g,c,l},x,y){
 return g(`translate(${x} ${y})`,c(0,2,17,'pine'),c(0,0,17,'tide'),l('M-7 0l5 5L8-5','#084955',4.2),l('M-13-7q5-9 17-8','#edfffc',1.8,.8))
}
function lens({c,l,g,r}){
 return g('rotate(-43 67 63)',r(61,56,12,35,6,'plum'),r(63,65,3,21,1.5,'#c7bbff',.7),
  c(67,49,21,'gold'),c(67,46,21,'lemon'),c(67,46,15,'sea'),c(67,47,14,'ice'),
  l('M57 44q1-7 8-8','#fff',3,.9),l('M51 36q5-9 18-9','#fff',2,.8))
}
function torso({g,c,p,l},x,y,scale,surface,shade){
 return g(`translate(${x} ${y}) scale(${scale})`,p('M-21 17q0-16 21-16t21 16q0 7-8 7h-26q-8 0-8-7Z',shade),p('M-21 15q0-16 21-16t21 16q0 6-8 6h-26q-8 0-8-6Z',surface),
 l('M-18 12Q-15 2-4 2','#fff',2,.6),c(0,-11,13,shade),c(0,-13,13,surface),c(-5,-19,3,'#fff',.45))
}
function clip({g,r,p,l}){
 return g('rotate(10 47 51)',r(15,14,66,72,10,'grape'),r(16,11,65,71,10,'iris'),
 r(22,18,53,57,6,'paper'),r(29,31,25,5,2.5,'#695ec5'),grid({r,l},'#8473ef',39),
 r(31,11,34,11,5,'plum'),r(31,9,34,11,5,'lemon'),p('M41 12a7 7 0 0 1 14 0Z','lemon'),r(37,13,22,3,1.5,'#fff1c1'))
}
function capacity(h){
 const {g,c,l,p}=h
 return g('rotate(-3 48 48)',torso(h,27,45,.84,'tide','sea'),torso(h,70,44,.84,'lemon','gold'),torso(h,49,56,1.28,'iris','plum'),
 spark(p,47,13,8,'peach'))
}
function stopwatch({g,r,p,c,l}){
 return g('rotate(13 48 50)',r(43,8,11,17,3,'night'),r(36,5,25,10,4,'iris'),g('rotate(-46 20 24)',r(13,17,14,12,4,'grape')),
 c(48,55,34,'rose'),c(48,52,34,'poppy'),c(48,52,27,'gold'),c(48,53,26,'paper'),
 p('M48 53V30a23 23 0 0 1 23 23Z','lemon'),
 l('M48 32v21l-10 8','#4b388f',5),c(48,53,5,'grape'),l('M26 53h2m40 0h2M48 73v2','#fa7754',3),
 l('M18.5 40a32 32 0 0 1 44-16','#fff',2,.71))
}
function target({g,p,c,l,r}){
 return g('rotate(-12 48 48)',c(44,55,36,'rose'),c(46,52,36,'poppy'),c(46,52,29,'pearl'),c(46,52,22,'poppy'),c(46,52,15,'pearl'),c(46,52,9,'poppy'),
 l('M18 34a34 34 0 0 1 43-12','#fff',2,.64),
 l('M46 52 69 34','#93294d',7,.28),l('M46 52 72 26','night',5),c(73,24,14,'grape'),c(75,21,13,'iris'),c(71,16,3.8,'#fff',.61))
}
function mix({g,p,l}){
 const bottom='M43 40V14a35 26 0 1 0 31 39Z'
 const top='M51 37V11a35 26 0 0 1 35 26Z'
 const middle='M55 44h31q0 5-4 12Z'
 return g('translate(0 5)',
  p('M8 40v14a35 26 0 0 0 66 13V53Z','grape'),p(bottom,'iris'),l('M11 40q0-20 29-24','#f1e8ff',2.2,.65),
  p('M51 37v6h35v-6Z','sea'),p(top,'tide'),l('M54 13q25 2 30 22','#fff',2,.6),
  p('M55 44v12l27 13q4-4 4-13V44Z','gold'),p(middle,'lemon'))
}
function impact({g,l,r,c,p}){
 const bar=(x,y,w,tone,edge,shine)=>g(`translate(${x} ${y})`,
  r(0,0,17,w,5,edge),r(0,0,13,w-3,5,tone),r(1,1,14,6,3,shine),r(2,7,2,w-15,1,'#fff',.35))
 return g('rotate(-7 47 51)',bar(10,48,31,'tide','sea','#bcfff1'),bar(32,34,45,'sky','plum','#cdf0ff'),bar(54,16,63,'iris','plum','#d6c6ff'),
 c(69,63,18,'gold'),c(70,60,18,'lemon'),l('M61 60l6 6 12-13','#623619',4.5),l('M55 53q6-11 20-8','#fff',1.8,.74),spark(p,18,22,9,'peach'))
}
function automate({g,c,p,l}){
 return g('rotate(7 48 48)',l('M31 19A33 33 0 0 0 19 66M65 77A33 33 0 0 0 77 30','grape',11),
 l('M31 16A33 33 0 0 0 19 63M65 74A33 33 0 0 0 77 27','iris',10),c(17,63,8,'tide'),c(77,27,8,'tide'),
 p('M52 11 22 51q-2 4 3 4h16l-6 28q-1 5 4 2l32-42q2-4-3-4H51l6-26q1-5-5-2Z','gold'),
 p('M52 9 22 48q-2 4 3 4h16l-6 28q-1 5 4 2l32-42q2-4-3-4H51l6-25q1-5-5-2Z','lemon'),l('M26 47 50 15','#fff',2,.76))
}
function archive({g,p,r,l}){
 return g('rotate(-6 47 47)',
  p('M10 28q0-9 9-9h16q5 0 8 4l5 5h27q9 0 9 9v35q0 8-9 8H19q-9 0-9-9Z','poppy'),
  g('rotate(11 52 48)',r(26,16,49,48,7,'sky')),r(18,30,57,37,5,'paper'),
  p('M13 46q0-5 6-5h64q6 0 5 6l-4 27q-1 8-11 8H23q-8 0-9-8Z','gold'),
  p('M13 44q0-6 7-6h63q6 0 5 7l-4 25q-1 8-11 8H23q-8 0-9-8Z','lemon'),
  l('M19 40h58','#fff',1.8,.65),r(39,44,21,5,2.5,'#b06927',.55))
}
function connected({g,l}){
 return g('rotate(-41 48 48)',
  l('M39 32H27a16.5 16.5 0 0 0 0 33h12','pine',14),l('M39 29H27a16.5 16.5 0 0 0 0 33h12','tide',14),
  l('M57 32h12a16.5 16.5 0 1 1 0 33H57','plum',14),l('M57 29h12a16.5 16.5 0 1 1 0 33H57','iris',14),
  l('M32 48h32','#cb6b36',13),l('M32 45h32','#ffc159',13),l('M33 42h30','#fff5a8',3),
  l('M9 35q4-9 17-9h9m24 0h10q9 0 14 7','#fff',2.5,.59))
}
function docs(h){
 const {g,r,p,l}=h
 return g('rotate(-10 48 50)',g('rotate(-8 44 43)',r(14,14,54,64,8,'iris')),sheet(h),writing(h))+
 g('rotate(35 70 53)',r(62,23,15,54,4,'gold'),r(62,23,11,54,4,'lemon'),r(62,20,15,10,4,'poppy'),r(62,28,15,5,1.4,'night'),
  p('M62 74h15l-6.5 13q-1 2-2 0Z','#ffd1ae'),p('M66 82h7l-2.5 5q-1 2-2 0Z','#312458'),r(64,35,2.5,35,1,'#fff5b7'))
}
function dashboard({g,r,c,p,l}){
 return g('rotate(-7 45 47)',r(8,19,80,62,11,'grape'),r(8,15,80,62,11,'iris'),r(13,20,70,52,7,'night'),
 r(20,27,22,4,2,'#acacde'),r(20,38,14,4,2,'#acacde',.65),r(20,52,7,13,2.5,'ice'),r(31,47,7,18,2.5,'tide'),r(42,40,7,25,2.5,'iris'),
 p('M67 39V23a16 16 0 1 0 16 16Z','lemon'),p('M71 34V15a19 19 0 0 1 19 19Z','poppy'),l('M15 19q2-2 7-2h46','#fff',2,.42))
}
function upload(h){
 const {g,p,r,l}=h
 return g('rotate(-5 46 48)',
 p('M11 47 26 32H70L85 47v23q0 11-11 11H22Q11 81 11 70Z','grape'),
 g('translate(4 -4) rotate(15 48 46)',sheet(h,'ice','sea','paper'),writing(h,'sea')),
 p('M10 48q0-4 4-4h14l7 10h26l7-10h14q4 0 4 4v20q0 10-10 10H20Q10 78 10 68Z','iris'),
 l('M14 46h13l7 10h28l7-10h12','#fff',1.9,.45),r(36,64,24,5,2.5,'#f8f6ff'))
}
function compare(h){
 const {g,r,l,p,c}=h
 return g('rotate(-13 32 44)',r(10,10,45,63,7,'pine'),r(10,8,45,62,7,'tide'),
 l('M19 22h19m-19 9h27m-27 9h15','#fff',4,.85))+
 g('rotate(11 61 51)',r(39,20,45,64,7,'plum'),r(39,17,45,64,7,'iris'),
 l('M48 30h18m-18 10h27m-27 10h17','#fff',4,.85))+
 c(37,64,18,'gold')+c(37,61,18,'lemon')+l('M29 57h16m-16 8h16','#78452a',4.2)
}
function inspect(h){
 return h.g('rotate(-9 47 44)',sheet(h),writing(h,'sky'))+lens(h)
}
function practice(h){
 const {g,p,l}=h
 return g('rotate(-10 45 45)',sheet(h,'iris','plum','paper'),writing(h,'#fff'))+
 p('M65 37 43 45v13q0 20 22 29 22-9 22-29V45Z','pine')+
 p('M65 34 43 42v13q0 20 22 29 22-9 22-29V42Z','tide')+l('M55 57l7 7 13-15','#0b6157',5)
}
function excel(h){
 return h.g('rotate(8 48 47)',sheet(h,'leaf','pine','paper'),h.r(29,26,21,5,2.5,'#fff'),grid(h,'#fff',36))+
 h.g('rotate(-6 24 61)',h.r(6,43,34,35,7,'night'),h.r(6,40,34,35,7,'pine'),h.l('M16 50l14 15m-14 0 14-15','#fff',4))
}
function team(h){
 return torso(h,64,37,1,'lemon','gold')+torso(h,36,54,1.25,'iris','plum')+badge(h,69,67)
}
const illustrations={
 impact,upload,paste:clip,checks:inspect,'compare-files':compare,dashboard,decision:practice,
 'sim-tab:capacity':capacity,'sim-tab:policy':stopwatch,'sim-tab:target':target,'sim-tab:mix':mix,
 template:excel,documents:docs,'pj-new':archive,'pj-join':team,routines:automate,connections:connected
}
export function toolArt(action){
 return Object.hasOwn(illustrations,action)?draw(96,'art',illustrations[action]):''
}
