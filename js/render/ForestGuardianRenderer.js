import { ARENA, GUARDIAN, GUARDIAN_WARD_X } from '../bosses/ForestGuardian.js?v=f29';
// Four 768x512 source cells. Anchor coordinates measured in the original PNG.
// The gold heart is aligned to the real vulnerable collider in the weak pose.
const FRAME = {
  idle:   {sheet:0,sx:0,sy:0,heartX:405,foot:485,scale:.66},
  windup: {sheet:0,sx:768,sy:0,heartX:329,foot:479,scale:.63},
  attack: {sheet:0,sx:0,sy:512,heartX:443,foot:485,scale:.66},
  weak:   {sheet:0,sx:768,sy:512,heartX:400,foot:489,scale:.66},
  idle2:  {sheet:1,sx:0,sy:0,heartX:418,foot:482,scale:.66},
  stagger:{sheet:1,sx:768,sy:0,heartX:339,foot:480,scale:.63},
  liberation:{sheet:1,sx:0,sy:512,heartX:419,foot:490,scale:.66},
  freed:  {sheet:1,sx:768,sy:512,heartX:353,foot:487,scale:.61},
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const cleanedSheets=new WeakMap();
// The second generated RGBA sheet includes a faint, near-neutral translucent
// matte. Clean only that low-alpha fringe in a cached runtime canvas; keep both
// original PNGs untouched and retain the high-alpha crystal highlights.
function spriteImage(image,sheet){
  if(sheet!==1||!image||typeof document==='undefined')return image;
  if(cleanedSheets.has(image))return cleanedSheets.get(image);
  try{
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth||image.width;canvas.height=image.naturalHeight||image.height;
    const gc=canvas.getContext('2d',{willReadFrequently:true});gc.drawImage(image,0,0);
    const data=gc.getImageData(0,0,canvas.width,canvas.height),p=data.data;
    for(let i=0;i<p.length;i+=4){
      const a=p[i+3],lo=Math.min(p[i],p[i+1],p[i+2]),hi=Math.max(p[i],p[i+1],p[i+2]);
      if(a<=45)p[i+3]=0;
      else if(lo>185&&hi-lo<48&&a<225)p[i+3]=Math.round(a*clamp((a-110)/115,0,1));
    }
    gc.putImageData(data,0,0);cleanedSheets.set(image,canvas);return canvas;
  }catch{cleanedSheets.set(image,image);return image;}
}
function fillGlow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function polygon(ctx,cx,cy,r,n,angle=0){
  ctx.beginPath();
  for(let i=0;i<n;i++){const a=angle+i*Math.PI*2/n;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
  ctx.closePath();
}
function fallback(ctx,x,y,freed){
  // Asset failure remains playable with a clearly enormous guardian silhouette.
  ctx.fillStyle=freed?'#356F65':'#30224E';ctx.strokeStyle=freed?'#DABA67':'#A567EE';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x-188,y);ctx.lineTo(x-135,y-48);ctx.lineTo(x-108,y-182);
  ctx.lineTo(x-155,y-258);ctx.lineTo(x-84,y-220);ctx.lineTo(x-53,y-322);
  ctx.lineTo(x-23,y-249);ctx.lineTo(x+55,y-253);ctx.lineTo(x+88,y-315);ctx.lineTo(x+123,y-233);
  ctx.lineTo(x+150,y-164);ctx.lineTo(x+181,y-52);ctx.lineTo(x+215,y);ctx.closePath();ctx.fill();ctx.stroke();
}
function drawFrame(ctx,images,key,boss,camera,alpha,reduced,extra={}){
  let f=FRAME[key]||FRAME.idle;
  if(f.sheet===1&&!images[1])f=key==='idle2'?FRAME.idle:FRAME.weak;
  const image=spriteImage(images[f.sheet]||images[0],f.sheet);
  if(!image||!image.width){fallback(ctx,GUARDIAN.x-camera.x,GUARDIAN.feetY-camera.y,boss.freed);return;}
  const breath=reduced?0:Math.sin(boss.clock*3.1)*.012;
  const attack=boss.stage==='attack'&&!reduced?Math.sin(Math.min(boss.elapsed,.22)/.22*Math.PI)*.035:0;
  const recoil=boss.hitFlash>0&&!reduced?Math.sin(boss.hitFlash*28)*4:0;
  const baseScale=f.scale;
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.translate(GUARDIAN.core.x-camera.x+recoil+(extra.shiftX||0),GUARDIAN.feetY-camera.y);
  ctx.scale(baseScale*(1+breath+attack),baseScale*(1-breath*.6));
  if(extra.filter && 'filter' in ctx)ctx.filter=extra.filter;
  ctx.drawImage(image,f.sx,f.sy,768,512,-f.heartX,-f.foot,768,512);
  ctx.restore();
}
function mainPose(boss){return boss.pose;}

// Draw behind the level platforms, so playable ledges never vanish under the sprite.
export function drawForestGuardianBody(ctx,camera,boss,images,{reducedMotion=false}={}){
  if(!boss)return;
  if(boss.freed){
    drawFrame(ctx,images,'freed',boss,camera,.92,reducedMotion,{shiftX:12,filter:'saturate(.85) brightness(1.13)'});
    return;
  }
  const stage=boss.stage;
  const t=boss.elapsed;
  let pose=mainPose(boss);
  let from=null;
  if(stage==='windup'){from=(boss.phase===0&&boss.cycle===1)?'idle':'weak';}
  if(stage==='attack')from='windup';
  if(stage==='exposed')from='attack';
  if(stage==='stagger'){from='weak';pose='stagger';}
  if(stage==='transition'){pose='stagger';}
  if(stage==='liberating'){from='weak';pose='liberation';}
  const mix=reducedMotion?1:clamp(t/.18,0,1);
  if(from&&mix<1)drawFrame(ctx,images,from,boss,camera,1-mix,reducedMotion);
  const gold=stage==='liberating'?clamp(t/2.4,0,1):0;
  const settle=stage==='liberating'?clamp((t-1.8)/.6,0,1):0;
  const idleMix=stage==='intro'&&!reducedMotion?Math.max(0,Math.sin(t*2.7))*.85:0;
  drawFrame(ctx,images,pose,boss,camera,(from?mix:1)*(1-settle)*(1-idleMix),reducedMotion,gold?{filter:'brightness('+lerp(1,1.3,gold)+') saturate('+lerp(1,.7,gold)+')'}:{});
  if(idleMix)drawFrame(ctx,images,'idle2',boss,camera,idleMix,reducedMotion);
  if(settle)drawFrame(ctx,images,'freed',boss,camera,settle*.92,reducedMotion,{shiftX:12,filter:'brightness(1.13)'});
  // Continuous leaf / firefly motion independent of key-pose swaps.
  if(!reducedMotion){
    ctx.save();const count=9;
    for(let i=0;i<count;i++){const a=boss.clock*.75+i*2.39;const x=GUARDIAN.x-camera.x+Math.sin(a)*(.65+i%3*.17)*174;
      const y=GUARDIAN.feetY-camera.y-58-(i*41+boss.clock*13)%228;
      ctx.globalAlpha=.32+.22*Math.sin(a*2);ctx.fillStyle=gold>0?'#FFE793':'#9CEBFF';
      ctx.beginPath();ctx.ellipse(x,y,2,4,Math.sin(a),0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
}

// Draw after lighting and before Ember. All bright geometry matches real hazards.
export function drawForestGuardianHazards(ctx,camera,boss,{reducedMotion=false}={}){
  if(!boss)return;
  ctx.save();ctx.translate(-camera.x,-camera.y);
  const c=GUARDIAN.core;
  if(!boss.freed){
    const ward=ctx.createLinearGradient(GUARDIAN_WARD_X-9,0,GUARDIAN_WARD_X+9,0);
    ward.addColorStop(0,'rgba(164,86,255,0)');ward.addColorStop(.5,'rgba(190,122,255,.55)');ward.addColorStop(1,'rgba(164,86,255,0)');
    ctx.fillStyle=ward;ctx.fillRect(GUARDIAN_WARD_X-9,0,18,ARENA.floor);
    ctx.strokeStyle='rgba(227,177,255,.42)';ctx.lineWidth=1.1;ctx.beginPath();
    ctx.moveTo(GUARDIAN_WARD_X,0);ctx.lineTo(GUARDIAN_WARD_X,ARENA.floor);ctx.stroke();
  }
  if(boss.stage==='windup'||(boss.stage==='attack'&&boss.pattern==='rain')){
    const frac=boss.stage==='windup'?clamp(boss.elapsed/boss.windupSeconds,0,1):1;
    ctx.save();ctx.globalAlpha=.48+frac*.32;ctx.strokeStyle='#E9A8FF';ctx.lineWidth=2;ctx.setLineDash([9,7]);
    for(const a of boss.telegraphs){
      if(a.kind==='ray'&&boss.stage==='windup'){
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.x+Math.cos(a.angle)*1000,a.y+Math.sin(a.angle)*1000);ctx.stroke();
      }else if(a.kind!=='ray'){
        ctx.fillStyle='rgba(180,75,255,.15)';ctx.fillRect(a.x,a.y,a.w,a.h);
        ctx.strokeRect(a.x,a.y,a.w,a.h);
        if(a.kind==='column'){ctx.fillStyle='#D895FF';polygon(ctx,a.x+a.w/2,ARENA.floor-15,9,3,Math.PI/2);ctx.fill();}
      }
    }
    ctx.setLineDash([]);ctx.restore();
    if(boss.stage==='windup'&&(boss.pattern==='seed'||boss.pattern==='fan')){
      const m=GUARDIAN.mouth;fillGlow(ctx,m.x,m.y,26+frac*21,'rgba(201,105,255,.78)');
    }
  }
  for(const p of boss.projectiles){
    if(!reducedMotion){
      for(let i=p.trail.length-1;i>=0;i--){
        const q=p.trail[i];ctx.globalAlpha=(1-i/p.trail.length)*.43;
        ctx.fillStyle='#963EE5';ctx.beginPath();ctx.arc(q.x,q.y,p.r*(1-i/(p.trail.length+2)),0,Math.PI*2);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
    fillGlow(ctx,p.x,p.y,p.r*2.25,'rgba(181,74,255,.58)');
    ctx.fillStyle='#39205F';ctx.strokeStyle='#F0C3FF';ctx.lineWidth=2;
    const spin=reducedMotion?0:p.age*7;
    if(p.kind==='roller'){polygon(ctx,p.x,p.y,p.r,8,spin);ctx.fill();ctx.stroke();}
    else if(p.kind==='rain'){
      ctx.beginPath();ctx.moveTo(p.x,p.y-p.r);ctx.quadraticCurveTo(p.x+p.r,p.y,p.x,p.y+p.r);
      ctx.quadraticCurveTo(p.x-p.r,p.y,p.x,p.y-p.r);ctx.fill();ctx.stroke();
    }else{ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.stroke();}
    ctx.fillStyle='#E9A3FF';polygon(ctx,p.x,p.y,p.r*.48,4,spin);ctx.fill();
    ctx.fillStyle='#FFF0FF';ctx.beginPath();ctx.arc(p.x-3,p.y-4,2.1,0,Math.PI*2);ctx.fill();
  }
  if(boss.vulnerable){
    const pulse=reducedMotion?0:Math.sin(boss.clock*5)*3;
    fillGlow(ctx,c.x,c.y,71+pulse,'rgba(255,218,108,.65)');
    ctx.strokeStyle='#FFF1A2';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.arc(c.x,c.y,c.r+pulse,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<4;i++){const a=i*Math.PI/2;polygon(ctx,c.x+Math.cos(a)*(c.r+6),c.y+Math.sin(a)*(c.r+6),4,4,a);ctx.fillStyle='#FFF1AD';ctx.fill();}
  }else if(boss.hitFlash>0){
    fillGlow(ctx,c.x,c.y,63,'rgba(255,212,120,'+clamp(boss.hitFlash*1.6,0,.7)+')');
  }
  if(boss.stage==='liberating'){
    const f=clamp(boss.elapsed/2.4,0,1);
    fillGlow(ctx,c.x,c.y,85+f*145,'rgba(255,222,128,'+(1-f*.63)*.48+')');
    if(!reducedMotion)for(let i=0;i<24;i++){
      const a=i*Math.PI*2/24+f*.7;const r=25+f*(85+i%4*24);
      ctx.fillStyle=i%3?'#FFE7A2':'#B16CF3';ctx.globalAlpha=1-f*.65;
      polygon(ctx,c.x+Math.cos(a)*r,c.y+Math.sin(a)*r,3.8,4,a);ctx.fill();
    }
  }
  ctx.restore();
}

export function drawForestGuardianHud(ctx,boss){
  if(!boss)return;
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  const x=480,y=495,w=340,h=12;
  // Compact world-style panel in the non-playable ground fill at bottom.
  ctx.fillStyle='rgba(13,15,37,.9)';ctx.strokeStyle='#9678C2';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.roundRect(x-233,y-25,466,61,12);ctx.fill();ctx.stroke();
  ctx.fillStyle='#F7E5F8';ctx.font='bold 14px Georgia, serif';
  ctx.fillText(boss.freed?'Guardiano liberato':'Il Guardiano della Foresta · fase '+(boss.phase+1)+'/3',x,y-13);
  const total=boss.maxHP,remain=boss.remainingHP;let index=0;
  for(const hp of GUARDIAN.phaseHP){
    for(let i=0;i<hp;i++,index++){
      const gap=3,cell=(w-(total-1)*gap)/total,xx=x-w/2+index*(cell+gap);
      ctx.fillStyle=index<total-remain?'#32253D':boss.freed?'#E7BF66':'#A36ADD';
      ctx.fillRect(xx,y,cell,h);ctx.strokeStyle='#654582';ctx.strokeRect(xx,y,cell,h);
    }
  }
  const hint=boss.freed?'Accendi la fiammella e attraversa il portale':
    boss.stage==='liberating'?'La corruzione si dissolve…':
    boss.vulnerable?'CUORE ESPOSTO · colpisci con X o C dai rami':
    boss.stage==='windup'?(boss.pattern==='rain'?'Semi d’ombra · esci dalle colonne':boss.pattern==='roller'?'Sfera radente · salta!':'Raffica in carica · spostati'):
    boss.stage==='attack'?'Schiva i proiettili':
    boss.stage==='intro'?'Il cuore è protetto. Osserva i suoi attacchi.':'Il sigillo si incrina…';
  ctx.fillStyle=boss.vulnerable||boss.freed?'#FFDF8D':'#DCD4FC';ctx.font='12px system-ui, sans-serif';
  ctx.fillText(hint,x,y+24);
  ctx.restore();
}
