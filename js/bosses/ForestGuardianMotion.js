// Emberfall F29.1 — deterministic articulated 2D motion and shared gameplay anchors.
// The original fight remains the parent class (HP, patterns, reserves, timings, rules).
export const GUARDIAN_RIG_BODY = 'forest-guardian-rig-body';
export const GUARDIAN_RIG_LIMBS = 'forest-guardian-rig-limbs';
export const FLOOR_Y = 435;
export const MOTION_LIMITS = Object.freeze({ minX:600, maxX:756 });
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const damp=(a,b,dt,k)=>lerp(a,b,1-Math.exp(-dt*k));
const point=(x,y)=>({x,y});
const add=(a,b)=>point(a.x+b.x,a.y+b.y);
const rot=(p,a)=>point(p.x*Math.cos(a)-p.y*Math.sin(a),p.x*Math.sin(a)+p.y*Math.cos(a));
const offset=(p,x,y,a=0)=>add(p,rot(point(x,y),a));
const down=(p,len,angle)=>point(p.x+Math.sin(angle)*len,p.y+Math.cos(angle)*len);
const targetOf=rect=>point(rect.x+rect.w/2,rect.y+rect.h/2);

function makeMotion(){
  return {x:748,targetX:690,vx:0,distance:0,walk:0,dir:-1,directionBlend:-1,stride:0,
    windup:0,attack:0,weak:0,hurt:0,gold:0,bow:0,open:0,stepSerial:0,stepSide:0};
}

function updateMotion(b,dt){
  const m=b.motion;
  const before=m.x;
  const speed=b.stage==='exposed'?118:b.stage==='windup'?132:b.stage==='freed'?73:105;
  const desired=clamp((m.targetX-m.x)*5,-speed,speed);
  m.vx=damp(m.vx,desired,dt,10);
  if(Math.abs(m.targetX-m.x)<.09&&Math.abs(m.vx)<1){m.x=m.targetX;m.vx=0;}
  else m.x=clamp(m.x+m.vx*dt,MOTION_LIMITS.minX,MOTION_LIMITS.maxX);
  const travelled=Math.abs(m.x-before);
  m.distance+=travelled;
  if(Math.abs(m.vx)>8)m.dir=m.vx<0?-1:1;
  m.directionBlend=damp(m.directionBlend,m.dir,dt,12);
  m.walk=damp(m.walk,clamp(Math.abs(m.vx)/82,0,1),dt,9);
  // Every half-cycle produces a real planted step. No synthetic walk timing when stationary.
  const step=Math.floor(m.distance/46);
  if(step!==m.stepSerial&&m.walk>.2){
    m.stepSerial=step;m.stepSide=step%2;
    b._event('guardian-footstep',{x:m.x+(m.stepSide?39:-39),y:FLOOR_Y-3});
  }
  const wind=b.stage==='windup'?ease(b.elapsed/Math.max(.4,b.windupSeconds||1)):0;
  const attack=b.stage==='attack'?Math.max(.25,1-b.elapsed*.7):0;
  const weak=b.stage==='exposed'?1:0;
  const hurt=b.stage==='stagger'||b.stage==='transition'?Math.max(.15,1-b.elapsed*.8):0;
  const gold=b.stage==='freed'?1:b.stage==='liberating'?ease(b.elapsed/2.4):0;
  const bow=b.stage==='liberating'?Math.sin(clamp(b.elapsed/2.4,0,1)*Math.PI):0;
  const open=b.stage==='windup'?wind*.85:b.stage==='attack'?attack:0;
  m.windup=damp(m.windup,wind,dt,12);
  m.attack=damp(m.attack,attack,dt,20);
  m.weak=damp(m.weak,weak,dt,12);
  m.hurt=damp(m.hurt,hurt,dt,14);
  m.gold=damp(m.gold,gold,dt,7);
  m.bow=damp(m.bow,bow,dt,9);
  m.open=damp(m.open,open,dt,18);
}

