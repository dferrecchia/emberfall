/* Installed: node tools/validate-forest-09.mjs
 * Staging: node tools/validate-forest-09.mjs --engine-root D:\work\emberfall
 * Actual compiler, Ember.update, physics, movers, fragile bridge system, enemy registry.
 * No save mutation. No browser or damage simulation. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {CORRUPTION_KEY,CORRUPTION_FILE,CORRUPTION_SIZE,CORRUPTION_CROP,corruptionRootRect,drawForestCorruption} from '../js/render/ForestCorruptionRenderer.js';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv.indexOf('--engine-root');
const root=arg<0?pack:resolve(process.argv[arg+1]);
const data=(r,rel)=>JSON.parse(readFileSync(resolve(r,rel),'utf8'));
const load=async rel=>import(pathToFileURL(resolve(root,rel)).href);
const L=data(pack,'assets/worlds/forest/levels/forest-09.json');
const tile=data(root,'assets/worlds/forest/tiles/tileset.json');
const veg=data(root,'assets/worlds/forest/vegetation/vegetazione.json');
const pm=data(root,'assets/worlds/forest/portals/portal.json');
const im=data(root,'assets/worlds/forest/interactives/interactives.json');
const map=data(root,'assets/worlds/forest/map/map-v2.json');
const {CONFIG}=await load('js/config.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {Ember}=await load('js/entities/Ember.js');
const {isSafeStand,carryRider,snapRider}=await load('js/core/Physics.js');
const {createMover,updateMover}=await load('js/world/ForestTileset.js');
const {InteractiveSystem,beamHitsSigil}=await load('js/interactives/InteractiveSystem.js');
const {beamRect,clipBeamByWalls,enemiesInBeam,enemiesInRadius,enemiesInViewport,emberTouchesEnemy}=await load('js/systems/Combat.js');
const {Camera}=await load('js/core/Camera.js');
const {sample}=await load('js/interactives/InteractiveAnimator.js');
const {EnemyRegistry}=await load('js/enemies/EnemyRegistry.js');
const {registerForestEnemies}=await load('js/enemies/forestEnemies.js');
const {portalEntryGeometry,portalEntryContact,createPortalEntryMotion,advancePortalEntryMotion}=await load('js/portals/PortalEntryMotion.js');
const {forestWorld}=await load('js/worlds/forest/world.js');
const {buildMapProgress}=await load('js/worlds/WorldMapModel.js');
const {canTriggerSchemeCompletion}=await load('js/systems/InterludeRegistry.js');
const {createEnergyState,applyEnergyDelta,maxChargeTimeForEnergy,interpolateWave}=await load('js/systems/LightEnergy.js');
let n=0;function test(label,fn){fn();n++;console.log('OK',label)}
const P=new Map(L.platforms.map(p=>[p.id,p])), R=p=>p.x+p.width;
const G=L.platforms.filter(p=>p.type==='solid'), F=L.platforms.filter(p=>p.type==='oneWay'), M=L.platforms.filter(p=>p.type==='movingOneWay');
const m=L.referencePhysics.footMargin, dt=1/60;
const near=(a,b)=>Math.abs(a-b)<1e-6;
const safe=(p,x,pad=m)=>p&&x>=p.x+pad&&x<=R(p)-pad;
const c=compileForestLevel(L,{next:null,hints:[]});
const registry=registerForestEnemies(new EnemyRegistry());
const fresh=()=>c.enemies.map(d=>registry.create({...d,phase:0},forestWorld));
const body=(x,y)=>({x:x-CONFIG.ember.width/2,y:y-CONFIG.ember.height,w:CONFIG.ember.width,h:CONFIG.ember.height,grounded:true});
const ember=(x,y)=>{const a=body(x,y),e=new Ember(a.x,a.y);e.grounded=true;return e};
const input=(axis,jump)=>({axisX:()=>axis,jumpPressed:()=>jump,jumpHeld:()=>jump});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const toward=(e,x)=>Math.abs(x-e.center().x)<CONFIG.physics.moveSpeed*dt?0:Math.sign(x-e.center().x);
const on=(e,p,pad=m)=>e.grounded&&near(e.y+e.h,p.y)&&e.center().x>=p.x+pad&&e.center().x<=p.x+(p.w??p.width)-pad;
const graph=links=>{const out=new Map(L.platforms.map(p=>[p.id,new Set()]));for(const e of links){assert(out.has(e.from)&&out.has(e.to));out.get(e.from).add(e.to);out.get(e.to).add(e.from)}return out};
const flood=(g,from)=>{const seen=new Set([from]),q=[from];while(q.length){for(const b of g.get(q.pop()))if(!seen.has(b)){seen.add(b);q.push(b)}}return seen};
const hasPath=(g,route)=>route.slice(1).every((p,i)=>g.get(route[i]).has(p));
test('real level id/world and original physics',()=>{
 assert.equal(L.id,'forest-09');assert.equal(L.worldId,'forest');assert.equal(L.name,'Il Cuore Corrotto');assert.equal(c.next,null);
 assert.equal(L.startingEnergy,CONFIG.energy.start);assert.equal(c.startingEnergy,50);
 assert.equal(L.referencePhysics.runSpeed,CONFIG.physics.moveSpeed);assert.equal(L.referencePhysics.gravity,CONFIG.physics.gravity);
 assert.equal(L.referencePhysics.jumpImpulse,CONFIG.physics.jumpImpulse);assert.equal(L.referencePhysics.maxFallSpeed,CONFIG.physics.maxFall);
 assert.equal(L.backgroundManifest,forestWorld.backgrounds.manifest);assert.deepEqual(c.world,{width:7700,height:960});
});
test('unique ids, terrain assets, six contiguous sections; no static collider over a whole gap',()=>{
 const all=[...L.platforms,...L.pickups,...L.enemies,...L.flames,...L.decorations,L.exit,...L.corruptionRoots,...L.puzzles,...L.interactives];
 assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert.equal(G.length,6);assert.equal(F.length,17);assert.equal(M.length,1);
 for(const p of L.platforms){assert(p.x>=0&&R(p)<=L.world.width&&p.y>=0&&p.y+p.height<=L.world.height&&p.width>36);
  if(p.type!=='solid')assert(tile.assets[p.render.assetId]);else{for(const id of p.render.assetIds)assert(tile.assets[id]);assert(!p.optional)}}
 assert.equal(G[0].x,0);assert.equal(R(G.at(-1)),L.world.width);assert(G.slice(1).every((p,i)=>p.x>R(G[i])));
 assert.equal(L.sections.length,6);assert(L.sections.every((s,i)=>s.fromX===(i?L.sections[i-1].toX:0)));assert.equal(L.sections.at(-1).toX,L.world.width);
 for(const w of [L.staging.bridge,L.staging.mover]){assert(!c.platforms.some(p=>p.x<=w.gap[0]&&p.x+p.w>=w.gap[1]&&p.y<=680),w.id)}
});
function reach(a,b){const dy=b.y-a.y,v=CONFIG.physics.jumpImpulse,g=CONFIG.physics.gravity,disc=v*v+2*g*dy;assert(disc>=0,a.id+'->'+b.id+' above max jump');const t=(-v+Math.sqrt(disc))/g;const range=CONFIG.physics.moveSpeed*t;const gap=Math.max(0,(b.x+m)-(R(a)-m),(a.x+m)-(R(b)-m));return range-gap;}
function samples(a,b){return [...new Set([a.x+m,R(a)-m,a.x+a.width/2,a.x+m+20,R(a)-m-20,b.x-45,b.x+18,R(b)+45,R(b)-18,b.x+b.width/2].map(x=>clamp(x,a.x+m,R(a)-m)))]}
function tryJump(a,b){
 for(const jump of [true,false])for(const start of samples(a,b))for(const target of samples(b,a)){
  if(Math.abs(target-start)>265||(!jump&&b.y<a.y))continue;
  const e=ember(start,a.y);
  for(let f=0;f<120;f++){
   e.update(dt,input(toward(e,target),jump&&f===0),c.platforms,c.world);
   if(f>2&&e.grounded){
    if(on(e,b))return {start,target,frames:f+1,jump};
    if(jump||!near(e.y+e.h,a.y)||e.center().x<a.x-e.w/2||e.center().x>R(a)+e.w/2)break;
   }
   if(e.y>L.world.height)break;
  }
 }
 return null;
}
let min=Infinity,simulated=0,jumped=0;
for(const link of L.routeLinks){const a=P.get(link.from),b=P.get(link.to);for(const [from,to] of [[a,b],[b,a]])test('static '+from.id+' -> '+to.id+' ('+link.kind+')',()=>{
 assert(from.type!=='movingOneWay'&&to.type!=='movingOneWay');
 const margin=reach(from,to);assert(margin>=25,from.id+'->'+to.id+' nominal margin '+margin);min=Math.min(min,margin);
 const observed=tryJump(from,to);assert(observed,from.id+'->'+to.id+' no real 60Hz input traversal found');simulated++;if(observed.jump)jumped++;
})}
test('all mandatory banks reachable with bridge broken, mover absent and gate closed; safe wait zones',()=>{
 const pure=graph(L.routeLinks.filter(l=>l.kind==='recovery')),reached=flood(pure,L.spawn.supportId);
 for(const f of [...L.flames,L.exit])assert(reached.has(f.supportId),f.id+' depends on mechanism');
 for(const w of [L.staging.bridge,L.staging.mover]){
  assert(hasPath(pure,w.route));const a=P.get(w.route[0]),b=P.get(w.route.at(-1));assert.deepEqual(w.gap,[R(a),b.x]);
  assert(w.route.slice(1,-1).every(id=>P.get(id).type==='oneWay'&&P.get(id).y>a.y));
  for(const [range,support] of [[w.safeWaitLeft,a],[w.safeWaitRight,b]]){assert(range[1]-range[0]>=50);assert(range.every(x=>safe(support,x)));for(const e of L.enemies)assert(e.patrolMax+2<=range[0]-m||e.patrolMin-2>=range[1]+m)}
 }
 assert.equal(L.routeLinks.filter(l=>l.requiresOpenGate).length,1);
 assert.equal(L.interactives.length,4);assert(L.interactives.every(i=>i.optional));
});
test('58 standard pickups anchored to permanent surfaces only; 1065 light',()=>{
 assert.equal(L.pickups.length,58);assert.equal(L.pickups.reduce((s,p)=>s+p.value,0),1065);
 assert(safe(P.get(L.spawn.supportId),L.spawn.x));assert.equal(L.spawn.y,P.get(L.spawn.supportId).y);
 assert(L.pickups.every(p=>Math.hypot(p.x-L.spawn.x,p.y-(L.spawn.y-CONFIG.ember.height/2))>CONFIG.energy.magnetRadius));
 for(const p of L.pickups){const s=P.get(p.supportId);assert(s&&s.type!=='movingOneWay'&&safe(s,p.x,12),p.id);assert.equal(s.y-p.y,34);assert.equal(p.type,{10:'scintilla',25:'nucleo',50:'cristallo'}[p.value]);assert.equal(p.optional,s.optional)}
});
test('four mandatory safe checkpoints, permanent ground, actual respawn collision',()=>{
 assert.equal(L.flames.length,4);for(const f of L.flames){const s=P.get(f.supportId);assert(f.required&&s.type==='solid');assert(safe(s,f.x));assert(safe(s,f.checkpoint.x));assert.equal(f.y,s.y);assert.equal(f.checkpoint.y,s.y);
  const [lo,hi]=f.checkpoint.safeZone;assert(lo>=s.x+m&&hi<=R(s)-m);assert(f.x>=lo&&f.x<=hi&&f.checkpoint.x>=lo&&f.checkpoint.x<=hi);
  const a=c.flames.find(q=>q.id===f.id);assert(near(a.checkpoint.x+CONFIG.ember.width/2,f.checkpoint.x));assert(near(a.checkpoint.y+CONFIG.ember.height,f.y));
  assert(isSafeStand(a.checkpoint.x,a.checkpoint.y,CONFIG.ember.width,CONFIG.ember.height,c.platforms,c.world));
  const e=new Ember(a.checkpoint.x,a.checkpoint.y);for(let i=0;i<60;i++)e.update(dt,input(0,false),c.platforms,c.world);assert(e.grounded&&near(e.center().x,f.checkpoint.x)&&near(e.y+e.h,f.y));
 }
});
test('actual enemy registry: 15 (10 ground, 5 flying), patrol envelopes clear of gaps and checkpoints',()=>{
 const es=fresh();assert.equal(es.length,15);assert.equal(L.enemies.filter(e=>e.anchor==='center').length,5);
 for(const l of L.enemies){const e=es.find(x=>x.id===l.id);assert(e&&forestWorld.enemies.includes(e.type));assert(e.x>=l.patrolMin&&e.x+e.w<=l.patrolMax+2,l.id+' spawn outside patrol');
  if(l.anchor==='feet'){const s=P.get(l.supportId);assert.equal(l.y,s.y);assert(l.patrolMin>=s.x+m&&l.patrolMax<=R(s)-m,l.id)}
  const top=l.anchor==='feet'?l.y-e.h:l.y-e.h/2-l.verticalAmplitude,bottom=l.anchor==='feet'?l.y:l.y+e.h/2+l.verticalAmplitude;
  for(const f of L.flames){const [lo,hi]=f.checkpoint.safeZone;assert(bottom<=f.y-CONFIG.ember.height-14||top>=f.y+14||l.patrolMax+2<=lo||l.patrolMin-2>=hi,l.id+' checkpoint '+f.id)}
  for(const w of [L.staging.bridge,L.staging.mover])assert(l.patrolMax+2<=w.gap[0]-100||l.patrolMin-2>=w.gap[1]+100,l.id+' gap '+w.id);
 }
 for(const e of es)e.anim=0;
 for(let frame=0;frame<=720;frame++){if(frame%6===0){for(const e of es){const b=e.hitbox();assert(b.x>=e.patrolMin-2&&b.x+b.w<=e.patrolMax+2,e.id+' patrol escaped');
   for(const f of L.flames){const [lo,hi]=f.checkpoint.safeZone;assert(b.x+b.w<=lo||b.x>=hi||b.y+b.h<=f.y-CONFIG.ember.height-14,e.id+' checkpoint')}}
  }for(const e of es)e.update(dt,c.platforms)}
});
test('real compiler: no duplicate bridge/mover collider, existing tiles and 44 animated plants',()=>{
 assert.equal(c.platforms.length,G.length+F.length+2);assert.equal(c.flames.length,4);assert.equal(c.enemies.length,15);assert.equal(c.pickups.length,58);
 assert.equal(c.movers.length,1);assert.equal(c.interactives.length,4);assert.equal(c.pitFills.length,5);assert(c.tiles.length>40);assert(c.tiles.every(t=>tile.assets[t.asset]));
 for(const p of [...G,...F]){const a=c.platforms.find(q=>q.id===p.id);assert(a&&near(a.x,p.x)&&near(a.y,p.y)&&near(a.w,p.width));assert.equal(a.oneWay,p.type==='oneWay')}
 for(const b of L.interactives.filter(x=>x.type==='fragile-bridge'))assert(!c.platforms.some(p=>p.id===b.virtualSupport.id||p.id===b.id||p.interactiveId===b.id));
 for(const mm of M)assert(!c.platforms.some(p=>p.id===mm.id||p.moverId===mm.id));
 assert.equal(c.plants.length,44);for(const d of L.decorations){assert(safe(P.get(d.supportId),d.x,0));assert.equal(d.y,P.get(d.supportId).y);assert(d.decorative);assert(JSON.stringify(veg).includes('"'+d.type+'"'))}
 assert.equal(c.plants.filter(p=>p.type==='lightvine'&&p.light?.sanctuaryOnly).length,4);
});
// Reproduce Game frame ordering for terrain, moving platforms and bridges.
function scene(t=0){
 const moves=c.movers.map(d=>createMover(d));const sys=InteractiveSystem.fromScheme(c,forestWorld,im);assert(sys);
 for(const mm of moves)updateMover(mm,t);
 return {t,moves,sys,step(e,axis=0,jump=false){
  this.t+=dt;for(const mm of moves)updateMover(mm,this.t);
  const surfaces=[...c.platforms,...moves.map(mm=>mm.collider),...sys.colliders()];
  carryRider(e,moves,surfaces);e.update(dt,input(axis,jump),surfaces,c.world);snapRider(e,moves,surfaces);sys.update(dt,{ember:e});
 }};
}
function leap(e,sc,targetFn,landFn){
 for(let f=0;f<120;f++){sc.step(e,toward(e,targetFn()),f===0);if(f>2&&e.grounded)return landFn(e);if(e.y>L.world.height)return false}
 return false;
}
for(const b of L.interactives.filter(x=>x.type==='fragile-bridge'))test(b.id+' true warning, frame 9 collapse, catch and reset (actual Ember)',()=>{
 const sc=scene(),item=sc.sys.items.find(i=>i.id===b.id),r=P.get(b.recoveryPlatformId);
 assert(item.support.active&&near(item.support.x,b.virtualSupport.x)&&near(item.support.w,b.virtualSupport.width));
 assert(r.y>b.y&&r.y-b.y<=75);assert(r.x<=b.x&&R(r)>=b.x);
 const e=ember(b.x,b.y);sc.step(e);assert(item.state==='warning'&&item.support.active);
 let sawFrame8=false,sawFrame9=false;
 for(let f=0;f<180;f++){
  sc.step(e);
  if(item.state==='warning')assert(item.support.active);
  if(item.state==='collapse'){const frame=sample(im.assets[b.type],'collapse',item.animTime).index;if(frame<9){assert(item.support.active);sawFrame8=true}else{assert(!item.support.active);sawFrame9=true}}
 }
 assert(sawFrame8&&sawFrame9);assert.equal(item.state,'broken');assert(!item.support.active);assert(on(e,r),b.id+' did not fall safely onto recovery');
 assert(!sc.sys.colliders().some(p=>p.interactiveId===b.id));sc.sys.resetTransient();assert.equal(item.state,'intact');assert(item.support.active);
});
function bridgeCross(b,dir){
 const src=P.get(dir>0?b.leftBank:b.rightBank),dst=P.get(dir>0?b.rightBank:b.leftBank);
 for(const startInset of [18,22,30])for(const enterInset of [24,36,50,65,75])for(const launchInset of [18,26,38]){
  const sc=scene(),item=sc.sys.items.find(i=>i.id===b.id),s=item.support;
  const e=ember(dir>0?R(src)-startInset:src.x+startInset,src.y);
  const entry=dir>0?s.x+enterInset:s.x+s.w-enterInset,launch=dir>0?s.x+s.w-launchInset:s.x+launchInset;
  if(!leap(e,sc,()=>entry,e=>on(e,item.support,12)))continue;
  if(item.state!=='warning')continue;
  let bad=false;for(let i=0;i<80&&Math.abs(launch-e.center().x)>CONFIG.physics.moveSpeed*dt;i++){sc.step(e,toward(e,launch));if(!on(e,item.support,8)||!item.support.active){bad=true;break}}
  if(bad||!e.grounded||!item.support.active)continue;
  if(leap(e,sc,()=>dir>0?dst.x+22:R(dst)-22,e=>on(e,dst)))return true;
 }
 return false;
}
for(const b of L.interactives.filter(x=>x.type==='fragile-bridge'))for(const dir of [1,-1])test(b.id+' timed crossing '+(dir>0?'left to right':'right to left')+' without physics edits',()=>assert(bridgeCross(b,dir),b.id+' timed crossing failed'));
for(const mDef of M)test(mDef.id+' actual sine endpoints, stable collider and full cycle rider transport',()=>{
 const sc=scene(),mm=sc.moves.find(a=>a.id===mDef.id);assert(near(mm.collider.x,mDef.x)&&near(mm.collider.y,mDef.y)&&near(mm.collider.w,mDef.width));
 updateMover(mm,mm.period/2);assert(near(mm.collider.x,mDef.motion.endX));
 updateMover(mm,mm.period);assert(near(mm.collider.x,mDef.x));updateMover(mm,0);
 const e=ember(mm.collider.x+mm.collider.w/2,mm.collider.y);
 let max=0;const crossing=L.staging.mover;
 for(let f=0;f<Math.round(mm.period*60);f++){sc.step(e);const r=mm.collider;assert(on(e,r,12),mDef.id+' rider lost');assert(r.x>=crossing.gap[0]+18&&r.x+r.w<=crossing.gap[1]-18);max=Math.max(max,r.x);assert(Math.abs(mm.dx)<5)}
 assert(near(max,mDef.motion.endX));assert(near(mm.collider.x,mDef.x));assert(near(e.center().x,mDef.x+mDef.width/2));
});
function moverCross(mDef,w,dir){
 const src=P.get(dir>0?w.route[0]:w.route.at(-1)),dst=P.get(dir>0?w.route.at(-1):w.route[0]);
 const period=mDef.motion.periodSeconds, depart=period+(dir>0?0:period/2), arrive=depart+period/2;
 for(const offset of [-.25,0,.15,.3])for(const startInset of [18,22,30])for(const landingOffset of [-25,0,25]){
  const sc=scene(depart+offset),mm=sc.moves.find(a=>a.id===mDef.id),e=ember(dir>0?R(src)-startInset:src.x+startInset,src.y);
  if(!leap(e,sc,()=>mm.collider.x+mm.collider.w/2+landingOffset,e=>on(e,mm.collider,12)))continue;
  let safeRide=true;while(sc.t<arrive-dt/2){sc.step(e);if(!on(e,mm.collider,8)){safeRide=false;break}}
  if(!safeRide||!e.grounded)continue;
  if(leap(e,sc,()=>dir>0?dst.x+22:R(dst)-22,e=>on(e,dst)))return true;
 }
 return false;
}
for(const mDef of M){const w=L.staging.mover;for(const dir of [1,-1])test(mDef.id+' real boarding, carry, dismount '+(dir>0?'left to right':'right to left'),()=>assert(moverCross(mDef,w,dir),mDef.id+' crossing failed'))}
test('spikes: actual warning harmless, damaging frames confined below wide bypass',()=>{
 const sc=scene(),sp=sc.sys.items.find(i=>i.id==='spikesA'),p=P.get(L.staging.spike.bypassSupportId);
 const seen=new Set();let damaging=0;
 for(let frame=0;frame<600;frame++){
  sc.sys.update(dt,{ember:null});seen.add(sp.state);
  const hs=sc.sys.hazards().filter(h=>h.active);
  if(['warning','retracted'].includes(sp.state))assert.equal(hs.length,0);
  for(const h of hs){damaging++;assert(h.x>=p.x+m&&h.x+h.w<=R(p)-m);assert(h.y>=p.y+12)}
 }
 assert(seen.has('warning')&&seen.has('extended')&&damaging>0);
 assert(L.staging.spike.waitLeft[1]<sp.x-48&&L.staging.spike.waitRight[0]>sp.x+48);
});
function safeSpikeLeap(e,sc,target,landFn){
 for(let f=0;f<120;f++){
  sc.step(e,toward(e,target),f===0);
  if(sc.sys.resolveHazards(e,()=>true))return false;
  if(f>2&&e.grounded)return landFn(e);
 }
 return false;
}
for(const dir of [1,-1])test('spikes: actual input bypass at multiple phase offsets '+(dir>0?'left to right':'right to left'),()=>{
 const p=P.get('u01'),g=P.get('g02');
 for(const offset of [0,.5,1,1.5,2,2.5,3]){
  const sc=scene();for(let j=0;j<Math.round(offset/dt);j++)sc.sys.update(dt,{ember:null});
  const e=ember(dir>0?1900:2205,680),entry=dir>0?2000:2105,leave=dir>0?2135:1970;
  assert(safeSpikeLeap(e,sc,entry,e=>on(e,p)), 'spike landing '+offset+' '+dir);
  for(let f=0;f<90&&Math.abs(leave-e.center().x)>CONFIG.physics.moveSpeed*dt;f++){
   sc.step(e,toward(e,leave));assert(on(e,p,8));assert(!sc.sys.resolveHazards(e,()=>true));
  }
  assert(safeSpikeLeap(e,sc,dir>0?2240:1855,e=>on(e,g)),'spike dismount '+offset+' '+dir);
 }
});
const puzzle=L.puzzles[0];
test('one optional sigil: actual beam alignment, wrong direction/level/side and gate clip',()=>{
 const sc=scene(),sys=sc.sys,sg=sys.items.find(i=>i.id===puzzle.sigilId),gate=sys.items.find(i=>i.id===puzzle.gateId),a=puzzle.stand,w=puzzle.wrongSide;
 const cast=(x,y,d)=>clipBeamByWalls(beamRect(body(x,y),d),[...c.platforms,...sys.colliders()],d);
 assert(safe(P.get(a.supportId),a.x)&&safe(P.get(w.supportId),w.x));assert(gate.block.active&&gate.block.blocksBeam);
 assert(gate.block.y+gate.block.h<=G[0].y-CONFIG.ember.height-14);
 const raw=beamRect(body(a.x,a.y),a.facing),b=cast(a.x,a.y,a.facing);assert(b.w>0&&b.w<raw.w);
 assert(near(b.x+b.w,gate.block.x));assert(Math.abs(raw.y+raw.h/2-(sg.y+sg.target.cy))<1);assert(beamHitsSigil(b,sg));
 for(const [x,y,d] of [[a.x,a.y,-a.facing],[a.x,680,a.facing],[w.x,w.y,w.facing]]){const miss=cast(x,y,d);assert(!beamHitsSigil(miss,sg));assert.equal(sys.tryBeam(miss).length,0)}
 assert(!sg.activated&&gate.block.active);
 const reserve=L.pickups.filter(p=>puzzle.reserveXs.includes(p.x));assert(reserve.reduce((n,p)=>n+p.value,0)>=CONFIG.beam.cost&&reserve.every(p=>p.x<a.x));
});
test('confirmed sigil strike opens only linked gate on frame 11, reset and no-attack ground bypass',()=>{
 const sc=scene(),sys=sc.sys,sg=sys.items.find(i=>i.id===puzzle.sigilId),gate=sys.items.find(i=>i.id===puzzle.gateId),a=puzzle.stand;
 const b=clipBeamByWalls(beamRect(body(a.x,a.y),a.facing),[...c.platforms,...sys.colliders()],a.facing);
 assert.deepEqual(sys.tryBeam(b).map(x=>x.id),[sg.id]);assert(sg.activated&&gate.state==='opening'&&gate.block.active);
 assert.equal(sys.tryBeam(b).length,0);let closed=false,opened=false;
 for(let f=0;f<180;f++){
  if(gate.state==='opening'){const frame=sample(im.assets[gate.assetId],'opening',gate.animTime).index;
   if(frame<im.assets[gate.assetId].behavior.unlockOnFrame){closed=true;assert(gate.block.active)}else{opened=true;assert(!gate.block.active)}}
  sys.update(dt,{ember:null});
 }
 assert(closed&&opened&&gate.state==='open'&&!gate.block.active);sys.resetTransient();assert(sg.activated&&!gate.block.active);sys.resetAll();assert(!sg.activated&&gate.block.active);
 const g=P.get('g03');assert(g.y-(gate.block.y+gate.block.h)>=CONFIG.ember.height+14);
 const e=ember(3090,680);for(let f=0;f<160;f++){sc.step(e,1,false);assert(e.grounded&&near(e.y+e.h,g.y))}
 assert(e.center().x>gate.block.x+gate.block.w&&gate.block.active&&!sg.activated);assert(tryJump(g,P.get('pReward')));
});
const stages=L.staging;
const ids=es=>es.map(e=>e.id);
const eqIds=(hit,expected)=>assert.deepEqual(ids(hit).sort(),[...expected].sort());
function radius(es,s){return enemiesInRadius(es,s.stand.x,s.stand.y-CONFIG.ember.height/2,s.radius,new Set())}
function beam(es,s){return enemiesInBeam(es,clipBeamByWalls(beamRect(body(s.stand.x,s.stand.y),s.stand.facing),c.platforms,s.stand.facing),new Set())}
const cam=new Camera();
cam.reset(stages.mega.stand.x,stages.mega.stand.y-CONFIG.ember.height/2,c.world);
cam.follow(stages.mega.stand.x,stages.mega.stand.y-CONFIG.ember.height/2,1,c.world,2);
const view=cam.worldRect();
for(const k of ['charged','beam','mega'])test(k+' reference stage uses real costs, supports, distinct target groups, reserve',()=>{
 const s=stages[k];const es=fresh();assert(safe(P.get(s.stand.supportId),s.stand.x));assert.equal(s.stand.y,P.get(s.stand.supportId).y);
 assert(es.every(e=>!emberTouchesEnemy(body(s.stand.x,s.stand.y),e)));
 if(k==='beam'){assert.equal(s.cost,CONFIG.beam.cost);assert.equal(s.length,CONFIG.beam.length);assert.equal(s.width,CONFIG.beam.width);eqIds(beam(es,s),s.targetIds)}
 else{const wave=interpolateWave(s.chargeSeconds);assert.equal(wave.cost,s.cost);assert.equal(wave.radius,s.radius);assert.equal(wave.mega,k==='mega');eqIds(k==='mega'?enemiesInViewport(es,view,new Set()):radius(es,s),s.targetIds)}
 const reserve=L.pickups.filter(p=>s.reserveXs.includes(p.x)&&!p.optional);assert.equal(reserve.length,s.reserveXs.length);assert(reserve.every(p=>p.x<s.stand.x));assert(reserve.reduce((n,p)=>n+p.value,0)>=s.cost);
});
test('actual enemy motion: reference charged/beam/mega targets valid through 12s sampled patrols; mega excludes external sentinel',()=>{
 const es=fresh();for(const e of es)e.anim=0;
 for(let f=0;f<=720;f++){
  if(f%6===0){eqIds(radius(es,stages.charged),stages.charged.targetIds);eqIds(beam(es,stages.beam),stages.beam.targetIds);eqIds(enemiesInViewport(es,view,new Set()),stages.mega.targetIds);
   assert(radius(es,stages.mega).length<stages.mega.targetIds.length);assert(!ids(enemiesInViewport(es,view,new Set())).includes('e15'))}
  for(const e of es)e.update(dt,c.platforms);
 }
});
test('original corruption art RGBA dimensions and non-solid base anchors (local forest-09 only)',()=>{
 assert.equal(CORRUPTION_KEY,'forest-corruption-roots-09');const b=readFileSync(resolve(pack,CORRUPTION_FILE));
 assert.equal(b.readUInt32BE(16),CORRUPTION_SIZE.w);assert.equal(b.readUInt32BE(20),CORRUPTION_SIZE.h);assert.equal(b[25],6);
 assert(CORRUPTION_CROP.x+CORRUPTION_CROP.w<=CORRUPTION_SIZE.w&&CORRUPTION_CROP.y+CORRUPTION_CROP.h<=CORRUPTION_SIZE.h);
 assert.equal(L.corruptionRoots.length,5);
 for(const item of L.corruptionRoots){const r=corruptionRootRect(item),g=P.get(item.supportId);assert(g.type==='solid');assert(r.x>=g.x&&r.x+r.w<=R(g));assert(near(r.y+(CORRUPTION_CROP.baseY-CORRUPTION_CROP.y)*r.w/CORRUPTION_CROP.w,g.y));assert(r.y>=0&&item.opacity<=.72);assert(!c.platforms.some(p=>p.id===item.id))}
});
test('corruption renderer: culling, transparent asset fallback, balanced transforms, light & reducedMotion',()=>{
 let out=[],stack=[],alpha=1;const ctx=new Proxy({},{
  set(_,k,v){if(k==='globalAlpha')alpha=v;out.push([k,typeof v==='object'?'gradient':v]);return true},
  get(_,k){if(k==='globalAlpha')return alpha;if(k==='createRadialGradient')return (...args)=>{assert(args.every(Number.isFinite));out.push([k,...args]);return {addColorStop:(...a)=>out.push(['stop',...a])}};
   return (...args)=>{assert(args.every(v=>typeof v!=='number'||Number.isFinite(v)));if(k==='save')stack.push(alpha);if(k==='restore'){assert(stack.length);alpha=stack.pop()}out.push([k,...args.map(v=>typeof v==='object'?'image':v)])}}
 });
 const img={naturalWidth:1536,naturalHeight:1024},a={x:400,y:310},initial=JSON.stringify(L.corruptionRoots);
 assert.equal(drawForestCorruption(ctx,a,L.corruptionRoots,null),0);assert.equal(drawForestCorruption(ctx,a,L.corruptionRoots,{width:2,height:2}),0);
 const draw=(time,reducedMotion,globalLight)=>{out=[];assert.equal(drawForestCorruption(ctx,a,L.corruptionRoots,img,{time,reducedMotion,globalLight}),1);assert.equal(stack.length,0);assert.equal(alpha,1);return JSON.stringify(out)};
 assert.notEqual(draw(0,false,.25),draw(1,false,.25));assert.equal(draw(0,true,.25),draw(1,true,.25));assert.notEqual(draw(0,true,.25),draw(0,true,.85));
 assert.equal(drawForestCorruption(ctx,{x:1800,y:0},L.corruptionRoots,img),0);assert.equal(JSON.stringify(L.corruptionRoots),initial);
});
test('zero-energy restriction and level thresholds unchanged; all permanent recovery supports connected',()=>{
 const zero=createEnergyState(0);assert(!zero.attacksEnabled);assert.equal(maxChargeTimeForEnergy(0),0);assert.equal(zero.lightLevel,1);
 const a=createEnergyState(100);assert(applyEnergyDelta(a,-10,'test').emitDowngradeWave);assert.equal(a.lightLevel,1);
 const g=graph(L.routeLinks.filter(x=>x.kind==='recovery')),reached=flood(g,L.spawn.supportId);
 for(const f of [...L.flames,L.exit])assert(reached.has(f.supportId));
});
test('four-flame physical portal 22.1, real entry animation and completion guard independent of crossings',()=>{
 const p=c.portal,s=P.get(L.exit.supportId),g=portalEntryGeometry(p,pm);assert.equal(p.x,L.exit.x);assert.equal(p.y,680);assert(g.trigger.x>s.x+m&&g.trigger.x+g.trigger.w<R(s)-m);
 assert.equal(L.exit.requiredFlameIds.length,4);assert(L.exit.requiredFlameIds.every(id=>L.flames.some(f=>f.id===id)));
 assert(!portalEntryContact(body(p.x-100,p.y),p,pm));assert(!portalEntryContact({...body(p.x,p.y),grounded:false},p,pm));
 for(const dx of [-20,20]){const e=body(p.x+dx,p.y);assert(portalEntryContact(e,p,pm));const motion=createPortalEntryMotion(e,p,pm);let pose;for(let i=0;i<120;i++)pose=advancePortalEntryMotion(motion,dt);assert(pose.arrived&&pose.alpha===0&&near(pose.feetX,p.x))}
 for(let i=0;i<4;i++)assert(!canTriggerSchemeCompletion({portalCrossed:true,litCount:i,requiredCount:4}));
 assert(!canTriggerSchemeCompletion({portalCrossed:false,litCount:4,requiredCount:4}));assert(canTriggerSchemeCompletion({portalCrossed:true,litCount:4,requiredCount:4}));
});
test('unchanged V2 map: 09 unlocks only after 01..08; boss stays planned',()=>{
 const reg=map.nodes.slice(0,9).map(n=>n.id);const before=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,7)});const after=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,8)});const win=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg});
 assert.equal(map.nodes[8].id,L.id);assert.equal(map.nodes[8].flames,4);assert.equal(map.nodes[8].difficulty,4);assert.equal(before.nodes[8].status,'locked');assert.equal(after.nodes[8].status,'available');assert.equal(win.nodes[8].status,'completed');assert.equal(win.nodes[9].status,'planned');assert.equal(win.completedCount,9);assert.equal(win.totalCount,10);assert(map.nodes[9].boss&&!map.nodes[8].boss);
});
test('story 09, 18s two-scene memory, verified original PNGs; no runtime boss',()=>{
 const s=data(pack,'assets/worlds/forest/story/forest-09-story.json');assert.equal(s.levelId,L.id);
 assert.deepEqual(s.events.filter(e=>e.event==='sanctuaryLit').map(e=>e.condition.litCount),[1,2,3,4]);assert(s.events.at(-1).condition.portalCrossed);assert.equal(s.events.at(-1).condition.litCount,4);
 const mi=data(pack,'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json');assert.equal(mi.afterScheme,L.id);assert.equal(mi.plannedNextScheme,'forest-10');assert.equal(mi.scenes.reduce((n,x)=>n+x.duration,0),18);assert.equal(mi.durationSeconds,18);assert.equal(mi.hero.animation,'idle');assert(mi.skippable);
 for(const scene of mi.scenes){const b=readFileSync(resolve(pack,scene.image));assert.equal(b.readUInt32BE(16),1672);assert.equal(b.readUInt32BE(20),941)}
 const mock=readFileSync(resolve(pack,'base/forest-09-mockup.png'));assert.equal(mock.readUInt32BE(16),2172);assert.equal(mock.readUInt32BE(20),724);
});
if(arg<0&&existsSync(resolve(pack,'js/levels/compileForestLevel.js'))){
 const {forest09}=await import(pathToFileURL(resolve(pack,'js/levels/forest09.js')).href);
 test('installed module, synthesis and local decorative metadata',()=>{assert.equal(forest09.schemeId,L.id);assert.equal(forest09.difficulty,4);assert.deepEqual(forest09.synthesis,L.staging);assert.deepEqual(forest09.lightPuzzles,L.puzzles);assert.deepEqual(forest09.corruptionRoots,L.corruptionRoots);assert.equal(forest09.next.schemeId,'forest-10')});
 const {createCatalog}=await load('js/worlds/catalog.js');
 const {REGISTERED_INTERLUDES}=await load('js/systems/InterludeRegistry.js');
 const cat=createCatalog({});
 test('installed chain includes real 10 and epilogue',()=>{assert.deepEqual(cat.levels.registeredIds('forest'),map.nodes.slice(0,10).map(n=>n.id));assert.equal(cat.levels.get('forest','forest-08').next.schemeId,L.id);assert.equal(cat.levels.get('forest','forest-09').next.schemeId,'forest-10');assert(cat.levels.canStart('forest',L.id,{completed:map.nodes.slice(0,8).map(n=>n.id)}));assert(cat.levels.has('forest','forest-10'));assert(forestWorld.schemes.includes(L.id));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-09'&&r.afterScheme===L.id));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-epilogue'&&r.afterScheme==='forest-10'))});
}
console.log('\n'+n+' checks passed; '+simulated+' real 60Hz bidirectional static traversals ('+jumped+' jumps, '+(simulated-jumped)+' step-offs), 2 timed bridge traversals, 2 mover crossings and 1 complete rider cycle. Minimum nominal static horizontal jump margin '+min.toFixed(1)+' px. Actual Ember/dynamic collision order; enemy contact and full browser gameplay still require playtest.');
