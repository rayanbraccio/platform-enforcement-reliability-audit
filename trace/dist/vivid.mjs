// Fixed, decorative SVG assets. All paths are app-owned, and no user content
// is interpolated into the returned SVG. Each host button names its action.
const trace='M3.3 3.5H23L21.5 6.5H1.8ZM1 8.5H12L9 21H5.7L8 11.5H.25ZM14.25 8.5H20.5L19 11.5H16.8L14.5 21H11.25Z'
const path=(d,attr='')=>`<path d="${d}"${attr}/>`
const solid=(d,opacity=1)=>path(d,` fill="currentColor" stroke="none" opacity="${opacity}"`)
const dot=(cx,cy,r)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor" stroke="none"/>`
const ring=(cx,cy,r)=>`<circle cx="${cx}" cy="${cy}" r="${r}"/>`
const colour=content=>`<g class="accent15">${content}</g>`
const rounded=(x,y,w,h,r)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const repeat=(n,part)=>Array.from({length:n},(_,i)=>part(i)).join('')
const svg=(classes,size,px,content)=>`<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="${classes}" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${size===24?1.65:2.7}">${content}</g></svg>`

// The small set is built on a 24-unit grid. Open contours and separated
// terminals distinguish related destinations even at menu size.
const weave=solid(trace)
const link=path('M10 7.3 13 4.3A4.74 4.74 0 0 1 19.7 11l-3 3M14 16.7l-3 3A4.74 4.74 0 0 1 4.3 13l3-3M8.7 15.3l6.6-6.6')
const layer=path('m2.5 7.6 9.5-5 9.5 5-9.5 5zM2.5 12l9.5 5 9.5-5M2.5 16.4l9.5 5 9.5-5')
const clock=ring(12,12,9.3)+path('M12 6.5V12l4 2.4')
const profile=ring(12,8.4,3.8)+path('M4.6 20a7.85 6 0 0 1 14.8 0')
const account=ring(12,12,9.7)+ring(12,9.3,3.1)+path('M5.7 19.2C6.5 16.3 8.9 15 12 15s5.5 1.3 6.3 4.2')
const panel=rounded(2.5,4,19,16,2.4)+path('M9 4v16')+solid('M5 7h1.6v3H5z')
const table=rounded(2.5,4,19,16,2.3)+path('M2.5 9.5h19M9.5 9.5V20M2.5 14.8h19')
const copy=rounded(8,8,13,13,2.2)+path('M4 15.5q-1-.3-1-2V5.2Q3 3 5.2 3h8.3q1.7 0 2 1')
const shield=path('M12 2.5c2.6 1.6 5.3 2.7 8.3 3.2v5.1c0 5.3-3.1 8.7-8.3 11-5.2-2.3-8.3-5.7-8.3-11V5.7c3-.5 5.7-1.6 8.3-3.2Z')+path('m8.6 12 2.3 2.3 4.7-5')
const launch=solid('M9.5 6.9v10.2l8.4-5.1Z')
const file=path('M5 4.5q0-2 2-2h7l5 5v12q0 2-2 2H7q-2 0-2-2ZM14 2.5V8h5')
const settings=path('M3 6h3m5 0h10M3 12h10m5 0h3M3 18h5m5 0h8')+ring(8.5,6,2.1)+ring(15.5,12,2.1)+ring(10.5,18,2.1)
const icons={
 home:path('M3.2 10.1 12 2.9l8.8 7.2V19q0 2-2 2H5.2q-2 0-2-2Z')+path('M9.3 16.6h5.4'),
 history:path('M3.1 9.3a9.3 9.3 0 1 1 2.3 9.25M12 6.8V12l3.5 2.1')+dot(2.9,13,1.05)+dot(3.7,16,.85),
 folder:path('M2.3 6q0-2 2-2h5.4l2.8 3h7.2q2 0 2 2v9q0 2-2 2H4.3q-2 0-2-2ZM2.3 10.5h11.3'),
 sheet:table,table,
 chart:path('M4 19V9m5 10V4m5 15v-7m5 7V7',' stroke-width="2.4"'),
 impact:path('M3.5 20V14M9 20V10m5.5 10V6M20 20v-9',' stroke-width="2.25"')+colour(dot(20,5,1.9)),
 ai:weave,coach:weave,aura:weave,
 simulation:layer,
 notes:file+path('M8.5 12h7M8.5 16h4.5'),
 paths9:ring(6,6,3.1)+ring(18,18,3.1)+path('M9.1 6h6.4Q18 6 18 8.5V11M14.9 18H8.5Q6 18 6 15.5V13'),
 plugs:link,join:link,
 grid9:rounded(3,3,7,7,1.6)+rounded(3,14,7,7,1.6)+rounded(14,14,7,7,1.6)+colour(ring(17.5,6.5,3.55)),
 scenes:rounded(2.5,6.3,19,14.4,2.6)+path('M6 2.8h12')+solid('M10 9.8v7.4l6-3.7Z'),
 play9:ring(12,12,9.4)+launch,
 info:ring(12,12,9.4)+path('M9 9.3a3 2.8 0 1 1 4.8 2.15c-1 .7-1.8 1.1-1.8 2.5')+dot(12,17.2,1.1),
 shield,appeal:shield,user:account,person:profile,
 globe:ring(12,12,9.5)+path('M2.5 12h19M12 2.5a15 15 0 0 0 0 19 15 15 0 0 0 0-19'),
 sun:ring(12,12,4.35)+path('M12 1.8v2m0 16.4v2M1.8 12h2m16.4 0h2M4.8 4.8l1.4 1.4m11.6 11.6 1.4 1.4M4.8 19.2l1.4-1.4M17.8 6.2l1.4-1.4'),
 moon:path('M20.9 14.2A9.1 9.1 0 0 1 9.8 3.1a9.1 9.1 0 1 0 11.1 11.1Z'),
 command:path('M8.5 8.5h7v7h-7ZM8.5 8.5H5.7A2.8 2.8 0 1 1 8.5 5.7Zm7 0V5.7a2.8 2.8 0 1 1 2.8 2.8Zm0 7h2.8a2.8 2.8 0 1 1-2.8 2.8Zm-7 0v2.8a2.8 2.8 0 1 1-2.8-2.8Z'),
 menu:path('M3.5 6.5h17M3.5 12h12m-12 5.5h17'),
 panel9:panel,hide:panel,switch15:settings,settings,
 search:ring(10.6,10.6,7.4)+path('m16 16 5 5'),
 add:path('M12 4.8v14.4M4.8 12h14.4'),close:path('M5.8 5.8 18.2 18.2M5.8 18.2 18.2 5.8'),
 check:path('m3.7 12.5 5.1 5.2 11.5-12',' stroke-width="2.35"'),
 lock:rounded(5,9.7,14,11,2)+path('M8 9.7V7a4 4 0 0 1 8 0v2.7M12 14v2.5'),
 clip:path('m20.6 11.3-8.25 8.25a5.6 5.6 0 0 1-7.9-7.9l8.65-8.6a3.7 3.7 0 0 1 5.25 5.25l-8.6 8.6a1.8 1.8 0 0 1-2.55-2.55L15.5 6'),
 clock,delay:clock,copy,duplicate:copy,
 upload:file+path('M8.5 14.7h7M12 11.2v7'),
 download:path('M3 11v7.2q0 2 2 2h14q2 0 2-2V11M7 16h10M12 3v9'),
 leave:path('M11 3H5q-2 0-2 2v14q0 2 2 2h6m-2-9h7')+ring(19,12,2.7),
 target:ring(12,12,8)+ring(12,12,3.3)+path('M12 1.6V5M12 19v3.4M1.6 12H5M19 12h3.4'),
 arrow:solid('M5 5v14l11-7z')+path('M18.5 5v14',' stroke-width="2.25"'),
 reset:path('M7 4.6A8.8 8.8 0 1 1 3.3 13')+dot(4.2,8.1,1.3)
}
export function vivid(name){
 return Object.hasOwn(icons,name)?svg('icon vivid14 v14-'+name,24,24,icons[name]):''
}

