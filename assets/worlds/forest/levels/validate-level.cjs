const fs=require("node:fs"),assert=require("node:assert/strict");
const m=JSON.parse(fs.readFileSync(__dirname+"/forest-01.json","utf8")),p=m.referencePhysics;
const supports=new Map(m.platforms.map(x=>[x.id,x]));
for(const i of m.interactives)if(i.virtualSupport)supports.set(i.virtualSupport.id,i.virtualSupport);
const all=[...m.platforms,...m.interactives,...m.pickups,...m.enemies,...m.flames,...m.decorations,m.exit],ids=new Set();
for(const e of all){assert(!ids.has(e.id),"duplicate ID "+e.id);ids.add(e.id);assert(e.x>=0&&e.x<=m.world.width&&e.y>=0&&e.y<=m.world.height,"bounds "+e.id)}
for(const s of supports.values())assert(s.width>0&&s.x+s.width<=m.world.width+1e-6,"support bounds "+s.id);
const riseMax=p.jumpImpulse**2/(2*p.gravity),rangeMax=p.runSpeed*2*Math.abs(p.jumpImpulse)/p.gravity;
const jumpRows=[];
for(const l of m.routeLinks){
  const a=supports.get(l.from),b=supports.get(l.to);assert(a&&b,"missing link support");
  const rise=a.y-b.y,gap=Math.max(0,b.x-(a.x+a.width),a.x-(b.x+b.width));
  const discriminant=p.jumpImpulse**2-2*p.gravity*rise;assert(discriminant>=0,l.from+"→"+l.to+" exceeds jump apex");
  const t=(Math.abs(p.jumpImpulse)+Math.sqrt(discriminant))/p.gravity,available=p.runSpeed*t,required=gap+2*p.footMargin;
  assert(available>=required,"insufficient jump margin "+l.from+"→"+l.to);
  jumpRows.push({from:l.from,to:l.to,kind:l.kind,gap:Math.round(gap),rise,available:Math.round(available),required:Math.round(required),margin:Math.round(available-required)});
}
function supportAt(id,x,y,margin=0){const s=supports.get(id);return s&&x>=s.x+margin&&x<=s.x+s.width-margin&&Math.abs(y-s.y)<.01}
assert(supportAt(m.spawn.supportId,m.spawn.x,m.spawn.y,p.footMargin),"unsafe initial support");
for(const f of m.flames){
  assert(supportAt(f.supportId,f.x,f.y),"flame off ground");
  assert(supportAt(f.supportId,f.checkpoint.x,f.checkpoint.y,p.footMargin),"checkpoint geometric support");
  const [a,b]=f.checkpoint.safeZone,s=supports.get(f.supportId);
  assert(a>=s.x&&b<=s.x+s.width&&f.checkpoint.x>=a&&f.checkpoint.x<=b);
  for(const e of m.enemies.filter(e=>e.supportId===f.supportId))assert(e.patrolMax+30<a||e.patrolMin-30>b,"enemy near checkpoint "+f.id);
}
assert(supportAt(m.exit.supportId,m.exit.x,m.exit.y,p.footMargin),"exit not supported");
assert.deepEqual(m.exit.requiredFlameIds,m.flames.filter(x=>x.required).map(x=>x.id));
for(const e of m.enemies)if(e.supportId){assert(supportAt(e.supportId,e.x,e.y),"enemy position");const s=supports.get(e.supportId);assert(e.patrolMin>=s.x+18&&e.patrolMax<=s.x+s.width-18&&e.x>=e.patrolMin&&e.x<=e.patrolMax,"enemy patrol")}
const values={scintilla:10,nucleo:25,cristallo:50};
for(const q of m.pickups){assert(q.value===values[q.type],"pickup value");if(!q.supportId.startsWith("jump:")){const s=supports.get(q.supportId);assert(s&&q.x>=s.x&&q.x<=s.x+s.width&&q.y<s.y&&s.y-q.y<=riseMax+40,"pickup geometry "+q.id)}else{const [,from,to]=q.supportId.split(":"),a=supports.get(from),b=supports.get(to);assert(a&&b&&q.x>=a.x+a.width&&q.x<=b.x&&q.y>=a.y-riseMax-40,"jump pickup "+q.id)}}
const energy=(xs)=>xs.reduce((a,q)=>a+q.value,0),mainEnergy=energy(m.pickups.filter(q=>!q.optional)),optionalEnergy=energy(m.pickups.filter(q=>q.optional));
const recharge=energy(m.pickups.filter(q=>m.staging.mega.rechargePickupIds.includes(q.id)));
assert(recharge>=m.staging.mega.costReference,"not enough recharge");
for(const id of m.staging.mega.enemyIds){const e=m.enemies.find(q=>q.id===id),v=m.staging.mega.viewportReference;assert(e.patrolMin>=v.left&&e.patrolMax<=v.right&&e.y>=v.top&&e.y<=v.bottom,"enemy not within nominal mega viewport")}
const mandatoryEdges=m.routeLinks.filter(l=>["main","recovery"].includes(l.kind)&&l.from!=="bridge-center"&&l.to!=="bridge-center");
const reachable=new Set(["g01"]);let changed=true;while(changed){changed=false;for(const l of mandatoryEdges)if(reachable.has(l.from)&&!reachable.has(l.to)){reachable.add(l.to);changed=true}}
assert(reachable.has("g07"),"route breaks if bridge collapsed");for(const f of m.flames)assert(reachable.has(f.supportId),"flame requires optional puzzle");
const intro=m.startingEnergy+energy(m.pickups.filter(q=>!q.optional&&q.x<=535)),beam=m.startingEnergy+energy(m.pickups.filter(q=>!q.optional&&q.x<=1365));
const report=[
 "# EMBERFALL — Verifica geometrica preliminare",
 "",
 "**Non è un playtest della fisica reale.** Controllo dati, appoggi, salti teorici a velocità costante, margine geometrico nominale, presenza di percorsi alternativi ed economia dei frammenti. Non verifica accelerazione, ostacoli durante le traiettorie, collisioni dinamiche, camera reale o difficoltà percepita.",
 "",
 "- Apice teorico: "+riseMax.toFixed(1)+" px; distanza teorica stessa quota: "+rangeMax.toFixed(1)+" px; margine per bordo: "+p.footMargin+" px.",
 "- "+m.platforms.length+" piattaforme (inclusa una mobile), "+m.interactives.length+" interattivi, "+m.pickups.length+" pickup, "+m.enemies.length+" nemici, "+m.flames.length+" fiammelle.",
 "- Risorse sul percorso principale: "+mainEnergy+" unità; deviazioni: "+optionalEnergy+"; totale potenziale: "+(mainEnergy+optionalEnergy)+" (non simultaneo, cap 400).",
 "- Energia iniziale + pickup nominali prima del primo incontro: "+intro+"; prima del raggio: "+beam+" (senza spese/danni).",
 "- Riserva immediata prima del coro: "+recharge+" (mega onda di riferimento 80, nessun obbligo di usarla).",
 "- Checkpoint: supporti, margini e intervalli di pattuglia terrestri controllati. Spawn sicuro reale da validare nel motore.",
 "- Percorso con il ponte già crollato: connesso tramite bridgeRecovery. Fiammelle raggiungibili senza il ramo opzionale.",
 "- Inquadratura mega di riferimento contiene tutti e quattro i nemici e i loro intervalli orizzontali; la camera effettiva può differire.",
 "",
 "| Da | A | Tipo | Gap | Salita | Portata teorica | Gap + margini | Margine residuo |",
 "|---|---|---|---:|---:|---:|---:|---:|",
 ...jumpRows.map(r=>"| "+[r.from,r.to,r.kind,r.gap,r.rise,r.available,r.required,r.margin].join(" | ")+" |"),
 "",
 "Tutti i controlli sopra superati. Rami facoltativi: verificare l'apertura reale del varco, la quota della pianta fotosensibile, la traiettoria della piattaforma mobile e il bypass delle spine. Non modificare la fisica per forzare il layout: adeguare il layout se l'engine diverge."
].join("\n");
fs.writeFileSync(__dirname+"/VERIFICA_GEOMETRICA.md",report);
console.log("PASS: "+all.length+" unique entities, "+jumpRows.length+" nominal jump links, checkpoint geometry, "+recharge+" recharge, bridge fallback.");
