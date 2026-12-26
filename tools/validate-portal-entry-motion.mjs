/** Independent Node verification; run from project root:
 * node tools/validate-portal-entry-motion.mjs
 * optional --engine-root D:\work\emberfall when package is not yet installed.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {portalEntryGeometry,portalEntryContact,createPortalEntryMotion,samplePortalEntryMotion,advancePortalEntryMotion} from '../js/portals/PortalEntryMotion.js';
const flag=process.argv.indexOf('--engine-root');
const root=flag>=0?path.resolve(process.argv[flag+1]):path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/worlds/forest/portals/portal.json'),'utf8'));
const importFrom=(file)=>import(pathToFileURL(path.join(root,file)).href);
const levels=[];
for (let i=1;i<=3;i++){
  const id='forest0'+i;
  levels.push((await importFrom('js/levels/'+id+'.js'))[id]);
}
const approx=(a,b)=>Math.abs(a-b)<1e-7;
let checks=0;
for(const level of levels){
  const portal=level.portal, g=portalEntryGeometry(portal,manifest);
  assert(approx(g.trigger.x+g.trigger.w/2,portal.x),'trigger center inside arc');checks++;
  const ground=level.platforms.find(q=>q.id===level.portal.supportId);
  assert(ground&&g.trigger.x>=ground.x&&g.trigger.x+g.trigger.w<=ground.x+ground.w,'trigger supported');checks++;
  const oldMarker=portal.x-manifest.frames[0].pivot.x*portal.scale-8-28;
  const body=(center,feet=portal.y,grounded=true,facing=1)=>({x:center-14,y:feet-36,w:28,h:36,grounded,facing});
  assert(!portalEntryContact(body(oldMarker),portal,manifest),'remote circle cannot trigger');checks++;
  assert(!portalEntryContact(body(portal.x,portal.y-35,false),portal,manifest),'air crossing cannot trigger');checks++;
  assert(!portalEntryContact(body(g.trigger.x-1),portal,manifest),'mere body edge cannot trigger');checks++;
  assert(!portalEntryContact(body(portal.x,portal.y-20,true),portal,manifest),'wrong foot height');checks++;
  assert(portalEntryContact(body(portal.x),portal,manifest),'center grounded inside gateway');checks++;
  for(const sign of [-1,1]){
    const center=portal.x+sign*g.trigger.w*.45;
    for(const hz of [30,60,144]){
      const motion=createPortalEntryMotion(body(center,portal.y,true,-sign),portal,manifest);
      assert(motion,'motion created');
      let pose=samplePortalEntryMotion(motion), absorbed=0, arrived=0;
      assert(approx(pose.feetX,center)&&approx(pose.feetY,portal.y)&&pose.scale===1&&pose.alpha===1,'continuous start');
      assert(!samplePortalEntryMotion(motion,motion.approachSeconds/2).arrived,'no early finish');
      const edge=samplePortalEntryMotion(motion,motion.approachSeconds);
      assert(edge.portalClip==='entering'&&approx(edge.feetX,portal.x)&&approx(edge.feetY,g.thresholdFeetY)&&edge.alpha===1,'walk reaches doorway before absorption');
      let previous=pose;
      for(let f=0;f<Math.ceil((motion.duration+1)*hz);f++){
        pose=advancePortalEntryMotion(motion,1/hz);
        absorbed+=Number(pose.justAbsorbed);arrived+=Number(pose.justArrived);
        assert(pose.scale>=.18-1e-8&&pose.scale<=1&&pose.alpha>=0&&pose.alpha<=1,'bounded pose');
        assert(Math.abs(pose.feetX-portal.x)<=Math.abs(previous.feetX-portal.x)+1e-7,'approach monotonic');
        assert(pose.alpha<=previous.alpha+1e-7,'no alpha rebound');
        previous=pose;
      }
      assert.equal(absorbed,1,'activation one-shot');assert.equal(arrived,1,'arrival one-shot');
      assert(pose.arrived&&approx(pose.feetX,portal.x)&&approx(pose.feetY,g.vortexFeetY)&&pose.alpha===0,'real arrival into center');
      assert(g.aperture.rx>0&&g.aperture.ry>0&&Math.abs(pose.feetY-g.aperture.y)<g.aperture.ry,'end inside aperture');
      checks++;
    }
  }
  console.log(level.schemeId+': verified supported trigger, left/right, grounded only, 30/60/144 Hz, one shot.');
}
const fallback=portalEntryGeometry({x:300,y:200},null);
assert(fallback&&fallback.trigger.w>0,'missing manifest geometry falls back');
assert(!portalEntryContact({x:0,y:0,w:28,h:36,grounded:false},{x:0,y:36},null),'fallback remains gated by grounded contact');
console.log('PASS '+(checks+2)+' independent checks of motion/geometry. NOT a browser/render integration test.');

