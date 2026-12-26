/* Run installed: node tools/validate-forest-verticality.mjs
 * Or staging: node tools/validate-forest-verticality.mjs --engine-root D:\work\emberfall
 * Real Ember/physics and compiled runtime levels; no browser, saves or mock physics. */
import assert from 'node:assert/strict';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {withForestVerticality,FOREST_VERTICALITY} from '../js/levels/ForestVerticality.js';
const pack=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const a=process.argv.indexOf('--engine-root'), root=a<0?pack:resolve(process.argv[a+1]);
const load=async p=>import(pathToFileURL(resolve(root,p)).href);
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const {CONFIG}=await load('js/config.js');
const {Ember}=await load('js/entities/Ember.js');
const {Flame}=await load('js/entities/Flame.js');
const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
const {isSafeStand}=await load('js/core/Physics.js');
const {findSafeSpawn}=await load('js/systems/Checkpoint.js');
const {aabbOverlap}=await load('js/config.js');
const {portalEntryContact,portalEntryGeometry}=await load('js/portals/PortalEntryMotion.js');
const {snapPortalToSupport}=await load('js/portals/PortalSystem.js');
const {createProgression,lightFlame}=await load('js/systems/Progression.js');
const portalManifest=read('assets/worlds/forest/portals/portal.json');
const dt=1/60, m=18, dx=CONFIG.physics.moveSpeed*dt;
const end=p=>p.x+p.w, clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const make=(x,y)=>{const e=new Ember(x-CONFIG.ember.width/2,y-CONFIG.ember.height);e.grounded=true;return e};
const input=(axis,jump)=>({axisX:()=>axis,jumpPressed:()=>jump,jumpHeld:()=>jump});
const toward=(e,x)=>Math.abs(x-e.center().x)<dx?0:Math.sign(x-e.center().x);
const on=(e,p)=>e.grounded&&Math.abs(e.y+e.h-p.y)<1e-5&&e.center().x>=p.x+m&&e.center().x<=end(p)-m;
function samples(p,q){return [...new Set([p.x+m,end(p)-m,p.x+p.w/2,p.x+m+20,end(p)-m-20,q.x+m,end(q)-m,q.x+q.w/2].map(x=>clamp(x,p.x+m,end(p)-m)))]}
function leap(level,p,q){
  for(const start of samples(p,q))for(const target of samples(q,p)){
    if(Math.abs(target-start)>CONFIG.physics.moveSpeed*.85)continue;
    const e=make(start,p.y);
    for(let i=0;i<100;i++){
      e.update(dt,input(toward(e,target),i===0),level.platforms,level.world);
      if(i>2&&e.grounded){if(on(e,q))return {start,target,frames:i+1};break;}
    }
  }
  throw new Error(`${level.schemeId}: nessun salto reale ${p.id} -> ${q.id}`);
}
function walk(level,e,target,p){
  for(let i=0;i<Math.ceil(p.w/dx)+5&&Math.abs(e.center().x-target)>=dx;i++){
    e.update(dt,input(toward(e,target),false),level.platforms,level.world);
    assert(on(e,p),`cammino non sicuro ${level.schemeId}/${p.id}`);
  }
}
function route(level,base,steps){
  let e=make(clamp(steps[0].x+steps[0].w/2,base.x+m,end(base)-m),base.y), p=base;
  for(const q of steps){
    const plan=leap(level,p,q);walk(level,e,plan.start,p);
    // A real continuous input replay rather than teleporting between platforms.
    // Adjust by at most one frame on the same support for the exact start sample.
    let ok=false;
    for(let i=0;i<100;i++){
      e.update(dt,input(toward(e,plan.target),i===0),level.platforms,level.world);
      if(i>2&&e.grounded){ok=on(e,q);break;}
    }
    assert(ok,`salita continua ${level.schemeId}: ${p.id} -> ${q.id}`);p=q;
  }
  return e;
}
let lastRise=0,lastWidth=Infinity,lastRank=0,totalJumps=0,midCount=0;
for(let i=1;i<=10;i++){
  const suffix=String(i).padStart(2,'0'), id=`forest-${suffix}`;
  const old=(await load(`js/levels/forest${suffix}.js`))[`forest${suffix}`];
  const level=withForestVerticality(old,compileForestLevel);
  if(i===10){assert.strictEqual(level,old);assert(level.boss);console.log('OK forest-10 arena e boss non modificati');continue;}
  const v=level.verticality, spec=FOREST_VERTICALITY[id];
  assert(v.rank>lastRank&&v.rise>lastRise&&v.minLedgeWidth<lastWidth,`progressione ${id}`);
  lastRank=v.rank;lastRise=v.rise;lastWidth=v.minLedgeWidth;
  assert(level.world.width<=8192&&level.world.height===old.world.height);
  assert.equal(level.id,old.id);assert.equal(level.startingEnergy,old.startingEnergy);
  assert.deepEqual(level.spawn,old.spawn);assert.deepEqual(level.next,old.next);
  assert.strictEqual(level.enemies,old.enemies);assert.strictEqual(level.interactives,old.interactives);
  assert.strictEqual(level.movers,old.movers);assert.strictEqual(level.pitFills,old.pitFills);
  assert.deepEqual(level.flames.map(f=>f.id),old.flames.map(f=>f.id));
  assert.equal(level.platforms.filter(p=>p.type==='wall').length,2);
  assert(!level.platforms.some(p=>p.type==='wall'&&p.x===old.world.width));
  const map=new Map(level.platforms.filter(p=>p.id).map(p=>[p.id,p]));
  assert.equal(map.size,level.platforms.filter(p=>p.id).length);
  const base=map.get(v.baseId), steps=v.requiredSteps.map(p=>map.get(p));
  assert(base.x===old.world.width&&end(base)===level.world.width&&base.y===old.portal.y);
  assert(old.platforms.some(p=>p.type==='ground'&&end(p)===base.x&&p.y===base.y));
  for(const p of [...steps,...(v.middle?.steps||[]).map(id=>map.get(id))]){
    assert(p&&p.oneWay&&p.x>=0&&end(p)<=level.world.width&&p.y>=0&&p.y+p.h<level.world.height);
    assert(level.tiles.some(t=>t.platformId===p.id&&t.asset===p.asset));
  }
  // Verify crossing the original right edge by walking, without jumping.
  const seam=make(base.x-40,base.y);for(let n=0;n<36;n++)seam.update(dt,input(1,false),level.platforms,level.world);
  assert(on(seam,base),'giunzione terreno non percorribile');
  const e=route(level,base,steps);totalJumps+=steps.length;
  const summit=steps.at(-1),portal={...level.portal};
  assert.equal(snapPortalToSupport(portal,level.platforms)?.id,summit.id);
  walk(level,e,portal.x,summit);
  assert(portalEntryContact(e,portal,portalManifest));
  assert(!portalEntryContact(make(old.portal.x,old.portal.y),portal,portalManifest));
  const g=portalEntryGeometry(portal,portalManifest);
  assert(g.aperture.y-g.aperture.ry>=0&&g.x+g.aperture.rx<level.world.width);
  const progress=createProgression(level);
  for(let k=0;k<level.flames.length;k++){
    const f=level.flames[k];assert(isSafeStand(f.checkpoint.x,f.checkpoint.y,e.w,e.h,level.platforms,level.world));
    lightFlame(progress,f.id,f.checkpoint);assert.equal(progress.portalOpen,k===level.flames.length-1);
  }
  if(v.middle){
    const mSteps=v.middle.steps.map(id=>map.get(id)), flame=level.flames.find(f=>f.id===v.middle.flame);
    const bank=level.platforms.find(p=>p.type==='ground'&&p.y===v.middle.sourceY&&p.x<=mSteps[0].x&&end(p)>=end(mSteps[0]));
    assert(bank,`base santuario ${id}`);
    const visitor=route(level,bank,mSteps);totalJumps+=mSteps.length;midCount++;
    walk(level,visitor,flame.x,mSteps.at(-1));assert(Math.abs(visitor.center().x-flame.x)<dx);
    assert(aabbOverlap(visitor.hitbox(),new Flame(flame).hitbox()),`accensione in quota ${id}`);
    assert(!aabbOverlap(make(v.middle.sourceX,v.middle.sourceY).hitbox(),new Flame(flame).hitbox()),`vecchia posizione non accende ${id}`);
    assert.deepEqual(findSafeSpawn(flame.checkpoint,{platforms:level.platforms,world:level.world,hazards:[],enemies:[]}),flame.checkpoint);
    const saved=new Ember(flame.checkpoint.x,flame.checkpoint.y);
    for(let t=0;t<60;t++)saved.update(dt,input(0,false),level.platforms,level.world);
    assert(on(saved,mSteps.at(-1)),`respawn in quota ${id}`);
  }
  assert.strictEqual(withForestVerticality(level,compileForestLevel),level);
  console.log(`OK ${id}: salita +${v.rise}px, ${steps.length} appoggi, larghezza minima ${v.minLedgeWidth}px${v.middle?' + santuario alto':''}; portale e checkpoint reali`);
}
const story=JSON.parse(readFileSync(resolve(pack,'assets/worlds/forest/story/forest-10-story.json'),'utf8'));
assert.equal(story.levelId,'forest-10');assert.equal(story.events.length,3);
console.log(`PASS: 9 ascese, ${midCount} santuari rialzati, ${totalJumps} salti reali consecutivi, boss preservato.`);
