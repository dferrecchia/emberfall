/** Forest-09 only. Non-solid backdrop, local pulse using the existing render time. */
export const CORRUPTION_KEY = 'forest-corruption-roots-09';
export const CORRUPTION_FILE = 'assets/worlds/forest/decorations/corruption/corrupted-roots.png';
export const CORRUPTION_SIZE = Object.freeze({ w: 1536, h: 1024 });
// Measured alpha >=35 bounds: x20..1516, y164..884 (4px sampling).
// Preserve the original pixels and transparent margins; anchor the visible base.
export const CORRUPTION_CROP = Object.freeze({ x: 0, y: 140, w: 1536, h: 780, baseY: 884 });
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,fallback)=>Number.isFinite(v)?v:fallback;

export function corruptionRootRect(item) {
  if (!item || ![item.x,item.y,item.width].every(Number.isFinite) || item.width <= 0) return null;
  const s=CORRUPTION_CROP, scale=item.width/s.w;
  return {x:item.x-item.width/2,y:item.y-(s.baseY-s.y)*scale,w:item.width,h:s.h*scale};
}

/** Call once after parallax background, BEFORE platforms; no colliders, timers or game-state mutations. */
export function drawForestCorruption(ctx,camera,items,image,{time=0,globalLight=.25,reducedMotion=false,viewW=960,viewH=540}={}){
  if (!ctx || !camera || !Array.isArray(items) || !image) return 0;
  if ((image.naturalWidth||image.width)!==CORRUPTION_SIZE.w ||
      (image.naturalHeight||image.height)!==CORRUPTION_SIZE.h) return 0;
  const light=clamp((finite(globalLight,.25)-.25)/.6,0,1);
  const s=CORRUPTION_CROP;
  let count=0;
  for(const item of items){
    const r=corruptionRootRect(item);
    if(!r || r.x+r.w<camera.x || r.x>camera.x+viewW || r.y+r.h<camera.y || r.y>camera.y+viewH)continue;
    count++;
    const x=r.x-camera.x,y=r.y-camera.y;
    const t=finite(time,0),phase=finite(item.phase,0);
    const pulse=reducedMotion?0.5:0.5+0.5*Math.sin(t*1.65+phase);
    const alpha=clamp(finite(item.opacity,.6),0,.72)*(.74+.26*(1-light));
    ctx.save();
    const original=clamp(finite(ctx.globalAlpha,1),0,1);
    // Soft purple breath behind the roots grows quieter as sanctuaries light up.
    const cx=x+r.w*.5,cy=y+r.h*.58,rad=r.w*.44;
    const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,rad);
    glow.addColorStop(0,'rgba(161,60,185,'+(0.05+0.11*pulse)*(1-0.8*light)+')');
    glow.addColorStop(1,'rgba(82,34,142,0)');
    ctx.globalAlpha=original;
    ctx.fillStyle=glow;
    ctx.fillRect(cx-rad,cy-rad,rad*2,rad*2);
    ctx.globalAlpha=original*alpha;
    ctx.imageSmoothingEnabled=true;
    if(item.flip){
      ctx.translate(x+r.w,y);ctx.scale(-1,1);
      ctx.drawImage(image,s.x,s.y,s.w,s.h,0,0,r.w,r.h);
    }else ctx.drawImage(image,s.x,s.y,s.w,s.h,x,y,r.w,r.h);
    ctx.restore();
  }
  return count;
}
