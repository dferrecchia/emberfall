/** Temple ruins and unobtrusive directional carvings; visual only, no game state authority. */
export const TEMPLE_ARCH_KEY = 'forest-temple-ancient-arch';
export const TEMPLE_ARCH_FILE = 'assets/worlds/forest/decorations/temple/ancient-arch.png';
// Measured from alpha bounds of the 1254x1254 original (sample bounds 56,96..1200,1156).
// Crop includes transparent safety margin; keep the original file unchanged.
export const TEMPLE_ARCH_CROP = Object.freeze({ x:44, y:84, w:1170, h:1084 });
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const n=(v,d)=>Number.isFinite(v)?v:d;

export function templeArchRect(ruin) {
  if(!ruin || ![ruin.x,ruin.y,ruin.width].every(Number.isFinite)||ruin.width<=0)return null;
  const h=ruin.width*TEMPLE_ARCH_CROP.h/TEMPLE_ARCH_CROP.w;
  return {x:ruin.x-ruin.width/2,y:ruin.y-h,w:ruin.width,h};
}
function visible(r,c,w,h){return r&&r.x+r.w>=c.x&&r.x<=c.x+w&&r.y+r.h>=c.y&&r.y<=c.y+h;}

/** Draw before static terrain so masonry is unambiguously backdrop. */
export function drawForestTempleRuins(ctx,camera,ruins,image,{globalLight=.4,viewW=960,viewH=540}={}){
  if(!Array.isArray(ruins)||!image||!camera)return 0;
  const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
  if(iw!==1254||ih!==1254)return 0; // invalid art gracefully omitted; gameplay unaffected
  let count=0;
  const s=TEMPLE_ARCH_CROP;
  for(const item of ruins){
    const r=templeArchRect(item);if(!visible(r,camera,viewW,viewH))continue;
    count++;ctx.save();
    ctx.globalAlpha=clamp(n(ctx.globalAlpha,1),0,1)*clamp(n(item.opacity,.6),0,.8)*(.84+.16*clamp(n(globalLight,.4),0,1));
    ctx.imageSmoothingEnabled=true;
    const dx=r.x-camera.x,dy=r.y-camera.y;
    if(item.flip){ctx.translate(dx+r.w,dy);ctx.scale(-1,1);ctx.drawImage(image,s.x,s.y,s.w,s.h,0,0,r.w,r.h);}
    else ctx.drawImage(image,s.x,s.y,s.w,s.h,dx,dy,r.w,r.h);
    ctx.restore();
  }
  return count;
}

/** Short carved directional chevrons on real upper ledges, not circles/triggers.
 * Direction is a hint, not a required position. Only reads real sigil state. No new RAF.
 */
export function drawTempleAimMarks(ctx,camera,puzzles,interactiveItems,{time=0,reducedMotion=false,viewW=960,viewH=540}={}){
  if(!Array.isArray(puzzles)||!camera)return 0;
  let count=0;
  for(const puzzle of puzzles){
    const stand=puzzle.stand;if(!stand||![stand.x,stand.y].every(Number.isFinite))continue;
    if(!visible({x:stand.x-28,y:stand.y-10,w:56,h:12},camera,viewW,viewH))continue;
    const sigil=interactiveItems?.find(i=>i.id===puzzle.sigilId);
    if(!sigil)continue; // if interactive asset unavailable, no misleading fake indicator
    count++;
    const x=stand.x-camera.x,y=stand.y-camera.y-3,dir=stand.facing<0?-1:1;
    const pulse=reducedMotion?1:.84+.16*Math.sin(n(time,0)*2.1+stand.x*.019);
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
    ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=1.5;
    ctx.strokeStyle=sigil.activated?`rgba(255,218,139,${.8*pulse})`:`rgba(126,223,203,${.72*pulse})`;
    // Three small marks sunk visually into stone lip; not a glowing floor target.
    for(let i=0;i<3;i++){const a=i*9-12;ctx.beginPath();ctx.moveTo(a,-3.6);ctx.lineTo(a+4,0);ctx.lineTo(a,3.6);ctx.stroke();}
    ctx.restore();
  }
  return count;
}
