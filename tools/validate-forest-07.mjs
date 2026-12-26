/* Installed: node tools/validate-forest-07.mjs
 * Staging: node tools/validate-forest-07.mjs --engine-root D:\work\emberfall
 * Actual compiler, Ember.update, physics, enemy registry, portal, map. No save mutation. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv.indexOf('--engine-root');
const root=arg<0?pack:resolve(process.argv[arg+1]);
const data=(r,rel)=>JSON.parse(readFileSync(resolve(r,rel),'utf8'));
const load=async rel=>import(pathToFileURL(resolve(root,rel)).href);
const L=data(pack,'assets/worlds/forest/levels/forest-07.json');
const tile=data(root,'assets/worlds/forest/tiles/tileset.json');
const veg=data(root,'assets/worlds/forest/vegetation/vegetazione.json');
const pm=data(root,'assets/worlds/forest/portals/portal.json');
const map=data(root,'assets/worlds/forest/map/map-v2.json');
const {CONFIG}=await load('js/config.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {Ember}=await load('js/entities/Ember.js');
const {isSafeStand}=await load('js/core/Physics.js');
const {EnemyRegistry}=await load('js/enemies/EnemyRegistry.js');
const {registerForestEnemies}=await load('js/enemies/forestEnemies.js');
const {portalEntryGeometry,portalEntryContact,createPortalEntryMotion,advancePortalEntryMotion}=await load('js/portals/PortalEntryMotion.js');
const {forestWorld}=await load('js/worlds/forest/world.js');
const {buildMapProgress}=await load('js/worlds/WorldMapModel.js');
const {canTriggerSchemeCompletion}=await load('js/systems/InterludeRegistry.js');
const {createEnergyState,applyEnergyDelta,maxChargeTimeForEnergy}=await load('js/systems/LightEnergy.js');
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
const graph=links=>{const out=new Map(L.platforms.map(p=>[p.id,new Set()]));for(const e of links){assert(out.has(e.from)&&out.has(e.to));out.get(e.from).add(e.to);out.get(e.to).add(e.from)}return out};
const flood=(g,from)=>{const seen=new Set([from]),q=[from];while(q.length){for(const b of g.get(q.pop()))if(!seen.has(b)){seen.add(b);q.push(b)}}return seen};
const hasPath=(g,route)=>route.slice(1).every((p,i)=>g.get(route[i]).has(p));
test('real level id/world and original physics',()=>{
 assert.equal(L.id,'forest-07');assert.equal(L.worldId,'forest');assert.equal(L.name,'La Radura Perduta');assert.equal(c.next,null);
 assert.equal(L.startingEnergy,CONFIG.energy.start);assert.equal(c.startingEnergy,50);
 assert.equal(L.referencePhysics.runSpeed,CONFIG.physics.moveSpeed);assert.equal(L.referencePhysics.gravity,CONFIG.physics.gravity);
 assert.equal(L.referencePhysics.jumpImpulse,CONFIG.physics.jumpImpulse);assert.equal(L.referencePhysics.maxFallSpeed,CONFIG.physics.maxFall);
 assert.equal(L.backgroundManifest,forestWorld.backgrounds.manifest);assert.deepEqual(c.world,{width:6300,height:960});
});
test('unique ids, terrain assets, five continuous sections',()=>{
 const all=[...L.platforms,...L.pickups,...L.enemies,...L.flames,...L.decorations,L.exit,...L.exploration.caches];
 assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert.equal(G.length,5);assert.equal(F.length,25);
 for(const p of L.platforms){assert(p.x>=0&&R(p)<=L.world.width&&p.y>=0&&p.y+p.height<=L.world.height&&p.width>36);
  if(p.type==='oneWay')assert(tile.assets[p.render.assetId]);else{for(const id of p.render.assetIds)assert(tile.assets[id]);assert(!p.optional)}}
 assert.equal(G[0].x,0);assert.equal(R(G.at(-1)),L.world.width);assert(G.slice(1).every((p,i)=>p.x>R(G[i])));
 assert.equal(L.sections.length,5);assert(L.sections.every((s,i)=>s.fromX===(i?L.sections[i-1].toX:0)));assert.equal(L.sections.at(-1).toX,L.world.width);
});
function reach(a,b){const dy=b.y-a.y,v=CONFIG.physics.jumpImpulse,g=CONFIG.physics.gravity,disc=v*v+2*g*dy;assert(disc>=0,a.id+'->'+b.id+' above max jump');const t=(-v+Math.sqrt(disc))/g;const range=CONFIG.physics.moveSpeed*t;const gap=Math.max(0,(b.x+m)-(R(a)-m),(a.x+m)-(R(b)-m));return range-gap;}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function samples(a,b){return [...new Set([a.x+m,R(a)-m,a.x+a.width/2,a.x+m+20,R(a)-m-20,b.x-45,b.x+18,R(b)+45,R(b)-18,b.x+b.width/2].map(x=>clamp(x,a.x+m,R(a)-m)))]}
// Search legitimate 60Hz input-only jumps or step-offs between real compiled colliders.
// Enemy contact is not simulated here. No physics overrides or teleport within a move.
function tryJump(a,b){
 for(const jump of [true,false])for(const start of samples(a,b))for(const target of samples(b,a)){
  if(Math.abs(target-start)>265)continue;
  if(!jump&&b.y<a.y)continue;
  const e=new Ember(start-CONFIG.ember.width/2,a.y-CONFIG.ember.height);e.grounded=true;
  for(let f=0;f<120;f++){
   const dx=target-e.center().x,axis=Math.abs(dx)<CONFIG.physics.moveSpeed/60?0:Math.sign(dx);
   e.update(1/60,{axisX:()=>axis,jumpPressed:()=>jump&&f===0,jumpHeld:()=>jump&&f<6},c.platforms,c.world);
   if(f>2&&e.grounded){
    if(near(e.y+e.h,b.y)&&safe(b,e.center().x))return {start,target,frames:f+1,jump};
    if(jump||!near(e.y+e.h,a.y)||e.center().x<a.x-e.w/2||e.center().x>R(a)+e.w/2)break;
   }
   if(e.y>L.world.height)break;
  }
 }
 return null;
}
let min=Infinity,simulated=0,jumped=0;
for(const link of L.routeLinks){const a=P.get(link.from),b=P.get(link.to);for(const [from,to] of [[a,b],[b,a]])test('jump '+from.id+' -> '+to.id+' ('+link.kind+')',()=>{
 const margin=reach(from,to);assert(margin>=30,from.id+'->'+to.id+' nominal margin '+margin);min=Math.min(min,margin);
 const observed=tryJump(from,to);assert(observed,from.id+'->'+to.id+' no real 60Hz input traversal found');simulated++;if(observed.jump)jumped++;
})}
test('entire path reversible; two independent approaches per elevated sanctuary',()=>{
 const g=graph(L.routeLinks),all=flood(g,L.spawn.supportId);assert.equal(all.size,L.platforms.length);
 const needed=L.routeLinks.filter(l=>l.kind!=='optional-cache');const mandatory=flood(graph(needed),L.spawn.supportId);
 for(const f of [...L.flames,L.exit])assert(mandatory.has(f.supportId),f.id+' depends on optional cache');
 for(const a of L.exploration.alternateApproaches){
  const f=L.flames.find(f=>f.id===a.sanctuaryId);assert(f&&P.get(f.supportId).type==='oneWay');
  for(const path of [a.left,a.right]){assert.equal(path.at(-1),f.supportId);assert.equal(P.get(path[0]).type,'solid');assert(hasPath(g,path))}
  assert.equal(a.left[0],a.right[0]);assert(a.left.slice(1,-1).every(id=>!a.right.includes(id)));
 }
 assert.equal(L.exploration.alternateApproaches.length,2);
});
test('four optional light caches, 75 each, standard pickups only and no completion requirements',()=>{
 const g=graph(L.routeLinks),temp=new Set();
 for(const cache of L.exploration.caches){assert(cache.optional&&!cache.requiresAttack&&!cache.affectsCompletion);assert(hasPath(g,cache.route));
  assert(cache.route.includes(cache.entry)&&cache.route.includes(cache.goal));assert.equal(cache.supportId,cache.goal);
  const rewards=L.pickups.filter(p=>cache.pickupIds.includes(p.id));assert.equal(rewards.length,2);assert.deepEqual(rewards.map(p=>p.value).sort((a,b)=>a-b),[25,50]);
  assert(rewards.every(p=>p.optional&&p.collectOnce&&p.cacheId===cache.id&&p.supportId===cache.supportId));
  for(const p of rewards){assert(!temp.has(p.id));temp.add(p.id)}
  assert(!L.flames.some(f=>f.supportId===cache.supportId));assert.equal(cache.nominalLight,75);
 }
 assert.equal(temp.size,8);assert.equal(L.exploration.caches.length,4);assert.equal(L.pickups.filter(p=>p.cacheId).length,8);
 assert.equal(L.interactives.length,0);assert.equal(c.interactives.length,0);assert.equal(c.movers.length,0);
});
test('54 standard pickups; spawn outside magnet; exact collectible anchors',()=>{
 assert.equal(L.pickups.length,54);assert.equal(L.pickups.reduce((s,p)=>s+p.value,0),1060);
 assert(safe(P.get(L.spawn.supportId),L.spawn.x));assert.equal(L.spawn.y,P.get(L.spawn.supportId).y);
 assert(L.pickups.every(p=>Math.hypot(p.x-L.spawn.x,p.y-(L.spawn.y-CONFIG.ember.height/2))>CONFIG.energy.magnetRadius));
 for(const p of L.pickups){const s=P.get(p.supportId);assert(s&&safe(s,p.x,12),p.id);assert.equal(s.y-p.y,34);assert.equal(p.type,{10:'scintilla',25:'nucleo',50:'cristallo'}[p.value]);assert.equal(p.optional,s.optional)}
});
test('four mandatory safe checkpoints, two suspended; actual support and respawn collision',()=>{
 assert.equal(L.flames.length,4);assert.equal(L.flames.filter(f=>P.get(f.supportId).type==='oneWay').length,2);
 for(const f of L.flames){const s=P.get(f.supportId);assert(f.required);assert(safe(s,f.x));assert(safe(s,f.checkpoint.x));assert.equal(f.y,s.y);assert.equal(f.checkpoint.y,s.y);
  const [lo,hi]=f.checkpoint.safeZone;assert(lo>=s.x+m&&hi<=R(s)-m);assert(f.x>=lo&&f.x<=hi&&f.checkpoint.x>=lo&&f.checkpoint.x<=hi);
  const a=c.flames.find(q=>q.id===f.id);assert(near(a.checkpoint.x+CONFIG.ember.width/2,f.checkpoint.x));assert(near(a.checkpoint.y+CONFIG.ember.height,f.y));
  assert(isSafeStand(a.checkpoint.x,a.checkpoint.y,CONFIG.ember.width,CONFIG.ember.height,c.platforms,c.world));
  const e=new Ember(a.checkpoint.x,a.checkpoint.y);for(let i=0;i<60;i++)e.update(1/60,{axisX:()=>0,jumpPressed:()=>false,jumpHeld:()=>false},c.platforms,c.world);
  assert(e.grounded&&near(e.center().x,f.checkpoint.x)&&near(e.y+e.h,f.y),f.id+' respawn fell through');
 }
});
test('actual enemy registry: 11 (7 ground, 4 flying), valid patrol envelopes clear of checkpoints',()=>{
 const es=fresh();assert.equal(es.length,11);assert.equal(L.enemies.filter(e=>e.anchor==='center').length,4);
 for(const l of L.enemies){const e=es.find(x=>x.id===l.id);assert(e&&forestWorld.enemies.includes(e.type));assert(e.x>=l.patrolMin&&e.x+e.w<=l.patrolMax+2,l.id+' spawn outside patrol');
  if(l.anchor==='feet'){const s=P.get(l.supportId);assert.equal(l.y,s.y);assert(l.patrolMin>=s.x+m&&l.patrolMax<=R(s)-m,l.id)}
  const top=l.anchor==='feet'?l.y-e.h:l.y-e.h/2-l.verticalAmplitude,bottom=l.anchor==='feet'?l.y:l.y+e.h/2+l.verticalAmplitude;
  for(const f of L.flames){const [lo,hi]=f.checkpoint.safeZone;assert(bottom<=f.y-CONFIG.ember.height-14||top>=f.y+14||l.patrolMax+2<=lo||l.patrolMin-2>=hi,l.id+' checkpoint '+f.id)}
  assert(l.patrolMin>260&&l.patrolMax<4920);
 }
 for(const e of es)e.anim=0;
 for(let frame=0;frame<=720;frame++){if(frame%6===0){for(const e of es){const b=e.hitbox();assert(b.x>=e.patrolMin-2&&b.x+b.w<=e.patrolMax+2,e.id+' patrol escaped');
   for(const f of L.flames){const [lo,hi]=f.checkpoint.safeZone;assert(b.x+b.w<=lo||b.x>=hi||b.y+b.h<=f.y-CONFIG.ember.height-14||b.y>=f.y+14,e.id+' checkpoint')}}
  }for(const e of es)e.update(1/60,c.platforms)}
});
test('real compiler: no new colliders or movers, original forest sprite assets and 44 animated plant placements',()=>{
 assert.equal(c.platforms.length,L.platforms.length+2);assert.equal(c.flames.length,4);assert.equal(c.enemies.length,11);assert.equal(c.pickups.length,54);
 assert.equal(c.pitFills.length,4);assert(c.tiles.length>40);assert(c.tiles.every(t=>tile.assets[t.asset]));
 for(const p of L.platforms){const a=c.platforms.find(q=>q.id===p.id);assert(a&&near(a.x,p.x)&&near(a.y,p.y)&&near(a.w,p.width));assert.equal(a.oneWay,p.type==='oneWay')}
 assert.equal(c.plants.length,44);for(const d of L.decorations){assert(safe(P.get(d.supportId),d.x,0));assert.equal(d.y,P.get(d.supportId).y);assert(d.decorative);assert(JSON.stringify(veg).includes('"'+d.type+'"'))}
 assert.equal(c.plants.filter(p=>p.type==='lightvine'&&p.light?.sanctuaryOnly).length,4);
});
test('no change in zero-energy restriction or level thresholds; no forced attacks',()=>{
 const zero=createEnergyState(0);assert(!zero.attacksEnabled);assert.equal(maxChargeTimeForEnergy(0),0);assert.equal(zero.lightLevel,1);
 const a=createEnergyState(100);assert(applyEnergyDelta(a,-10,'test').emitDowngradeWave);assert.equal(a.lightLevel,1);
 const graphWithoutCaches=graph(L.routeLinks.filter(x=>x.kind!=='optional-cache'));const reached=flood(graphWithoutCaches,L.spawn.supportId);
 for(const f of [...L.flames,L.exit])assert(reached.has(f.supportId));
});
test('four-flame physical portal 22.1, real entry animation and completion guard independent of caches',()=>{
 const p=c.portal,s=P.get(L.exit.supportId),g=portalEntryGeometry(p,pm);assert.equal(p.x,L.exit.x);assert.equal(p.y,700);assert(g.trigger.x>s.x+m&&g.trigger.x+g.trigger.w<R(s)-m);
 assert.equal(L.exit.requiredFlameIds.length,4);assert(L.exit.requiredFlameIds.every(id=>L.flames.some(f=>f.id===id)));
 assert(!portalEntryContact(body(p.x-100,p.y),p,pm));assert(!portalEntryContact({...body(p.x,p.y),grounded:false},p,pm));
 for(const dx of [-20,20]){const e=body(p.x+dx,p.y);assert(portalEntryContact(e,p,pm));const motion=createPortalEntryMotion(e,p,pm);let pose;for(let i=0;i<120;i++)pose=advancePortalEntryMotion(motion,1/60);assert(pose.arrived&&pose.alpha===0&&near(pose.feetX,p.x))}
 for(let i=0;i<4;i++)assert(!canTriggerSchemeCompletion({portalCrossed:true,litCount:i,requiredCount:4}));
 assert(!canTriggerSchemeCompletion({portalCrossed:false,litCount:4,requiredCount:4}));assert(canTriggerSchemeCompletion({portalCrossed:true,litCount:4,requiredCount:4}));
});
test('unchanged V2 map: 07 unlocks only after 01..06; 08, 09, boss stay planned',()=>{
 const reg=map.nodes.slice(0,7).map(n=>n.id);const before=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,5)});const after=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,6)});const win=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg});
 assert.equal(map.nodes[6].id,L.id);assert.equal(map.nodes[6].flames,4);assert.equal(map.nodes[6].difficulty,3);assert.equal(before.nodes[6].status,'locked');assert.equal(after.nodes[6].status,'available');assert.equal(win.nodes[6].status,'completed');assert.equal(win.nodes[7].status,'planned');assert.equal(win.nodes[9].status,'planned');assert.equal(win.completedCount,7);assert.equal(win.totalCount,10);
});
test('story 07, 17s two-scene memory, verified original PNGs',()=>{
 const s=data(pack,'assets/worlds/forest/story/forest-07-story.json');assert.equal(s.levelId,L.id);
 assert.deepEqual(s.events.filter(e=>e.event==='sanctuaryLit').map(e=>e.condition.litCount),[1,2,3,4]);assert(s.events.at(-1).condition.portalCrossed);assert.equal(s.events.at(-1).condition.litCount,4);
 const mi=data(pack,'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json');assert.equal(mi.afterScheme,L.id);assert.equal(mi.plannedNextScheme,'forest-08');assert.equal(mi.scenes.reduce((n,x)=>n+x.duration,0),17);assert.equal(mi.durationSeconds,17);assert.equal(mi.hero.animation,'idle');assert(mi.skippable);
 for(const scene of mi.scenes){const b=readFileSync(resolve(pack,scene.image));assert.equal(b.readUInt32BE(16),1672);assert.equal(b.readUInt32BE(20),941)}
 const mock=readFileSync(resolve(pack,'base/forest-07-mockup.png'));assert.equal(mock.readUInt32BE(16),2172);assert.equal(mock.readUInt32BE(20),724);
});
if(arg<0&&existsSync(resolve(pack,'js/levels/compileForestLevel.js'))){
 const {forest07}=await import(pathToFileURL(resolve(pack,'js/levels/forest07.js')).href);
 test('installed module, exploration metadata',()=>{assert.equal(forest07.schemeId,L.id);assert.equal(forest07.difficulty,3);assert.deepEqual(forest07.exploration,L.exploration);assert.equal(forest07.next.schemeId,'forest-08')});
 const {createCatalog}=await load('js/worlds/catalog.js');
 const {REGISTERED_INTERLUDES}=await load('js/systems/InterludeRegistry.js');
 const cat=createCatalog({});
 test('installed chain and no fake 10',()=>{assert.deepEqual(cat.levels.registeredIds('forest'),map.nodes.slice(0,10).map(n=>n.id));assert.equal(cat.levels.get('forest','forest-06').next.schemeId,L.id);assert.equal(cat.levels.get('forest','forest-07').next.schemeId,'forest-08');assert(cat.levels.canStart('forest',L.id,{completed:map.nodes.slice(0,6).map(n=>n.id)}));assert(cat.levels.has('forest','forest-08'));assert(cat.levels.has('forest','forest-09'));assert(cat.levels.has('forest','forest-10'));assert(forestWorld.schemes.includes(L.id));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-07'&&r.afterScheme===L.id));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-08'&&r.afterScheme==='forest-08'));assert(REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-09'&&r.afterScheme==='forest-09'));assert(!REGISTERED_INTERLUDES.some(r=>r.id==='forest-memory-10'))});
}
console.log('\n'+n+' checks passed; '+simulated+' real 60Hz bidirectional traversals ('+jumped+' jumps, '+(simulated-jumped)+' step-offs); minimum nominal horizontal jump margin '+min.toFixed(1)+' px. Actual Ember input and terrain collisions; enemy contact and full browser gameplay still require playtest.');
