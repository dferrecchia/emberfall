// Standalone deterministic, boss-only encounter. No DOM, no campaign, no changes to CONFIG.
export const GUARDIAN_ID = 'forest-guardian';
export const GUARDIAN_ASSET = 'forest-guardian-poses';
export const GUARDIAN_EXTRA_ASSET = 'forest-guardian-extra';
export const ARENA = Object.freeze({ width: 960, height: 540, floor: 435 });
export const GUARDIAN_WARD_X=680;
export const GUARDIAN = Object.freeze({
  x: 735, feetY: 435, height: 330,
  core: Object.freeze({ x: 710, y: 319, r: 29 }),
  mouth: Object.freeze({ x: 625, y: 278 }),
  phaseHP: Object.freeze([3, 4, 5]),
  exposure: Object.freeze([5.4, 5.1, 4.8]),
});
const PHASE_PATTERNS = [['seed', 'seed'], ['fan', 'roller'], ['rain', 'fan', 'roller']];
const DURATIONS = { intro: 1.8, stagger: .7, transition: 1.25, liberating: 2.4 };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const overlap = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
const circleRect = (x,y,r,b) => Math.hypot(x-clamp(x,b.x,b.x+b.w),y-clamp(y,b.y,b.y+b.h)) <= r;
function center(box) { return {x:box.x+box.w/2,y:box.y+box.h/2}; }
export function guardianBoundary(boss){
  if(!boss||boss.freed)return [];
  return [{id:'guardian-ward',x:GUARDIAN_WARD_X,y:0,w:8,h:ARENA.floor,
    type:'bossWard',oneWay:false,blocksBeam:false}];
}

