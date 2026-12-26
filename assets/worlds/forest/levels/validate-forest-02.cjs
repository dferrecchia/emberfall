/* Static geometry checks for forest-02. Run: node assets/worlds/forest/levels/validate-forest-02.cjs */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'forest-02.json'), 'utf8'));
const p = m.referencePhysics, s = new Map(m.platforms.map(x => [x.id,x]));
const all = [...m.platforms, ...m.interactives, ...m.pickups, ...m.enemies, ...m.flames, ...m.decorations, m.exit];
const ids = new Set();
for (const e of all) {
  assert(!ids.has(e.id), 'Duplicate ID '+e.id); ids.add(e.id);
  assert(Number.isFinite(e.x) && Number.isFinite(e.y) && e.x >= 0 && e.x <= m.world.width && e.y >= 0 && e.y <= m.world.height, 'Bounds '+e.id);
}
assert(m.id === 'forest-02' && m.worldId === 'forest' && m.startingEnergy === 50);
assert(m.world.width === 5160 && m.world.height === 720);
assert(m.platforms.every(q => q.width > 0 && q.height > 0 && q.x+q.width <= m.world.width && q.y+q.height <= m.world.height), 'Platform bounds');
const hasSupport = (id,x,y,margin=0) => {
  const q = s.get(id); return q && x >= q.x+margin && x <= q.x+q.width-margin && y === q.y;
};
const jump = (a,b) => {
  const rise = a.y-b.y, gap = Math.max(0,b.x-(a.x+a.width),a.x-(b.x+b.width));
  const d = p.jumpImpulse**2-2*p.gravity*rise; assert(d >= 0, 'Rise '+a.id+' to '+b.id);
  const reach = p.runSpeed*(Math.abs(p.jumpImpulse)+Math.sqrt(d))/p.gravity;
  const required = gap+2*p.footMargin;
  assert(reach >= required, 'Jump margin '+a.id+' to '+b.id);
  return {from:a.id,to:b.id,gap,rise,reach:Math.round(reach),margin:Math.round(reach-required)};
};
const jumps = [], main = m.routeLinks.filter(l => l.kind==='main');
for (const l of m.routeLinks) {
  assert(s.has(l.from) && s.has(l.to), 'Route support');
  jumps.push(jump(s.get(l.from),s.get(l.to)));
}
for(const l of main) jumps.push(jump(s.get(l.to),s.get(l.from)));
const reachable = new Set([m.spawn.supportId]);
for(let changed=true;changed;) {
  changed=false;
  for(const l of main) if(reachable.has(l.from)&&!reachable.has(l.to)){reachable.add(l.to);changed=true;}
}
assert(hasSupport(m.spawn.supportId,m.spawn.x,m.spawn.y,p.footMargin),'spawn');
assert(m.flames.length===3);
assert.deepEqual(m.exit.requiredFlameIds,m.flames.filter(f=>f.required).map(f=>f.id));
assert(hasSupport(m.exit.supportId,m.exit.x,m.exit.y,p.footMargin) && reachable.has(m.exit.supportId),'exit');
for(const f of m.flames) {
  const q=s.get(f.supportId), [a,b]=f.checkpoint.safeZone;
  assert(q.type==='solid'&&reachable.has(f.supportId)&&hasSupport(f.supportId,f.x,f.y,18)&&hasSupport(f.supportId,f.checkpoint.x,f.checkpoint.y,18), 'Flame/checkpoint support');
  assert(a>=q.x+18 && b<=q.x+q.width-18 && f.checkpoint.x>=a && f.checkpoint.x<=b);
  for(const e of m.enemies) assert(e.patrolMax+30<a || e.patrolMin-30>b,'Enemy near checkpoint '+f.id);
  for(const i of m.interactives.filter(i=>['bramble','shadow-spikes','root-gate'].includes(i.type))) assert(i.x<a-65||i.x>b+65,'Hazard near checkpoint '+f.id);
}
for(const i of m.interactives) {
  assert(hasSupport(i.supportId,i.x,i.y), 'Interactive support '+i.id);
  if(i.type==='light-sigil') assert(m.interactives.some(g=>g.id===i.gateId&&g.type==='root-gate'&&g.linkedSigilId===i.id&&g.optional),'Sigil link');
}
for(const e of m.enemies) {
  assert(e.patrolMin <= e.x && e.x <= e.patrolMax);
  if(e.supportId){
    const q=s.get(e.supportId);
    assert(hasSupport(e.supportId,e.x,e.y,18) && e.patrolMin >= q.x+18 && e.patrolMax <= q.x+q.width-18,'Enemy support '+e.id);
  } else assert(e.anchor==='center' && e.verticalAmplitude>=0 && e.y-e.verticalAmplitude>0 && e.y+e.verticalAmplitude<m.world.height,'Air enemy '+e.id);
}
const values={scintilla:10,nucleo:25,cristallo:50};
for(const q of m.pickups) {
  const b=s.get(q.supportId); assert(q.value===values[q.type] && b && q.x>=b.x+10 && q.x<=b.x+b.width-10 && b.y-q.y===34,'Pickup '+q.id);
}
function energy(xs){return xs.reduce((a,q)=>a+q.value,0);}
const recharge=energy(m.pickups.filter(q=>m.staging.mega.rechargePickupIds.includes(q.id)));
assert(recharge>=m.staging.mega.costReference);
const v=m.staging.mega.viewportReference;
for(const id of m.staging.mega.enemyIds){
  const e=m.enemies.find(e=>e.id===id); assert(e && e.patrolMin>=v.left && e.patrolMax<=v.right && e.y>=v.top && e.y<=v.bottom,'Mega envelope '+id);
}
const memory=JSON.parse(fs.readFileSync(path.join(__dirname,'../story/interludes/forest-memory-02/manifest.json'),'utf8'));
assert(memory.afterScheme===m.id && memory.plannedNextScheme==='forest-03' && memory.scenes.reduce((n,x)=>n+x.duration,0)===memory.durationSeconds);
console.log(JSON.stringify({result:'PASS static only',entities:all.length,platforms:m.platforms.length,requiredFlames:m.flames.length,enemies:m.enemies.length,pickups:m.pickups.length,mainLight:energy(m.pickups.filter(x=>!x.optional)),optionalLight:energy(m.pickups.filter(x=>x.optional)),recharge,mainGapMax:Math.max(...main.map(l=>jump(s.get(l.from),s.get(l.to)).gap)),jumpCount:jumps.length,minMargin:Math.min(...jumps.map(j=>j.margin)),jumps},null,2));

