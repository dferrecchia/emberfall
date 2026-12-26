/* EMBERFALL — HUD skin and reference UI adapter. Pure presentation.
 * The gameplay engine supplies authoritative values; this module never
 * changes energy, lights sanctuaries, fires attacks or pauses the engine.
 */
(function(root){
  "use strict";
  const atlases={
    panels:{file:"hud-panels.png",width:1536,height:1024},
    icons:{file:"hud-icons.png",width:1254,height:1254}
  };
  const frames={
    energy:{atlas:"panels",rect:[31,72,713,186]},
    charge:{atlas:"panels",rect:[791,136,708,64]},
    sanctuary:{atlas:"panels",rect:[59,403,666,213]},
    medallion:{atlas:"panels",rect:[968,341,350,327]},
    action:{atlas:"panels",rect:[243,709,287,282]},
    button:{atlas:"panels",rect:[933,761,423,173]},
    flame1:{atlas:"icons",rect:[88,96,264,303]},
    flame2:{atlas:"icons",rect:[464,32,309,373]},
    flame3:{atlas:"icons",rect:[867,0,329,406]},
    flame4:{atlas:"icons",rect:[30,429,365,393]},
    shrineLit:{atlas:"icons",rect:[460,511,324,310]},
    shrineDark:{atlas:"icons",rect:[877,486,324,334]},
    beam:{atlas:"icons",rect:[15,920,385,241]},
    wave:{atlas:"icons",rect:[435,898,373,296]},
    pause:{atlas:"icons",rect:[932,914,211,266]}
  };
  const forms=[
    {name:"Scintilla",roman:"I",color:"#ff9957",bright:"#ffd097"},
    {name:"Brace",roman:"II",color:"#ffc15a",bright:"#ffe9a7"},
    {name:"Fiamma",roman:"III",color:"#ffe89b",bright:"#fffde6"},
    {name:"Nova",roman:"IV",color:"#78e7df",bright:"#e0fffa"}
  ];
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,Number.isFinite(Number(n))?Number(n):min));
  const manifest={schemaVersion:1,shared:true,atlases,frames,forms};
  function normalize(s={}){
    const level=Math.round(clamp(s.lightLevel,1,4)),capacity=Math.max(1,Number(s.levelCapacity)||100);
    const within=clamp(s.energyInLevel,0,capacity),total=Math.max(0,Math.floor(Number(s.totalFlames)||0)),lit=Math.floor(clamp(s.litFlames,0,total));
    const limit=clamp(s.chargeLimit??1,0,1),ratio=clamp(s.chargeRatio,0,limit);
    return{...s,lightLevel:level,energyInLevel:within,levelCapacity:capacity,energyRatio:within/capacity,totalFlames:total,litFlames:lit,chargeRatio:ratio,chargeLimit:limit,isCharging:Boolean(s.isCharging),megaReady:Boolean(s.megaReady)&&ratio===1,beamReady:Boolean(s.beamReady),beamCooldownRatio:clamp(s.beamCooldownRatio??(s.beamReady?1:0),0,1),paused:Boolean(s.paused),zeroEnergy:Boolean(s.zeroEnergy)};
  }
  function applyManifest(data){
    if(!data||typeof data!=="object")return;
    if(data.atlases){
      for(const key of Object.keys(data.atlases)){
        const src=data.atlases[key];
        if(src&&src.file)atlases[key]={file:src.file,width:src.width||atlases[key]?.width,height:src.height||atlases[key]?.height};
      }
    }
    if(data.frames){
      for(const key of Object.keys(data.frames)){
        const src=data.frames[key];
        if(src&&Array.isArray(src.rect)&&src.rect.length===4)frames[key]={atlas:src.atlas||frames[key]?.atlas,rect:src.rect.slice()};
      }
    }
    if(Array.isArray(data.forms)&&data.forms.length){
      forms.length=0;
      for(const form of data.forms)forms.push(form);
    }
  }
  function preload(base="./"){
    const urls=Object.values(atlases).map(a=>base+a.file);
    return Promise.all(urls.map(src=>new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>resolve(true);
      img.onerror=()=>resolve(false);
      img.src=src;
    })));
  }
  function mount(el,opts={}){
    if(!el||!el.ownerDocument)throw Error("EmberHUD: pass a DOM container");
    applyManifest(opts.manifest);
    const base=opts.base??"./",doc=el.ownerDocument;el.classList.add("ember-hud");
    el.classList.toggle("eh-reduced",Boolean(opts.reducedMotion));
    const emberLives=opts.lifeIcons==="ember";
    el.classList.toggle("eh-ember-lives",emberLives);
    el.innerHTML='<div class="eh-top"><div class="eh-energy-group"><div class="eh-medallion"><span class="eh-art" data-art="medallion"></span><span class="eh-form-icon eh-art" data-art="flame1"></span></div><div class="eh-energy"><span class="eh-art" data-art="energy"></span><div class="eh-energy-content"><div class="eh-energy-heading"><span class="eh-form">I · Scintilla</span><span class="eh-value">0/100</span></div><div class="eh-energy-track" role="progressbar" aria-label="Energia luminosa"><span class="eh-energy-fill"></span></div></div></div></div><div class="eh-objective"><span class="eh-art" data-art="sanctuary"></span><div class="eh-objective-content"><span class="eh-shrine-example'+(emberLives?' eh-ember-life':' eh-art" data-art="shrineLit')+'"></span><div class="eh-flames" aria-hidden="true"></div><span class="eh-count">0/0</span></div></div><div class="eh-actions"><div class="eh-beam" role="status" aria-label="Raggio"><span class="eh-art" data-art="action"></span><span class="eh-beam-icon eh-art" data-art="beam"></span><span class="eh-key">C</span><span class="eh-cooldown"></span></div><button class="eh-pause" type="button" aria-label="Pausa"><span class="eh-art" data-art="action"></span><span class="eh-pause-icon eh-art" data-art="pause"></span></button></div></div><div class="eh-charge" hidden><div class="eh-charge-label"><span class="eh-charge-title">Onda</span><span class="eh-charge-number">0%</span></div><div class="eh-charge-bar"><span class="eh-art" data-art="charge"></span><div class="eh-charge-track" role="progressbar" aria-label="Carica dell’onda"><span class="eh-charge-fill"></span><span class="eh-charge-cap"></span></div></div></div><div class="eh-feedback" role="status" aria-live="polite" hidden></div>';
    const $=s=>el.querySelector(s),refs={form:$(".eh-form"),formIcon:$(".eh-form-icon"),value:$(".eh-value"),energy:$(".eh-energy-track"),energyFill:$(".eh-energy-fill"),group:$(".eh-energy-group"),objective:$(".eh-objective"),flames:$(".eh-flames"),count:$(".eh-count"),example:$(".eh-shrine-example"),beam:$(".eh-beam"),cooldown:$(".eh-cooldown"),pause:$(".eh-pause"),charge:$(".eh-charge"),chargeTitle:$(".eh-charge-title"),chargeNumber:$(".eh-charge-number"),chargeTrack:$(".eh-charge-track"),chargeFill:$(".eh-charge-fill"),cap:$(".eh-charge-cap"),feedback:$(".eh-feedback")};
    function art(node,name){
      const f=frames[name],a=atlases[f.atlas],[x,y,w,h]=f.rect;
      node.style.backgroundImage='url("'+base+a.file+'")';
      node.style.backgroundSize=(a.width/w*100)+"% "+(a.height/h*100)+"%";
      node.style.backgroundPosition=(x/(a.width-w)*100)+"% "+(y/(a.height-h)*100)+"%";
      node.dataset.art=name;
    }
    for(const node of el.querySelectorAll("[data-art]"))art(node,node.dataset.art);
    preload(base);
    let old=null,timer=null,levelTimer=null,anchor=null;
    const change=(node,value)=>{const a=String(value);if(node.textContent!==a)node.textContent=a};
    const attr=(node,key,value)=>{const a=String(value);if(node.getAttribute(key)!==a)node.setAttribute(key,a)};
    const style=(node,key,value)=>{if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value)};
    const toggle=(node,c,v)=>node.classList.toggle(c,Boolean(v));
    function setAnchor(x,y){
      if(!Number.isFinite(x)||!Number.isFinite(y))return;
      anchor={x,y};const w=el.clientWidth,h=el.clientHeight;
      if(!w||!h)return;
      const half=Math.min(105,w*.37),top=el.querySelector(".eh-top").offsetHeight+12;
      style(refs.charge,"--eh-x",clamp(x,half+8,Math.max(half+8,w-half-8))+"px");
      style(refs.charge,"--eh-y",clamp(y,Math.min(top,h-25),Math.max(Math.min(top,h-25),h-12))+"px");
    }
    function setState(input){
      const s=normalize(input),f=forms[s.lightLevel-1],prev=old,changed=!old||s.lightLevel!==old.lightLevel;
      if(changed){
        style(el,"--eh-energy",f.color);style(el,"--eh-bright",f.bright);
        change(refs.form,f.roman+" · "+f.name);art(refs.formIcon,"flame"+s.lightLevel);
        // Reset the animation at a threshold; do not animate 99% -> 0% as damage.
        refs.group.classList.add("eh-level-snap");if(levelTimer)clearTimeout(levelTimer);
        if(prev){refs.group.classList.remove("eh-level-change");void refs.group.offsetWidth;refs.group.classList.add("eh-level-change")}
        levelTimer=setTimeout(()=>{refs.group.classList.remove("eh-level-snap","eh-level-change")},420);
      }
      style(refs.energyFill,"--eh-fill",String(s.energyRatio));
      change(refs.value,Math.floor(s.energyInLevel)+"/"+s.levelCapacity);
      attr(refs.energy,"aria-valuemin",0);attr(refs.energy,"aria-valuemax",s.levelCapacity);attr(refs.energy,"aria-valuenow",s.energyInLevel);attr(refs.energy,"aria-valuetext",f.name+", "+Math.floor(s.energyInLevel)+" su "+s.levelCapacity);
      toggle(refs.group,"eh-zero",s.zeroEnergy);
      if(!old||s.totalFlames!==old.totalFlames||s.litFlames!==old.litFlames){
        refs.flames.replaceChildren();const individual=s.totalFlames>0&&s.totalFlames<=6;
        refs.example.hidden=individual;refs.flames.hidden=!individual;
        if(individual)for(let i=0;i<s.totalFlames;i++){const node=doc.createElement("span");const lit=i<s.litFlames;node.className=emberLives?("eh-flame eh-ember-life "+(lit?"eh-lit":"eh-dim")):"eh-art eh-flame";if(!emberLives)art(node,lit?"shrineLit":"shrineDark");refs.flames.appendChild(node)}
        if(emberLives){refs.example.classList.toggle("eh-lit",s.totalFlames>0&&s.litFlames===s.totalFlames);refs.example.classList.toggle("eh-dim",!(s.totalFlames>0&&s.litFlames===s.totalFlames))}
        change(refs.count,s.litFlames+"/"+s.totalFlames);attr(refs.objective,"aria-label","Fiammelle accese: "+s.litFlames+" di "+s.totalFlames);
        toggle(refs.objective,"eh-complete",s.totalFlames>0&&s.litFlames===s.totalFlames);
      }
      toggle(refs.beam,"eh-ready",s.beamReady);style(refs.cooldown,"--eh-ready",String(s.beamCooldownRatio));
      attr(refs.beam,"aria-label",s.beamLabel??(s.beamReady?"Raggio disponibile":"Raggio non disponibile"));attr(refs.beam,"title",s.beamLabel??(s.beamReady?"Raggio pronto (C)":"Raggio non disponibile"));
      attr(refs.pause,"aria-label",s.paused?"Riprendi":"Pausa");attr(refs.pause,"aria-pressed",s.paused);
      refs.charge.hidden=!s.isCharging;
      if(s.isCharging){
        style(refs.chargeFill,"--eh-fill",String(s.chargeRatio));style(refs.cap,"--eh-cap",String(s.chargeLimit));refs.cap.hidden=s.chargeLimit>=1;
        change(refs.chargeTitle,s.megaReady?"Mega onda pronta":"Onda");change(refs.chargeNumber,Math.floor(s.chargeRatio*100)+"%"+(Number.isFinite(s.chargeCost)?" · "+s.chargeCost+" luce":""));
        attr(refs.chargeTrack,"aria-valuemin",0);attr(refs.chargeTrack,"aria-valuemax",100);attr(refs.chargeTrack,"aria-valuenow",Math.floor(s.chargeRatio*100));
        toggle(refs.charge,"eh-mega",s.megaReady);if(anchor)setAnchor(anchor.x,anchor.y);
      }
      old=s;return s;
    }
    function notify(message,{duration=1800}={}){
      if(timer)clearTimeout(timer);change(refs.feedback,message);refs.feedback.hidden=!message;
      if(message)timer=setTimeout(()=>{refs.feedback.hidden=true},Math.max(250,duration));
    }
    const pauseClick=()=>opts.onPause?.();refs.pause.addEventListener("click",pauseClick);
    function setReducedMotion(value){el.classList.toggle("eh-reduced",Boolean(value))}
    function destroy(){clearTimeout(timer);clearTimeout(levelTimer);refs.pause.removeEventListener("click",pauseClick);el.replaceChildren();el.classList.remove("ember-hud","eh-reduced")}
    setState({lightLevel:1,energyInLevel:0,levelCapacity:100});
    return{setState,setAnchor,notify,setReducedMotion,destroy};
  }
  const EmberHUD={manifest,normalize,mount,preload,applyManifest};
  if(typeof module!=="undefined"&&module.exports)module.exports=EmberHUD;
  root.EmberHUD=EmberHUD;
})(typeof globalThis!=="undefined"?globalThis:this);
