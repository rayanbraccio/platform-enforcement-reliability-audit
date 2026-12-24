/** A live spherical dot field in a 1:1 canvas. Returns a disposer. */
export function globe(canvas) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return () => {};
  const tau = Math.PI * 2, pi = Math.PI;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const base = document.createElement('canvas'), b = base.getContext('2d');
  const radius = 427, outer = 480;
  let size = 0, visible = true, done = false, frame = 0, last = 0, time = 0;

  // Cache the enamel-like blue surface and the engraved perimeter at device resolution.
  function backdrop() {
    b.setTransform(size/1000,0,0,size/1000,size/2,size/2);
    b.clearRect(-500,-500,1000,1000);
    const blue = b.createRadialGradient(-180,-228,12,-134,-152,616);
    for (const [stop,color] of [[0,'#426AFF'],[.36,'#2854F6'],[.71,'#1A43E4'],[.92,'#1337C9'],[1,'#0E2EB5']]) blue.addColorStop(stop,color);
    b.fillStyle = blue;
    b.beginPath(); b.arc(0,0,radius,0,tau); b.fill();

    const arcs = [[-.23,.88],[1.04,2.77],[2.98,4.52],[4.92,5.91]];
    b.lineWidth = 1.65;
    b.strokeStyle = 'rgba(63,103,238,.44)';
    for (const [a,z] of arcs) {
      b.beginPath(); b.arc(0,0,outer,a,z); b.stroke();
    }
    for (let i=0;i<180;i++) {
      const a=i*tau/180, x=Math.cos(a), y=Math.sin(a);
      if (!arcs.some(([lo,hi])=> a>=lo && a<=hi || a-tau>=lo && a-tau<=hi)) continue;
      const major=i%5===0, r=outer-(major?22:11);
      b.strokeStyle=major?'rgba(46,86,232,.86)':'rgba(72,110,238,.46)';
      b.lineWidth=major?2.7:1.55;
      b.beginPath(); b.moveTo(x*outer,y*outer); b.lineTo(x*r,y*r); b.stroke();
    }
    for (const a of [3.93,.48]) {
      b.fillStyle='#2552F1';
      b.beginPath(); b.arc(outer*Math.cos(a),outer*Math.sin(a),9.2,0,tau); b.fill();
    }
  }

  // Latitude ribbons warp on a rotating sphere. Perspective attenuates dots at the limb.
  const bands=[];
  for (let i=-32;i<=32;i++) {
    const lat=i*pi/66, c=Math.cos(lat);
    const steps=Math.max(9,Math.round(146*c));
    bands.push({lat,c,steps,offset:(i%2)*.28});
  }
  const buckets=Array.from({length:14},()=>[]);
  const marks=[[-319,72,.3],[-155,-201,1.5],[150,-242,2.2],[269,42,3.8],[36,238,5.3]];
  function render() {
    if (!size) return;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(base,0,0);
    ctx.setTransform(size/1000,0,0,size/1000,size/2,size/2);
    ctx.save();
    ctx.beginPath(); ctx.arc(0,0,radius-.6,0,tau); ctx.clip();
    ctx.rotate(-.27);
    for (const bucket of buckets) bucket.length=0;
    for (const {lat,c,steps,offset} of bands) {
      const drift=(time*.0035*steps + offset)%1;
      for (let j=0;j<=steps/2;j++) {
        const lon=-pi/2+tau*(j+drift)/steps;
        if (lon<=-pi/2 || lon>=pi/2) continue;
        const wave=.305*Math.sin(2.68*lon+.93*lat-time*.23)+.092*Math.sin(4.5*lon-1.6*lat+time*.16);
        const phi=lat+c*wave;
        const cl=Math.cos(phi), depth=cl*Math.cos(lon);
        const mid=(lat-.03-.115*Math.cos(2.7*lon+time*.18))/.295;
        const upper=(lat+.69-.102*Math.sin(3.13*lon-time*.17))/.178;
        const lower=(lat-.74-.122*Math.sin(2.38*lon+time*.15))/.18;
        const intensity=.13+.87*Math.exp(-mid*mid)+.57*Math.exp(-upper*upper)+.33*Math.exp(-lower*lower);
        const k=Math.min(13,Math.floor(14*intensity*Math.pow(depth,.44)));
        if (k>0) buckets[k].push(radius*cl*Math.sin(lon),radius*Math.sin(phi));
      }
    }
    for (let k=1;k<buckets.length;k++) {
      const points=buckets[k], r=.94+k*.342;
      ctx.fillStyle='rgba(255,255,255,'+(.105+k*.059)+')';
      ctx.beginPath();
      for (let p=0;p<points.length;p+=2) {
        const x=points[p], y=points[p+1];
        ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,tau);
      }
      ctx.fill();
    }
    ctx.restore();
    const nodes=marks.map(([x,y,a])=>[x+14*Math.sin(.28*time+a),y+17*Math.cos(.235*time+1.5*a)]);
    ctx.beginPath(); ctx.moveTo(...nodes[0]);
    for (let i=1;i<5;i++) ctx.lineTo(...nodes[i]);
    ctx.closePath();
    ctx.moveTo(...nodes[1]); ctx.lineTo(...nodes[3]); ctx.moveTo(...nodes[1]); ctx.lineTo(...nodes[4]);
    ctx.strokeStyle='rgba(255,255,255,.82)'; ctx.lineWidth=2.3; ctx.stroke();
    nodes.forEach(([x,y],i)=>{
      const pulse=still.matches ? .5 : (1+Math.cos(time*1.16-i*tau/5))*.5;
      ctx.fillStyle='rgba(5,39,156,.65)';ctx.beginPath();ctx.arc(x,y,16,0,tau);ctx.fill();
      ctx.strokeStyle='rgba(157,255,228,'+(.27+.5*pulse)+')';ctx.lineWidth=1.8;
      ctx.beginPath();ctx.arc(x,y,19+pulse*5,0,tau);ctx.stroke();
      ctx.fillStyle='#9EFFE2';ctx.beginPath();ctx.arc(x,y,10.6+pulse*1.4,0,tau);ctx.fill();
    });
  }

  function tick(now) {
    if (done || !visible || document.hidden || !size || still.matches) {frame=0;return;}
    if (!last || now-last>=1000/26) {
      if (last) time+=Math.min(.1,(now-last)/1000);
      last=now; render();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    if (done) return;
    cancelAnimationFrame(frame); frame=0; last=0;
    const px=Math.min(1600,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2.5)));
    if (px!==size) {
      size=px;
      canvas.width=canvas.height=base.width=base.height=size;
      if (size) backdrop();
    }
    if (!visible || document.hidden || !size) return;
    render();
    if (!still.matches) frame=requestAnimationFrame(tick);
  }
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(sync):null;
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting; sync();
  }):null;
  resize?.observe(canvas); observer?.observe(canvas);
  window.addEventListener('resize',sync);
  document.addEventListener('visibilitychange',sync);
  still.addEventListener('change',sync);
  sync();
  return ()=>{
    done=true;cancelAnimationFrame(frame);
    resize?.disconnect();observer?.disconnect();
    window.removeEventListener('resize',sync);
    document.removeEventListener('visibilitychange',sync);
    still.removeEventListener('change',sync);
    base.width=base.height=0;
  };
}
