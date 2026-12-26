/** Small reflective pools in the two low gaps of forest-04.
 * Decoration ONLY. No collision, physics, drain, input, event, or RAF.
 * Call once per frame after static platforms and before foreground/actors/lighting.
 */
const mod = (x, n) => ((x % n) + n) % n;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;

export function poolIsVisible(pool, camera, viewW = 960, viewH = 540) {
  if (!pool || !camera || ![pool.x,pool.y,pool.width,pool.height,camera.x,camera.y].every(Number.isFinite)) return false;
  if (pool.width <= 0 || pool.height <= 0) return false;
  return pool.x + pool.width >= camera.x && pool.x <= camera.x + viewW
    && pool.y + pool.height >= camera.y && pool.y <= camera.y + viewH;
}

function silhouette(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.moveTo(x, y + h * .27);
  ctx.bezierCurveTo(x + w * .10, y + h * .04, x + w * .26, y + h * .08, x + w * .44, y + h * .11);
  ctx.bezierCurveTo(x + w * .65, y + h * .02, x + w * .90, y + h * .05, x + w, y + h * .27);
  ctx.bezierCurveTo(x + w * .97, y + h * .65, x + w * .78, y + h * .96, x + w * .52, y+h);
  ctx.bezierCurveTo(x + w * .23, y+h, x + w * .08, y+h*.72, x, y+h*.27);
  ctx.closePath();
}

export function drawForestPools(ctx, camera, pools, { time=0, globalLight=.4, reducedMotion=false, viewW=960, viewH=540 }={}) {
  if(!Array.isArray(pools)||!pools.length) return 0;
  const t = reducedMotion ? 0 : (Number.isFinite(time) ? time : 0);
  const light=clamp(Number.isFinite(globalLight)?globalLight:.4,0,1);
  let drawn=0;
  for(const p of pools){
    if(!poolIsVisible(p,camera,viewW,viewH)) continue;
    drawn++;
    const x=p.x-camera.x,y=p.y-camera.y,w=p.width,h=p.height,phase=Number.isFinite(p.phase)?p.phase:0;
    ctx.save(); silhouette(ctx,x,y,w,h);ctx.clip();
    const g=ctx.createLinearGradient(x,y,x,y+h);
    g.addColorStop(0,`rgba(27,65,104,${.54+.15*light})`);
    g.addColorStop(.42,`rgba(14,47,83,${.64+.12*light})`);
    g.addColorStop(1,'rgba(9,17,38,.96)');
    ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
    // Narrow, soft reflections of the turquoise forest beyond; never a bright collision line.
    const g2=ctx.createRadialGradient(x+w*.53,y+h*.38,0,x+w*.53,y+h*.38,w*.42);
    g2.addColorStop(0,`rgba(48,170,182,${.13+.14*light})`);
    g2.addColorStop(.5,'rgba(64,101,175,.12)');g2.addColorStop(1,'rgba(45,76,151,0)');
    ctx.fillStyle=g2;ctx.fillRect(x,y,w,h);
    ctx.lineCap='round';
    for(let i=0;i<5;i++){
      const q=mod(i*.217+phase*.14+t*.13,1);
      const fade=Math.sin(q*Math.PI);
      const cy=y+h*(.18+q*.68);
      const cx=x+w*(.3+(i%3)*.18)+Math.sin(t*.8+i*1.7+phase)*w*.028;
      const rw=w*(.15+.19*q);
      ctx.strokeStyle=`rgba(105,211,219,${(.10+.11*light)*fade})`;ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(cx-rw/2,cy);
      ctx.quadraticCurveTo(cx,cy+Math.sin(q*TAU+phase)*1.5,cx+rw/2,cy);ctx.stroke();
    }
    ctx.restore();
  }
  return drawn;
}
