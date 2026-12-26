import design from '../../assets/worlds/forest/levels/vertical-ascent.json?v=f30' with {type:'json'};

export const FOREST_VERTICALITY = design.levels;
const F = 'f30-';
const stepDefs = (steps, x0, y0, kind) => steps.map(([x,w,rise,asset], i) => ({
  id: `${F}${kind}-${i+1}`, type:'oneWay', x:x0+x, y:y0-rise,
  width:w, height:14, render:{assetId:asset}
}));

/** Decorate registered runtime levels only; original files/save identifiers stay unchanged.
 * compile is injected to keep the staging validator usable against the real installed engine.
 * All geometry/art derives from the existing forest tiles; no new renderer or physics.
 */
export function withForestVerticality(level, compile) {
  const spec = FOREST_VERTICALITY[level.schemeId];
  if(level.worldId !== 'forest' || !spec || level.verticality) return level;
  const W=level.world.width, H=level.world.height, floor=level.portal.y;
  const width=W+spec.extension;
  const final=stepDefs(spec.steps,W,floor,'summit');
  const top=final.at(-1), portalX=top.x+top.width/2;
  const originalFlame=spec.middle && level.flames.find(f=>f.id===spec.middle.flame);
  if(spec.middle && !originalFlame) throw new Error('Fase 30: santuario non trovato '+level.schemeId);
  const middle=originalFlame ? stepDefs(spec.middle.steps,0,originalFlame.y,'middle') : [];
  const middleTop=middle.at(-1);
  // g01 is required locally by the existing compiler to get the walkY right.
  // The synthetic ID is renamed below before appending, so no collision with real g01.
  const base={id:'g01',type:'solid',x:W,y:floor,width:spec.extension,height:H-floor};
  const lights=final.filter((_,i)=>i===0 || (i===Math.floor((final.length-1)/2) && final.length>=5))
    .map((p,i)=>({id:`${F}guide-${i+1}`,x:p.x+p.width/2,y:p.y-28,value:10,type:'scintilla'}));
  const decorations=[
    {id:F+'base-fern',type:'fern',x:W+30,y:floor,phaseOffset:0.6},
    {id:F+'summit-flower',type:'flower',x:top.x+34,y:top.y,phaseOffset:1.4},
  ];
  const ext=compile({id:level.schemeId,worldId:level.worldId,name:level.name,worldName:level.worldName,
    world:{width,height:H},spawn:{x:W+60,y:floor},startingEnergy:level.startingEnergy,
    platforms:[base,...final,...middle],flames:[],enemies:[],pickups:lights,decorations,
    exit:{x:portalX,y:top.y,scale:level.portal.scale,supportId:top.id},sections:[]});
  const extPlatforms=ext.platforms.filter(p=>p.type!=='wall'||p.x===width)
    .map(p=>p.id==='g01'?{...p,id:F+'base'}:p);
  const flames=level.flames.map(f=> {
    if(f!==originalFlame)return f;
    // Retain original checkpoint body dimensions (compiled checkpoint is top-left).
    const bodyH=f.y-f.checkpoint.y;
    // Determine body offset from the same existing compiler (rather than magic dimensions).
    const feet=compile({id:level.schemeId,worldId:level.worldId,name:level.name,worldName:level.worldName,
      world:{width,height:H},spawn:{x:spec.middle.checkpointX,y:middleTop.y},startingEnergy:level.startingEnergy,
      platforms:[],flames:[],enemies:[],pickups:[],decorations:[],exit:{x:portalX,y:top.y},sections:[]}).spawn;
    if(!Number.isFinite(bodyH)) throw new Error('Checkpoint non valido: '+f.id);
    return {...f,x:spec.middle.flameX,y:middleTop.y,checkpoint:feet};
  });
  const hints=(level.hints||[]).filter(h=>!(h.x>W-780 && /portale/i.test(h.text)))
    .map(h=>originalFlame && Math.abs(h.x-originalFlame.x)<105 && /fiammella|checkpoint/i.test(h.text)
      ? {...h,x:spec.middle.flameX,y:middleTop.y-70}:h);
  if(originalFlame)hints.push({x:originalFlame.x,y:originalFlame.y-65,text:'Segui i rami: la fiammella è più in alto'});
  hints.push({x:W+80,y:floor-86,text:'Sali sui rami verso il portale'});
  const sections=[...(level.sections||[]),{id:F+'ascent',title:spec.title,fromX:W,toX:width,cameraX:Math.max(0,width-960),
    objective:'Raggiungi il portale in cima dopo aver acceso tutte le fiammelle.',design:'Salita obbligatoria; fondo sicuro in caso di caduta.'}];
  const world={...level.world,width};
  const plants=[...level.plants,...ext.plants].map(p=>{
    if(!originalFlame || !middleTop) return p;
    const linked=p.light?.sanctuaries?.includes(originalFlame.id);
    const nearOld=Math.abs(p.x-originalFlame.x)<100 && Math.abs(p.y-originalFlame.y)<12;
    if(!linked && !nearOld) return p;
    const left=middleTop.x+12, right=middleTop.x+middleTop.width-12;
    const nx=Math.max(left, Math.min(right, spec.middle.flameX+(p.x-originalFlame.x)));
    return {...p,x:nx,y:middleTop.y};
  });
  return {...level,world,size:world,
    platforms:[...level.platforms.filter(p=>!(p.type==='wall'&&p.x>=W)),...extPlatforms],
    tiles:[...level.tiles,...ext.tiles],groundFills:[...level.groundFills,...ext.groundFills],
    groundRuns:[...level.groundRuns,...ext.groundRuns.map(p=>({...p,id:F+'base'}))],
    plants,decorations:[...(level.decorations||[]),...ext.decorations],
    pickups:[...level.pickups,...ext.pickups],flames,sanctuaries:flames,portal:ext.portal,exit:ext.exit,sections,hints,
    verticality:{rank:spec.rank,rise:spec.steps.at(-1)[2],requiredSteps:final.map(p=>p.id),baseId:F+'base',
      minLedgeWidth:Math.min(...final.slice(0,-1).map(p=>p.width)),
      middle:middleTop?{flame:originalFlame.id,sourceX:originalFlame.x,sourceY:originalFlame.y,steps:middle.map(p=>p.id)}:null}
  };
}
