/* EMBERFALL — animated title scene. Reuses Ember's existing idle frames. */
(function(root){
  "use strict";
  function create(host,{backgroundSrc,heroSrc,heroManifest,heroForm=1,reducedMotion=false,anchor={x:.746,y:.735}}={}){
    const doc=host.ownerDocument,win=doc.defaultView||window,canvas=doc.createElement("canvas"),ctx=canvas.getContext("2d");
    canvas.setAttribute("aria-hidden","true");host.append(canvas);
    const bg=new Image(),hero=new Image();let W=0,H=0,dpr=1,running=false,raf=0,clock=0,last=0,disposed=false;
    const sheet=heroManifest?.lightForms?.[String(heroForm)],frames=heroManifest?.sheets?.[sheet]?.frames??[],idle=heroManifest?.animations?.idle??{frames:[0],fps:6};
    const heroHeight=Math.max(1,...idle.frames.map(i=>frames[i]?.bodyBounds?.h||frames[i]?.h||256));
    const motes=Array.from({length:34},(_,i)=>({x:(i*97.47%100)/100,y:(i*33.19%100)/100,r:.5+(i%5)*.24,phase:i*2.39}));
    function resize(){
      if(disposed)return;const r=host.getBoundingClientRect();W=r.width;H=r.height;if(W<=0||H<=0)return;
      dpr=Math.min(win.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(W*dpr));canvas.height=Math.max(1,Math.round(H*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw();
    }
    function draw(){
      if(!W||!H||disposed)return;ctx.fillStyle="#151929";ctx.fillRect(0,0,W,H);
      let ax=W*.746,ay=H*.735;const t=reducedMotion?0:clock;
      if(bg.naturalWidth){
        const k=Math.max(W/bg.naturalWidth,H/bg.naturalHeight)*1.018,w=bg.naturalWidth*k,h=bg.naturalHeight*k,drift=Math.min(4,W*.004);
        const fitX=W/H<1.1?Math.max(W-w,(W-w)*.78):((W-w)/2),x=fitX+Math.sin(t*.17)*drift,y=(H-h)/2+Math.cos(t*.20)*drift*.5;
        ctx.drawImage(bg,x,y,w,h);ax=x+w*anchor.x;ay=y+h*anchor.y;
      }
      if(ax>0&&ax<W){
        const r=Math.max(12,H*.125),g=ctx.createRadialGradient(ax,ay-H*.042,0,ax,ay-H*.042,r);
        g.addColorStop(0,"rgba(255,200,101,"+(.15+.035*Math.sin(t*2.3))+")");g.addColorStop(1,"rgba(255,187,86,0)");
        ctx.save();ctx.globalCompositeOperation="lighter";ctx.fillStyle=g;ctx.fillRect(ax-r,ay-H*.042-r,r*2,r*2);ctx.restore();
        if(hero.naturalWidth&&frames.length&&idle.frames.length){
          const index=idle.frames[Math.floor(t*(idle.fps||6))%idle.frames.length],f=frames[index];
          if(f){
            const s=H*.17/heroHeight;
            ctx.drawImage(hero,f.x,f.y,f.w,f.h,ax-f.pivot.x*s,ay-f.pivot.y*s,f.w*s,f.h*s);
          }
        }
      }
      if(!reducedMotion){ctx.save();ctx.globalCompositeOperation="lighter";for(const p of motes){const x=(p.x*W+Math.sin(t*.21+p.phase)*18+W)%W,y=(p.y*H*.88-(t*(3+p.r))%(H*.88)+H*.88)%(H*.88),a=.12+.14*(.5+.5*Math.sin(t*1.1+p.phase));ctx.globalAlpha=a;ctx.fillStyle=p.phase%2<1?"#ffdb98":"#a4e8d5";ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill()}ctx.restore()}
    }
    function frame(ms){raf=0;if(!running||disposed)return;const dt=last?Math.min(.075,(ms-last)/1000):0;last=ms;clock+=dt;draw();if(!reducedMotion)raf=win.requestAnimationFrame(frame)}
    function schedule(){if(running&&!disposed&&!raf){last=0;raf=win.requestAnimationFrame(frame)}}
    function setRunning(v){running=Boolean(v);if(!running){if(raf)win.cancelAnimationFrame(raf);raf=0;last=0}else{resize();schedule()}}
    function setReducedMotion(v){reducedMotion=Boolean(v);if(reducedMotion&&raf){win.cancelAnimationFrame(raf);raf=0}draw();schedule()}
    const observer=typeof win.ResizeObserver==="function"?new win.ResizeObserver(resize):null;
    if(observer)observer.observe(host);else win.addEventListener("resize",resize);
    bg.onload=hero.onload=resize;if(backgroundSrc)bg.src=backgroundSrc;if(heroSrc)hero.src=heroSrc;
    function destroy(){disposed=true;setRunning(false);observer?.disconnect();if(!observer)win.removeEventListener("resize",resize);canvas.remove()}
    return{setRunning,setReducedMotion,destroy};
  }
  const api={create};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.EmberMenuScene=api;
})(typeof globalThis!=="undefined"?globalThis:this);
