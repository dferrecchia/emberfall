/**
 * Portal entry geometry and deterministic cinematic choreography.
 * Designed for the current forest-portal atlas. No canvas, audio, input,
 * progression, or physics side effects. Integration owns those systems.
 */
const clamp01 = n => Math.max(0, Math.min(1, n));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = t => { t=clamp01(t); return t*t*(3-2*t); };
const easeOut = t => 1-(1-clamp01(t))**2;
const positive = (n, fallback) => Number.isFinite(n) && n>0 ? n : fallback;

export const PORTAL_ENTRY_DEFAULTS = Object.freeze({
  approachSeconds: 0.30,
  absorbSeconds: 0.68,
  fadeSeconds: 0.92,
  bodyHeight: 36,
  footTolerance: 6,
  // Source-pixel offsets from the ground pivot, scaled exactly like the atlas.
  thresholdFeetY: -30,
  vortexFeetY: -104,
  apertureY: -107,
  apertureRadiusX: 54,
  apertureRadiusY: 73,
});

export function portalEntryGeometry(portal, manifest, bodyHeight=PORTAL_ENTRY_DEFAULTS.bodyHeight) {
  const scale=positive(portal?.scale,positive(manifest?.worldScale,0.74));
  const x=portal?.x, y=portal?.supportY??portal?.y;
  if (!Number.isFinite(x)||!Number.isFinite(y)) return null;
  const entry=manifest?.entryTrigger;
  const ext=manifest?.entryPresentation || {};
  const triggerX=Number.isFinite(entry?.x)?entry.x:-46;
  const triggerW=positive(entry?.w,92);
  const height=Math.max(44,positive(bodyHeight,36)+8);
  const threshold=Number.isFinite(ext.thresholdFeetY)?ext.thresholdFeetY:PORTAL_ENTRY_DEFAULTS.thresholdFeetY;
  const vortex=Number.isFinite(ext.vortexFeetY)?ext.vortexFeetY:PORTAL_ENTRY_DEFAULTS.vortexFeetY;
  const apertureY=Number.isFinite(ext.apertureY)?ext.apertureY:PORTAL_ENTRY_DEFAULTS.apertureY;
  return {
    scale, x, groundY:y,
    // Activation rectangle at the physical doorway. No remote floor target.
    trigger:{ x:x+triggerX*scale, y:y-height, w:triggerW*scale, h:height },
    thresholdFeetY:y+threshold*scale,
    vortexFeetY:y+vortex*scale,
    aperture:{
      x,y:y+apertureY*scale,
      rx:positive(ext.apertureRadiusX,PORTAL_ENTRY_DEFAULTS.apertureRadiusX)*scale,
      ry:positive(ext.apertureRadiusY,PORTAL_ENTRY_DEFAULTS.apertureRadiusY)*scale,
    },
  };
}

/** Grounded center enters the opening; mere edge or airborne contact is not entry. */
export function portalEntryContact(ember, portal, manifest) {
  if(!ember || !portal || ember.grounded!==true) return false;
  const box=ember.hitbox?ember.hitbox():ember;
  if(!box || ![box.x,box.y,box.w,box.h].every(Number.isFinite) || box.w<=0 || box.h<=0) return false;
  const g=portalEntryGeometry(portal,manifest,box.h);
  if(!g) return false;
  const center=box.x+box.w/2, feet=box.y+box.h;
  return center>=g.trigger.x && center<=g.trigger.x+g.trigger.w
    && Math.abs(feet-g.groundY)<=PORTAL_ENTRY_DEFAULTS.footTolerance;
}

export function createPortalEntryMotion(ember, portal, manifest) {
  if(!portalEntryContact(ember,portal,manifest)) return null;
  const box=ember.hitbox?ember.hitbox():ember;
  const g=portalEntryGeometry(portal,manifest,box.h);
  const startX=box.x+box.w/2, startFeetY=box.y+box.h;
  const direction=Math.abs(g.x-startX)>1 ? Math.sign(g.x-startX) : (ember.facing<0?-1:1);
  const approachSeconds=PORTAL_ENTRY_DEFAULTS.approachSeconds;
  const absorbSeconds=positive(manifest?.animations?.entering?.duration,PORTAL_ENTRY_DEFAULTS.absorbSeconds);
  return { geometry:g,startX,startFeetY,direction,approachSeconds,absorbSeconds,
    duration:approachSeconds+absorbSeconds,elapsed:0,absorbAnnounced:false,arrivedAnnounced:false };
}

/** Pure pose; base sprite pivot = feet. Alpha and scale never change physics dimensions. */
export function samplePortalEntryMotion(motion, at=motion?.elapsed) {
  if(!motion) return null;
  const g=motion.geometry, t=Math.max(0,Math.min(motion.duration,Number.isFinite(at)?at:0));
  const reached=t>=motion.approachSeconds;
  const approachT=clamp01(t/motion.approachSeconds);
  const absorptionT=clamp01((t-motion.approachSeconds)/motion.absorbSeconds);
  const a=smooth(absorptionT);
  const footStep=smooth((approachT-0.25)/0.75);
  const done=t>=motion.duration;
  const alpha=1-smooth((absorptionT-0.18)/0.82);
  return {
    elapsed:t, phase:done?'arrived':reached?'absorb':'approach',
    feetX:reached?g.x:mix(motion.startX,g.x,easeOut(approachT)),
    feetY:reached?mix(g.thresholdFeetY,g.vortexFeetY,a):mix(motion.startFeetY,g.thresholdFeetY,footStep),
    facing:motion.direction,
    scale:mix(1,0.18,a),alpha,
    // Hold normal open animation during approach, then play all entering frames.
    portalClip:reached?'entering':'open',
    portalClipTime:reached?Math.min(motion.absorbSeconds,t-motion.approachSeconds):t,
    absorbProgress:absorptionT,
    // A small local veil; never a full-screen flash.
    veilAlpha:done?0:0.36*Math.sin(Math.PI*absorptionT),
    arrived:done,
  };
}

export function advancePortalEntryMotion(motion, dt) {
  if(!motion) return null;
  const delta=Number.isFinite(dt)?Math.max(0,dt):0;
  // Snap insignificant floating-point remainder; 30/60/144 Hz produce same endpoint.
  motion.elapsed=Math.min(motion.duration,motion.elapsed+delta);
  if(motion.duration-motion.elapsed<1e-8) motion.elapsed=motion.duration;
  if(motion.approachSeconds-motion.elapsed>0&&motion.approachSeconds-motion.elapsed<1e-8) motion.elapsed=motion.approachSeconds;
  const pose=samplePortalEntryMotion(motion);
  const justAbsorbed=pose.phase!=='approach'&&!motion.absorbAnnounced;
  const justArrived=pose.arrived&&!motion.arrivedAnnounced;
  if(justAbsorbed) motion.absorbAnnounced=true;
  if(justArrived) motion.arrivedAnnounced=true;
  return {...pose,justAbsorbed,justArrived};
}