// Larger chapter marks: the same fine drafting lines, a single ink layer and
// one colour plane per mark. They have no axes, numbers or data semantics.
const group=(transform,content)=>`<g transform="${transform}">${content}</g>`
const tint=(d,a=.14)=>colour(solid(d,a)+path(d))
const hair=d=>path(d,' stroke-width="1.8"')
const heavier=d=>path(d,' stroke-width="3.6"')
const orbit=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`
const rotate=(angle,content)=>group('rotate('+angle+' 48 48)',content)
const rects=(n,w,gap,heights)=>repeat(n,i=>{
 const x=(96-(w+gap)*n+gap)/2+i*(w+gap)
 const h=heights[i]
 const d=`M${x} 80v-${h}l${w}-6v${h}Z`
 return i===2?colour(solid(d,.84)+path(d)):path(d)
})
const illustrations={
 impact:['indigo',rects(4,12,6,[22,40,61,46])+colour(dot(75,14,4))],
 upload:['indigo',path('M21 57V24l26-14 26 14v33M11 45v20l36 20 36-20V45M11 45l10-6m52 0 10 6M11 45l36 20 36-20')+
   colour(heavier('M33 31h28M33 40h28M33 49h17'))],
 paste:['mint',path('M35 17H20v67h56V17H61')+rounded(34,9,28,15,3)+
   colour(solid('M29 36h12v38H29z',.85))+path('M50 38h16m-16 11h16M50 60h16M50 71h10')],
 checks:['coral',ring(40,40,28)+heavier('M60 60 82 82')+
   colour(path('M24 39h4l7 8 15-17h7'))+hair('M67 16h13v13M12 67v13h13')],
 'compare-files':['mint',path('M12 13v70M84 13v70M12 25c36 0 36 45 72 45')+
   colour(heavier('M12 70c36 0 36-45 72-45')+dot(12,70,4.7)+dot(84,25,4.7))+
   dot(12,25,4.7)+dot(84,70,4.7)],
 dashboard:['indigo',path('M43 13A35 35 0 1 0 83 53H63a15.5 15.5 0 1 1-20-20Z')+
   tint('M52 9Q83 12 87 44H67Q64.5 31.5 52 29Z',.58)+hair('M21.5 74.5 35 61')],
 decision:['mint',path('M13 21H36C57 21 41 74 64 74h19M13 74h23c13 0 13-15 14-21')+
   colour(heavier('M51 40c2-13 5-19 16-19h16')+dot(83,21,5))+
   ring(13,21,4.2)+ring(13,74,4.2)+ring(83,74,4.2)],
 pace:['indigo',path('M12 12v68h72M20 24l21 14 33 32')+colour(heavier('M20 24l21 26 19-4 18 18')+dot(41,50,5)+dot(78,64,5))],
 'sim-tab:capacity':['mint',repeat(6,i=>{
   const d=`M11 ${75-i*7.7}h11l15-18 17 20 15-16h16`
   return i===5?colour(heavier(d)):path(d)
 })],
 'sim-tab:policy':['indigo',ring(48,48,36)+repeat(12,i=>rotate(i*30,i%3?hair('M48 18v4'):path('M48 17v6')))+
   colour(heavier('M48 29v19l15 10')+dot(48,48,4.5))+hair('M35 4h26')],
 'sim-tab:target':['coral',repeat(3,i=>ring(48,48,17+i*10))+
   hair('M48 4v30M48 62v30M4 48h30m28 0h30')+colour(dot(48,48,7)+heavier('M48 11A37 37 0 0 1 85 48'))],
 'sim-tab:mix':['mint',repeat(4,i=>{
   const w=[27,41,20,50][i],y=15+i*18
   return colour(solid(`M12 ${y}h${w}v12H12Z`,.82))+path(`M${w+18} ${y+1}H84v10H${w+18}Z`)
 })],
 template:['mint',path('M12 16h72v64H12ZM12 32h72M12 48h72M12 64h72M36 16v64M60 16v64')+
   colour(solid('M12 16h72v16H12z',.75)+solid('M12 32h24v48H12z',.21))],
 documents:['coral',path('M21 21H11v64h49V74M32 13h36l16 16v42H32ZM68 13v16h16')+
   colour(heavier('M43 39h27M43 49h27M43 59h16'))+hair('M22 30v45h29')],
 'pj-new':['indigo',path('M11 46V19h29l8 9h30v14M11 46v28h64l10-32H42l-7 6H11')+
   colour(heavier('M45 61h14M52 54v14')+hair('M20 38h15'))],
 'pj-join':['coral',orbit(48,49,36,18)+rotate(60,orbit(48,49,36,18))+
   colour(rotate(-60,orbit(48,49,36,18))+dot(48,49,5.5)+dot(66,18,4.7))],
 routines:['indigo',repeat(5,i=>rotate(-24,group('translate(0 '+(i*10-20)+')',i===4?colour(orbit(48,48,30,15)):orbit(48,48,30,15))))],
 connections:['mint',rotate(-37,path('M42 63H24a15 15 0 0 1 0-30h18a15 15 0 0 1 15 15')+
   colour(path('M54 33h18a15 15 0 0 1 0 30H54a15 15 0 0 1-15-15')+heavier('M27 48h42')))]
}
export function toolArt(action){
 if(!Object.hasOwn(illustrations,action))return ''
 const [tone,art]=illustrations[action]
 return svg('art14 draft15-'+tone,96,64,art)
}