// Two-link leg: knee bends toward left. Foot follows distance-based stance/swing,
// staying on the same ground point during each heavy planted step.
function leg(hip,foot,side){
  const dx=foot.x-hip.x,dy=foot.y-hip.y,d0=Math.hypot(dx,dy)||.001;
  const a=62,b=68,d=clamp(d0,Math.abs(a-b)+.01,a+b-.01);
  const along=(a*a-b*b+d*d)/(2*d),perp=Math.sqrt(Math.max(0,a*a-along*along));
  const ux=dx/d0,uy=dy/d0;
  const knee=point(hip.x+ux*along-uy*perp*.70,hip.y+uy*along+ux*perp*.70);
  return {hip,knee,foot,side};
}
function gaitFoot(m,side,spread){
  const cycle=92,phase=((m.distance/cycle)+(side==='far'?.5:0))%1;
  let stride,lift;
  if(phase<.58){stride=26.68-phase*cycle;lift=0;}
  else {const t=(phase-.58)/.42;stride=lerp(-26.68,26.68,ease(t));lift=Math.sin(t*Math.PI)*29;}
  return point(m.x+spread+m.directionBlend*stride*m.walk,FLOOR_Y-12-lift*m.walk);
}

// Shared pose geometry. Every drawn limb and gameplay anchor derives from this,
// not from a fixed image at x735. Reduced motion never changes these joints.
export function guardianRigPose(b){
  const m=b.motion||makeMotion(),w=m.walk,wind=m.windup,atk=m.attack,weak=m.weak,hurt=m.hurt,gold=m.gold,bow=m.bow;
  const phase=m.distance/92*Math.PI*2;
  const breath=Math.sin(b.clock*3.1)*2.1;
  const bob=Math.cos(phase*2)*3.2*w;
  const core=point(m.x+Math.sin(phase)*1.8*w+hurt*8,
    319+breath+bob+weak*11+bow*16+wind*(-4)+atk*1.5);
  const tilt=-.06+Math.sin(phase)*.045*w+wind*.14-atk*.16+weak*.13+hurt*.12+bow*.12;
  const torso={at:core,angle:tilt,scaleX:1+breath*.009,scaleY:1-breath*.006};
  const neck=offset(core,-37,-70,tilt);
  const headAngle=tilt*.46+Math.sin(b.clock*2.7)*.025-wind*.16+atk*.10+weak*.16+bow*.2;
  const head={at:neck,angle:headAngle,open:m.open};
  // Head cutout's mouth point is measured in render units from neck pivot.
  // Both the glow and emitted projectiles use this exact transformed point.
  const mouth=offset(neck,-24,-35,headAngle);
  const farHip=offset(core,-42,33,tilt),nearHip=offset(core,43,33,tilt);
  const farLeg=leg(farHip,gaitFoot(m,'far',-53),'far');
  const nearLeg=leg(nearHip,gaitFoot(m,'near',54),'near');
  const farShoulder=offset(core,-71,-49,tilt),nearShoulder=offset(core,70,-55,tilt);
  const stride=Math.sin(phase)*.31*w;
  const rain=b.pattern==='rain'?1:0,roller=b.pattern==='roller'?1:0;
  const idle=Math.sin(b.clock*2.15)*.055;
  const farA=-.30-stride-wind*(.75+rain*.6)-atk*(.45+rain*.5)+weak*.10+hurt*.3-gold*.26-idle;
  const farB=-.18-stride*.3-wind*(.92+rain*.45)-atk*.95+weak*.31+bow*.22-gold*.23+idle;
  const nearA=.24+stride+wind*(.55+rain*.25)-atk*(.85+roller*.30)-weak*.28+hurt*.4+gold*.3+idle;
  const nearB=-.04+stride*.3-wind*(1.55+rain*.2)-atk*(.95+roller*.48)+weak*.23+bow*.3+gold*.32-idle;
  const farElbow=down(farShoulder,78,farA),nearElbow=down(nearShoulder,83,nearA);
  const farHand=down(farElbow,87,farB),nearHand=down(nearElbow,92,nearB);
  farHand.y=Math.min(FLOOR_Y-17,farHand.y);nearHand.y=Math.min(FLOOR_Y-17,nearHand.y);
  // The arms breathe / flex on independent hinges, the feet remain genuine IK targets.
  const mouthOpen=clamp(m.open,0,1);
  return {core:{...core,r:29},mouth,torso,head:{...head,open:mouthOpen},gold,
    legs:[farLeg,nearLeg],
    arms:[{shoulder:farShoulder,elbow:farElbow,hand:farHand,side:'far'},
      {shoulder:nearShoulder,elbow:nearElbow,hand:nearHand,side:'near'}],
    contactX:clamp(m.x-63,537,693),frontFoot:farLeg.foot};
}

