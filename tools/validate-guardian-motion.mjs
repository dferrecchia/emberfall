/* F29.1. Installed: node tools/validate-guardian-motion.mjs
   Staging: node tools/validate-guardian-motion.mjs --engine-root D:\work\emberfall
   No campaign writes. Actual previous FSM + actual physics / combat functions. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createAnimatedGuardianClass,guardianRigPose,animatedGuardianBoundary,syncGuardianContact,MOTION_LIMITS,FLOOR_Y} from '../js/bosses/ForestGuardianMotion.js';
import {RIG_FRAMES,drawAnimatedGuardianBody,drawAnimatedGuardianHazards,drawAnimatedGuardianHud} from '../js/render/ForestGuardianRigRenderer.js';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv.indexOf('--engine-root'),root=arg<0?pack:resolve(process.argv[arg+1]);
const load=async path=>import(pathToFileURL(resolve(root,path)).href);
const {ForestGuardian}=await load('js/bosses/ForestGuardian.js');
const {CONFIG}=await load('js/config.js');
const {Ember}=await load('js/entities/Ember.js');
const {beamRect,clipBeamByWalls}=await load('js/systems/Combat.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {interpolateWave,createEnergyState,applyEnergyDelta}=await load('js/systems/LightEnergy.js');
const layout=JSON.parse(readFileSync(resolve(root,'assets/worlds/forest/levels/forest-10.json'),'utf8'));
const level=compileForestLevel(layout),Animated=createAnimatedGuardianClass(ForestGuardian);
const dt=1/60;
const body=(x,y)=>({x:x-CONFIG.ember.width/2,y:y-CONFIG.ember.height,w:CONFIG.ember.width,h:CONFIG.ember.height});
const input=(overrides={})=>({player:body(295,FLOOR_Y),energy:200,reserveAlive:true,onHurt:()=>{},...overrides});
const key=(axis=0,jump=false)=>({axisX:()=>axis,jumpPressed:()=>jump,jumpHeld:()=>jump});
const tick=(b,c)=>b.update(dt,c);
const advance=(b,c,condition,lim=1500)=>{for(let i=0;i<lim;i++){if(condition())return;tick(b,c);}assert(condition(),b.stage+' '+b.pattern);};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hit=(b)=>b.hitWave({x:b.core.x,y:b.core.y,...interpolateWave(1)});
const openings=(b,c,n)=>{for(let i=0;i<n;i++){advance(b,c,()=>b.vulnerable);assert(hit(b));}};
let checks=0;
const test=(name,f)=>{f();checks++;console.log('OK '+name);};

test('motion starts at x748 and actually walks, not a static renderer translation',()=>{
 const b=new Animated(),c=input();const x=b.motion.x;
 for(let i=0;i<90;i++)tick(b,c);assert(b.motion.x<x-40);
 assert(b.motion.distance>40);assert(b.clock>1);
});
test('separate continuously moving shoulders, elbows, feet and neck',()=>{
 const b=new Animated(),c=input(),p0=guardianRigPose(b);let p=p0;
 let reach=0,footLift=0,elbowMotion=0;
 for(let i=0;i<125;i++){tick(b,c);const q=b.rig;
   reach=Math.max(reach,dist(q.head.at,p0.head.at));footLift=Math.max(footLift,FLOOR_Y-12-q.legs[0].foot.y,FLOOR_Y-12-q.legs[1].foot.y);
   elbowMotion=Math.max(elbowMotion,dist(q.arms[1].elbow,p0.arms[1].elbow));
   assert(dist(p.core,q.core)<12);assert(dist(p.arms[0].hand,q.arms[0].hand)<40);p=q;
 }assert(reach>35);assert(footLift>14);assert(elbowMotion>35);
});
test('boundary follows real guardian steps; no invisible static x680',()=>{
 const b=new Animated(),c=input(),first=animatedGuardianBoundary(b)[0];
 advance(b,c,()=>b.stage==='windup'&&b.elapsed>.85);
 const second=animatedGuardianBoundary(b)[0];assert(first.x-second.x>85);
 assert.equal(second.blocksBeam,false);assert(second.x>=537);assert(second.x<=693);
 assert.equal(second.y,112);assert.equal(second.y+second.h,FLOOR_Y);
});
test('moving wall safely resolves left-side overlap, no unreasonable jump',()=>{
 const b=new Animated(),c=input();
 advance(b,c,()=>b.stage==='intro'&&b.motion.vx<-20);
 const old=animatedGuardianBoundary(b)[0],e=new Ember(old.x-28,FLOOR_Y-36);e.grounded=true;
 const game={guardian:b,ember:e,_syncPlatforms(){this.platforms=[...level.platforms,...animatedGuardianBoundary(b)];}};
 const x=e.x;tick(b,c);syncGuardianContact(game);
 assert(e.x+e.w<=animatedGuardianBoundary(b)[0].x+.001);
 assert(x-e.x>=0&&x-e.x<4);
 assert(game.platforms.some(p=>p.id==='guardian-ward'));
});
test('real physics wall blocks player, both branches remain usable at least partially',()=>{
 const b=new Animated(),c=input();
 advance(b,c,()=>b.stage==='windup'&&b.elapsed>.8);
 const platforms=[...level.platforms,...animatedGuardianBoundary(b)],e=new Ember(480,FLOOR_Y-36);
 e.grounded=true;for(let i=0;i<120;i++)e.update(dt,key(1),platforms,level.world);
 assert(e.x+e.w<=animatedGuardianBoundary(b)[0].x+.1);
 assert(animatedGuardianBoundary(b)[0].x-470>=67);
});
test('target locked once; seed is fired from the moving animated mouth, no prediction rays',()=>{
 const b=new Animated(),c=input();advance(b,c,()=>b.stage==='windup');
 const target={...b.lockedTarget};assert.equal(b.telegraphs.length,0);
 c.player=body(115,FLOOR_Y);const x0=b.mouth.x;
 advance(b,c,()=>b.projectiles.length>0);
 const e=b.events.findLast(e=>e.type==='fire'),s=b.projectiles[0];
 assert(dist(e,b.mouth)<.01);assert(Math.abs(e.x-x0)>22);
 const cos=(s.vx*(target.x-e.x)+s.vy*(target.y-e.y))/(Math.hypot(s.vx,s.vy)*dist(target,e));
 assert(cos>.99999);assert.deepEqual(b.lockedTarget,target);assert.equal(b.telegraphs.length,0);
});
test('moving coreBox exactly follows rendered heart; old fixed location misses short taps',()=>{
 const b=new Animated(),c=input();
 advance(b,c,()=>b.stage==='windup'&&b.elapsed>.8);const box=b.coreBox;
 assert(Math.abs(box.x+box.w/2-b.rig.core.x)<.001);assert(Math.abs(box.y+box.h/2-b.rig.core.y)<.001);
 assert(Math.abs(box.x+box.w/2-710)>70);assert(!b.hitWave({x:b.core.x,y:b.core.y,radius:270,cost:65}));
});
test('exposed animated heart still lines up with true C from p02, not floor beam',()=>{
 const b=new Animated(),c=input();advance(b,c,()=>b.vulnerable&&b.elapsed>.7);
 const ground=new Ember(506,FLOOR_Y-36),ledge=new Ember(506,360-36);
 const walls=[...level.platforms,...animatedGuardianBoundary(b)].filter(p=>p.blocksBeam);
 assert(!b.hitBeam(clipBeamByWalls(beamRect(ground,1),walls,1)));
 assert(b.hitBeam(clipBeamByWalls(beamRect(ledge,1),walls,1)));
 assert.equal(b.remainingHP,10);
});
test('all movements remain bounded and articulated across real three-phase fight',()=>{
 const b=new Animated(),c=input(),energy=createEnergyState(400),patterns=new Set(),poses=new Set();
 let min=999,max=-999,prev=b.rig,opens=0;
 for(let i=0;i<9000&&!b.freed;i++){
   tick(b,c);const p=b.rig;min=Math.min(min,b.motion.x);max=Math.max(max,b.motion.x);
   assert(b.motion.x>=MOTION_LIMITS.minX-.001&&b.motion.x<=MOTION_LIMITS.maxX+.001);
   assert(dist(prev.core,p.core)<12);assert(dist(prev.arms[1].hand,p.arms[1].hand)<48);prev=p;
   for(const a of p.arms)assert(Number.isFinite(a.elbow.x)&&Number.isFinite(a.hand.y));
   for(const l of p.legs)assert(l.foot.y<=FLOOR_Y-11.9&&l.foot.y>=FLOOR_Y-43);
   if(b.pattern)patterns.add(b.pattern);poses.add(b.stage);
   if(b.vulnerable&&b.elapsed>.65){
     const stats=interpolateWave(1);applyEnergyDelta(energy,-stats.cost,'wave');
     assert(hit(b));opens++;assert(!b.freed);assert(!b.hitBeam({x:0,y:300,w:960,h:50}));
   }
 }
 assert(b.freed);assert.equal(b.remainingHP,0);assert.equal(opens,7);
 assert(max-min>=125);assert.deepEqual([...patterns].sort(),['fan','rain','roller','seed']);
 assert(poses.has('liberating'));assert.equal(b.projectiles.length,0);assert.deepEqual(animatedGuardianBoundary(b),[]);
});
test('rain ground shadows remain localized; no line/column geometry exposed by FSM',()=>{
 const b=new Animated(),c=input();openings(b,c,4);
 advance(b,c,()=>b.stage==='windup'&&b.pattern==='rain');
 assert.equal(b.telegraphs.length,0);assert.equal(b.impactSpots.length,3);
 assert(b.impactSpots.every(s=>s.y===FLOOR_Y-4&&!('h' in s)&&!('angle' in s)));
});
test('real animated roller comes from front foot, moves left and is damaging',()=>{
 const b=new Animated(),c=input();openings(b,c,3);
 advance(b,c,()=>b.stage==='windup'&&b.pattern==='roller');let fired;
 advance(b,c,()=>{fired=b.events.findLast(e=>e.type==='fire'&&e.kind==='roller');return Boolean(fired);});
 assert(Math.abs(fired.x-b.rig.frontFoot.x)<.01);assert.equal(fired.y,FLOOR_Y-16);
 assert(b.projectiles.some(p=>p.kind==='roller'&&p.vx<0&&p.damage===22));
});
test('freed boss keeps breathing and articulated idle, no hazards, no ward, no reserves',()=>{
 const b=new Animated(),c=input();openings(b,c,7);advance(b,c,()=>b.freed);
 const p=b.rig,t=b.clock;let n=0;c.energy=0;c.reserveAlive=false;c.spawnReserve=()=>{n++;return true;};
 for(let i=0;i<180;i++)tick(b,c);
 assert(b.clock>t+2.9);assert(dist(b.rig.head.at,p.head.at)>.5);
 assert(b.rig.gold>.98);assert.equal(n,0);assert.equal(b.projectiles.length,0);
 assert.deepEqual(animatedGuardianBoundary(b),[]);
});
test('reset creates new motion, health, projectile list and target',()=>{
 const b=new Animated(),c=input();advance(b,c,()=>b.stage==='attack');
 const fresh=new Animated();assert.equal(fresh.remainingHP,12);
 assert.equal(fresh.clock,0);assert.equal(fresh.motion.x,748);assert.equal(fresh.projectiles.length,0);
 assert.equal(fresh.lockedTarget,null);
});
const atlasDir='assets/worlds/forest/bosses/guardian/rig/';
const sizes=[];
for(const [file,W,H] of [['body-atlas.png',1536,1024],['limbs-atlas.png',1312,1199]])test('true RGBA atlas '+file,()=>{
 const b=readFileSync(resolve(pack,atlasDir,file));assert.equal(b.readUInt32BE(16),W);assert.equal(b.readUInt32BE(20),H);
 assert.equal(b[25],6);sizes.push([W,H]);
});
test('every bone source rect/pivot is inside its actual PNG, no row bleed',()=>{
 for(const f of Object.values(RIG_FRAMES)){
   const [x,y,w,h]=f.rect,[W,H]=sizes[f.sheet];
   assert(x>=0&&y>=0&&x+w<=W&&y+h<=H);
   for(const p of [f.pivot,f.start,f.end].filter(Boolean))assert(p[0]>=x&&p[0]<=x+w&&p[1]>=y&&p[1]<=y+h);
 }
 assert(RIG_FRAMES.upperArm.rect[3]<=574&&RIG_FRAMES.forearm.rect[3]<=574);
});
function ctxSpy(){
 const calls=[],grad={addColorStop(){}};
 const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>grad},{get:(t,k)=>k in t?t[k]:(...a)=>{calls.push([k,...a]);}});
 return {ctx,calls};
}
test('no projected line rendered in seed, roller or rain windup; motion reduced still draws joints',()=>{
 const boss=new Animated(),c=input(),camera={x:0,y:0};
 const images=[{width:1536,height:1024},{width:1312,height:1199}];
 for(const n of [0,3,1]){
   if(n)openings(boss,c,n);
   advance(boss,c,()=>boss.stage==='windup');
   const {ctx,calls}=ctxSpy();drawAnimatedGuardianHazards(ctx,camera,boss,{reducedMotion:true});
   assert(!calls.some(a=>['lineTo','setLineDash','strokeRect'].includes(a[0])));
 }
 const a=ctxSpy(),b=ctxSpy();drawAnimatedGuardianBody(a.ctx,camera,boss,images,{reducedMotion:false});
 drawAnimatedGuardianBody(b.ctx,camera,boss,images,{reducedMotion:true});
 const essential=c=>c.filter(x=>['drawImage','translate','rotate','scale'].includes(x[0]));
 assert.deepEqual(essential(a.calls),essential(b.calls));assert(essential(a.calls).filter(x=>x[0]==='drawImage').length>=10);
});
test('renderer does not mutate boss state; missing PNG fallback cannot stop game',()=>{
 const b=new Animated(),camera={x:0,y:0};const snap=JSON.stringify(b.motion);
 const {ctx}=ctxSpy();drawAnimatedGuardianBody(ctx,camera,b,[null,null],{reducedMotion:true});
 drawAnimatedGuardianHazards(ctx,camera,b,{reducedMotion:true});drawAnimatedGuardianHud(ctx,b);
 assert.equal(JSON.stringify(b.motion),snap);
});
if(arg<0){
  const {guardianForLevel,updateForestGuardian}=await load('js/bosses/ForestGuardianAnimatedAdapter.js');
  test('installed factory, true reserve and live adapter contact sync',()=>{
    assert.equal(guardianForLevel({schemeId:'forest-09',boss:{id:'forest-guardian'}}),null);
    const b=guardianForLevel({schemeId:'forest-10',boss:{id:'forest-guardian'}});
    assert(b.motion&&b.remainingHP===12);const e=new Ember(200-14,435-36);
    let syncs=0;
    const game={state:'playing',guardian:b,ember:e,energy:{energy:0,lightLevel:1},pickups:[],
      level,platforms:level.platforms,reducedFx:true,
      audio:{play(){},hurt(){},enemyDissolve(){}},particles:{burst(){}},magicVfx:{ready:true,emit(){}},
      _syncPlatforms(){syncs++;this.platforms=[...level.platforms,...animatedGuardianBoundary(b)];},
      _applyEnergy(){return {previousEnergy:0};},_extinguish(){this.state='dying';}};
    for(let i=0;i<60;i++)updateForestGuardian(game,dt);
    assert(b.motion.x<748-35&&syncs===60);
    const r=game.pickups.filter(p=>p.alive&&p.id.startsWith('guardian-reserve-'));
    assert.equal(r.length,1);assert.equal(r[0].value,50);
  });
}
console.log('\n'+checks+' checks OK — articulated motion/FSM and offline integration geometry; actual game playtest still required.');
