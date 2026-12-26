import {
  applyEnergyDelta,
  barProgress,
  createEnergyState,
  interpolateWave,
  lightLevelOf,
  maxChargeTimeForEnergy,
} from '../js/systems/LightEnergy.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function runEnergyTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('livello da energia', () => {
    assert(lightLevelOf(0) === 1, '0 -> lv1');
    assert(lightLevelOf(50) === 1, '50 -> lv1');
    assert(lightLevelOf(99) === 1, '99 -> lv1');
    assert(lightLevelOf(100) === 2, '100 -> lv2');
    assert(lightLevelOf(200) === 3, '200 -> lv3');
    assert(lightLevelOf(300) === 4, '300 -> lv4');
    assert(lightLevelOf(400) === 4, '400 -> lv4');
  });

  check('salita 75 -> 100', () => {
    const s = createEnergyState(75);
    const r = applyEnergyDelta(s, 25, 'pickup');
    assert(s.energy === 100, 'energy 100');
    assert(r.lightLevel === 2, 'sale a 2');
    assert(r.leveledUp, 'feedback salita');
  });

  check('soglie 200 e 300', () => {
    const s = createEnergyState(199);
    applyEnergyDelta(s, 1, 'pickup');
    assert(lightLevelOf(s.energy) === 3, '200 lv3');
    applyEnergyDelta(s, 100, 'pickup');
    assert(lightLevelOf(s.energy) === 4, '300 lv4');
  });

  check('clamp 0 e 400, barra a 400', () => {
    const s = createEnergyState(390);
    applyEnergyDelta(s, 50, 'pickup');
    assert(s.energy === 400, 'max 400');
    assert(barProgress(400) === 100, 'barra 100%');
    applyEnergyDelta(s, -999, 'hurt');
    assert(s.energy === 0, 'min 0');
    assert(barProgress(0) === 0, 'barra 0');
  });

  check('retrocessione 205 -> 190 una sola onda', () => {
    const s = createEnergyState(205);
    const r = applyEnergyDelta(s, -15, 'wave');
    assert(s.energy === 190, '190');
    assert(r.previousLightLevel === 3, 'era fiamma');
    assert(r.lightLevel === 2, 'diventa brace');
    assert(r.emitDowngradeWave, 'onda automatica');
  });

  check('attraversare due soglie emette una sola onda', () => {
    const s = createEnergyState(310);
    const r = applyEnergyDelta(s, -150, 'hurt');
    assert(s.energy === 160, '160');
    assert(r.previousLightLevel === 4, 'da nova');
    assert(r.lightLevel === 2, 'a brace');
    assert(r.emitDowngradeWave, 'una onda');
  });

  check('da livello 1 a zero nessuna onda', () => {
    const s = createEnergyState(8);
    const r = applyEnergyDelta(s, -8, 'hurt');
    assert(s.energy === 0, 'zero');
    assert(!r.emitDowngradeWave, 'niente onda');
    assert(!s.attacksEnabled, 'attacchi off');
  });

  check('onda minima e mega', () => {
    const tap = interpolateWave(0);
    assert(tap.cost === 10, 'costo 10');
    assert(tap.radius === 75, 'raggio 75');
    assert(!tap.mega, 'non mega');
    const almost = interpolateWave(1.99);
    assert(!almost.mega, 'non anticipare mega');
    const mega = interpolateWave(2);
    assert(mega.mega, 'mega a 2s');
    assert(mega.cost === 80, 'costo 80');
  });

  check('carica limitata dall energia', () => {
    assert(maxChargeTimeForEnergy(9) === 0, 'sotto minimo');
    const t = maxChargeTimeForEnergy(50);
    const stats = interpolateWave(t);
    assert(stats.cost <= 50, 'costo sostenibile');
    assert(!stats.mega, '50 non paga la mega');
    assert(maxChargeTimeForEnergy(80) === 2, '80 paga la mega');
  });

  check('costo monotono', () => {
    let prev = 0;
    for (let t = 0; t <= 2; t += 0.1) {
      const c = interpolateWave(t).cost;
      assert(c >= prev, 'costo non decresce');
      prev = c;
    }
  });

  return results;
}
