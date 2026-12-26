/* EMBERFALL — reusable, silent 2D cinematic player. Audio belongs to the existing AudioManager. */
(function (root) {
  "use strict";
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t);
  const asNum=(v,f)=>Number.isFinite(v)?v:f;
  function timeline(story) {
    if(!Array.isArray(story?.scenes)||!story.scenes.length) throw Error("No intro scenes");
    const starts=[];let total=0;
    for (const scene of story.scenes) {
      if(!(Number.isFinite(scene.duration)&&scene.duration>0))throw Error("Invalid scene duration");
      starts.push(total);total+=scene.duration;
    }
    return {
      total,starts,
      at(t){
        t=clamp(asNum(t,0),0,total);
        let i=starts.length-1;
        while(i>0&&t<starts[i])i--;
        return {index:i,local:clamp(t-starts[i],0,story.scenes[i].duration),scene:story.scenes[i]};
      }
    };
  }
  function create(host,options={}) {
    const story=options.story, tl=timeline(story), doc=host.ownerDocument, win=doc.defaultView||window;
    const W=story.logicalViewport?.width||960,H=story.logicalViewport?.height||540;
    const presentation=story.presentation||{};
    const isInterlude=story.kind==="interlude";
    const ariaLabel=presentation.ariaLabel||(isInterlude?(story.title||"Ricordo di Emberfall"):"Prologo di Emberfall");
    const heading=presentation.label||(isInterlude?("Emberfall · "+(story.title||"Ricordo")):"Emberfall · Prologo");
    const skipLabel=presentation.skipLabel||(isInterlude?"Salta ricordo":"Salta intro");
    const lastLabel=presentation.lastLabel||(isInterlude?"Continua":"Inizia");
    const missingCaption=isInterlude?(story.scenes[0]?.caption||"Il ricordo non è disponibile."):"Il prologo non è disponibile.";
    const view=doc.createElement("section");view.className="ef-intro";
    view.setAttribute("role","dialog");view.setAttribute("aria-label",ariaLabel);view.tabIndex=-1;
    const canvas=doc.createElement("canvas");canvas.setAttribute("aria-hidden","true");view.append(canvas);
    const ctx=canvas.getContext("2d");
    const shade=doc.createElement("div");shade.className="ef-intro-shade";shade.setAttribute("aria-hidden","true");view.append(shade);
    const top=doc.createElement("div");top.className="ef-intro-top";
    const label=doc.createElement("span");label.className="ef-intro-label";label.textContent=heading;
    const controls=doc.createElement("div");controls.className="ef-intro-controls";
    function button(text,action){const b=doc.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",action);controls.append(b);return b;}
    const pauseButton=button("Pausa",()=>setPaused(!paused));
    const nextButton=button("Avanti",()=>next());
    const skipButton=button(skipLabel,()=>finish("skip"));
    top.append(label,controls);view.append(top);
    const bottom=doc.createElement("div");bottom.className="ef-intro-bottom";
    const caption=doc.createElement("p");caption.className="ef-intro-caption";caption.setAttribute("aria-live","polite");caption.textContent="Caricamento…";
    const track=doc.createElement("div");track.className="ef-intro-track";track.setAttribute("aria-hidden","true");
    const progress=doc.createElement("span");track.append(progress);
    bottom.append(caption,track);view.append(bottom);
    const priorFocus=doc.activeElement;host.append(view);
    const DPR=()=>Math.min(win.devicePixelRatio||1,2);
    const images=new Map();let hero=null,loaded=false,running=false,paused=false,finished=false,disposed=false,raf=0,last=null,elapsed=0,index=-1;
    let reduce=Boolean(options.reducedMotion);
    const reported=new Set();
    const report=(src)=>{if(!src||reported.has(src))return;reported.add(src);options.onAssetError?.(src);};
    const resolve=options.resolveAsset||((src)=>src);
    const heroManifest=options.heroManifest||{};
    const sheet=heroManifest.lightForms?.[String(story.hero?.lightLevel||1)];
    const frames=heroManifest.sheets?.[sheet]?.frames||[];
    const idle=heroManifest.animations?.idle||{frames:[0,1,2,3],fps:6};
    const validIdle=idle.frames.filter(i=>frames[i]);
    const spriteHeight=Math.max(1,...validIdle.map(i=>frames[i].bodyBounds?.h||frames[i].h));
    const particleList=Array.from({length:44},(_,i)=>({x:(i*97.47%100)/100,y:(i*37.19%100)/100,r:.7+(i%5)*.24,phase:i*2.39}));
    function load(src) {
      return new Promise(resolveImage=>{
        let completed=false;
        const im=new win.Image();
        const done=(value)=>{if(completed)return;completed=true;win.clearTimeout(timer);im.onload=im.onerror=null;resolveImage(value);};
        const timer=win.setTimeout(()=>{if(!disposed)report(src);done(null);},10000);
        const accept=()=>{
          if(!im.naturalWidth){if(!disposed)report(src);done(null);return;}
          if(typeof im.decode==="function"){
            im.decode().then(()=>done(im)).catch(()=>done(im));
            return;
          }
          done(im);
        };
        im.onload=accept;
        im.onerror=()=>{if(!disposed)report(src);done(null);};
        im.src=src;
      });
    }
    const uniqueImages=[...new Set(story.scenes.map(s=>s.image).filter(Boolean))];
    const ready=Promise.all([
      ...uniqueImages.map(src=>load(resolve(src)).then(im=>images.set(src,im))),
      ...(options.heroSrc?[load(resolve(options.heroSrc)).then(im=>{hero=im;if(!im)report(options.heroSrc);})]:[Promise.resolve().then(()=>report("heroSrc"))]),
    ]).then(()=>{
      if(disposed||finished)return;
      loaded=true;
      if(!uniqueImages.some(src=>images.get(src))) caption.textContent=story.scenes[0]?.caption||missingCaption;
      updateUI();draw();if(running)schedule();
    });
    function resize(){
      if(disposed)return;const d=DPR();canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
      ctx.setTransform(d,0,0,d,0,0);draw();
    }
    function fit(scene,time){
      const im=images.get(scene.image),z=reduce?1:lerp(scene.zoom?.[0]||1,scene.zoom?.[1]||1,ease(clamp(time/scene.duration,0,1)));
      const iw=im?.naturalWidth||W,ih=im?.naturalHeight||H,k=Math.max(W/iw,H/ih)*z;
      const w=iw*k,h=ih*k,fx=scene.focus?.x??.5,fy=scene.focus?.y??.5;
      return {im,w,h,x:clamp(W*.5-w*fx,W-w,0),y:clamp(H*.5-h*fy,H-h,0)};
    }
    function layer(scene,local,alpha){
      if(alpha<=0)return;const b=fit(scene,local);ctx.save();ctx.globalAlpha=alpha;
      ctx.fillStyle="#10152e";ctx.fillRect(0,0,W,H);
      if(b.im)ctx.drawImage(b.im,b.x,b.y,b.w,b.h);
      const t=reduce?0:elapsed;
      if(scene.heroVisible){
        const fadeTime=scene.heroFadeInSeconds||0;
        const opacity=fadeTime?ease(clamp(local/fadeTime,0,1)):1;
        const anchor=story.hero?.anchor||{x:.5,y:.681};
        const ax=b.x+b.w*anchor.x,ay=b.y+b.h*anchor.y,rad=H*.135;
        const glow=ctx.createRadialGradient(ax,ay-H*.045,0,ax,ay-H*.045,rad);
        glow.addColorStop(0,"rgba(255,191,90,"+(.23+.025*Math.sin(t*2.2))+")");
        glow.addColorStop(1,"rgba(255,166,63,0)");
        ctx.save();ctx.globalAlpha=alpha*opacity;ctx.globalCompositeOperation="screen";
        ctx.fillStyle=glow;ctx.fillRect(ax-rad,ay-H*.045-rad,rad*2,rad*2);ctx.restore();
        if(hero&&validIdle.length){
          const fi=validIdle[Math.floor(t*asNum(idle.fps,6))%validIdle.length],f=frames[fi];
          const scale=(b.h*(story.hero?.heightFraction||.145))/spriteHeight;
          ctx.globalAlpha=alpha*opacity;
          ctx.drawImage(hero,f.x,f.y,f.w,f.h,ax-f.pivot.x*scale,ay-f.pivot.y*scale,f.w*scale,f.h*scale);
        }
      }
      if(!reduce){
        ctx.save();ctx.globalCompositeOperation="screen";
        const factor=scene.motes==="faint"?.24:scene.motes==="awakening"?.63:1;
        for(const p of particleList){
          const x=(p.x*W+Math.sin(t*.23+p.phase)*18+W)%W;
          const y=(p.y*H*.83-(t*(3+p.r))%(H*.83)+H*.83)%(H*.83);
          ctx.globalAlpha=alpha*factor*(.10+.20*(.5+.5*Math.sin(t*.9+p.phase)));
          ctx.fillStyle=scene.motes==="faint"?"#d0c0a0":"#ffdc93";
          ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    function draw(){
      if(disposed||!ctx)return;ctx.clearRect(0,0,W,H);
      if(!loaded){ctx.fillStyle="#10152e";ctx.fillRect(0,0,W,H);return;}
      const a=tl.at(elapsed),previous=story.scenes[a.index-1];
      const transition=reduce||!previous||previous.image===a.scene.image?0:.65;
      if(transition&&a.local<transition){
        layer(previous,previous.duration,1);layer(a.scene,a.local,ease(clamp(a.local/transition,0,1)));
      }else layer(a.scene,a.local,1);
    }
    function updateUI(){
      if(!loaded)return;
      const a=tl.at(elapsed);
      if(a.index!==index){
        index=a.index;caption.textContent=a.scene.caption;nextButton.textContent=index===story.scenes.length-1?lastLabel:"Avanti";
        options.onSceneChange?.(a.scene,index);
      }
      progress.style.width=(100*elapsed/tl.total)+"%";
      pauseButton.textContent=paused?"Riprendi":"Pausa";
    }
    function tick(ms){
      raf=0;if(!running||paused||doc.hidden||disposed||finished||!loaded)return;
      if(last!==null)elapsed=Math.min(tl.total,elapsed+Math.min(.10,(ms-last)/1000));
      last=ms;updateUI();draw();
      if(elapsed>=tl.total){finish("natural");return;}schedule();
    }
    function schedule(){if(!raf&&running&&!paused&&!doc.hidden&&!disposed&&!finished&&loaded)raf=win.requestAnimationFrame(tick);}
    function cancelFrame(){if(raf)win.cancelAnimationFrame(raf);raf=0;last=null;}
    function start(){if(disposed||finished||running)return;running=true;paused=false;view.focus();options.onStart?.();if(loaded){updateUI();draw();schedule();}}
    function setPaused(value){if(disposed||finished)return;paused=Boolean(value);cancelFrame();pauseButton.textContent=paused?"Riprendi":"Pausa";options.onPause?.(paused);if(!paused)schedule();}
    function next(){
      if(disposed||finished||!loaded)return;
      const cur=tl.at(elapsed).index;
      if(cur>=story.scenes.length-1){finish("next");return;}
      elapsed=tl.starts[cur+1];last=null;updateUI();draw();schedule();
    }
    function setReducedMotion(v){reduce=Boolean(v);draw();}
    function visibleChanged(){cancelFrame();if(!doc.hidden)schedule();}
    function focusedButton(){return doc.activeElement?.tagName==="BUTTON";}
    function key(e){
      if(disposed||finished||!running||e.repeat)return;
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();finish("skip");}
      else if((e.key===" "||e.code==="Space")&&!focusedButton()){e.preventDefault();e.stopPropagation();setPaused(!paused);}
      else if((e.key==="Enter"||e.key==="ArrowRight")&&!focusedButton()){e.preventDefault();e.stopPropagation();next();}
    }
    function focusView(){if(!disposed&&!finished)view.focus();}
    doc.addEventListener("visibilitychange",visibleChanged);
    win.addEventListener("keydown",key,true);
    view.addEventListener("pointerdown",focusView);
    const ro=typeof win.ResizeObserver==="function"?new win.ResizeObserver(resize):null;
    ro?.observe(view);win.addEventListener("resize",resize);
    function dispose(){
      if(disposed)return;
      disposed=true;cancelFrame();ro?.disconnect();win.removeEventListener("resize",resize);doc.removeEventListener("visibilitychange",visibleChanged);
      win.removeEventListener("keydown",key,true);view.removeEventListener("pointerdown",focusView);view.remove();
      images.clear();hero=null;
      if(priorFocus?.isConnected)priorFocus.focus();
    }
    function finish(reason){
      if(disposed||finished)return;finished=true;running=false;dispose();
      options.onComplete?.({
        reason,
        introId:story.id,
        storyId:story.id,
        kind:story.kind||"intro",
        targetLevel:story.targetLevel||null,
        afterScheme:story.afterScheme||null,
        plannedNextScheme:story.plannedNextScheme||null
      });
    }
    resize();
    return {start,ready,next,skip:()=>finish("skip"),setPaused,setReducedMotion,destroy:dispose,getState:()=>({elapsed,index,paused,loaded,finished,disposed,raf:Boolean(raf)})};
  }
  const api={create,timeline};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.EmberIntro=api;
})(typeof globalThis!=="undefined"?globalThis:this);
