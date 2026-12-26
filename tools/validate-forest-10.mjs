/* Installed: node tools/validate-forest-10.mjs
 * Staging: node tools/validate-forest-10.mjs --engine-root D:\work\emberfall
 * Tests actual game compiler, physics & geometry, independently the boss FSM.
 * Does not simulate Game.js or claim browser completion. No persistent writes. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {ForestGuardian,GUARDIAN,ARENA,guardianBoundary,GUARDIAN_WARD_X} from '../js/bosses/ForestGuardian.js';
import {drawForestGuardianBody,drawForestGuardianHazards,drawForestGuardianHud} from '../js/render/ForestGuardianRenderer.js';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv.indexOf('--engine-root');
const root=arg<0?pack:resolve(process.argv[arg+1]);
const json=(r,p)=>JSON.parse(readFileSync(resolve(r,p),'utf8'));
const load=async p=>import(pathToFileURL(resolve(root,p)).href);
const L=json(pack,'assets/worlds/forest/levels/forest-10.json');
const tiles=json(root,'assets/worlds/forest/tiles/tileset.json');
const pm=json(root,'assets/worlds/forest/portals/portal.json');
const {CONFIG}=await load('js/config.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {Ember}=await load('js/entities/Ember.js');
const {beamRect,clipBeamByWalls}=await load('js/systems/Combat.js');
const {isSafeStand}=await load('js/core/Physics.js');
const {portalEntryGeometry,portalEntryContact}=await load('js/portals/PortalEntryMotion.js');
const {createEnergyState,applyEnergyDelta,interpolateWave}=await load('js/systems/LightEnergy.js');
const compiled=compileForestLevel(L);
const dt=1/60;
const body=(x,y)=>({x:x-CONFIG.ember.width/2,y:y-CONFIG.ember.height,w:CONFIG.ember.width,h:CONFIG.ember.height});
const ember=(x,y)=>{const a=body(x,y),e=new Ember(a.x,a.y);e.grounded=true;return e};
const input=(axis,jump)=>({axisX:()=>axis,jumpPressed:()=>jump,jumpHeld:()=>jump});
const advance=(boss,condition,context,limit=800)=>{
  for(let i=0;i<limit;i++){if(condition())return i;boss.update(dt,context);}
  assert(condition(),'Timed out: '+boss.stage+' / '+boss.pattern);
};
const testInput=(overrides={})=>({player:body(295,435),energy:200,reserveAlive:false,onHurt:()=>{},...overrides});
let checks=0;
const test=(name,fn)=>{fn();checks++;console.log('OK '+name);};

test('one screen, one arena, no standard enemies or new biome',()=>{
  assert.deepEqual(compiled.world,{width:960,height:540});assert.equal(compiled.enemies.length,0);
  assert.equal(compiled.flames.length,1);assert.equal(compiled.startingEnergy,50);
  assert.equal(L.boss.id,'forest-guardian');assert.equal(L.boss.required,true);
  assert.equal(L.backgroundManifest,'assets/worlds/forest/backgrounds/parallax.json');
});
test('tile assets and real collider compilation',()=>{
  assert.equal(compiled.platforms.length,5);assert(compiled.tiles.length>2);
  assert(compiled.tiles.every(t=>tiles.assets[t.asset]));assert.equal(compiled.pickups.length,5);
  assert.equal(compiled.platforms.find(p=>p.id==='g01').w,960);
});
test('safe spawn, sanctuary checkpoint and reachable portal center',()=>{
  const f=compiled.flames[0];
  for(const s of [compiled.spawn,f.checkpoint,body(L.exit.x,L.exit.y)]){
    assert(isSafeStand(s.x,s.y,CONFIG.ember.width,CONFIG.ember.height,compiled.platforms,compiled.world));
  }
  const portal={...compiled.portal,supportY:ARENA.floor};
  const g=portalEntryGeometry(portal,pm,CONFIG.ember.height);
  assert(g);assert(portalEntryContact(ember(L.exit.x,L.exit.y),portal,pm));
  assert(!portalEntryContact(ember(L.flames[0].x,L.flames[0].y),portal,pm));
});
for(const p of L.platforms.filter(p=>p.type==='oneWay'))test('60Hz real jump from floor to '+p.id,()=>{
  const x=p.x+p.width/2,e=ember(x,ARENA.floor);
  let arrived=false;for(let i=0;i<100;i++){e.update(dt,input(0,i===0),compiled.platforms,compiled.world);
    if(i>2&&e.grounded&&Math.abs(e.y+e.h-p.y)<.2){arrived=true;break;}}
  assert(arrived);
});
test('actual clipped beam from p02 reaches visible heart, not floor beam',()=>{
  const boss=new ForestGuardian(),ctx=testInput();
  advance(boss,()=>boss.vulnerable,ctx);
  const ledge=ember(530,360),ground=ember(530,435);
  const walls=compiled.platforms.filter(p=>p.blocksBeam);
  assert(!boss.hitBeam(clipBeamByWalls(beamRect(ground,1),walls,1)));
  assert(!boss.hitBeam(clipBeamByWalls(beamRect(ledge,-1),walls,-1)));
  assert(boss.hitBeam(clipBeamByWalls(beamRect(ledge,1),walls,1)));
});
test('closed heart rejects paid wave, mega and beam',()=>{
 const b=new ForestGuardian();const c=GUARDIAN.core;
 assert(!b.hitWave({x:c.x,y:c.y,radius:270,cost:65}));
 assert(!b.hitWave({x:0,y:0,radius:270,mega:true,cost:80,view:{x:0,y:0,w:960,h:540}}));
 assert(!b.hitBeam({x:0,y:c.y-14,w:950,h:28}));assert.equal(b.remainingHP,12);
});
test('telegraph locks target: no late tracking; seed fires and actually hits stationary target once',()=>{
 const b=new ForestGuardian();let hits=0,hurt;
 const ctx=testInput({onHurt:p=>{hits++;hurt=p;}});
 advance(b,()=>b.stage==='windup',ctx);const initial=JSON.stringify(b.telegraphs);
 ctx.player=body(500,435);b.update(.25,ctx);assert.equal(JSON.stringify(b.telegraphs),initial);
 ctx.player=body(295,435);advance(b,()=>b.vulnerable,ctx);
 assert.equal(hits,1);assert.equal(hurt.kind,'seed');assert.equal(hurt.damage,18);
 assert.equal(b.projectiles.length,0);assert.equal(b.telegraphs.length,0);
});
test('seed dodge by moving target after windup',()=>{
 const b=new ForestGuardian();let hits=0;const ctx=testInput({onHurt:()=>hits++});
 advance(b,()=>b.stage==='windup',ctx);ctx.player=body(110,435);
 advance(b,()=>b.vulnerable,ctx);assert.equal(hits,0);
});
test('missed attacks and unpaid waves do not weaken exposed heart',()=>{
 const b=new ForestGuardian(),ctx=testInput();advance(b,()=>b.vulnerable,ctx);
 assert(!b.hitWave({x:0,y:0,radius:75,cost:10}));
 assert(!b.hitWave({x:710,y:319,radius:270,cost:0}));
 assert(!b.hitWave({x:0,y:0,radius:270,mega:true,cost:80,view:{x:0,y:0,w:320,h:540}}));
 assert.equal(b.remainingHP,12);
});
test('tap, charged and mega use ordinary stats; one accepted hit per exposure',()=>{
 const b=new ForestGuardian(),ctx=testInput(),c=GUARDIAN.core;
 advance(b,()=>b.vulnerable,ctx);
 assert(b.hitWave({x:c.x,y:c.y,...interpolateWave(0)}));assert.equal(b.hp,2);
 assert(!b.hitWave({x:c.x,y:c.y,...interpolateWave(2),view:{x:0,y:0,w:960,h:540}}));
 advance(b,()=>b.vulnerable,ctx);
 assert(b.hitWave({x:c.x,y:c.y,...interpolateWave(1)}));assert.equal(b.phase,1);
 assert.equal(b.hp,4);assert(!b.freed);
});
test('vulnerability expires without winning; no hazards remain on opening',()=>{
 const b=new ForestGuardian(),ctx=testInput();advance(b,()=>b.vulnerable,ctx);assert.equal(b.projectiles.length,0);
 advance(b,()=>b.stage==='windup',ctx);assert.equal(b.remainingHP,12);
});
function advanceOpenings(b,ctx,count){
  for(let i=0;i<count;i++){
    advance(b,()=>b.vulnerable,ctx);
    assert(b.hitWave({x:GUARDIAN.core.x,y:GUARDIAN.core.y,...interpolateWave(1)}));
  }
}
test('phase 2 rolling sphere damages a grounded Ember but a real 60Hz jump avoids it',()=>{
  for(const jump of [false,true]){
    const b=new ForestGuardian(),ctx=testInput();advanceOpenings(b,ctx,3);
    let hits=0;ctx.onHurt=p=>{assert.equal(p.kind,'roller');assert.equal(p.damage,22);hits++;};
    advance(b,()=>b.stage==='windup'&&b.pattern==='roller',ctx);
    const e=ember(295,435);let jumped=false;
    for(let i=0;i<500&&!b.vulnerable;i++){
      const p=b.projectiles[0];const press=jump&&!jumped&&p&&p.x-e.center().x<105;
      if(press)jumped=true;
      e.update(dt,input(0,Boolean(press)),compiled.platforms,compiled.world);
      ctx.player=e.hitbox();b.update(dt,ctx);
    }
    assert(b.vulnerable);assert.equal(hits,jump?0:1);if(jump)assert(jumped);
  }
});
test('phase 3 marked rain columns damage only on collision; moving to a gap avoids them',()=>{
  for(const dodge of [false,true]){
    const b=new ForestGuardian(),ctx=testInput({player:body(340,435)});advanceOpenings(b,ctx,4);
    let hits=0;ctx.onHurt=p=>{assert.equal(p.kind,'rain');assert.equal(p.damage,26);hits++;};
    advance(b,()=>b.stage==='windup'&&b.pattern==='rain',ctx);
    assert.equal(b.telegraphs.length,3);assert.equal(hits,0);
    if(dodge)ctx.player=body(435,435);
    advance(b,()=>b.vulnerable,ctx);assert.equal(hits,dodge?0:1);
  }
});
test('full three-phase fight: paid hits, all patterns, no instant win, liberation delay',()=>{
 const b=new ForestGuardian(),ctx=testInput();const patterns=new Set(),energy=createEnergyState(400);
 let openings=0;const kindSet=new Set();
 for(let i=0;i<6500&&!b.freed;i++){
   b.update(dt,ctx);
   if(b.pattern)patterns.add(b.pattern);
   for(const e of b.drainEvents())if(e.type==='fire')kindSet.add(e.kind);
   if(b.vulnerable){
     const stats=interpolateWave(1);const c=GUARDIAN.core;
     assert(energy.energy>=stats.cost);
     applyEnergyDelta(energy,-stats.cost,'wave');
     assert(b.hitWave({x:c.x,y:c.y,...stats}));
     openings++;assert(!b.freed);
     assert.equal(b.projectiles.length,0);
     if(b.remainingHP===0)assert.equal(b.stage,'liberating');
   }
 }
 assert(b.freed);assert.equal(b.remainingHP,0);assert.equal(openings,7);
 assert.deepEqual([...patterns].sort(),['fan','rain','roller','seed']);
 assert.deepEqual([...kindSet].sort(),['rain','roller','seed']);
 assert.equal(energy.energy,400-7*45);
 assert(!b.hitBeam({x:0,y:300,w:960,h:50}));
});
test('real reserve contract prevents empty-light softlock; at most one alive and no post-free spawn',()=>{
 const b=new ForestGuardian();let spawns=0;
 const ctx=testInput({energy:0,spawnReserve:p=>{assert.equal(p.value,50);assert.equal(p.y,406);spawns++;return true;}});
 b.update(dt,ctx);assert.equal(spawns,1);assert(ctx.reserveAlive);
 for(let i=0;i<300;i++)b.update(dt,ctx);assert.equal(spawns,1);
 ctx.reserveAlive=false;ctx.energy=60;b.update(dt,ctx);assert.equal(spawns,1);
 ctx.energy=0;b.update(dt,ctx);assert.equal(spawns,2);
 const fresh=new ForestGuardian();assert.equal(fresh.remainingHP,12);assert.equal(fresh.reserveCount,0);
});
test('active ward blocks Ember but not beam; freed ward removed',()=>{
 const b=new ForestGuardian(),e=ember(640,ARENA.floor);
 const surfaces=[...compiled.platforms,...guardianBoundary(b)];
 for(let i=0;i<120;i++)e.update(dt,input(1,false),surfaces,compiled.world);
 assert(e.x+e.w<=GUARDIAN_WARD_X+.1);
 const beam=clipBeamByWalls(beamRect(ember(530,360),1),surfaces.filter(p=>p.blocksBeam),1);
 assert(beam.x+beam.w>GUARDIAN.core.x);
 const ctx=testInput(),c=GUARDIAN.core;
 while(!b.freed){
   advance(b,()=>b.vulnerable||b.freed,ctx);if(b.freed)break;
   assert(b.hitWave({x:c.x,y:c.y,...interpolateWave(1)}));
 }
 assert.deepEqual(guardianBoundary(b),[]);
});
test('new encounter resets all transient state; boss is not a generic enemy',()=>{
 const b=new ForestGuardian(),ctx=testInput();advance(b,()=>b.stage==='attack',ctx);
 const fresh=new ForestGuardian();assert.equal(fresh.stage,'intro');assert.equal(fresh.projectiles.length,0);
 assert.equal(fresh.hp,3);assert.equal(fresh.phase,0);assert.deepEqual(compiled.enemies,[]);
});
const dir='assets/worlds/forest/bosses/guardian/';
for(const file of ['guardian-poses.png','guardian-extra.png'])test('PNG RGBA sheet 1536x1024: '+file,()=>{
 const b=readFileSync(resolve(pack,dir,file));assert.equal(b.readUInt32BE(16),1536);
 assert.equal(b.readUInt32BE(20),1024);assert.equal(b[25],6);
});
test('epilogue 22 seconds with local art and no fake next world',()=>{
 const m=json(pack,'assets/worlds/forest/story/interludes/forest-epilogue/manifest.json');
 assert.equal(m.afterScheme,L.id);assert.equal(m.plannedNextScheme,null);
 assert.equal(m.scenes.reduce((n,s)=>n+s.duration,0),22);
 assert(m.scenes.every(s=>existsSync(resolve(pack,s.image))));assert.equal(m.scenes.length,3);
});
test('renderer functions support missing art and reduced motion without DOM',()=>{
 const gradient={addColorStop(){}};
 const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(t,k)=>k in t?t[k]:(()=>{})});
 const b=new ForestGuardian(),camera={x:0,y:0};
 drawForestGuardianBody(ctx,camera,b,[null,null],{reducedMotion:true});
 drawForestGuardianHazards(ctx,camera,b,{reducedMotion:true});drawForestGuardianHud(ctx,b);
 advance(b,()=>b.stage==='windup',testInput());
 drawForestGuardianBody(ctx,camera,b,[{width:1536},{width:1536}],{reducedMotion:false});
 drawForestGuardianHazards(ctx,camera,b,{reducedMotion:false});drawForestGuardianHud(ctx,b);
});
console.log('\n'+checks+' checks OK — offline; Game.js hooks and real browser playtest still required.');
