// Integration boundary for Game.js. Instantiate only for forest-10.
import { ForestGuardian, GUARDIAN, GUARDIAN_ID } from './ForestGuardian.js?v=f29';
import { LightPickup, clearPickupFromSolids } from '../entities/LightPickup.js';

export function guardianForLevel(level){
  return level?.schemeId==='forest-10' && level?.boss?.id===GUARDIAN_ID ? new ForestGuardian() : null;
}

export function updateForestGuardian(game,dt){
  const boss=game.guardian;
  if(!boss||game.state!=='playing'||!game.ember)return;
  boss.update(dt,{
    player:game.ember.hitbox(),
    energy:game.energy.energy,
    reserveAlive:game.pickups.some(p=>p.alive&&p.id.startsWith('guardian-reserve-')),
    spawnReserve(data){
      // Runtime coordinates are top-left; source reservation is a center.
      const pickup=clearPickupFromSolids(new LightPickup({...data,x:data.x-9,y:data.y-9}),
        game.platforms,game.level.world);
      game.pickups.push(pickup);
      return true;
    },
    onHurt(projectile){
      if(game.state!=='playing'||!game.ember.applyHurt(projectile.x))return;
      game.audio.hurt();
      const result=game._applyEnergy(-projectile.damage,'hurt',new Set());
      const c=game.ember.center();
      game.magicVfx.emit('hurt',{x:c.x,y:c.y,level:Math.max(1,game.energy.lightLevel)});
      if(!game.magicVfx.ready)game.particles.burst(c.x,c.y,10,{color:'#C9A0FF',speed:85});
      if(result.previousEnergy<=0)game._extinguish();
    },
  });
  for(const event of boss.drainEvents()){
    switch(event.type){
      case 'telegraph':
        // Existing game audio cue, used softly; no new soundtrack or missing asset reference.
        game.audio.play('pulse_small',{gain:.28,sameLimit:1});
        break;
      case 'fire':
        game.audio.play('pulse_charged',{gain:.42,sameLimit:1,debounceMs:100});
        game.particles.burst(event.x,event.y,5,{color:'#CC92FF',speed:78,life:.30});
        break;
      case 'impact':
        game.particles.burst(event.x,event.y,8,{color:'#C26CFF',speed:80,life:.30});
        break;
      case 'hit':
        game.audio.enemyDissolve();
        game.particles.burst(event.x,event.y,18,{color:'#FFDF88',speed:155,life:.5});
        break;
      case 'seal-broken':
        game.showToast('Sigillo spezzato — fase '+event.phase+'/3');
        game.particles.burst(GUARDIAN.core.x,GUARDIAN.core.y,22,{color:'#F4D6FF',speed:175,life:.55});
        break;
      case 'reserve':
        game.showToast('Una radice libera nuova luce');
        break;
      case 'freed':
        game.showToast('Guardiano liberato! Accendi la fiammella');
        game.audio.play('sanctuary_ignite',{gain:.7,sameLimit:1});
        game.particles.burst(GUARDIAN.core.x,GUARDIAN.core.y,30,{color:'#FFE5A1',speed:155,life:.76});
        // No victory, campaign write, forced teleport, or auto sanctuary here.
        break;
      default: break;
    }
  }
}