// Moving contact body. No projected beam, no screen-wide visible ward line.
// The left edge is the Guardian's torso, so Ember cannot walk inside it.
export function animatedGuardianBoundary(boss){
  if(!boss||boss.freed)return [];
  const x=boss.motion?guardianRigPose(boss).contactX:680;
  return [{id:'guardian-ward',x,y:112,w:104,h:FLOOR_Y-112,type:'bossWard',
    oneWay:false,blocksBeam:false}];
}

// After motion advances, resync the moving collider and gently resolve a left-side
// overlap caused solely by the giant stepping forwards. Never hurt or teleport across it.
export function syncGuardianContact(game){
  if(!game.guardian||!game.ember)return;
  game._syncPlatforms();
  if(game.guardian.freed)return;
  const wall=animatedGuardianBoundary(game.guardian)[0],e=game.ember;
  if(e.x+e.w>wall.x&&e.y+e.h>wall.y&&e.y<wall.y+wall.h){
    e.x=Math.max(0,wall.x-e.w);
    if(e.vx>0)e.vx=0;
  }
}

export function createAnimatedGuardianClass(BaseGuardian){
  return class AnimatedForestGuardian extends BaseGuardian {
    constructor(){
      super();this.motion=makeMotion();this.impactSpots=[];this.lockedTarget=null;
      this.motionCycles=0;
    }
    get rig(){return guardianRigPose(this);}
    get core(){return this.rig.core;}
    get mouth(){return this.rig.mouth;}
    get coreBox(){const c=this.core;return {x:c.x-c.r,y:c.y-c.r,w:c.r*2,h:c.r*2};}
    _clearAttack(){super._clearAttack();this.impactSpots=[];}
    _stage(stage){
      super._stage(stage);if(!this.motion)return;
      const m=this.motion;
      if(stage==='windup'){
        this.motionCycles++;
        // Walk between two real positions, not just an oscillating drawing.
        m.targetX=this.motionCycles%2===1?600:752;
      }else if(stage==='attack'){
        m.targetX=clamp(m.x+(this.pattern==='rain'?18:-17),600,756);
      }else if(stage==='exposed')m.targetX=710;
      else if(stage==='stagger'||stage==='transition')m.targetX=clamp(m.x+35,600,756);
      else if(stage==='liberating'||stage==='freed')m.targetX=747;
    }
    _beginWindup(player){
      this.lockedTarget=targetOf(player);
      super._beginWindup(player);
      // We preserve the underlying rain pattern, but do not expose projected trajectories.
      this.impactSpots=this.telegraphs.filter(t=>t.kind==='column').map(t=>({x:t.x+t.w/2,y:FLOOR_Y-4}));
      this.telegraphs=[];
      if(this.pattern==='fan')this.scheduled.forEach((s,i)=>s.offset=[-.24,0,.24][i]);
      else if(this.pattern==='seed')this.scheduled.forEach(s=>s.offset=0);
    }
    _fire(s){
      if(s.kind==='seed'){
        const m=this.mouth,t=this.lockedTarget||point(m.x-180,m.y+60);
        const angle=Math.atan2(t.y-m.y,t.x-m.x)+(s.offset||0);
        const speed=Math.hypot(s.vx,s.vy);
        s={...s,x:m.x,y:m.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed};
      }else if(s.kind==='roller'){
        const foot=this.rig.frontFoot;
        s={...s,x:foot.x,y:FLOOR_Y-16,vx:-Math.abs(s.vx)};
      }
      super._fire(s);
    }
    _damage(amount,source){
      const c=this.core;const ok=super._damage(amount,source);
      if(ok)for(let i=this.events.length-1;i>=0;i--){
        const e=this.events[i];if(e.type==='hit'){e.x=c.x;e.y=c.y;break;}
      }
      return ok;
    }
    _step(dt,input){
      // Advance the actual spatial pose BEFORE firing / testing projectile collision.
      updateMotion(this,dt);
      super._step(dt,input);
    }
    update(dt,input){
      if(this.freed){
        // A liberated guardian is alive: no attacks or reserves but calm breathing,
        // head/limbs and residual steps still tick in playing state.
        if(!input?.player||!Number.isFinite(dt)||dt<=0)return;
        let remaining=Math.min(dt,.25);
        while(remaining>1e-8){
          const step=Math.min(remaining,1/60);
          this.clock+=step;this.elapsed+=step;updateMotion(this,step);remaining-=step;
        }
        return;
      }
      super.update(dt,input);
    }
  };
}
