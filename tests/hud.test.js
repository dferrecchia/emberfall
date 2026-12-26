import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHARED_ASSETS } from '../js/core/AssetPaths.js';
import { CONFIG } from '../js/config.js';
import { barProgress, interpolateWave, lightLevelOf, maxChargeTimeForEnergy } from '../js/systems/LightEnergy.js';
import { beamHudLabel, beamReadyOf, emberIdleSprite, hudStateFromGame } from '../js/render/HUD.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function mockGame(energy, extra = {}) {
  const flames = extra.flames || [
    { id: 'f1', lit: false },
    { id: 'f2', lit: false },
    { id: 'f3', lit: false },
  ];
  const litCount = flames.filter((f) => f.lit).length;
  return {
    state: extra.state || 'playing',
    energy: { energy, lightLevel: lightLevelOf(energy) },
    ember: {
      charging: Boolean(extra.charging),
      chargeTime: extra.chargeTime || 0,
      beamCooldown: extra.beamCooldown || 0,
      x: 100,
      y: 200,
      w: 28,
      h: 36,
    },
    progress: { flames, litCount },
    flames,
    camera: { x: 0, y: 0 },
    canvas: {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
    },
    ...extra.game,
  };
}

export async function runHudTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  const EmberHUD = require('../assets/shared/ui/hud.js');

  check('asset HUD condivisi, manifest misurato, niente preview-assets', () => {
    const files = [
      `${SHARED_ASSETS.ui}/hud.json`,
      `${SHARED_ASSETS.ui}/hud-panels.png`,
      `${SHARED_ASSETS.ui}/hud-icons.png`,
      `${SHARED_ASSETS.ui}/hud.js`,
      `${SHARED_ASSETS.ui}/hud.css`,
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    assert(!existsSync(join(root, 'assets/shared/ui/preview-assets')), 'preview-assets non importati');
    assert(!existsSync(join(root, 'assets/worlds/forest/ui/hud.json')), 'HUD non duplicato nella foresta');
    const manifest = JSON.parse(readFileSync(join(root, `${SHARED_ASSETS.ui}/hud.json`), 'utf8'));
    assert(manifest.shared === true, 'shared');
    assert(manifest.atlases.panels.width === 1536 && manifest.atlases.icons.width === 1254, 'atlanti');
    assert(manifest.frames.energy.rect.join(',') === '31,72,713,186', 'energy rect');
    assert(manifest.frames.medallion.rect.join(',') === '968,341,350,327', 'medaglione');
    assert(manifest.frames.flame4.rect[0] === 30, 'forme non a griglia cieca');
    assert(manifest.forms.length === 4, 'quattro forme');
    assert(manifest.forms[0].name === 'Scintilla' && manifest.forms[3].name === 'Nova', 'nomi forma');
    assert(EmberHUD.manifest.frames.charge.rect[2] === 708, 'skin usa rettangoli');
  });

  check('soglie energetiche della barra locale', () => {
    const cases = [
      [0, 1, 0],
      [1, 1, 1],
      [99, 1, 99],
      [100, 2, 0],
      [199, 2, 99],
      [200, 3, 0],
      [299, 3, 99],
      [300, 4, 0],
      [400, 4, 100],
    ];
    for (const [energy, level, within] of cases) {
      const state = hudStateFromGame(mockGame(energy));
      assert(state.lightLevel === level, `${energy} livello`);
      assert(state.energyInLevel === within, `${energy} barra ${state.energyInLevel}`);
      assert(state.levelCapacity === 100, `${energy} capacita`);
      assert(state.zeroEnergy === (energy === 0), `${energy} zero`);
      assert(barProgress(energy) === within, `${energy} barProgress`);
    }
  });

  check('carica, limite energetico e mega onda dal motore', () => {
    const idle = hudStateFromGame(mockGame(50));
    assert(!idle.isCharging && idle.chargeRatio === 0, 'carica nascosta a riposo');

    const capTime = maxChargeTimeForEnergy(40);
    const limited = hudStateFromGame(mockGame(40, { charging: true, chargeTime: capTime }));
    const cap = capTime / CONFIG.wave.maxChargeTime;
    assert(limited.isCharging, 'carica visibile');
    assert(Math.abs(limited.chargeLimit - cap) < 1e-9, 'limite dal motore');
    assert(limited.chargeLimit < 1, 'energia insufficiente per mega');
    assert(!limited.megaReady, 'mega non pronta');
    assert(limited.chargeCost === interpolateWave(capTime).cost, 'costo dal combat');

    const full = hudStateFromGame(mockGame(80, { charging: true, chargeTime: 2 }));
    assert(full.chargeLimit === 1, 'carica piena sostenibile');
    assert(full.megaReady && full.chargeRatio === 1, 'mega onda confermata');
    assert(full.chargeCost === interpolateWave(2).cost, 'costo mega');
  });

  check('raggio, fiammelle e pausa leggono lo stato reale', () => {
    const ready = mockGame(50);
    assert(beamReadyOf(ready), 'raggio pronto');
    assert(beamHudLabel(ready) === 'Raggio pronto (C)', 'etichetta pronta');

    const poor = mockGame(20);
    assert(!beamReadyOf(poor), 'raggio bloccato da energia');
    assert(hudStateFromGame(poor).beamCooldownRatio === 0, 'cooldown spento senza energia');

    const cooling = mockGame(80, { beamCooldown: 0.3 });
    assert(!beamReadyOf(cooling), 'raggio in ricarica');
    assert(Math.abs(hudStateFromGame(cooling).beamCooldownRatio - 0.5) < 1e-9, 'barra cooldown');

    const charging = mockGame(80, { charging: true, chargeTime: 0.4 });
    assert(!beamReadyOf(charging), 'raggio bloccato in carica');
    assert(beamHudLabel(charging) === 'Carica attiva', 'etichetta carica');

    const paused = mockGame(80, { state: 'paused' });
    assert(!beamReadyOf(paused), 'raggio in pausa');
    assert(hudStateFromGame(paused).paused, 'pausa');

    const lit = mockGame(50, {
      flames: [
        { id: 'f1', lit: true },
        { id: 'f2', lit: false },
        { id: 'f3', lit: true },
      ],
    });
    const flames = hudStateFromGame(lit);
    assert(flames.litFlames === 2 && flames.totalFlames === 3, 'contatore fiammelle');

    const four = mockGame(50, {
      flames: [
        { id: 'f1', lit: true },
        { id: 'f2', lit: true },
        { id: 'f3', lit: false },
        { id: 'f4', lit: false },
      ],
    });
    const fourHud = hudStateFromGame(four);
    assert(fourHud.litFlames === 2 && fourHud.totalFlames === 4, 'contatore 2/4 senza hardcode');
    const fourDone = hudStateFromGame(mockGame(50, {
      flames: [
        { id: 'f1', lit: true },
        { id: 'f2', lit: true },
        { id: 'f3', lit: true },
        { id: 'f4', lit: true },
      ],
    }));
    assert(fourDone.litFlames === 4 && fourDone.totalFlames === 4, 'contatore 4/4');
  });

  check('i piccoli Ember delle fiammelle usano il fotogramma idle misurato', () => {
    const manifest = JSON.parse(readFileSync(join(root, `${SHARED_ASSETS.ember}/sprites.json`), 'utf8'));
    const scintilla = emberIdleSprite(manifest, 1);
    const nova = emberIdleSprite(manifest, 4);
    assert(scintilla.file === 'ember-scintilla.png', 'forma 1');
    assert(scintilla.x === 23 && scintilla.y === 45 && scintilla.w === 208, 'idle scintilla');
    assert(nova.file === 'ember-nova.png', 'forma 4');
    assert(existsSync(join(root, `${SHARED_ASSETS.ember}/${scintilla.file}`)), 'foglio scintilla');
  });

  check('normalize della skin non inventa una quinta forma', () => {
    const high = EmberHUD.normalize({ lightLevel: 9, energyInLevel: 140, levelCapacity: 100 });
    assert(high.lightLevel === 4, 'tetto forma');
    assert(high.energyInLevel === 100, 'tetto barra');
    const mega = EmberHUD.normalize({ megaReady: true, chargeRatio: 0.4, chargeLimit: 1 });
    assert(!mega.megaReady, 'mega solo a carica piena');
  });

  return results;
}
