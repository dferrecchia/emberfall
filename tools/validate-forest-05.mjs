/* Node offline validator with the user's existing engine, manifest and data.
 * Installed: node tools/validate-forest-05.mjs
 * Staging: node tools/validate-forest-05.mjs --engine-root D:\work\emberfall
 */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {TEMPLE_ARCH_FILE,TEMPLE_ARCH_CROP,templeArchRect,drawForestTempleRuins,drawTempleAimMarks} from '../js/render/ForestTempleRenderer.js';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv.indexOf('--engine-root');const root=arg<0?pack:resolve(process.argv[arg+1]);
const data=(r,rel)=>JSON.parse(readFileSync(resolve(r,rel),'utf8'));
const load=async rel=>import(pathToFileURL(resolve(root,rel)).href);
const L=data(pack,'assets/worlds/forest/levels/forest-05.json');
const tile=data(root,'assets/worlds/forest/tiles/tileset.json');
const im=data(root,'assets/worlds/forest/interactives/interactives.json');
const pm=data(root,'assets/worlds/forest/portals/portal.json');
const map=data(root,'assets/worlds/forest/map/map-v2.json');
const {CONFIG}=await load('js/config.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {InteractiveSystem,beamHitsSigil}=await load('js/interactives/InteractiveSystem.js');
const {sample}=await load('js/interactives/InteractiveAnimator.js');
const {beamRect,clipBeamByWalls,enemiesInBeam}=await load('js/systems/Combat.js');
const {portalEntryGeometry,portalEntryContact,createPortalEntryMotion,advancePortalEntryMotion}=await load('js/portals/PortalEntryMotion.js');
const {forestWorld}=await load('js/worlds/forest/world.js');
const {buildMapProgress}=await load('js/worlds/WorldMapModel.js');
let n=0;function test(label,fn){fn();n++;console.log('OK',label)}
const P=new Map(L.platforms.map(p=>[p.id,p])), R=p=>p.x+p.width;
const G=L.platforms.filter(p=>p.type==='solid'),F=L.platforms.filter(p=>p.type==='oneWay');
const margin=L.referencePhysics.footMargin;
const near=(a,b)=>Math.abs(a-b)<1e-6;
const safe=(p,x,m=18)=>p&&x>=p.x+m&&x<=R(p)-m;
const c=compileForestLevel(L,{next:null,hints:[]});

test('real level id/world and existing physics and beam cost',()=>{
  assert.equal(L.id,'forest-05');assert.equal(L.worldId,'forest');assert.equal(L.startingEnergy,50);assert.equal(c.startingEnergy,CONFIG.energy.start);
  assert.equal(L.referencePhysics.runSpeed,CONFIG.physics.moveSpeed);assert.equal(L.referencePhysics.gravity,CONFIG.physics.gravity);
  assert.equal(L.referencePhysics.jumpImpulse,CONFIG.physics.jumpImpulse);assert.equal(L.referencePhysics.maxFallSpeed,CONFIG.physics.maxFall);
  assert.equal(L.staging.beamCost,CONFIG.beam.cost);assert.equal(L.staging.beamLength,CONFIG.beam.length);assert.equal(L.staging.beamWidth,CONFIG.beam.width);
  assert.equal(L.backgroundManifest,forestWorld.backgrounds.manifest);assert.equal(c.next,null);assert.equal(L.world.width,5580);assert.equal(L.world.height,900);
});
test('unique ids, valid terrain/stone assets and five contiguous sections',()=>{
  const all=[...L.platforms,...L.interactives,...L.pickups,...L.enemies,...L.flames,...L.decorations,...L.templeRuins,...L.puzzles,L.exit];
  assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert.equal(G.length,5);assert.equal(F.length,24);
  for(const p of L.platforms){assert(p.x>=0&&R(p)<=L.world.width&&p.y>=0&&p.y+p.height<=L.world.height&&p.width>36);if(p.type==='oneWay')assert(tile.assets[p.render.assetId]);else for(const id of p.render.assetIds)assert(tile.assets[id]);}
  assert.equal(G[0].x,0);assert.equal(R(G.at(-1)),L.world.width);assert(G.slice(1).every((p,i)=>p.x>R(G[i])));
  assert(L.sections.every((s,i)=>s.fromX===(i?L.sections[i-1].toX:0)));assert.equal(L.sections.at(-1).toX,L.world.width);
});
function reach(a,b){const dy=b.y-a.y,v=CONFIG.physics.jumpImpulse,g=CONFIG.physics.gravity,disc=v*v+2*g*dy;assert(disc>=0,`${a.id}->${b.id} above max jump`);const t=(-v+Math.sqrt(disc))/g;const range=CONFIG.physics.moveSpeed*t;const gap=Math.max(0,(b.x+margin)-(R(a)-margin),(a.x+margin)-(R(b)-margin));return range-gap;}
let min=Infinity;
for(const link of L.routeLinks){const a=P.get(link.from),b=P.get(link.to);for(const [from,to] of [[a,b],[b,a]])test(`jump ${from.id} -> ${to.id} (${link.kind})`,()=>{const m=reach(from,to);assert(m>=30,`${from.id}->${to.id} margin ${m}`);min=Math.min(min,m)})}
test('gates closed: all mandatory sanctuaries and physical exit reachable on static graph',()=>{
  const graph=new Map(L.platforms.map(p=>[p.id,new Set()]));for(const e of L.routeLinks.filter(e=>!e.requiresOpenGate)){graph.get(e.from).add(e.to);graph.get(e.to).add(e.from)}
  const found=new Set([L.spawn.supportId]);let queue=[L.spawn.supportId];while(queue.length){const a=queue.pop();for(const b of graph.get(a)){if(!found.has(b)){found.add(b);queue.push(b)}}}
  for(const f of [...L.flames,L.exit])assert(found.has(f.supportId),f.id);
  assert.equal(L.routeLinks.filter(e=>e.requiresOpenGate).length,3);
  for(const p of L.puzzles){for(let i=1;i<p.closedFallback.length;i++){assert(graph.get(p.closedFallback[i-1]).has(p.closedFallback[i]),p.id)}}
});
test('spawn, all pickups, four safe checkpoints; first chamber has no enemies',()=>{
  assert(safe(P.get(L.spawn.supportId),L.spawn.x));assert.equal(L.spawn.y,P.get(L.spawn.supportId).y);
  assert.equal(L.pickups.length,43);assert.equal(L.pickups.reduce((s,p)=>s+p.value,0),845);
  assert(L.pickups.filter(p=>p.x<L.puzzles[0].stand.x&&p.supportId==='g01').reduce((s,p)=>s+p.value,L.startingEnergy)>=CONFIG.beam.cost);
  for(const p of L.pickups){const s=P.get(p.supportId);assert(s&&safe(s,p.x,12),p.id);assert(p.y<s.y&&s.y-p.y<70);assert([10,25,50].includes(p.value));}
  assert.equal(L.flames.length,4);assert.equal(L.flames.filter(f=>P.get(f.supportId).type==='oneWay').length,2);
  for(const f of L.flames){const s=P.get(f.supportId);assert(safe(s,f.x));assert(safe(s,f.checkpoint.x));assert.equal(f.y,s.y);assert.equal(f.checkpoint.y,s.y);const [lo,hi]=f.checkpoint.safeZone;assert(lo>=s.x+margin&&hi<=R(s)-margin);assert(f.x>=lo&&f.x<=hi&&f.checkpoint.x>=lo&&f.checkpoint.x<=hi);}
  assert(L.enemies.every(e=>e.patrolMin>920&&e.patrolMax<4470));
});
test('enemy patrols on support and separated vertically/horizontally from checkpoints and aims',()=>{
  const widths={ombretto:26,guscio:46,pipistrello:32,spettro:30};const heights={ombretto:24,guscio:28,pipistrello:22,spettro:26};
  assert.equal(L.enemies.length,10);assert.equal(L.enemies.filter(e=>e.anchor==='center').length,3);
  for(const e of L.enemies){const w=widths[e.type],h=heights[e.type];assert(w&&h);assert(e.patrolMin<=e.x&&e.x<=e.patrolMax);
    if(e.anchor==='feet'){const s=P.get(e.supportId);assert.equal(e.y,s.y);assert(e.patrolMin>=s.x+18&&e.patrolMax+w<=R(s)-18,e.id);}
    const top=e.anchor==='feet'?e.y-h:e.y-h/2-(e.verticalAmplitude||0), bottom=e.anchor==='feet'?e.y:e.y+h/2+(e.verticalAmplitude||0);
    for(const f of L.flames){const [lo,hi]=f.checkpoint.safeZone;assert(bottom<=f.y-36-14||top>=f.y+14||e.patrolMax+w<=lo||e.patrolMin>=hi,e.id+' checkpoint '+f.id)}
    for(const p of L.puzzles){const a=p.stand;assert(bottom<=a.y-36-14||top>=a.y+14||e.patrolMax+w<a.x-35||e.patrolMin>a.x+35,e.id+' aim '+p.id)}
  }
});
test('real compiler: only actual platforms, correct sigil/gate geometry, no decorative collider',()=>{
  assert.equal(c.platforms.length,L.platforms.length+2);assert.equal(c.flames.length,4);assert.equal(c.enemies.length,10);assert.equal(c.pickups.length,43);assert.equal(c.movers.length,0);assert.equal(c.interactives.length,6);
  assert.equal(c.pitFills.length,4);assert(c.tiles.length>40);assert(c.tiles.every(t=>tile.assets[t.asset]));
  for(const p of L.platforms){const actual=c.platforms.find(q=>q.id===p.id);assert(actual&&near(actual.x,p.x)&&near(actual.y,p.y)&&near(actual.w,p.width));assert.equal(actual.oneWay,p.type==='oneWay')}
  for(const f of L.flames){const actual=c.flames.find(q=>q.id===f.id);assert(near(actual.checkpoint.x+14,f.checkpoint.x));assert(near(actual.checkpoint.y+36,f.y));}
  assert(!c.platforms.some(p=>p.id?.startsWith('arch')||p.id?.startsWith('gate')));assert.equal(c.plants.length,L.decorations.length);
  for(const i of L.interactives){const a=c.interactives.find(d=>d.id===i.id);assert.equal(a.y,P.get(i.supportId).y);if(i.type==='light-sigil')assert.deepEqual(a.gateIds,[i.gateId]);else assert.equal(a.sigilId,i.linkedSigilId);}
});

const system=InteractiveSystem.fromScheme(c,forestWorld,im);assert(system);
const actual=(id)=>system.items.find(d=>d.id===id);
const fake=(x,y)=>({x:x-14,y:y-36,w:28,h:36,grounded:true});
const cast=(x,y,facing)=>clipBeamByWalls(beamRect(fake(x,y),facing),[...c.platforms,...system.colliders()],facing);
for(const puzzle of L.puzzles){
  const a=puzzle.stand,w=puzzle.wrongSide;
  test(`${puzzle.id}: exact aim, target disc and real clipping on closed gate`,()=>{
    system.resetAll();const sigil=actual(puzzle.sigilId),gate=actual(puzzle.gateId);
    assert(safe(P.get(a.supportId),a.x));assert.equal(P.get(a.supportId).y,a.y);assert(safe(P.get(w.supportId),w.x));assert.equal(P.get(w.supportId).y,w.y);
    assert(gate.block.active&&gate.block.blocksBeam);assert(gate.block.y+gate.block.h<=G[0].y-CONFIG.ember.height-14);
    const raw=beamRect(fake(a.x,a.y),a.facing),b=cast(a.x,a.y,a.facing);assert(b.w>0&&b.w<raw.w);
    assert(Math.abs((raw.y+raw.h/2)-(sigil.y+sigil.target.cy))<1);
    assert(beamHitsSigil(b,sigil));
    if(a.facing>0)assert(near(b.x+b.w,gate.block.x));else assert(near(b.x,gate.block.x+gate.block.w));
    assert.equal(system.beamTargets().filter(s=>beamHitsSigil(b,s)).length,1);
  });
  test(`${puzzle.id}: wrong facing, same X on ground and far side cannot activate`,()=>{
    system.resetAll();const sigil=actual(puzzle.sigilId);
    for(const [x,y,d] of [[a.x,a.y,-a.facing],[a.x,680,a.facing],[w.x,w.y,w.facing]]){
      const b=cast(x,y,d);assert(!beamHitsSigil(b,sigil));assert.equal(system.tryBeam(b).length,0);
    }
    assert(!sigil.activated&&actual(puzzle.gateId).block.active);
  });
  test(`${puzzle.id}: real confirmed hit, exactly one linked gate, frame 11, persistent/reset`,()=>{
    system.resetAll();const opened=system.tryBeam(cast(a.x,a.y,a.facing));const gate=actual(puzzle.gateId),sigil=actual(puzzle.sigilId);
    assert.deepEqual(opened.map(x=>x.id),[sigil.id]);assert(sigil.activated);assert.equal(gate.state,'opening');assert(gate.block.active);
    assert.equal(system.tryBeam(cast(a.x,a.y,a.facing)).length,0);
    const other=system.items.filter(d=>d.kind==='linked-gate'&&d.id!==gate.id);assert(other.every(g=>g.state==='closed'&&g.block.active));
    const asset=im.assets[gate.assetId];let sawLocked=false,sawOpen=false;
    for(let i=0;i<180;i++){
      if(gate.state==='opening'){const f=sample(asset,'opening',gate.animTime).index;if(f<asset.behavior.unlockOnFrame){sawLocked=true;assert(gate.block.active)}else{sawOpen=true;assert(!gate.block.active)}}
      system.update(1/60,{ember:null});
    }
    assert(sawLocked&&sawOpen);assert.equal(gate.state,'open');assert(!gate.block.active);assert(other.every(g=>g.block.active));
    system.resetTransient();assert(sigil.activated&&!gate.block.active);system.resetAll();assert(!sigil.activated&&gate.block.active);
  });
  test(`${puzzle.id}: safe physical route underneath closed gate, optional route remains optional`,()=>{
    system.resetAll();const gate=actual(puzzle.gateId),ground=G.find(g=>g.x<gate.x&&R(g)>gate.x);
    assert(ground);const gap=ground.y-(gate.block.y+gate.block.h);assert(gap>=CONFIG.ember.height+14);assert(L.interactives.find(i=>i.id===gate.id).optional);
    for(let i=1;i<puzzle.closedFallback.length;i++)assert(reach(P.get(puzzle.closedFallback[i-1]),P.get(puzzle.closedFallback[i]))>=30);
    const f=L.flames.find(x=>x.supportId===puzzle.rewardSupportId);
    if(f){const [lo,hi]=f.checkpoint.safeZone;assert(hi<gate.block.x-18||lo>gate.block.x+gate.block.w+18)}
  });
}
test('combat alignment: real beam reaches three terrestrial enemies; 100 reserve beforehand',()=>{
  system.resetAll();const a=L.staging.combat.stand;const b=cast(a.x,a.y,a.facing);
  const sizes={ombretto:[26,24],guscio:[46,28],pipistrello:[32,22],spettro:[30,26]};
  const enemies=L.enemies.map(e=>{const [w,h]=sizes[e.type];return {id:e.id,alive:true,hitbox:()=>({x:e.x-w/2,y:e.anchor==='feet'?e.y-h:e.y-h/2,w,h})}});
  assert.deepEqual(enemiesInBeam(enemies,b,new Set()).map(x=>x.id),L.staging.combat.enemyIds);
  assert.equal(L.pickups.filter(p=>L.staging.combat.reserveXs.includes(p.x)).reduce((n,p)=>n+p.value,0),100);
});
test('physical portal compatible with 22.1 and four real flames',()=>{
  const p=c.portal,s=P.get(L.exit.supportId),g=portalEntryGeometry(p,pm);assert.equal(p.x,L.exit.x);assert.equal(p.y,680);assert(g.trigger.x>s.x+margin&&g.trigger.x+g.trigger.w<R(s)-margin);
  assert.equal(L.exit.requiredFlameIds.length,4);assert(L.exit.requiredFlameIds.every(id=>L.flames.some(f=>f.id===id)));
  assert(!portalEntryContact(fake(p.x-100,p.y),p,pm));assert(!portalEntryContact({...fake(p.x,p.y),grounded:false},p,pm));
  for(const dx of [-20,20]){const e=fake(p.x+dx,p.y);assert(portalEntryContact(e,p,pm));const m=createPortalEntryMotion(e,p,pm);let pose;for(let i=0;i<120;i++)pose=advancePortalEntryMotion(m,1/60);assert(pose.arrived&&pose.alpha===0&&near(pose.feetX,p.x));}
});
test('original transparent decorative art dimensions, crop and placement within ground gaps/solar-safe',()=>{
  const image=readFileSync(resolve(pack,TEMPLE_ARCH_FILE));assert.equal(image.readUInt32BE(16),1254);assert.equal(image.readUInt32BE(20),1254);assert.equal(image[25],6);
  assert(TEMPLE_ARCH_CROP.x+TEMPLE_ARCH_CROP.w<=1254&&TEMPLE_ARCH_CROP.y+TEMPLE_ARCH_CROP.h<=1254);
  assert.equal(L.templeRuins.length,4);for(const a of L.templeRuins){const r=templeArchRect(a),g=P.get(a.supportId);assert(r.x>=g.x&&r.x+r.w<=R(g));assert.equal(r.y+r.h,g.y);assert(r.y>=0&&a.opacity<=.8)}
});
test('ruin/aim render commands finite and balanced; culling, no image fallback, reducedMotion',()=>{
  const calls=[];let depth=0;let alpha=1;const ctx=new Proxy({}, {set(_,k,v){calls.push([k,v]);if(k==='globalAlpha')alpha=v;return true},get(_,k){if(k==='globalAlpha')return alpha;return (...a)=>{assert(a.every(v=>typeof v!=='number'||Number.isFinite(v)));if(k==='save')depth++;if(k==='restore'){assert(--depth>=0);alpha=1}calls.push([k,...a.map(v=>typeof v==='object'?'image':v)])}}});
  const img={naturalWidth:1254,naturalHeight:1254};const initial=JSON.stringify(L.templeRuins);
  assert.equal(drawForestTempleRuins(ctx,{x:0,y:360},L.templeRuins,null),0);
  assert.equal(drawForestTempleRuins(ctx,{x:0,y:360},L.templeRuins,img),1);assert.equal(depth,0);
  assert.equal(drawForestTempleRuins(ctx,{x:1100,y:360},L.templeRuins,img),1);assert.equal(depth,0);
  assert.equal(drawForestTempleRuins(ctx,{x:3500,y:0},L.templeRuins,img),0);assert.equal(JSON.stringify(L.templeRuins),initial);
  const draw=(time,reduced)=>{calls.length=0;const count=drawTempleAimMarks(ctx,{x:0,y:360},L.puzzles,system.items,{time,reducedMotion:reduced});assert.equal(count,1);assert.equal(depth,0);return JSON.stringify(calls)};
  assert.equal(draw(0,true),draw(1,true));assert.notEqual(draw(0,false),draw(1,false));
  assert.equal(drawTempleAimMarks(ctx,{x:0,y:360},L.puzzles,[]),0);
});
test('story 05 and interlude assets valid, no fake forest-06',()=>{
  const s=data(pack,'assets/worlds/forest/story/forest-05-story.json');assert.equal(s.levelId,L.id);assert.equal(s.events.filter(e=>e.event==='sanctuaryLit').length,4);assert.equal(s.events.at(-1).condition.litCount,4);assert(s.events.at(-1).condition.portalCrossed);
  const m=data(pack,'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json');assert.equal(m.afterScheme,L.id);assert.equal(m.plannedNextScheme,'forest-06');assert.equal(m.scenes.reduce((n,x)=>n+x.duration,0),m.durationSeconds);assert.equal(m.hero.animation,'idle');
  for(const scene of m.scenes){const b=readFileSync(resolve(pack,scene.image));assert.equal(b.readUInt32BE(16),1672);assert.equal(b.readUInt32BE(20),941)}
  const mock=readFileSync(resolve(pack,'base/forest-05-mockup.png'));assert.equal(mock.readUInt32BE(16),2172);assert.equal(mock.readUInt32BE(20),724);
});
test('V2 map unchanged; forest-05 unlocks only after 01..04; forest-06 remains planned',()=>{
  const reg=map.nodes.slice(0,5).map(n=>n.id);const before=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,3)});const after=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg.slice(0,4)});const win=buildMapProgress(map,{registeredSchemes:reg,completedSchemeIds:reg});
  assert.equal(map.nodes[4].id,L.id);assert.equal(map.nodes[4].flames,4);assert.equal(map.nodes[4].difficulty,3);assert.equal(before.nodes[4].status,'locked');assert.equal(after.nodes[4].status,'available');assert.equal(win.nodes[4].status,'completed');assert.equal(win.nodes[5].status,'planned');assert.equal(win.completedCount,5);assert.equal(win.totalCount,10);
});
if(arg<0&&existsSync(resolve(pack,'js/levels/compileForestLevel.js'))){const {forest05}=await import(pathToFileURL(resolve(pack,'js/levels/forest05.js')).href);test('installed actual module and new decorative metadata',()=>{assert.equal(forest05.schemeId,L.id);assert.equal(forest05.difficulty,3);assert.deepEqual(forest05.templeRuins,L.templeRuins);assert.deepEqual(forest05.lightPuzzles,L.puzzles);assert.equal(forest05.next?.schemeId,'forest-06')})}
console.log(`\n${n} checks passed; ${L.routeLinks.length*2} bidirectional jump checks; minimum nominal horizontal jump margin ${min.toFixed(1)} px. Real compiler/beam/gate/portal models; NOT an actual browser playthrough.`);
