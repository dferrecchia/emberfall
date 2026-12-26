// F29.1: cutout rig, independent joints, world-space anchors, no prediction rays.
import { guardianRigPose, FLOOR_Y } from '../bosses/ForestGuardianMotion.js?v=f291';

// Exact source quadrants and anchors measured on the new original PNGs.
// Limbs are fitted joint-to-joint, including their painted round joint caps.
export const RIG_FRAMES = Object.freeze({
  torso:{sheet:0,rect:[0,0,768,512],pivot:[398,305],scale:.345},
  goldTorso:{sheet:0,rect:[768,512,768,512],pivot:[1119,812],scale:.345},
  head:{sheet:0,rect:[768,0,768,512],pivot:[1116,470],scale:.32},
  roar:{sheet:0,rect:[0,512,768,512],pivot:[377,981],scale:.32},
  upperArm:{sheet:1,rect:[0,0,656,574],start:[479,131],end:[359,510],cross:.245},
  forearm:{sheet:1,rect:[656,0,656,574],start:[1016,59],end:[923,506],cross:.24},
  thigh:{sheet:1,rect:[0,574,656,625],start:[365,635],end:[357,1092],cross:.19},
  shin:{sheet:1,rect:[656,574,656,467],start:[965,635],end:[946,1023],cross:.19},
  foot:{sheet:1,rect:[656,998,656,201],pivot:[946,1068],scale:.19},
});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const cache=new WeakMap();
const goldCache=new WeakMap();
function clean(image){
  if(!image||typeof document==='undefined')return image;
  if(cache.has(image))return cache.get(image);
  try{
    const c=document.createElement('canvas');c.width=image.naturalWidth||image.width;c.height=image.naturalHeight||image.height;
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0);
    const d=x.getImageData(0,0,c.width,c.height),p=d.data;
    for(let i=3;i<p.length;i+=4){if(p[i]<24)p[i]=0;else if(p[i]<75)p[i]=Math.round(p[i]*(p[i]-24)/51);}
    x.putImageData(d,0,0);cache.set(image,c);return c;
  }catch{cache.set(image,image);return image;}
}
// Runtime magical palette transition, limited to bright magenta/violet veins.
// The original art files remain unchanged; cached secondary texture is composed in memory.
function healed(image){
  if(!image||typeof document==='undefined')return image;
  if(goldCache.has(image))return goldCache.get(image);
  try{
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const gc=c.getContext('2d',{willReadFrequently:true});gc.drawImage(image,0,0);
    const d=gc.getImageData(0,0,c.width,c.height),p=d.data;
    for(let i=0;i<p.length;i+=4){
      if(p[i+3]<25)continue;
      const r=p[i],g=p[i+1],b=p[i+2];
      const a=clamp((r-g-12)/64,0,1)*clamp((b-g-14)/63,0,1)*clamp((r-72)/105,0,1);
      if(a<=.01)continue;
      const l=(r+g+b)/3;
      p[i]=lerp(r,clamp(l*1.45+66,0,255),a);p[i+1]=lerp(g,clamp(l*1.18+36,0,255),a);
      p[i+2]=lerp(b,clamp(l*.47+15,0,255),a);
    }
    gc.putImageData(d,0,0);goldCache.set(image,c);return c;
  }catch{goldCache.set(image,image);return image;}
}
function glow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function gem(ctx,x,y,r,turn=0){
  ctx.beginPath();for(let i=0;i<4;i++){const a=turn+i*Math.PI/2;
    const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
    if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
  ctx.closePath();
}
function fallbackBone(ctx,a,b,width,gold){
  ctx.save();ctx.lineCap='round';ctx.lineWidth=width;ctx.strokeStyle=gold?'#64533A':'#34244F';
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  ctx.lineWidth=width*.18;ctx.strokeStyle=gold?'#F3CC70':'#AE70EA';ctx.stroke();ctx.restore();
}
function drawBone(ctx,images,key,a,b,{far=false,gold=0}={}){
  const f=RIG_FRAMES[key],im=images[f.sheet];
  if(!im||!im.width){fallbackBone(ctx,a,b,key==='thigh'||key==='shin'?45:53,gold>.5);return;}
  const [sx,sy,sw,sh]=f.rect;
  const dx=b.x-a.x,dy=b.y-a.y,px=f.end[0]-f.start[0],py=f.end[1]-f.start[1];
  const sourceLen=Math.hypot(px,py),len=Math.hypot(dx,dy);
  ctx.save();
  if(far)ctx.filter='brightness(.79) saturate(.91)';
  else if(gold>.16)ctx.filter='brightness('+lerp(1,1.12,gold)+') saturate('+lerp(1,.80,gold)+')';
  ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx));ctx.scale(len/sourceLen,f.cross*(far?.89:1));
  ctx.rotate(-Math.atan2(py,px));
  ctx.drawImage(im,sx,sy,sw,sh,sx-f.start[0],sy-f.start[1],sw,sh);
  if(gold>.025){ctx.globalAlpha*=gold;ctx.drawImage(healed(im),sx,sy,sw,sh,sx-f.start[0],sy-f.start[1],sw,sh);}
  ctx.restore();
}
function drawPlate(ctx,images,key,at,angle=0,opt={}){
  const f=RIG_FRAMES[key],im=images[f.sheet];
  if(!im||!im.width)return false;
  const [sx,sy,sw,sh]=f.rect;
  ctx.save();ctx.globalAlpha*=opt.alpha??1;
  if(opt.filter)ctx.filter=opt.filter;
  ctx.translate(at.x,at.y);ctx.rotate(angle);
  const s=f.scale*(opt.scale??1);ctx.scale(s*(opt.scaleX??1),s*(opt.scaleY??1));
  ctx.drawImage(im,sx,sy,sw,sh,sx-f.pivot[0],sy-f.pivot[1],sw,sh);
  ctx.restore();return true;
}
function leg(ctx,im,l,gold){
  const far=l.side==='far';
  drawBone(ctx,im,'thigh',l.hip,l.knee,{far,gold});
  drawBone(ctx,im,'shin',l.knee,l.foot,{far,gold});
  // Independent foot stays nearly level while the shin rotates.
  drawPlate(ctx,im,'foot',l.foot,clamp((FLOOR_Y-12-l.foot.y)*-.008,-.23,0),
    {scale:far?.9:1,filter:far?'brightness(.79) saturate(.91)':gold>.55?'brightness(1.12) saturate(.85)':undefined});
  if(gold>.025)drawPlate(ctx,im.map(healed),'foot',l.foot,clamp((FLOOR_Y-12-l.foot.y)*-.008,-.23,0),{scale:far?.9:1,alpha:gold});
}
function arm(ctx,im,l,gold){
  const far=l.side==='far';
  drawBone(ctx,im,'upperArm',l.shoulder,l.elbow,{far,gold});
  drawBone(ctx,im,'forearm',l.elbow,l.hand,{far,gold});
}
function drawFallbackTorso(ctx,p){
  ctx.fillStyle='#322451';ctx.strokeStyle='#B66CFF';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(p.core.x,p.core.y-29,82,84,p.torso.angle,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#2D254A';ctx.beginPath();ctx.ellipse(p.head.at.x,p.head.at.y-46,45,48,p.head.angle,0,Math.PI*2);ctx.fill();
  glow(ctx,p.core.x,p.core.y,32,'rgba(255,221,125,.8)');
}

export function drawAnimatedGuardianBody(ctx,camera,boss,images,{reducedMotion=false}={}){
  if(!boss)return;
  const p=guardianRigPose(boss),im=images.map(clean);
  ctx.save();ctx.translate(-camera.x,-camera.y);
  // Real foot contact and body depth; there is no vertical invisible-wall line.
  ctx.fillStyle='rgba(6,5,21,.40)';ctx.beginPath();
  ctx.ellipse(boss.motion.x,FLOOR_Y-1,114,11,0,0,Math.PI*2);ctx.fill();
  leg(ctx,im,p.legs[0],p.gold);arm(ctx,im,p.arms[0],p.gold);
  leg(ctx,im,p.legs[1],p.gold);
  const opt={scaleX:p.torso.scaleX,scaleY:p.torso.scaleY};
  if(!drawPlate(ctx,im,'torso',p.torso.at,p.torso.angle,{...opt,alpha:1}))drawFallbackTorso(ctx,p);
  // A true gold torso, not a switch to an entirely new full-body pose.
  if(p.gold>.01)drawPlate(ctx,im,'goldTorso',p.torso.at,p.torso.angle,{...opt,alpha:p.gold});
  // Shoulder cap overlays the torso socket (the far forearm stays behind it).
  drawBone(ctx,im,'upperArm',p.arms[0].shoulder,p.arms[0].elbow,{far:true,gold:p.gold});
  const hOpt=p.gold>.5?{filter:'brightness(1.10) saturate(.80)'}:{};
  const open=p.head.open;
  if(open<.96)drawPlate(ctx,im,'head',p.head.at,p.head.angle,{...hOpt,alpha:1-open*.85});
  if(open>.03)drawPlate(ctx,im,'roar',p.head.at,p.head.angle,{...hOpt,alpha:open});
  if(p.gold>.025){
    const goldImages=im.map(healed);
    if(open<.96)drawPlate(ctx,goldImages,'head',p.head.at,p.head.angle,{...hOpt,alpha:p.gold*(1-open*.85)});
    if(open>.03)drawPlate(ctx,goldImages,'roar',p.head.at,p.head.angle,{...hOpt,alpha:p.gold*open});
  }
  arm(ctx,im,p.arms[1],p.gold);
  // A warm mark on the heart, animated opening; individual limbs remain articulated.
  if(boss.vulnerable||boss.freed||p.gold>.2)glow(ctx,p.core.x,p.core.y,36,'rgba(255,220,117,.33)');
  if(!reducedMotion){
    for(let i=0;i<7;i++){
      const a=i*2.39+boss.clock*.72,x=p.core.x+Math.sin(a)*108,y=p.core.y-45-(i*33+boss.clock*15)%145;
      ctx.globalAlpha=.27+.18*Math.sin(a*2);ctx.fillStyle=p.gold>.5?'#FFE59B':'#A6E1FF';
      ctx.beginPath();ctx.ellipse(x,y,1.7,3.8,Math.sin(a),0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

// Only local charging cues and real projectiles. Absolutely no ray paths,
// dashed trajectories, floor-wide hazard lines, tall columns or ward line.
export function drawAnimatedGuardianHazards(ctx,camera,boss,{reducedMotion=false}={}){
  if(!boss)return;
  const p=guardianRigPose(boss),c=p.core,m=p.mouth;
  ctx.save();ctx.translate(-camera.x,-camera.y);
  if(boss.stage==='windup'){
    const f=clamp(boss.elapsed/Math.max(.01,boss.windupSeconds),0,1);
    if(boss.pattern==='seed'||boss.pattern==='fan'){
      const r=10+f*24;
      glow(ctx,m.x,m.y,r*1.6,'rgba(209,105,255,.62)');
      ctx.fillStyle='#D987FF';ctx.beginPath();ctx.arc(m.x,m.y,5+f*8,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#FFF0FF';ctx.beginPath();ctx.arc(m.x,m.y,2+f*3,0,Math.PI*2);ctx.fill();
    }else if(boss.pattern==='roller'){
      const h=p.frontFoot;glow(ctx,h.x,FLOOR_Y-17,24+f*24,'rgba(179,89,255,.55)');
    }else if(boss.pattern==='rain'){
      for(const a of p.arms)glow(ctx,a.hand.x,a.hand.y,35+f*22,'rgba(183,94,255,.45)');
    }
  }
  // Subtle ground shadows give rain readable danger without any projected line.
  if((boss.stage==='windup'||boss.stage==='attack')&&boss.pattern==='rain')
    for(const s of boss.impactSpots||[]){
      ctx.fillStyle='rgba(95,37,142,.40)';ctx.beginPath();ctx.ellipse(s.x,s.y,22,6,0,0,Math.PI*2);ctx.fill();
    }
  for(const s of boss.projectiles){
    // Short, organic tail BEHIND the physical projectile (never a predictive guide).
    if(!reducedMotion)for(let i=Math.min(s.trail.length,5)-1;i>=0;i--){
      const q=s.trail[i];ctx.globalAlpha=(1-i/6)*.31;ctx.fillStyle='#AD56F3';
      ctx.beginPath();ctx.arc(q.x,q.y,s.r*(.64-i*.074),0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    glow(ctx,s.x,s.y,s.r*2.1,'rgba(172,62,255,.56)');
    ctx.fillStyle='#39205F';ctx.strokeStyle='#EFC2FF';ctx.lineWidth=2;
    if(s.kind==='roller'){
      ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4+s.age*5;
        const x=s.x+Math.cos(a)*s.r,y=s.y+Math.sin(a)*s.r;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();
    }else if(s.kind==='rain'){
      ctx.beginPath();ctx.moveTo(s.x,s.y-s.r);ctx.quadraticCurveTo(s.x+s.r,s.y,s.x,s.y+s.r);
      ctx.quadraticCurveTo(s.x-s.r,s.y,s.x,s.y-s.r);ctx.closePath();
    }else {ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);}
    ctx.fill();ctx.stroke();ctx.fillStyle='#E5A4FF';gem(ctx,s.x,s.y,s.r*.43,s.age*3);ctx.fill();
    ctx.fillStyle='#FFF3FF';ctx.beginPath();ctx.arc(s.x-3,s.y-4,2,0,Math.PI*2);ctx.fill();
  }
  if(boss.vulnerable){
    const pulse=reducedMotion?0:Math.sin(boss.clock*4)*2;
    glow(ctx,c.x,c.y,68+pulse,'rgba(255,216,100,.66)');
    ctx.strokeStyle='#FFF1AC';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(c.x,c.y,c.r,0,Math.PI*2);ctx.stroke();
  }else if(boss.hitFlash>0)glow(ctx,c.x,c.y,53,'rgba(255,212,120,'+clamp(boss.hitFlash*1.7,0,.7)+')');
  if(boss.stage==='liberating'){
    const f=clamp(boss.elapsed/2.4,0,1);
    glow(ctx,c.x,c.y,87+f*130,'rgba(255,226,125,'+(.65-f*.45)+')');
    if(!reducedMotion)for(let i=0;i<22;i++){
      const a=i*Math.PI*2/22+f*.4,r=22+f*(75+i%4*22);
      ctx.fillStyle=i%3?'#FFE7A2':'#B16CF3';ctx.globalAlpha=1-f*.67;
      gem(ctx,c.x+Math.cos(a)*r,c.y+Math.sin(a)*r,3.6,a);ctx.fill();
    }
  }
  ctx.restore();
}

export function drawAnimatedGuardianHud(ctx,boss){
  if(!boss)return;
  const x=480,y=497,w=342,h=12;
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='rgba(13,15,37,.91)';ctx.strokeStyle='#9678C2';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.roundRect(x-233,y-23,466,59,12);ctx.fill();ctx.stroke();
  ctx.fillStyle='#F7E5F8';ctx.font='bold 14px Georgia, serif';
  ctx.fillText(boss.freed?'Guardiano liberato':'Il Guardiano della Foresta · fase '+(boss.phase+1)+'/3',x,y-12);
  for(let i=0;i<boss.maxHP;i++){
    const gap=3,cell=(w-(boss.maxHP-1)*gap)/boss.maxHP,xx=x-w/2+i*(cell+gap);
    ctx.fillStyle=i<boss.maxHP-boss.remainingHP?'#32253D':'#A36ADD';ctx.fillRect(xx,y,cell,h);
    ctx.strokeStyle='#654582';ctx.strokeRect(xx,y,cell,h);
  }
  const hint=boss.freed?'Accendi la fiammella e attraversa il portale':
    boss.stage==='liberating'?'La corruzione si dissolve…':
    boss.vulnerable?'CUORE ESPOSTO · colpisci con X o C dai rami':
    boss.stage==='windup'?(boss.pattern==='rain'?'Il Guardiano evoca semi d’ombra':
      boss.pattern==='roller'?'Sfera radente · preparati a saltare':
      boss.pattern==='fan'?'Raffica in carica':'Seme d’ombra in carica'):
    boss.stage==='attack'?'Schiva i proiettili':
    boss.stage==='intro'?'Osserva i movimenti del Guardiano':'Il sigillo si incrina…';
  ctx.fillStyle=boss.vulnerable||boss.freed?'#FFDF8D':'#DCD4FC';ctx.font='12px system-ui, sans-serif';
  ctx.fillText(hint,x,y+24);ctx.restore();
}
