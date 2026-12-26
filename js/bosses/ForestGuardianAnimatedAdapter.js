// F29.1 bridge. Same API as original adapter, now constructs the articulated boss.
import {ForestGuardian,GUARDIAN_ID} from './ForestGuardian.js?v=f29';
import {createAnimatedGuardianClass,syncGuardianContact} from './ForestGuardianMotion.js?v=f291';
import {LightPickup,clearPickupFromSolids} from '../entities/LightPickup.js';
const AnimatedGuardian=createAnimatedGuardianClass(ForestGuardian);

export function guardianForLevel(level){
  return level?.schemeId==='forest-10'&&level?.boss?.id===GUARDIAN_ID?new AnimatedGuardian():null;
}

export function updateForestGuardian(game,dt){
  const boss=game.guardian;
  if(!boss||game.state!=='playing'||!game.ember)return;
  boss.update(dt,{
    player:game.ember.hitbox(),
    energy:game.energy.energy,
    reserveAlive:game.pickups.some(p=>p.alive&&p.id.startsWith('guardian-reserve-')),
    spawnReserve(data){
      game.pickups.push(clearPickupFromSolids(new LightPickup({...data,x:data.x-9,y:data.y-9}),
        game.platforms,game.level.world));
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
  if(game.state==='playing')syncGuardianContact(game);
  for(const event of boss.drainEvents()){
    switch(event.type){
      case 'guardian-footstep':
        game.audio.play('land',{gain:.40,sameLimit:1,debounceMs:100});
        if(!game.reducedFx)game.particles.burst(event.x,event.y,5,{color:'#8DB7D8',speed:44,life:.27});
        break;
      case 'telegraph':
        game.audio.play('pulse_small',{gain:.28,sameLimit:1});break;
      case 'fire':
        game.audio.play('pulse_charged',{gain:.42,sameLimit:1,debounceMs:100});
        game.particles.burst(event.x,event.y,5,{color:'#CC92FF',speed:78,life:.30});break;
      case 'impact':
        game.particles.burst(event.x,event.y,8,{color:'#C26CFF',speed:80,life:.30});break;
      case 'hit':
        game.audio.enemyDissolve();
        game.particles.burst(event.x,event.y,18,{color:'#FFDF88',speed:155,life:.5});break;
      case 'seal-broken':
        // Dedicated boss HUD shows the actual phase, no overlapping HTML toast.
        game.particles.burst(boss.core.x,boss.core.y,22,{color:'#F4D6FF',speed:175,life:.55});break;
      case 'reserve':
        // The real collectible is visible; no toast overlay on the boss health panel.
        game.particles.burst(155,406,8,{color:'#F7DD91',speed:55,life:.45});break;
      case 'freed':
        game.audio.play('sanctuary_ignite',{gain:.7,sameLimit:1});
        game.particles.burst(boss.core.x,boss.core.y,30,{color:'#FFE5A1',speed:155,life:.76});break;
      default:break;
    }
  }
}
