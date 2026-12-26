/* Static geometry + optional engine contract checks. No file writes.
 * node assets/worlds/forest/levels/validate-forest-03.cjs
 * node assets/worlds/forest/levels/validate-forest-03.cjs --engine-root D:\work\emberfall
 */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'forest-03.json'), 'utf8'));
const p = m.referencePhysics, s = new Map(m.platforms.map(x => [x.id,x]));
const all = [...m.platforms, ...m.interactives, ...m.pickups, ...m.enemies, ...m.flames, ...m.decorations, m.exit];
const ids = new Set();
for (const e of all) {
  assert(!ids.has(e.id), 'Duplicate ID '+e.id); ids.add(e.id);
  assert(Number.isFinite(e.x) && Number.isFinite(e.y) && e.x >= 0 && e.x <= m.world.width && e.y >= 0 && e.y <= m.world.height, 'Bounds '+e.id);
}
assert(m.id === 'forest-03' && m.worldId === 'forest' && m.startingEnergy === 50);
assert(m.world.width === 5400 && m.world.height === 900);
assert(m.platforms.every(q => q.width > 0 && q.height > 0 && q.x+q.width <= m.world.width && q.y+q.height <= m.world.height), 'Platform bounds');
const hasSupport = (id,x,y,margin=0) => {
  const q = s.get(id); return q && x >= q.x+margin && x <= q.x+q.width-margin && y === q.y;
};
const dynamic=m.platforms.filter(q=>q.type==='movingOneWay');
assert.equal(dynamic.length,2);
for(const q of dynamic) {
  assert(q.optional && q.motion.axis==='x' && q.motion.startX===q.x && q.motion.endX+q.width<=m.world.width && q.motion.periodSeconds>0,'Mover contract '+q.id);
}
const jump = (a,b) => {
  const rise = a.y-b.y, gap = Math.max(0,b.x-(a.x+a.width),a.x-(b.x+b.width));
  const d = p.jumpImpulse**2-2*p.gravity*rise; assert(d >= 0, 'Rise '+a.id+' to '+b.id);
  const reach = p.runSpeed*(Math.abs(p.jumpImpulse)+Math.sqrt(d))/p.gravity;
  const required = gap+2*p.footMargin;
  assert(reach >= required, 'Jump margin '+a.id+' to '+b.id);
  return {from:a.id,to:b.id,gap,rise,reach:Math.round(reach),margin:Math.round(reach-required)};
};
const jumps=[], main=m.routeLinks.filter(l=>l.kind==='main');
for (const l of m.routeLinks) {
  assert(s.has(l.from)&&s.has(l.to),'Route support');
  let a=s.get(l.from), b=s.get(l.to);
  if(l.kind==='optionalMoving'){
    assert(['start','end'].includes(l.moverEndpoint),'Motion endpoint');
    const endpoint=(q)=>q.type==='movingOneWay'?{...q,x:l.moverEndpoint==='start'?q.motion.startX:q.motion.endX}:q;
    a=endpoint(a);b=endpoint(b);
  } else assert(a.type!=='movingOneWay'&&b.type!=='movingOneWay','Static route must not use movers');
  jumps.push(jump(a,b),jump(b,a));
}
const reachable=new Set([m.spawn.supportId]);
for(let changed=true;changed;) {
  changed=false;
  for(const l of main) {
    if(reachable.has(l.from)&&!reachable.has(l.to)){reachable.add(l.to);changed=true;}
    if(reachable.has(l.to)&&!reachable.has(l.from)){reachable.add(l.from);changed=true;}
  }
}
assert(hasSupport(m.spawn.supportId,m.spawn.x,m.spawn.y,p.footMargin),'spawn');
assert(m.flames.length===4 && m.flames.filter(f=>s.get(f.supportId).type==='oneWay').length===3);
assert.deepEqual(m.exit.requiredFlameIds,m.flames.filter(f=>f.required).map(f=>f.id));
assert(hasSupport(m.exit.supportId,m.exit.x,m.exit.y,p.footMargin)&&reachable.has(m.exit.supportId),'exit');
for(const f of m.flames) {
  const q=s.get(f.supportId), [a,b]=f.checkpoint.safeZone;
  assert(['solid','oneWay'].includes(q.type)&&!q.optional&&reachable.has(f.supportId)&&hasSupport(f.supportId,f.x,f.y,18)&&hasSupport(f.supportId,f.checkpoint.x,f.checkpoint.y,18),'Flame/checkpoint support');
  assert(a>=q.x+18&&b<=q.x+q.width-18&&f.checkpoint.x>=a&&f.checkpoint.x<=b);
  for(const e of m.enemies) assert(e.patrolMax+30<a||e.patrolMin-30>b,'Enemy near checkpoint '+f.id);
}
for(const i of m.interactives) assert(hasSupport(i.supportId,i.x,i.y),'Interactive support '+i.id);
for(const e of m.enemies) {
  assert(e.patrolMin<=e.x&&e.x<=e.patrolMax);
  if(e.supportId){
    const q=s.get(e.supportId);
    assert(q.type==='solid'&&hasSupport(e.supportId,e.x,e.y,18)&&e.patrolMin>=q.x+18&&e.patrolMax<=q.x+q.width-18,'Enemy support '+e.id);
  } else assert(e.anchor==='center'&&e.verticalAmplitude>=0&&e.y-e.verticalAmplitude>0&&e.y+e.verticalAmplitude<m.world.height,'Air enemy '+e.id);
}
const values={scintilla:10,nucleo:25,cristallo:50};
for(const q of m.pickups) {
  const b=s.get(q.supportId); assert(q.value===values[q.type]&&b&&b.type!=='movingOneWay'&&q.x>=b.x+10&&q.x<=b.x+b.width-10&&b.y-q.y===34,'Pickup '+q.id);
}
function energy(xs){return xs.reduce((a,q)=>a+q.value,0);}
const recharge=energy(m.pickups.filter(q=>m.staging.mega.rechargePickupIds.includes(q.id)));
assert(recharge>=m.staging.mega.costReference);
const v=m.staging.mega.viewportReference;
for(const id of m.staging.mega.enemyIds){
  const e=m.enemies.find(e=>e.id===id);assert(e&&e.patrolMin>=v.left&&e.patrolMax<=v.right&&e.y>=v.top&&e.y<=v.bottom,'Mega envelope '+id);
}
const memory=JSON.parse(fs.readFileSync(path.join(__dirname,'../story/interludes/forest-memory-03/manifest.json'),'utf8'));
assert(memory.afterScheme===m.id&&memory.plannedNextScheme==='forest-04'&&memory.scenes.reduce((n,x)=>n+x.duration,0)===memory.durationSeconds);
console.log(JSON.stringify({result:'PASS static only',entities:all.length,platforms:m.platforms.length,movers:dynamic.length,requiredFlames:m.flames.length,enemies:m.enemies.length,pickups:m.pickups.length,mainLight:energy(m.pickups.filter(x=>!x.optional)),optionalLight:energy(m.pickups.filter(x=>x.optional)),recharge,mainSupportsReachable:reachable.size,jumpCount:jumps.length,minMargin:Math.min(...jumps.map(j=>j.margin)),jumps},null,2));
async function engineContract(root) {
  const load=(rel)=>import(pathToFileURL(path.resolve(root,rel)).href);
  const {compileForestLevel}=await load('js/levels/compileForestLevel.js');
  const {createMover,updateMover}=await load('js/world/ForestTileset.js');
  const {isSafeRespawn}=await load('js/systems/Checkpoint.js');
  const {Camera}=await load('js/core/Camera.js');
  const l=compileForestLevel(m,{next:null});
  const near=(a,b)=>Math.abs(a-b)<0.001;
  assert.equal(l.id,m.id);assert.equal(l.flames.length,4);assert.equal(l.movers.length,2);
  assert.equal(l.platforms.length,m.platforms.length-dynamic.length+2,'Static platform count plus walls');
  for(const q of m.platforms.filter(p=>p.type!=='movingOneWay')){
    const c=l.platforms.find(c=>c.id===q.id);
    assert(c&&near(c.x,q.x)&&near(c.y,q.y)&&near(c.w,q.width),'Compiled collider '+q.id);
  }
  for(const def of l.movers){
    const q=s.get(def.id), mover=createMover(def);
    updateMover(mover,0); assert(near(mover.collider.x,q.x)&&near(mover.collider.y,q.y)&&near(mover.collider.w,q.width),'Mover start '+q.id);
    updateMover(mover,q.motion.periodSeconds/2); assert(near(mover.collider.x,q.motion.endX)&&near(mover.collider.y,q.y),'Mover end '+q.id);
    updateMover(mover,q.motion.periodSeconds); assert(near(mover.collider.x,q.x)&&near(mover.collider.y,q.y),'Mover return '+q.id);
  }
  for(const f of l.flames)assert(isSafeRespawn(f.checkpoint.x,f.checkpoint.y,{world:l.world,platforms:l.platforms, hazards:[],enemies:[]}),'Engine checkpoint geometric safety '+f.id);
  const cam=new Camera();cam.reset(120,702,l.world);const yGround=cam.y;cam.reset(2425,372,l.world);assert(cam.y<yGround&&cam.y>=0&&yGround<=l.world.height-cam.viewH,'Vertical camera');
  console.log('PASS engine contract: compiler, static colliders, mover endpoints/return, 4 geometric respawns, camera Y ('+yGround+' -> '+cam.y+'). Not a browser playtest.');
}
const i=process.argv.indexOf('--engine-root');
if(i>=0)engineContract(process.argv[i+1]).catch(e=>{console.error(e);process.exitCode=1;});

