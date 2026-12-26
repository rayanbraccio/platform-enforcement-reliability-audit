// A field of projected, twisted ellipses, generated entirely on the device.
// Its orientation responds to the pointer, never to the user's data.
export function animateSignal(canvas){
 if(!canvas)return ()=>{}
 const ctx=canvas.getContext('2d',{alpha:true})
 if(!ctx)return ()=>{}
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const {sin,cos,PI}=Math,tau=2*PI
 const count=152,steps=80
 const angles=Array.from({length:steps+1},(_,i)=>[cos(i*tau/steps),sin(i*tau/steps)])
 const rings=Array.from({length:count},(_,i)=>({u:i*tau/count,index:i,points:new Float32Array(2*(steps+1))}))
 let frame=0,live=true,seen=true,last=0,phase=.6,mx=0,my=0,tx=0,ty=0,w=1,h=1
 function paint(){
   const dark=document.documentElement.dataset.theme==='dark'
   ctx.clearRect(0,0,w,h)
   const scale=Math.min(w/4.22,h/3.12),az=-.38+.09*sin(phase)+mx,tilt=.99+.135*cos(phase*.86)+my
   const c=cos(az),s=sin(az),b=cos(tilt),a=sin(tilt)
   const offset=.4*phase
   // Project each closed cross-section of a twisted toroidal ribbon.
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
   for(const ring of rings){
     const u=ring.u,co=cos(u),si=sin(u),twist=1.5*u+.46*sin(phase)-.45
     const e=cos(twist),f=sin(twist)
     const radius=1.25+.14*sin(3*u+offset),z0=.43*sin(2*u+.65+offset)
     const major=.69+.12*sin(2*u+phase*.6)
     ring.z=radius*si*a+z0*b
     for(let j=0;j<=steps;j++){
       const p=angles[j][0]*major,q=angles[j][1]*.27
       const r=radius+e*p-f*q, x=r*co,y=r*si,z=z0+f*p+e*q
       const depth=1+(y*a+z*b)*.069,v=y*b-z*a
       ring.points[2*j]=w*.5+(x*c-v*s)*scale*depth
       ring.points[2*j+1]=h*.505+(x*s+v*c)*scale*depth
       const px=ring.points[2*j],py=ring.points[2*j+1]
       left=Math.min(left,px);right=Math.max(right,px)
       top=Math.min(top,py);bottom=Math.max(bottom,py)
     }
   }
   const palette=dark?['#8beeff','#5985ff','#b599ff','#eefaff','#76ffdb']:['#007993','#284ae4','#7b37eb','#714bed','#009e9f']
   const tint=ctx.createLinearGradient(w*.07,h*.98,w*.88,h*.08)
   palette.forEach((v,i)=>tint.addColorStop(i/4,v))
   rings.sort((x,y)=>x.z-y.z)
   const fit=Math.min(1,w*.94/Math.max(1,right-left),h*.91/Math.max(1,bottom-top))
   ctx.save();ctx.translate(w/2,h/2);ctx.scale(fit,fit)
   ctx.translate(-(right+left)/2,-(top+bottom)/2)
   ctx.lineJoin='round'
   ctx.strokeStyle=tint
   for(const {points:p,z,index} of rings){
     const top=Math.max(0,Math.min(1,(z+1.6)/3.2))
     ctx.beginPath();ctx.moveTo(p[0],p[1])
     for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
     ctx.closePath()
     ctx.globalAlpha=.12+.21*top
     ctx.fillStyle=dark?'#000007':'#f8faff';ctx.fill()
     ctx.globalAlpha=.26+.68*top
     ctx.lineWidth=Math.max(.56,scale*(.0075+.004*top))
     ctx.stroke()
   }
   ctx.restore()
 }
 function play(time){
   frame=0
   if(!live||!seen||motion.matches||document.hidden)return
   if(time-last>=43){
     phase+=Math.min(110,time-last)*.00048;last=time
     mx+=(tx-mx)*.11;my+=(ty-my)*.11;paint()
   }
   frame=requestAnimationFrame(play)
 }
 function refresh(){if(live&&seen&&!document.hidden){paint();if(!frame&&!motion.matches)frame=requestAnimationFrame(play)}}
 function resize(){
   w=canvas.clientWidth;h=canvas.clientHeight
   const dpr=Math.min(devicePixelRatio||1,2)
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);refresh()
 }
 const size=new ResizeObserver(resize);size.observe(canvas)
 const view=new IntersectionObserver(list=>{seen=list[0].isIntersecting;refresh()});view.observe(canvas)
 const swap=new MutationObserver(refresh);swap.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
 const move=e=>{if(e.pointerType!=='touch'){tx=(e.offsetX/w-.5)*.51;ty=(e.offsetY/h-.5)*.53}}
 const leave=()=>{tx=ty=0}
 canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',leave)
 document.addEventListener('visibilitychange',refresh);motion.addEventListener('change',refresh)
 resize()
 return ()=>{live=false;cancelAnimationFrame(frame);view.disconnect();size.disconnect();swap.disconnect()
   document.removeEventListener('visibilitychange',refresh);motion.removeEventListener('change',refresh)
   canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave)}
}
