import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WorldMapLife, sampleRoute, routePoint, revealFraction, FOREST_WATER, FOREST_LIGHTS } from '../js/render/WorldMapLife.js';
import { atlasPlacement, mountMapSkin, syncMapSkin } from '../js/render/WorldMapSkin.js';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ix = process.argv.indexOf('--engine-root');
const root = ix === -1 ? here : resolve(process.argv[ix + 1]);
const { buildMapProgress, containFit } = await import(pathToFileURL(resolve(root, 'js/worlds/WorldMapModel.js')));
const manifest = JSON.parse(readFileSync(resolve(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
const atlas = JSON.parse(readFileSync(resolve(root, 'assets/shared/menu/menu.json'), 'utf8'));
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('OK', name); }
const progress = (n, registered = 3) => buildMapProgress(manifest, {
  registeredSchemes: manifest.nodes.slice(0, registered),
  completedSchemeIds: manifest.nodes.slice(0, n).map(n => n.id),
});

// Small strict recording Canvas fixture: rejects non-finite geometry and unbalanced save/restore.
function recordingCtx() {
  const calls = []; let depth = 0;
  const methods = new Set(['save','restore','beginPath','closePath','moveTo','lineTo','quadraticCurveTo','stroke','fill','arc','ellipse','rect','clip','translate','rotate','setLineDash']);
  const validate = args => { for (const a of args.flat(Infinity)) if (typeof a === 'number') assert(Number.isFinite(a)); };
  const ctx = new Proxy({}, {
    set(_, key, value) { validate([value]); calls.push([key, typeof value === 'object' ? '<gradient>' : value]); return true; },
    get(_, key) {
      if (key === 'createRadialGradient') return (...args) => { validate(args); calls.push([key, ...args]); return { addColorStop: (...a) => {validate(a); calls.push(['stop',...a]);} }; };
      if (!methods.has(key)) throw new Error(`Unknown canvas method: ${String(key)}`);
      return (...args) => { validate(args); if (key === 'save') depth++; if (key === 'restore') assert(--depth >= 0); calls.push([key,...args]); };
    },
  });
  return { ctx, calls, balanced: () => assert.equal(depth,0) };
}

for (const [w,h] of [[960,540],[1280,720],[720,405],[480,270],[320,180]]) {
  const fit = containFit(w,h,manifest.background.width,manifest.background.height);
  for (const route of manifest.routes) test(`${route.from} route geometry ${w}x${h}`, () => {
    const path = sampleRoute(route.points, fit);
    const first = route.points[0], last = route.points.at(-1);
    const expected = p => ({ x: fit.left + p[0] * fit.width, y: fit.top + p[1] * fit.height });
    assert.deepEqual(routePoint(path,0),expected(first));
    const end = routePoint(path,1e9), target = expected(last);
    assert(Math.hypot(end.x-target.x,end.y-target.y)<1e-8);
    assert(path.total>0); assert(path.points.every((p,i) => !i || p.d>=path.points[i-1].d));
    for(let i=0;i<100;i++) {const p=routePoint(path,path.total*i/100);assert(Number.isFinite(p.x)&&Number.isFinite(p.y));}
  });
}
const fit = containFit(960,540,manifest.background.width,manifest.background.height);
test('real progress states unchanged / unregistered planned remain unlit', () => {
  const p=progress(3);assert.equal(p.completedCount,3);assert.equal(p.nodes[3].status,'planned');
  assert.equal(p.routes.filter(r=>r.lit).length,2);
  assert.equal(p.routes[2].lit,false);
  const raw=JSON.stringify(p);const fx=new WorldMapLife();fx.sync(p,0);
  const rec=recordingCtx();fx.drawRoutes(rec.ctx,fit,3,false);rec.balanced();assert.equal(JSON.stringify(p),raw);
});
test('only newly lit route reveals; persists across repeated sync; no reveal on first opening', () => {
  const fx=new WorldMapLife(); const p1=progress(1);fx.sync(p1,0);assert.equal(fx.reveals.size,0);
  const p2=progress(2);fx.sync(p2,5);assert.equal(fx.reveals.size,1);
  const key='forest-02>forest-03';assert.equal(fx.reveals.get(key),5);
  fx.sync(p2,5.5);assert.equal(fx.reveals.get(key),5);assert.equal(revealFraction(5,5),0);
  assert(Math.abs(revealFraction(5,5.575)-.5)<1e-8);assert.equal(revealFraction(5,7),1);assert.equal(revealFraction(5,5,true),1);
  const rec=recordingCtx();fx.drawRoutes(rec.ctx,fit,7,false);rec.balanced();assert.equal(fx.reveals.size,0);
});
test('reset and world change remove pending light; never authorize a node', () => {
  const fx=new WorldMapLife();fx.sync(progress(0),0);fx.sync(progress(1),5);assert.equal(fx.reveals.size,1);
  fx.sync(progress(0),5.2);assert.equal(fx.reveals.size,0);assert.equal(fx.previous.get('forest-01>forest-02'),false);
  fx.sync({...progress(1),worldId:'other'},6);assert.equal(fx.reveals.size,0);
  const rec=recordingCtx();fx.drawEnvironment(rec.ctx,fit,9,false);assert.equal(rec.calls.length,0);
});
test('forest anchors within map and real node ids', () => {
  for(const a of FOREST_WATER)assert(a.x-a.w>0 && a.x+a.w<1 && a.y>0 && a.y+a.h<1);
  for(const a of FOREST_LIGHTS)assert(a.x>=0&&a.x<=1&&a.y>=0&&a.y<=1&&manifest.nodes.some(n=>n.id===a.node));
});
function render(fx,p,clock,reduced) {
  const rec=recordingCtx();fx.drawEnvironment(rec.ctx,fit,clock,reduced);fx.drawRoutes(rec.ctx,fit,clock,reduced);
  for (const node of p.nodes) {
    const pos={x:fit.left+node.x*fit.width,y:fit.top+node.y*fit.height};
    fx.drawNodeAura(rec.ctx,node,pos,fit,clock,reduced,58);
    fx.drawSelection(rec.ctx,node,pos,fit,clock,reduced,58);
  }
  rec.balanced();return rec.calls;
}
for(const n of [0,1,2,3,10]) test(`canvas finite/balanced; static reduced motion and changing normal motion, ${n} completed`,()=>{
  const p=progress(n,n===10?10:3), fx=new WorldMapLife();fx.sync(p,0);
  assert.deepEqual(render(fx,p,1,true),render(fx,p,10,true));
  assert.notDeepEqual(render(fx,p,1,false),render(fx,p,1.8,false));
});
test('locked/planned selection no aura and no gold orbit',()=>{
  const fx=new WorldMapLife();const rec=recordingCtx(),node=progress(0).nodes[3];
  fx.drawNodeAura(rec.ctx,node,{x:10,y:10},fit,0,false);assert.equal(rec.calls.length,0);
  fx.drawSelection(rec.ctx,node,{x:10,y:10},fit,1,false);rec.balanced();
  assert(!JSON.stringify(rec.calls).includes('#fff4cc'));
});
test('original atlas dimensions, valid crop placement',()=>{
  assert.equal(atlas.atlas.width,1536);assert.equal(atlas.atlas.height,1024);
  for (const rect of Object.values(atlas.frames)) { const p=atlasPlacement(rect);assert(p.size.includes('%'));assert(p.position.includes('%'));assert(!JSON.stringify(p).includes('NaN')); }
});
test('DOM skin mounts once and syncs current node / progress without changing buttons',()=>{
  const doc={createElement:()=>new Element()};
  class Element {
    constructor(){this.ownerDocument=doc;this.children=[];this.dataset={};this.attrs={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.classList={add:(s)=>{this.className=(this.className||'')+' '+s}};}
    append(...items){this.children.push(...items)} prepend(...items){this.children.unshift(...items)} replaceChildren(){this.children=[]}
    setAttribute(k,v){this.attrs[k]=v}
    querySelectorAll(sel){const cls=sel.slice(1);return this.children.flatMap(n=>[...(String(n.className||'').split(' ').includes(cls)?[n]:[]),...n.querySelectorAll(sel)])}
    querySelector(sel){return this.querySelectorAll(sel)[0]||null}
  }
  const rootEl=new Element(), panel=new Element(), heading=new Element(), nodes=new Element();
  panel.className='wm-panel';heading.className='wm-heading';nodes.className='wm-nodes';
  rootEl.append(panel,heading,nodes);
  const ui={back:new Element(),play:new Element(),memory:new Element(),nodes};
  ui.play.disabled=false;ui.play.textContent='Rigioca';ui.memory.hidden=true;
  const p=progress(2);
  for(const node of p.nodes){const el=new Element();el.className='wm-node';el.dataset.nodeId=node.id;nodes.append(el)}
  mountMapSkin(rootEl,ui);mountMapSkin(rootEl,ui);syncMapSkin(rootEl,ui,p,p.nodes[1]);
  assert.equal(panel.querySelectorAll('.wm-panel-atlas').length,1);assert.equal(panel.querySelectorAll('.wm-panel-slice').length,9);
  assert.equal(rootEl.querySelector('.wm-seeds').children.length,10);
  assert.equal(rootEl.querySelector('.wm-seeds').children[0].dataset.state,'completed');
  assert.equal(rootEl.querySelector('.wm-seeds').children[3].dataset.state,'planned');
  assert.equal(panel.dataset.status,'completed');assert.equal(nodes.children[1].attrs['aria-pressed'],'true');
  assert.equal(ui.play.disabled,false);assert.equal(ui.play.textContent,'Rigioca');assert.equal(ui.memory.hidden,true);
  syncMapSkin(rootEl,ui,p,p.nodes[4]);assert.equal(panel.dataset.status,'planned');assert.equal(nodes.children[1].attrs['aria-pressed'],'false');
});
console.log(`\n${passed} checks passed — pure geometry, actual manifest/model and recorded drawing commands (not a browser visual test).`);