export class ForestGuardian {
  constructor() {
    this.phase = 0;
    this.hp = GUARDIAN.phaseHP[0];
    this.stage = 'intro';
    this.elapsed = 0;
    this.clock = 0;
    this.cycle = 0;
    this.serial = 0;
    this.projectiles = [];
    this.telegraphs = [];
    this.scheduled = [];
    this.pattern = null;
    this.hitLock = 0;
    this.hitFlash = 0;
    this.reserveCooldown = 0;
    this.reserveCount = 0;
    this.events = [];
  }
  get freed(){ return this.stage === 'freed'; }
  get vulnerable(){ return this.stage === 'exposed'; }
  get maxHP(){ return GUARDIAN.phaseHP.reduce((a,b)=>a+b,0); }
  get remainingHP(){ return this.hp+GUARDIAN.phaseHP.slice(this.phase+1).reduce((a,b)=>a+b,0); }
  get coreBox(){const c=GUARDIAN.core;return {x:c.x-c.r,y:c.y-c.r,w:c.r*2,h:c.r*2};}
  get pose(){
    return this.stage==='windup'?'windup':this.stage==='attack'?'attack':
      ['exposed','stagger','transition','liberating','freed'].includes(this.stage)?'weak':'idle';
  }
  drainEvents(){return this.events.splice(0);}
  _event(type, more={}){this.events.push({type,phase:this.phase+1,...more});}
  _stage(stage){this.stage=stage;this.elapsed=0;this._event('stage',{stage});}
  _clearAttack(){this.projectiles=[];this.telegraphs=[];this.scheduled=[];}
  _beginWindup(player){
    this._clearAttack();
    const patterns=PHASE_PATTERNS[this.phase];
    this.pattern=patterns[this.cycle%patterns.length];this.cycle++;
    const target=center(player);
    this.windupSeconds = this.pattern==='rain'?1.25:this.pattern==='roller'?1.05:1.15;
    const mouth=GUARDIAN.mouth;
    const angle=Math.atan2(target.y-mouth.y,target.x-mouth.x);
    if(this.pattern==='seed'||this.pattern==='fan'){
      const offsets=this.pattern==='fan'?[-.24,0,.24]:[0];
      this.telegraphs=offsets.map(offset=>({kind:'ray',x:mouth.x,y:mouth.y,angle:angle+offset}));
      const speed=220+this.phase*26;
      this.scheduled=offsets.map(offset=>({at:0.03,kind:'seed',x:mouth.x,y:mouth.y,
        vx:Math.cos(angle+offset)*speed,vy:Math.sin(angle+offset)*speed,r:13+this.phase*2}));
    }else if(this.pattern==='roller'){
      const dir=target.x<GUARDIAN.x?-1:1;
      this.telegraphs=[{kind:'floor',x:dir<0?0:GUARDIAN.x,y:ARENA.floor-31,w:dir<0?GUARDIAN.x:ARENA.width-GUARDIAN.x,h:31}];
      this.scheduled=[{at:0.03,kind:'roller',x:GUARDIAN.x,y:ARENA.floor-16,vx:dir*(265+this.phase*15),vy:0,r:16}];
    }else{
      // Locked columns; safe gaps and time to move. No tracking after windup starts.
      const primary=clamp(target.x,96,864);
      const columns=[primary,clamp(primary+(primary<480?190:-190),55,905),clamp(primary+(primary<480?380:-380),55,905)];
      const unique=[...new Set(columns)];
      this.telegraphs=unique.map(x=>({kind:'column',x:x-23,y:20,w:46,h:ARENA.floor-20}));
      this.scheduled=unique.map((x,i)=>({at:0.06+i*.16,kind:'rain',x,y:22,vx:0,vy:335,r:19}));
    }
    this._stage('windup');
    this._event('telegraph',{pattern:this.pattern});
  }
  _fire(s){
    this.projectiles.push({...s,id:++this.serial,age:0,trail:[],damage:18+this.phase*4});
    this._event('fire',{kind:s.kind,x:s.x,y:s.y});
  }
  update(dt, input) {
    if(!Number.isFinite(dt)||dt<=0||!input?.player||this.freed)return;
    let remaining=Math.min(dt,.25);
    while(remaining>1e-8){
      const step=Math.min(remaining,1/60);
      this._step(step,input);remaining-=step;
    }
  }
  _step(dt,input){
    if(this.freed)return;
    this.clock+=dt;this.elapsed+=dt;
    this.hitLock=Math.max(0,this.hitLock-dt);
    this.hitFlash=Math.max(0,this.hitFlash-dt);
    this.reserveCooldown=Math.max(0,this.reserveCooldown-dt);
    if(this.stage!=='liberating' && Number.isFinite(input.energy) && input.energy<=50 &&
      !input.reserveAlive && this.reserveCooldown<=0 && typeof input.spawnReserve==='function'){
      const id='guardian-reserve-'+(++this.reserveCount);
      // Real collectible, not free energy. At most one emergency reserve alive, cooldown.
      if(input.spawnReserve({id,x:155,y:ARENA.floor-29,value:50,type:'cristallo'})!==false){
        input.reserveAlive=true;this.reserveCooldown=3.5;this._event('reserve',{id});
      }
    }
    if(this.stage==='intro'&&this.elapsed>=DURATIONS.intro)this._beginWindup(input.player);
    else if(this.stage==='windup'&&this.elapsed>=this.windupSeconds)this._stage('attack');
    else if(this.stage==='attack'){
      while(this.scheduled.length&&this.elapsed>=this.scheduled[0].at)this._fire(this.scheduled.shift());
      const alive=[];
      for(const p of this.projectiles){
        p.trail.unshift({x:p.x,y:p.y});if(p.trail.length>9)p.trail.pop();
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.age+=dt;
        if(circleRect(p.x,p.y,p.r,input.player)){
          input.onHurt?.({id:p.id,x:p.x,y:p.y,damage:p.damage,kind:p.kind});
          this._event('impact',{x:p.x,y:p.y,kind:p.kind});continue;
        }
        if(p.x < -32 || p.x > ARENA.width+32 || p.y > ARENA.floor+p.r ||
           p.y < -40 || p.age>4.5)continue;
        alive.push(p);
      }
      this.projectiles=alive;
      if(!this.scheduled.length&&!this.projectiles.length&&this.elapsed>=.75){
        this._clearAttack();this._stage('exposed');
      }
      // Bounded wait: dissolve any off-course shot before vulnerability.
      else if(this.elapsed>=4.5){this._clearAttack();this._stage('exposed');}
    }else if(this.stage==='exposed'&&this.elapsed>=GUARDIAN.exposure[this.phase]){
      this._beginWindup(input.player);
    }else if((this.stage==='transition'&&this.elapsed>=DURATIONS.transition)||
      (this.stage==='stagger'&&this.elapsed>=DURATIONS.stagger)){
      this._beginWindup(input.player);
    }else if(this.stage==='liberating'&&this.elapsed>=DURATIONS.liberating){
      this._stage('freed');this._event('freed');
    }
  }
  // Only actual paid player emissions call these methods, never automatic downgrade pulses.
  hitWave({x,y,radius,mega=false,view,cost=0}){
    if(!this.vulnerable||this.hitLock>0||cost<10)return false;
    const hit=mega?view&&overlap(view,this.coreBox):circleRect(x,y,radius,this.coreBox);
    if(!hit)return false;
    return this._damage(mega||cost>=45?2:1,'wave');
  }
  hitBeam(beam){
    if(!this.vulnerable||this.hitLock>0||!beam||beam.w<=0||!overlap(beam,this.coreBox))return false;
    return this._damage(2,'beam');
  }
  _damage(amount,source){
    this.hp=Math.max(0,this.hp-amount);this.hitLock=.55;this.hitFlash=.38;
    this._event('hit',{amount,source,x:GUARDIAN.core.x,y:GUARDIAN.core.y});
    if(this.hp===0){
      this._clearAttack();
      if(this.phase<GUARDIAN.phaseHP.length-1){
        this.phase++;this.hp=GUARDIAN.phaseHP[this.phase];this.cycle=0;
        this._stage('transition');this._event('seal-broken');
      }else this._stage('liberating');
    }else this._stage('stagger'); // one successful strike per opening; patterns cannot be skipped by spam
    return true;
  }
}
