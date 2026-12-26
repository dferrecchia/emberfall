/* EMBERFALL — reusable DOM menu skin. It never simulates gameplay or unlocks levels. */
(function(root){
  "use strict";
  const manifest={
    schemaVersion:1,scope:"shared",
    logo:{file:"emberfall-logo.png",width:2172,height:724},
    backdrop:{file:"menu-forest.png",width:1672,height:941,heroAnchor:{x:.746,y:.735},note:"Menu background ONLY; not a gameplay parallax layer."},
    atlas:{file:"menu-panels.png",width:1536,height:1024},
    frames:{
      normal:[18,72,730,178],hover:[786,72,732,180],pressed:[24,389,720,174],
      card:[805,319,693,311],panel:[20,648,730,330],back:[774,730,749,182]
    }
  };
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,Number.isFinite(Number(n))?Number(n):min));
  function normalizeLevels(input){
    const out=[],seen=new Set();for(const item of Array.isArray(input)?input:[]){
      if(!item||typeof item.id!=="string"||!item.id.trim()||seen.has(item.id))continue;
      seen.add(item.id);out.push({id:item.id,title:String(item.title??item.id),worldId:String(item.worldId??""),worldName:String(item.worldName??""),available:item.available!==false,unlocked:item.unlocked!==false,completed:Boolean(item.completed),thumbnail:typeof item.thumbnail==="string"?item.thumbnail:null})
    }return out;
  }
  const playable=l=>Boolean(l&&l.available&&l.unlocked);
  const firstPlayable=levels=>levels.find(playable)??null;
  function normalizeSettings(s={}){return{music:clamp(s.music??.75,0,1),effects:clamp(s.effects??.85,0,1),reducedMotion:Boolean(s.reducedMotion)}}
  const screens=new Set(["main","levels","controls","options","pause","defeat","complete"]);
  function mount(el,opts={}){
    if(!el||!el.ownerDocument)throw Error("EmberMenu requires a DOM host");
    const doc=el.ownerDocument,base=opts.base??"./";
    let levels=normalizeLevels(opts.levels),settings=normalizeSettings(opts.settings),current="main",payload={},backTo="main",scene=null,focusOrigin=null;
    el.classList.add("em-menu");
    el.innerHTML='<div class="em-scene" aria-hidden="true"></div><div class="em-shade" aria-hidden="true"></div><div class="em-content"></div>';
    const sceneHost=el.querySelector(".em-scene"),content=el.querySelector(".em-content");
    sceneHost.style.backgroundImage='url("'+base+manifest.backdrop.file+'")';
    const create=(tag,cls="",value)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=String(value);return n};
    function art(kind,opts={}){
      const n=create("span","em-art "+(opts.className??"")),a=manifest.atlas,[x,y,w,h]=manifest.frames[kind];
      n.style.backgroundImage='url("'+base+a.file+'")';n.style.backgroundSize=(a.width/w*100)+"% "+(a.height/h*100)+"%";n.style.backgroundPosition=(x/(a.width-w)*100)+"% "+(y/(a.height-h)*100)+"%";n.setAttribute("aria-hidden","true");return n;
    }
    function button(label,action,{primary=false,small=false,disabled=false}={}){
      const b=create("button","em-button"+(primary?" em-primary":"")+(small?" em-small":""));b.type="button";b.disabled=disabled;
      b.append(art(small?"back":"normal",{className:"em-normal"}),art("hover",{className:"em-hover"}),art("pressed",{className:"em-pressed"}),create("span","em-button-label",label));
      if(action)b.onclick=action;else b.disabled=true;return b;
    }
    function title(label){return create("h2","em-title",label)}
    function dialog(label){
      const box=create("section","em-dialog");box.append(art("panel",{className:"em-panel-art"}));const body=create("div","em-dialog-body");body.append(title(label));box.append(body);content.append(box);return body;
    }
    function stack(...buttons){const s=create("div","em-stack");s.append(...buttons);return s}
    function goMain(){if(current==="pause"||current==="defeat"||current==="complete"){opts.onMain?.();if(!opts.onMain)show("main")}else show("main")}
    function startLevel(id){const l=levels.find(x=>x.id===id);if(!playable(l)||typeof opts.onPlay!=="function")return false;opts.onPlay(id);return true}
    function openMapOr(from,fallback){if(typeof opts.onOpenMap==="function"){opts.onOpenMap(from);return true}fallback?.();return false}
    function main(){
      const body=create("section","em-main");const logo=create("img","em-logo");logo.src=base+manifest.logo.file;logo.alt="Emberfall";logo.width=manifest.logo.width;logo.height=manifest.logo.height;body.append(logo);
      const chosen=firstPlayable(levels);body.append(stack(
        button("Gioca",()=>openMapOr("play",()=>chosen&&startLevel(chosen.id)),{primary:true,disabled:(!chosen||!opts.onPlay)&&typeof opts.onOpenMap!=="function"}),
        button("Seleziona schema",()=>openMapOr("select",()=>show("levels"))),
        button("Comandi",()=>show("controls",{from:"main"})),
        button("Opzioni",()=>show("options",{from:"main"}))
      ));content.append(body);
    }
    function levelScreen(){
      const body=dialog("Seleziona schema"),list=create("div","em-level-list");
      if(!levels.length)list.append(create("p","em-note","Nessuno schema disponibile."));
      for(const l of levels){
        const row=create("button","em-level");row.type="button";row.disabled=!playable(l)||!opts.onPlay;row.onclick=()=>startLevel(l.id);
        const thumb=create("span","em-thumb");
        const src=l.thumbnail??(l.worldId==="forest"?base+manifest.backdrop.file:null);
        if(src){const image=create("img","em-thumb-image");image.src=src;image.alt="";thumb.append(image)}
        thumb.append(art("card"));const txt=create("span","em-level-text");
        if(l.worldName)txt.append(create("span","em-world-name",l.worldName));
        txt.append(create("strong","em-level-name",l.title),create("span","em-level-status",!l.available?"Non disponibile":!l.unlocked?"Bloccato":l.completed?"Completato":"Disponibile"));
        row.append(thumb,txt);list.append(row);
      }
      body.append(list,button("Indietro",()=>show("main"),{small:true}));
    }
    function controls(){
      const body=dialog("Comandi"),list=create("dl","em-commands");
      for(const [keys,action] of [["A / D oppure ← / →","Muovi Ember"],["Spazio / ↑","Salta"],["X · tieni e rilascia","Onda luminosa"],["C","Raggio solare"],["E","Interagisci / accendi"],["P / Esc","Pausa"]]){const r=create("div","em-command");r.append(create("dt","em-key",keys),create("dd","",action));list.append(r)}
      body.append(list,button("Indietro",()=>show(backTo),{small:true}));
    }
    function options(){
      const body=dialog("Opzioni"),group=create("div","em-settings");
      for(const [key,name] of [["music","Musica"],["effects","Effetti sonori"]]){
        const label=create("label","em-setting"),heading=create("span","em-setting-heading"),out=create("output","em-setting-out",Math.round(settings[key]*100)+"%");
        heading.append(create("span","",name),out);const input=create("input");input.type="range";input.min="0";input.max="100";input.value=String(Math.round(settings[key]*100));input.setAttribute("aria-label",name);
        input.oninput=()=>{settings={...settings,[key]:Number(input.value)/100};out.textContent=input.value+"%";opts.onSettingsChange?.({...settings})};label.append(heading,input);group.append(label);
      }
      const label=create("label","em-check"),check=create("input");check.type="checkbox";check.checked=settings.reducedMotion;check.onchange=()=>{settings={...settings,reducedMotion:check.checked};scene?.setReducedMotion?.(settings.reducedMotion);opts.onSettingsChange?.({...settings})};label.append(check,create("span","","Riduci movimento e lampi"));group.append(label);
      if(typeof opts.onReplayIntro==="function"&&backTo==="main")body.append(button("Rivedi introduzione",()=>opts.onReplayIntro()));
      if(typeof opts.onResetCampaign==="function"&&backTo==="main")body.append(button("Azzera progressi",()=>{if(typeof confirm==="function"&&!confirm("Azzerare i progressi della campagna? Le impostazioni restano invariate."))return;opts.onResetCampaign()}));
      body.append(group,button("Indietro",()=>show(backTo),{small:true}));
    }
    function pause(){
      const body=dialog("Pausa");body.append(stack(
        button("Riprendi",opts.onResume,{primary:true}),
        button("Ricomincia",opts.onRestart?()=>opts.onRestart(payload.levelId):null),
        button("Comandi",()=>show("controls",{from:"pause",returnPayload:payload})),
        button("Opzioni",()=>show("options",{from:"pause",returnPayload:payload})),
        button("Menu principale",goMain,{small:true})
      ));
    }
    function defeat(){
      const body=dialog("La scintilla si è spenta");
      if(payload.checkpointAvailable&&opts.onCheckpoint)body.append(button("Riprova da checkpoint",()=>opts.onCheckpoint(payload.levelId),{primary:true}));
      body.append(stack(button("Riavvia schema",opts.onRestart?()=>opts.onRestart(payload.levelId):null,{primary:!payload.checkpointAvailable}),button("Menu principale",goMain,{small:true})));
    }
    function complete(){
      const body=dialog("Schema completato");
      if(payload.worldName)body.append(create("p","em-result-world",payload.worldName));
      const total=Number(payload.totalFlames),lit=Number(payload.litFlames);
      if(Number.isFinite(total)&&total>0&&Number.isFinite(lit)){const result=create("p","em-result",Math.floor(clamp(lit,0,total))+" / "+Math.floor(total)+" fiammelle accese");body.append(result)}
      if(payload.storyText)body.append(create("p","em-result-story",payload.storyText));
      const next=levels.find(l=>l.id===payload.nextLevelId);
      const buttons=[];if(playable(next)&&opts.onPlay)buttons.push(button("Prossimo schema",()=>startLevel(next.id),{primary:true}));
      if(typeof opts.onOpenMap==="function")buttons.push(button("Mappa foresta",()=>opts.onOpenMap("complete"),{primary:!playable(next)}));
      if(opts.onRestart)buttons.push(button("Rigioca",()=>opts.onRestart(payload.levelId),{primary:!playable(next)&&typeof opts.onOpenMap!=="function"}));
      if(payload.memoryAvailable&&typeof opts.onReplayMemory==="function"){
        buttons.push(button(payload.memoryRetry?"Riprova ricordo":"Rivedi ricordo",()=>opts.onReplayMemory(payload.memoryId)));
      }
      buttons.push(button("Menu principale",goMain,{small:true}));body.append(stack(...buttons));
    }
    let pausePayload={};
    function show(screen="main",data={}){
      if(!screens.has(screen))throw Error("Unknown menu screen "+screen);
      if(!el.hidden&&el.contains(doc.activeElement)===false)focusOrigin=doc.activeElement;
      if(screen==="pause"){pausePayload={...pausePayload,...data};data=pausePayload}
      if(screen==="controls"||screen==="options"){backTo=data.from==="pause"?"pause":"main";if(data.returnPayload)pausePayload=data.returnPayload}
      current=screen;payload=data;el.hidden=false;el.dataset.screen=screen;const liveBackground=screen==="main"||screen==="levels"||((screen==="controls"||screen==="options")&&backTo==="main");
      el.classList.toggle("em-overlay-mode",!liveBackground);scene?.setRunning?.(liveBackground);content.replaceChildren();
      ({main,levels:levelScreen,controls,options,pause,defeat,complete})[screen]();
      const first=content.querySelector("button:not(:disabled), input");if(first&&opts.autoFocus!==false)first.focus({preventScroll:true});opts.onScreenChange?.(screen);
    }
    function hide(){el.hidden=true;scene?.setRunning?.(false);if(focusOrigin?.isConnected)focusOrigin.focus?.({preventScroll:true})}
    function setLevels(list){levels=normalizeLevels(list);if(!el.hidden&&(current==="main"||current==="levels"||current==="complete"))show(current,payload)}
    function setSettings(s){settings=normalizeSettings({...settings,...s});scene?.setReducedMotion?.(settings.reducedMotion);if(!el.hidden&&current==="options"){const oldBack=backTo;show("options",{from:oldBack,returnPayload:pausePayload})}}
    function attachScene(controller){scene?.destroy?.();scene=controller;scene?.setReducedMotion?.(settings.reducedMotion);scene?.setRunning?.(!el.hidden&&!el.classList.contains("em-overlay-mode"))}
    function destroy(){scene?.destroy?.();el.replaceChildren();el.classList.remove("em-menu","em-overlay-mode")}
    show("main");return{show,hide,setLevels,setSettings,attachScene,sceneHost,destroy,getScreen:()=>current,getSettings:()=>({...settings})};
  }
  const api={manifest,normalizeLevels,normalizeSettings,firstPlayable,playable,mount};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.EmberMenu=api;
})(typeof globalThis!=="undefined"?globalThis:this);
