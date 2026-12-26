/* EMBERFALL — timing + drawing helper; gameplay FSM remains in the engine. */
(function(root){
  "use strict";
  function sample(asset,state,elapsed){
    const a=asset.animations[state];if(!a)throw Error("Unknown animation: "+state);
    const n=a.frames.length,d=Math.max(.001,a.duration),t=Math.max(0,Number(elapsed)||0),done=!a.loop&&t>=d;
    const p=a.loop?(t%d)/d:Math.min(1,t/d);
    const idx=Math.min(n-1,Math.floor(p*n));
    const index=a.frames[idx];return{index,frame:asset.frames[index],progress:p,done,state};
  }
  function draw(ctx,img,asset,state,elapsed,x,y,scale=asset.worldScale){
    const s=sample(asset,state,elapsed),f=s.frame,[sx,sy,sw,sh]=f.rect;
    if(img&&img.complete&&img.naturalWidth)ctx.drawImage(img,sx,sy,sw,sh,x-f.pivot.x*scale,y-f.pivot.y*scale,sw*scale,sh*scale);
    return s;
  }
  // Debug hints only; never use these to apply damage directly.
  function debugShapes(asset,state,frameIndex){
    const b=asset.behavior,out=[];
    if(b.kind==="one-way-platform"&&state!=="broken"&&(state!=="collapse"||frameIndex<b.disableCenterOnFrame))out.push({...b.centralSupport,kind:"surface"});
    if(b.kind==="periodic-hazard"){
      out.push({...b.base,kind:"base"});
      const height=b.visibleHeightByFrame[frameIndex]||0;
      if(["emerge","extended","retract"].includes(state)&&height>b.tipInset)for(const cx of b.spikeCentersX)out.push({kind:"hazard",x:cx-b.spikeWidth/2,y:b.spikeSocketY-height+b.tipInset,w:b.spikeWidth,h:height-b.tipInset});
    }
    if(b.kind==="beam-switch"){const t=b.target;out.push({kind:"target",x:t.cx-t.rx,y:t.cy-t.ry,w:t.rx*2,h:t.ry*2,ellipse:true})}
    if(b.kind==="linked-gate"&&state!=="open"&&(state!=="opening"||frameIndex<b.unlockOnFrame))out.push({...b.closedBlock,kind:"block"});
    return out;
  }
  const api={sample,draw,debugShapes};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.EmberInteractiveAnimator=api;
})(typeof globalThis!=="undefined"?globalThis:this);
