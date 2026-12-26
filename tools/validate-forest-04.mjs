/* Offline checks against actual EMBERFALL data and runtime compiler.
 * From installed root: node tools/validate-forest-04.mjs
 * From package staging: node tools/validate-forest-04.mjs --engine-root D:\work\emberfall
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { drawForestPools, poolIsVisible } from '../js/render/ForestPoolRenderer.js';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv.indexOf('--engine-root');
const root=arg<0?pack:resolve(process.argv[arg+1]);
const data=(r,rel)=>JSON.parse(readFileSync(resolve(r,rel),'utf8'));
const load=async rel=>import(pathToFileURL(resolve(root,rel)).href);
const L=data(pack,'assets/worlds/forest/levels/forest-04.json');
const tile=data(root,'assets/worlds/forest/tiles/tileset.json');
const im=data(root,'assets/worlds/forest/interactives/interactives.json');
const pm=data(root,'assets/worlds/forest/portals/portal.json');
const map=data(root,'assets/worlds/forest/map/map-v2.json');
const {CONFIG}=await load('js/config.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {InteractiveSystem}=await load('js/interactives/InteractiveSystem.js');
const {portalEntryGeometry,portalEntryContact,createPortalEntryMotion,advancePortalEntryMotion}=await load('js/portals/PortalEntryMotion.js');
const {forestWorld}=await load('js/worlds/forest/world.js');
const {buildMapProgress}=await load('js/worlds/WorldMapModel.js');
let n=0;function test(label,fn){fn();n++;console.log('OK',label)}
const P=new Map(L.platforms.map(p=>[p.id,p]));const R=p=>p.x+p.width;
const G=L.platforms.filter(p=>p.type==='solid');
const F=L.platforms.filter(p=>p.type==='oneWay');
const near=(a,b)=>Math.abs(a-b)<1e-6;
const safe=(p,x,m=18)=>x>=p.x+m&&x<=R(p)-m;
const c=compileForestLevel(L,{next:null,hints:[]});

test('real level id/world and preserved energy/physics',()=>{
  assert.equal(L.id,'forest-04');assert.equal(L.worldId,'forest');assert.equal(L.startingEnergy,50);assert.equal(c.startingEnergy,CONFIG.energy.start);
  assert.equal(L.referencePhysics.runSpeed,CONFIG.physics.moveSpeed);assert.equal(L.referencePhysics.gravity,CONFIG.physics.gravity);
  assert.equal(L.referencePhysics.jumpImpulse,CONFIG.physics.jumpImpulse);assert.equal(L.referencePhysics.maxFallSpeed,CONFIG.physics.maxFall);
  assert.equal(L.backgroundManifest,forestWorld.backgrounds.manifest);assert.equal(c.next,null);
  assert.equal(L.world.width,5600);assert.equal(L.world.height,800);assert.equal(CONFIG.ember.width,28);assert.equal(CONFIG.ember.height,36);
});
test('unique ids and valid support/render definitions',()=>{
  const all=[...L.platforms,...L.interactives,...L.pickups,...L.enemies,...L.flames,...L.decorations,...L.visualPools,L.exit];
  assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert.equal(G.length,7);assert.equal(F.length,19);
  for(const p of L.platforms){assert(p.x>=0&&R(p)<=L.world.width&&p.y>=0&&p.y+p.height<=L.world.height&&p.width>36);if(p.type==='oneWay')assert(tile.assets[p.render.assetId]);else for(const id of p.render.assetIds)assert(tile.assets[id]);}
  assert.equal(G[0].x,0);assert.equal(R(G.at(-1)),L.world.width);assert(G.slice(1).every((p,i)=>p.x>R(G[i])));
  assert(L.sections.every((s,i)=>s.fromX===(i?L.sections[i-1].toX:0)));assert.equal(L.sections.at(-1).toX,L.world.width);
});

const margin=L.referencePhysics.footMargin;
function reach(a,b){
  const dy=b.y-a.y, v=CONFIG.physics.jumpImpulse, g=CONFIG.physics.gravity;
  const disc=v*v+2*g*dy;assert(disc>=0,`${a.id}->${b.id} above max jump`);
  const t=(-v+Math.sqrt(disc))/g;const range=CONFIG.physics.moveSpeed*t;
  const gap=Math.max(0,(b.x+margin)-(R(a)-margin),(a.x+margin)-(R(b)-margin));
  return range-gap;
}
let min=Infinity;
for(const link of L.routeLinks){
  const a=P.get(link.from),b=P.get(link.to);
  for(const [from,to] of [[a,b],[b,a]])test(`static jump ${from.id} -> ${to.id} (${link.kind})`,()=>{
    assert(from&&to);const m=reach(from,to);assert(m>=30,`insufficient jump margin ${m}`);min=Math.min(min,m);
  });
}
test('connected permanent supports reach four sanctuaries and physical exit even with both bridges gone',()=>{
  const graph=new Map(L.platforms.map(p=>[p.id,new Set()]));
  for(const e of L.routeLinks){graph.get(e.from).add(e.to);graph.get(e.to).add(e.from)}
  const found=new Set([L.spawn.supportId]);let queue=[L.spawn.supportId];
  while(queue.length){const a=queue.pop();for(const b of graph.get(a)){if(!found.has(b)){found.add(b);queue.push(b)}}}
  for(const p of [...L.flames,L.exit])assert(found.has(p.supportId));
  assert(found.has('r01')&&found.has('r02'));assert.equal(found.size,P.size);
});
test('ground spawn, pickups and supports; four safe static checkpoints',()=>{
  assert(safe(P.get(L.spawn.supportId),L.spawn.x));assert.equal(L.spawn.y,P.get(L.spawn.supportId).y);
  assert.equal(L.pickups.length,41);assert.equal(L.pickups.reduce((s,p)=>s+p.value,0),705);
  for(const p of L.pickups){const s=P.get(p.supportId);assert(s&&safe(s,p.x,12),p.id);assert(p.y<s.y&&s.y-p.y<70);assert([10,25,50].includes(p.value));}
  assert.equal(L.flames.length,4);for(const f of L.flames){const s=P.get(f.supportId);assert.equal(s.type,'solid');assert(safe(s,f.x));assert(safe(s,f.checkpoint.x));assert.equal(f.y,s.y);assert.equal(f.checkpoint.y,s.y);const [lo,hi]=f.checkpoint.safeZone;assert(lo>=s.x+margin&&hi<=R(s)-margin);assert(f.x>=lo&&f.x<=hi&&f.checkpoint.x>=lo&&f.checkpoint.x<=hi);}
});
test('patrols contained and away from checkpoint/bridge/exit safety zones',()=>{
  const widths={ombretto:26,guscio:46,pipistrello:32,spettro:30};
  assert.equal(L.enemies.length,10);assert.equal(L.enemies.filter(e=>e.anchor==='center').length,4);
  for(const e of L.enemies){const w=widths[e.type];assert(w);assert(e.patrolMin<=e.x&&e.x<=e.patrolMax);
    if(e.anchor==='feet'){const s=P.get(e.supportId);assert.equal(e.y,s.y);assert(e.patrolMin>=s.x+18&&e.patrolMax+w<=R(s)-18,e.id);}
    for(const f of L.flames){if(e.anchor==='center'&&e.y+(e.verticalAmplitude||0)+30<f.y-110)continue;const [lo,hi]=f.checkpoint.safeZone;assert(e.patrolMax+w<=lo||e.patrolMin>=hi,e.id+' checkpoint '+f.id)}
    for(const b of L.staging.bridges){assert(e.patrolMax+w<=b.gap[0]-60||e.patrolMin>=b.gap[1]+60,e.id+' bridge')}
    assert(e.patrolMax+w<5100);
  }
});
test('real compiler creates intended collision geometry, no bridge duplicate, no pool collision',()=>{
  assert.equal(c.platforms.length,L.platforms.length+2);assert.equal(c.flames.length,4);assert.equal(c.enemies.length,10);assert.equal(c.pickups.length,41);assert.equal(c.movers.length,0);assert.equal(c.interactives.length,6);
  assert.equal(c.pitFills.length,6);assert(c.tiles.length>40);assert(c.tiles.every(t=>tile.assets[t.asset]));
  for(const p of L.platforms){const actual=c.platforms.find(q=>q.id===p.id);assert(actual&&near(actual.x,p.x)&&near(actual.y,p.y)&&near(actual.w,p.width));assert.equal(actual.oneWay,p.type==='oneWay')}
  for(const f of L.flames){const actual=c.flames.find(q=>q.id===f.id);assert(near(actual.checkpoint.x+14,f.checkpoint.x));assert(near(actual.checkpoint.y+36,f.y));}
  for(const b of L.interactives.filter(p=>p.type==='fragile-bridge'))assert(!c.platforms.some(p=>p.id===b.virtualSupport.id||p.id===b.id));
  assert(!c.platforms.some(p=>p.id?.startsWith('pool')));assert.equal(c.plants.length,L.decorations.length+2);
});
const system=InteractiveSystem.fromScheme(c,forestWorld,im);assert(system);
for(const b of L.interactives.filter(p=>p.type==='fragile-bridge'))test(`real bridge ${b.id}: overlap, warning, collapse frame 9, safe recovery, reset`,()=>{
  system.resetAll();const item=system.items.find(i=>i.id===b.id);const r=P.get(b.recoveryPlatformId);const s=item.support;
  assert(s.active&&near(s.x,b.virtualSupport.x)&&near(s.w,b.virtualSupport.width));
  assert(s.x<r.x&&s.x+s.w>R(r));assert.equal(r.y-b.y,65);
  const fake={x:b.x-14,y:b.y-36,w:28,h:36,grounded:true};system.update(1/60,{ember:fake});assert.equal(item.state,'warning');
  for(let i=0;i<180;i++)system.update(1/60,{ember:null});assert.equal(item.state,'broken');assert(!item.support.active);
  assert(!system.colliders().some(p=>p.interactiveId===b.id));assert(c.platforms.some(p=>p.id===r.id&&p.oneWay));
  system.resetTransient();assert.equal(item.state,'intact');assert(item.support.active);
});
for(const sp of L.interactives.filter(p=>p.type==='shadow-spikes'))test(`real spike ${sp.id}: full phase, warning harmless, permanent bypass clear`,()=>{
  system.resetAll();const item=system.items.find(i=>i.id===sp.id),b=P.get(sp.bypassSupportId);
  assert.equal(item.phase,sp.phaseOffsetSeconds);assert.equal(item.scale,.48);let seen=new Set(),top=Infinity,active=0;
  for(let i=0;i<600;i++){system.update(1/60,{ember:null});seen.add(item.state);const hs=item.hazards.filter(h=>h.active);
    if(['warning','retracted'].includes(item.state))assert.equal(hs.length,0);
    for(const h of hs){active++;top=Math.min(top,h.y);assert(h.x>=b.x+margin&&h.x+h.w<=R(b)-margin,`${sp.id} bypass width`);assert(h.y>=b.y+12,`${sp.id} bypass clearance`)}
  }
  assert(seen.has('warning')&&seen.has('extended')&&active>0);assert(top>=b.y+12);
});
test('safe waiting pockets independent from actual spike bases',()=>{
  for(const w of L.staging.safeSpikes){const sp=L.interactives.find(s=>s.id===w.id);const [lo,hi]=w.waiting;assert(hi-lo>=CONFIG.ember.width+8);assert(hi<sp.x-48||lo>sp.x+48);assert(w.bypass.every(id=>P.has(id)));}
});
test('physical portal geometry and 22.1 motion on real final shore',()=>{
  const p=c.portal,s=P.get(L.exit.supportId),geom=portalEntryGeometry(p,pm);assert.equal(p.x,L.exit.x);assert.equal(p.y,600);assert(geom.trigger.x>s.x+margin&&geom.trigger.x+geom.trigger.w<R(s)-margin);
  assert.equal(L.exit.requiredFlameIds.length,4);assert(L.exit.requiredFlameIds.every(id=>L.flames.some(f=>f.id===id)));
  const make=(x,grounded=true)=>({grounded,x:x-14,y:p.y-36,w:28,h:36,facing:1});
  assert(!portalEntryContact(make(p.x-100),p,pm));assert(!portalEntryContact(make(p.x,false),p,pm));
  for(const dx of [-20,20]){const e=make(p.x+dx);assert(portalEntryContact(e,p,pm));const m=createPortalEntryMotion(e,p,pm);let pose;for(let i=0;i<120;i++)pose=advancePortalEntryMotion(m,1/60);assert(pose.arrived&&pose.alpha===0&&near(pose.feetX,p.x));}
});
test('pool rectangles inside only the bridge gaps, safely below recovery',()=>{
  assert.equal(L.visualPools.length,2);
  for(const p of L.visualPools){const a=P.get(p.gapBefore),b=P.get(p.gapAfter),r=P.get(p.recoveryId);assert(p.x>R(a)&&p.x+p.width<b.x);assert(p.y>=r.y+40&&p.y+p.height<=L.world.height);assert(poolIsVisible(p,{x:p.x-100,y:260}));assert(!poolIsVisible(p,{x:0,y:0}));}
});
test('pool renderer balanced, culled, reduced motion static; no mutation',()=>{
  const calls=[];let depth=0;const grad={addColorStop:(...a)=>calls.push(['stop',...a])};
  const ctx=new Proxy({}, {set(_,k,v){calls.push([k,typeof v==='object'?'gradient':v]);return true},get(_,k){if(k==='createLinearGradient'||k==='createRadialGradient')return (...a)=>{calls.push([k,...a]);return grad};return (...a)=>{assert(a.every(v=>typeof v!=='number'||Number.isFinite(v)));if(k==='save')depth++;if(k==='restore')assert(--depth>=0);calls.push([k,...a])}}});
  const initial=JSON.stringify(L.visualPools);const draw=(t,reduced,camera={x:1000,y:260})=>{calls.length=0;const count=drawForestPools(ctx,camera,L.visualPools,{time:t,reducedMotion:reduced});assert.equal(depth,0);return {count,calls:JSON.stringify(calls)}};
  assert.equal(draw(0,false,{x:0,y:0}).count,0);assert.equal(draw(0,false).count,1);assert.equal(draw(0,true).calls,draw(1,true).calls);assert.notEqual(draw(0,false).calls,draw(1,false).calls);assert.equal(JSON.stringify(L.visualPools),initial);
});
test('story events and interlude images valid, only one new real memory',()=>{
  const s=data(pack,'assets/worlds/forest/story/forest-04-story.json');assert.equal(s.levelId,L.id);assert.equal(s.events.filter(e=>e.event==='sanctuaryLit').length,4);
  assert.equal(s.events.at(-1).condition.litCount,4);assert(s.events.at(-1).condition.portalCrossed);
  const m=data(pack,'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json');assert.equal(m.afterScheme,L.id);assert.equal(m.plannedNextScheme,'forest-05');assert.equal(m.scenes.reduce((n,x)=>n+x.duration,0),m.durationSeconds);assert.equal(m.hero.animation,'idle');
  for(const scene of m.scenes){const b=readFileSync(resolve(pack,scene.image));assert.equal(b.readUInt32BE(16),1672);assert.equal(b.readUInt32BE(20),941)}
  const mock=readFileSync(resolve(pack,'base/forest-04-mockup.png'));assert.equal(mock.readUInt32BE(16),2172);assert.equal(mock.readUInt32BE(20),724);
});
test('V2 map unchanged; forest-04 unlocks only after 01..03; forest-05 remains planned',()=>{
  const registered=map.nodes.slice(0,4).map(n=>n.id);const before=buildMapProgress(map,{registeredSchemes:registered,completedSchemeIds:registered.slice(0,2)});
  const after=buildMapProgress(map,{registeredSchemes:registered,completedSchemeIds:registered.slice(0,3)});
  const win=buildMapProgress(map,{registeredSchemes:registered,completedSchemeIds:registered});
  assert.equal(map.nodes[3].id,L.id);assert.equal(map.nodes[3].flames,4);assert.equal(map.nodes[3].difficulty,2);
  assert.equal(before.nodes[3].status,'locked');assert.equal(after.nodes[3].status,'available');assert.equal(win.nodes[3].status,'completed');assert.equal(win.nodes[4].status,'planned');assert.equal(win.completedCount,4);assert.equal(win.totalCount,10);
});
// After extraction, the actual new runtime module is importable as well.
if(arg<0&&existsSync(resolve(pack,'js/levels/compileForestLevel.js'))){
  const {forest04}=await import(pathToFileURL(resolve(pack,'js/levels/forest04.js')).href);
  test('installed module, correct difficulty and visual pools',()=>{assert.equal(forest04.schemeId,L.id);assert.equal(forest04.difficulty,2);assert.deepEqual(forest04.visualPools,L.visualPools);assert.equal(forest04.next?.schemeId,'forest-05')});
}
console.log(`\n${n} checks passed; ${L.routeLinks.length*2} bidirectional jump checks; minimum nominal horizontal jump margin ${min.toFixed(1)} px. Real compiler/interactive/portal model, not an actual browser playthrough.`);
