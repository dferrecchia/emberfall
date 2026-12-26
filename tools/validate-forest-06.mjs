/* Installed: node tools/validate-forest-06.mjs
 * Staging: node tools/validate-forest-06.mjs --engine-root D:\work\emberfall
 * Uses actual engine/registry/combat/camera models; no browser, no save mutation. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv.indexOf('--engine-root');
const root=arg<0?pack:resolve(process.argv[arg+1]);
const data=(r,rel)=>JSON.parse(readFileSync(resolve(r,rel),'utf8'));
const load=async rel=>import(pathToFileURL(resolve(root,rel)).href);
const L=data(pack,'assets/worlds/forest/levels/forest-06.json');
const tile=data(root,'assets/worlds/forest/tiles/tileset.json');
const veg=data(root,'assets/worlds/forest/vegetation/vegetazione.json');
const pm=data(root,'assets/worlds/forest/portals/portal.json');
const map=data(root,'assets/worlds/forest/map/map-v2.json');
const {CONFIG}=await load('js/config.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {beamRect,clipBeamByWalls,enemiesInBeam,enemiesInRadius,enemiesInViewport,emberTouchesEnemy}=await load('js/systems/Combat.js');
const {createEnergyState,interpolateWave,maxChargeTimeForEnergy,applyEnergyDelta}=await load('js/systems/LightEnergy.js');
const {Camera}=await load('js/core/Camera.js');
const {EnemyRegistry}=await load('js/enemies/EnemyRegistry.js');
const {registerForestEnemies}=await load('js/enemies/forestEnemies.js');
const {portalEntryGeometry,portalEntryContact,createPortalEntryMotion,advancePortalEntryMotion}=await load('js/portals/PortalEntryMotion.js');
const {forestWorld}=await load('js/worlds/forest/world.js');
const {buildMapProgress}=await load('js/worlds/WorldMapModel.js');
const {canTriggerSchemeCompletion}=await load('js/systems/InterludeRegistry.js');
let n=0;function test(label,fn){fn();n++;console.log('OK',label)}
const P=new Map(L.platforms.map(p=>[p.id,p])), R=p=>p.x+p.width;
const G=L.platforms.filter(p=>p.type==='solid'), F=L.platforms.filter(p=>p.type==='oneWay');
const m=L.referencePhysics.footMargin;
const near=(a,b)=>Math.abs(a-b)<1e-6;
const safe=(p,x,pad=m)=>p&&x>=p.x+pad&&x<=R(p)-pad;
const c=compileForestLevel(L,{next:null,hints:[]});
const registry=registerForestEnemies(new EnemyRegistry());
const fresh=()=>c.enemies.map(d=>registry.create({...d,phase:0},forestWorld));
const body=(x,y)=>({x:x-CONFIG.ember.width/2,y:y-CONFIG.ember.height,w:CONFIG.ember.width,h:CONFIG.ember.height,grounded:true});
const ids=es=>es.map(e=>e.id);
const sorted=es=>[...es].sort();
const eqIds=(hit,expected)=>assert.deepEqual(sorted(ids(hit)),sorted(expected));
const center=(a)=>({x:a.x,y:a.y-CONFIG.ember.height/2});
const radius=(es,s)=>{const a=center(s.stand);return enemiesInRadius(es,a.x,a.y,s.radius,new Set())};
const beam=(es,s)=>enemiesInBeam(es,clipBeamByWalls(beamRect(body(s.stand.x,s.stand.y),s.stand.facing),c.platforms,s.stand.facing),new Set());
const camera=new Camera();
camera.reset(L.staging.mega.stand.x,L.staging.mega.stand.y-CONFIG.ember.height/2,c.world);
camera.follow(L.staging.mega.stand.x,L.staging.mega.stand.y-CONFIG.ember.height/2,1,c.world,2);
const view=camera.worldRect();
test('real level id/world and unchanged physics',()=>{
 assert.equal(L.id,'forest-06');assert.equal(L.worldId,'forest');assert.equal(L.name,'Il Sentiero delle Ombre');
 assert.equal(L.startingEnergy,CONFIG.energy.start);assert.equal(c.startingEnergy,50);assert.equal(c.next,null);
 assert.equal(L.referencePhysics.runSpeed,CONFIG.physics.moveSpeed);assert.equal(L.referencePhysics.gravity,CONFIG.physics.gravity);
 assert.equal(L.referencePhysics.jumpImpulse,CONFIG.physics.jumpImpulse);assert.equal(L.referencePhysics.maxFallSpeed,CONFIG.physics.maxFall);
 assert.equal(L.backgroundManifest,forestWorld.backgrounds.manifest);assert.deepEqual(c.world,{width:6000,height:900});
 assert.equal(view.w,960);assert.equal(view.h,540);
});
test('unique ids, valid terrain sprites, contiguous six sections',()=>{
 const all=[...L.platforms,...L.pickups,...L.enemies,...L.flames,...L.decorations,L.exit];
 assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert.equal(G.length,6);assert.equal(F.length,20);
 for(const p of L.platforms){assert(p.x>=0&&R(p)<=L.world.width&&p.y>=0&&p.y+p.height<=L.world.height&&p.width>36);
  if(p.type==='oneWay'){assert(tile.assets[p.render.assetId]);assert(p.optional)}else{for(const id of p.render.assetIds)assert(tile.assets[id]);assert(!p.optional)}}
 assert.equal(G[0].x,0);assert.equal(R(G.at(-1)),L.world.width);assert(G.slice(1).every((p,i)=>p.x>R(G[i])));
 assert.equal(L.sections.length,6);assert(L.sections.every((s,i)=>s.fromX===(i?L.sections[i-1].toX:0)));assert.equal(L.sections.at(-1).toX,L.world.width);
});
function reach(a,b){const dy=b.y-a.y,v=CONFIG.physics.jumpImpulse,g=CONFIG.physics.gravity,disc=v*v+2*g*dy;assert(disc>=0,a.id+'->'+b.id+' above max jump');const t=(-v+Math.sqrt(disc))/g;const range=CONFIG.physics.moveSpeed*t;const gap=Math.max(0,(b.x+m)-(R(a)-m),(a.x+m)-(R(b)-m));return range-gap;}
let min=Infinity;
for(const link of L.routeLinks){const a=P.get(link.from),b=P.get(link.to);for(const [from,to] of [[a,b],[b,a]])test('jump '+from.id+' -> '+to.id+' ('+link.kind+')',()=>{const margin=reach(from,to);assert(margin>=30,from.id+'->'+to.id+' margin '+margin);min=Math.min(min,margin)})}
test('all sanctuaries and physical exit reachable on main graph with no attacks; bypass links all static',()=>{
 const graph=new Map(L.platforms.map(p=>[p.id,new Set()]));for(const e of L.routeLinks.filter(e=>e.kind==='main')){graph.get(e.from).add(e.to);graph.get(e.to).add(e.from)}
 const found=new Set([L.spawn.supportId]);let queue=[L.spawn.supportId];while(queue.length){const a=queue.pop();for(const b of graph.get(a)){if(!found.has(b)){found.add(b);queue.push(b)}}}
 assert.equal(found.size,6);for(const f of [...L.flames,L.exit])assert(found.has(f.supportId),f.id);
 assert.equal(L.interactives.length,0);assert.equal(L.routeLinks.filter(e=>e.kind==='optional-bypass').length,25);
 for(const p of F)assert(L.routeLinks.filter(l=>l.kind==='optional-bypass'&&(l.from===p.id||l.to===p.id)).length>=2);
});
test('spawn, 48 pickups, 850 light, four safe static checkpoints',()=>{
 assert(safe(P.get(L.spawn.supportId),L.spawn.x));assert.equal(L.spawn.y,P.get(L.spawn.supportId).y);
 assert.equal(L.pickups.length,48);assert.equal(L.pickups.reduce((s,p)=>s+p.value,0),850);
 assert(L.pickups.every(p=>Math.hypot(p.x-L.spawn.x,p.y-(L.spawn.y-CONFIG.ember.height/2))>CONFIG.energy.magnetRadius));
 for(const p of L.pickups){const s=P.get(p.supportId);assert(s&&safe(s,p.x,12),p.id);assert.equal(s.y-p.y,34);assert.equal(p.type,{10:'scintilla',25:'nucleo',50:'cristallo'}[p.value]);assert.equal(p.optional,s.optional)}
 assert.equal(L.flames.length,4);for(const f of L.flames){const s=P.get(f.supportId);assert(f.required&&s.type==='solid');assert(safe(s,f.x));assert(safe(s,f.checkpoint.x));assert.equal(f.y,s.y);assert.equal(f.checkpoint.y,s.y);
  const [lo,hi]=f.checkpoint.safeZone;assert(lo>=s.x+m&&hi<=R(s)-m);assert(f.x>=lo&&f.x<=hi&&f.checkpoint.x>=lo&&f.checkpoint.x<=hi)}
});
test('actual enemy registry: all 17 correct types; patrols on supports and separated from checkpoint safe zones',()=>{
 const es=fresh();assert.equal(es.length,17);assert.equal(L.enemies.filter(e=>e.anchor==='center').length,6);
 assert(es.every(e=>forestWorld.enemies.includes(e.type)));
 for(const l of L.enemies){const e=es.find(x=>x.id===l.id);assert(e&&e.alive);assert(e.x>=l.patrolMin&&e.x+e.w<=l.patrolMax+2,l.id+' spawn outside patrol');
  if(l.anchor==='feet'){const s=P.get(l.supportId);assert.equal(l.y,s.y);assert(l.patrolMin>=s.x+m&&l.patrolMax<=R(s)-m,l.id)}
  const top=l.anchor==='feet'?l.y-e.h:l.y-e.h/2-l.verticalAmplitude,bottom=l.anchor==='feet'?l.y:l.y+e.h/2+l.verticalAmplitude;
  for(const f of L.flames){const [lo,hi]=f.checkpoint.safeZone;assert(bottom<=f.y-CONFIG.ember.height-14||top>=f.y+14||l.patrolMax+2<=lo||l.patrolMin-2>=hi,l.id+' checkpoint '+f.id)}
  assert(l.patrolMin>260&&l.patrolMax<5090);
 }
});
test('real compiler: no new colliders or movers, correct geometry, existing animated vegetation',()=>{
 assert.equal(c.platforms.length,L.platforms.length+2);assert.equal(c.flames.length,4);assert.equal(c.enemies.length,17);assert.equal(c.pickups.length,48);assert.equal(c.movers.length,0);assert.equal(c.interactives.length,0);
 assert.equal(c.pitFills.length,5);assert(c.tiles.length>40);assert(c.tiles.every(t=>tile.assets[t.asset]));
 for(const p of L.platforms){const a=c.platforms.find(q=>q.id===p.id);assert(a&&near(a.x,p.x)&&near(a.y,p.y)&&near(a.w,p.width));assert.equal(a.oneWay,p.type==='oneWay')}
 for(const f of L.flames){const a=c.flames.find(q=>q.id===f.id);assert(near(a.checkpoint.x+CONFIG.ember.width/2,f.checkpoint.x));assert(near(a.checkpoint.y+CONFIG.ember.height,f.y))}
 assert.equal(c.plants.length,33);for(const d of L.decorations){assert(safe(P.get(d.supportId),d.x,0));assert.equal(d.y,P.get(d.supportId).y);assert(d.decorative);assert(JSON.stringify(veg).includes('"'+d.type+'"'))}
 assert.equal(c.plants.filter(p=>p.type==='lightvine'&&p.light?.sanctuaryOnly).length,4);
});
const S=L.staging;
for(const k of ['tap','charged','beam','mega'])test(k+' reference stand grounded, nominal target groups, exact existing cost',()=>{
 const s=S[k];assert(safe(P.get(s.stand.supportId),s.stand.x));assert.equal(s.stand.y,P.get(s.stand.supportId).y);
 const es=fresh();assert(es.every(e=>!emberTouchesEnemy(body(s.stand.x,s.stand.y),e)));
 if(k==='beam'){assert.equal(s.cost,CONFIG.beam.cost);assert.equal(s.length,CONFIG.beam.length);assert.equal(s.width,CONFIG.beam.width);eqIds(beam(es,s),s.targetIds)}
 else{const wave=interpolateWave(s.chargeSeconds);assert.equal(wave.cost,s.cost);assert.equal(wave.radius,s.radius);assert.equal(wave.mega,k==='mega');eqIds(k==='mega'?enemiesInViewport(es,view,new Set()):radius(es,s),s.targetIds)}
 if(s.reserveXs){const reserve=L.pickups.filter(p=>s.reserveXs.includes(p.x)&&!p.optional);assert.equal(reserve.length,s.reserveXs.length);assert(reserve.every(p=>p.x<s.stand.x));assert(reserve.reduce((a,p)=>a+p.value,0)>=s.cost)}
});
test('mega only viewport, NOT normal radius; external sentinel unaffected',()=>{
 const es=fresh();eqIds(enemiesInViewport(es,view,new Set()),S.mega.targetIds);assert(radius(es,S.mega).length<S.mega.targetIds.length);
 assert(!ids(enemiesInViewport(es,view,new Set())).includes('e15'));assert(!ids(radius(es,S.mega)).includes('e15'));
 const dead=es.find(e=>e.id==='e10');dead.kill();assert(!ids(enemiesInViewport(es,view,new Set())).includes(dead.id));
 const already=new Set(['e11']);assert(!ids(enemiesInViewport(es,view,already)).includes('e11'));
});
test('real enemy motion sampled every 1/10s for 12s: groups remain valid, no checkpoint incursions',()=>{
 const es=fresh();for(const e of es)e.anim=0;
 for(let frame=0;frame<=720;frame++){
  if(frame%6===0){
   eqIds(radius(es,S.tap),S.tap.targetIds);eqIds(radius(es,S.charged),S.charged.targetIds);eqIds(beam(es,S.beam),S.beam.targetIds);eqIds(enemiesInViewport(es,view,new Set()),S.mega.targetIds);
   for(const e of es){const b=e.hitbox();assert(b.x>=e.patrolMin-2&&b.x+b.w<=e.patrolMax+2,e.id+' patrol escaped');for(const f of L.flames){const [lo,hi]=f.checkpoint.safeZone;assert(b.x+b.w<=lo||b.x>=hi||b.y+b.h<=f.y-CONFIG.ember.height-14,e.id+' checkpoint')}}
  }
  for(const e of es)e.update(1/60,c.platforms);
 }
});
test('energy limits, threshold downgrade and no attacks at zero; no free mega',()=>{
 const zero=createEnergyState(0);assert(!zero.attacksEnabled);assert.equal(maxChargeTimeForEnergy(0),0);assert.equal(zero.lightLevel,1);
 assert(maxChargeTimeForEnergy(79)<2);assert.equal(maxChargeTimeForEnergy(80),2);
 const e=createEnergyState(100);const d=applyEnergyDelta(e,-S.mega.cost,'wave');assert.equal(e.energy,20);assert(d.emitDowngradeWave&&d.downgraded);assert.equal(e.lightLevel,1);
 const d2=applyEnergyDelta(e,-20,'test');assert(!d2.emitDowngradeWave&&!e.attacksEnabled);
 assert.equal(CONFIG.energy.downgradeWaveRadius,110);
});
test('four-flame physical portal 22.1, actual entry animation and completion guard',()=>{
 const p=c.portal,s=P.get(L.exit.supportId),g=portalEntryGeometry(p,pm);assert.equal(p.x,L.exit.x);assert.equal(p.y,680);assert(g.trigger.x>s.x+m&&g.trigger.x+g.trigger.w<R(s)-m);
 assert.equal(L.exit.requiredFlameIds.length,4);assert(L.exit.requiredFlameIds.every(id=>L.flames.some(f=>f.id===id)));
 assert(!portalEntryContact(body(p.x-100,p.y),p,pm));assert(!portalEntryContact({...body(p.x,p.y),grounded:false},p,pm));
 for(const dx of [-20,20]){const e=body(p.x+dx,p.y);assert(portalEntryContact(e,p,pm));const motion=createPortalEntryMotion(e,p,pm);let pose;for(let i=0;i<120;i++)pose=advancePortalEntryMotion(motion,1/60);assert(pose.arrived&&pose.alpha===0&&near(pose.feetX,p.x))}
 for(let i=0;i<4;i++)assert(!canTriggerSchemeCompletion({portalCrossed:true,litCount:i,requiredCount:4}));
 assert(!canTriggerSchemeCompletion({portalCrossed:false,litCount:4,requiredCount:4}));assert(canTriggerSchemeCompletion({portalCrossed:true,litCount:4,requiredCount:4}));
});
test('story 06 and two-scene 16s memory, actual original PNG dimensions',()=>{
 const s=data(pack,'assets/worlds/forest/story/forest-06-story.json');assert.equal(s.levelId,L.id);
 assert.deepEqual(s.events.filter(e=>e.event==='sanctuaryLit').map(e=>e.condition.litCount),[1,2,3,4]);assert(s.events.at(-1).condition.portalCrossed);assert.equal(s.events.at(-1).condition.litCount,4);
 const m=data(pack,'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json');assert.equal(m.afterScheme,L.id);assert.equal(m.plannedNextScheme,'forest-07');assert.equal(m.scenes.reduce((n,x)=>n+x.duration,0),16);assert.equal(m.durationSeconds,16);assert.equal(m.hero.animation,'idle');assert(m.skippable);
 for(const scene of m.scenes){const b=readFileSync(resolve(pack,scene.image));assert.equal(b.readUInt32BE(16),1672);assert.equal(b.readUInt32BE(20),941)}
 const mock=readFileSync(resolve(pack,'base/forest-06-mockup.png'));assert.equal(mock.readUInt32BE(16),2172);assert.equal(mock.readUInt32BE(20),724);
});
test('unchanged V2 map: 06 unlocks only after 01..05; 07 and boss stay planned',()=>{
 const reg=map.nodes.slice(0,6).map(n=>n.id);const before=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,4)});const after=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,5)});const win=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg});
 assert.equal(map.nodes[5].id,L.id);assert.equal(map.nodes[5].flames,4);assert.equal(map.nodes[5].difficulty,3);assert.equal(before.nodes[5].status,'locked');assert.equal(after.nodes[5].status,'available');assert.equal(win.nodes[5].status,'completed');assert.equal(win.nodes[6].status,'planned');assert.equal(win.nodes[9].status,'planned');assert.equal(win.completedCount,6);assert.equal(win.totalCount,10);
});
if(arg<0&&existsSync(resolve(pack,'js/levels/compileForestLevel.js'))){
 const {forest06}=await import(pathToFileURL(resolve(pack,'js/levels/forest06.js')).href);
 test('installed module and combat metadata',()=>{assert.equal(forest06.schemeId,L.id);assert.equal(forest06.difficulty,3);assert.deepEqual(forest06.combatStaging,L.staging);assert.equal(forest06.next?.schemeId,'forest-07')});
 const {createCatalog}=await load('js/worlds/catalog.js');
 const {REGISTERED_INTERLUDES}=await load('js/systems/InterludeRegistry.js');
 const cat=createCatalog({});
 test('installed chain and no fake 10',()=>{assert.deepEqual(cat.levels.registeredIds('forest'),map.nodes.slice(0,10).map(n=>n.id));assert.equal(cat.levels.get('forest','forest-05').next.schemeId,L.id);assert.equal(cat.levels.get('forest','forest-06').next.schemeId,'forest-07');assert(cat.levels.canStart('forest',L.id,{completed:map.nodes.slice(0,5).map(n=>n.id)}));assert(cat.levels.has('forest','forest-08'));assert(cat.levels.has('forest','forest-09'));assert(cat.levels.has('forest','forest-10'));assert(forestWorld.schemes.includes(L.id));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-06'&&r.afterScheme===L.id));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-07'&&r.afterScheme==='forest-07'));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-08'&&r.afterScheme==='forest-08'));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-09'&&r.afterScheme==='forest-09'));assert(!REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-10'))});
}
console.log('\n'+n+' checks passed; '+L.routeLinks.length*2+' bidirectional jump checks; minimum nominal horizontal jump margin '+min.toFixed(1)+' px. Real compiler/registry/combat/camera/portal models; NOT an actual browser playthrough.');
