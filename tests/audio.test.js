import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AudioSystem } from '../js/systems/Audio.js';
import { createDefaultSettings, loadSettings, normalizeSettings, saveSettings } from '../js/systems/Settings.js';
import { CONFIG } from '../js/config.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const REQUIRED_IDS = [
  'menu_theme',
  'victory',
  'defeat',
  'forest_music',
  'forest_ambience',
  'step_1',
  'step_2',
  'jump',
  'land',
  'pickup_light',
  'hurt',
  'extinguish',
  'charge',
  'pulse_small',
  'pulse_charged',
  'pulse_mega',
  'beam',
  'level_up',
  'level_down',
  'enemy_dissolve',
  'ui_confirm',
  'ui_hover',
  'ui_cancel',
  'sanctuary_ignite',
  'checkpoint',
  'bridge_crack',
  'bridge_collapse',
  'trap_warning',
  'spikes_emerge',
  'sigil_activate',
  'portal_open',
  'portal_enter',
];

export async function runAudioTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  const manifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('manifest canonico: 32 asset, ID unici, file WAV presenti', () => {
    assert(Array.isArray(manifest.assets) && manifest.assets.length === 32, '32 asset');
    const ids = new Set();
    for (const asset of manifest.assets) {
      assert(asset.id && !ids.has(asset.id), `id duplicato ${asset.id}`);
      ids.add(asset.id);
      assert(typeof asset.src === 'string' && asset.src.startsWith('assets/'), `src root ${asset.id}`);
      assert(existsSync(join(root, asset.src)), `manca ${asset.src}`);
      assert(asset.bus && Number.isFinite(asset.gain), `bus/gain ${asset.id}`);
    }
    for (const id of REQUIRED_IDS) assert(ids.has(id), `ID richiesto ${id}`);
    const wavs = manifest.assets.filter((asset) => asset.format === 'wav');
    assert(wavs.length === 32, '32 wav');
    assert(manifest.assets.filter((asset) => asset.loop).length === 3, '3 loop');
  });

  check('loop e worldMix della foresta arrivano dal manifest', () => {
    for (const id of ['menu_theme', 'forest_music', 'forest_ambience']) {
      const asset = manifest.assets.find((item) => item.id === id);
      assert(asset.loop === true, `${id} loop`);
      assert(Number.isFinite(asset.loopStart) && Number.isFinite(asset.loopEnd), `${id} punti loop`);
    }
    assert(manifest.worldMix.transitionSeconds === 1.8, 'transizione 1.8s');
    assert(manifest.worldMix.stages.length === 4, '4 stadi');
    assert(manifest.worldMix.stages[0].cutoffHz === 1800, 'stadio 0');
    assert(manifest.worldMix.stages[3].musicMultiplier === 1, 'stadio 3');
    assert(manifest.settings.ambienceFollowsMusic === true, 'ambiente segue musica');
    assert(manifest.settings.uiFollowsEffects === true, 'ui segue effetti');
    const charge = manifest.assets.find((item) => item.id === 'charge');
    const beam = manifest.assets.find((item) => item.id === 'beam');
    assert(charge.loop === false && beam.loop === false, 'carica e raggio one-shot');
  });

  check('AudioSystem espone bus e volumi senza sbloccare il contesto', () => {
    const audio = new AudioSystem();
    audio.setMusicVolume(0.2);
    audio.setSfxVolume(0.9);
    assert(audio.musicVolume === 0.2 && audio.sfxVolume === 0.9, 'volumi separati');
    assert(audio.ctx === null && audio.started === false, 'nessun autoplay in costruzione');
    audio.insufficient();
    audio.playWave({ mega: false, charge: 0.2 });
    audio.uiHover();
    audio.worldMix = manifest.worldMix;
    audio.setLitTotal(3);
    assert(audio.mixForLit(0, 3).cutoffHz === 1800, 'audio 0/3');
    assert(audio.mixForLit(1, 3).cutoffHz === 3200, 'audio 1/3');
    assert(audio.mixForLit(2, 3).cutoffHz === 6000, 'audio 2/3');
    assert(audio.mixForLit(3, 3).cutoffHz === 12000, 'audio 3/3');
    audio.setLitTotal(4);
    const a0 = audio.mixForLit(0, 4);
    const a1 = audio.mixForLit(1, 4);
    const a2 = audio.mixForLit(2, 4);
    const a3 = audio.mixForLit(3, 4);
    const a4 = audio.mixForLit(4, 4);
    assert(a0.cutoffHz === 1800 && a4.cutoffHz === 12000, 'audio 0/4 e 4/4');
    assert(a1.cutoffHz > a0.cutoffHz && a2.cutoffHz > a1.cutoffHz, 'audio 1/4 e 2/4 progressivi');
    assert(a3.cutoffHz > a2.cutoffHz && a4.cutoffHz > a3.cutoffHz, 'audio 3/4 e 4/4 progressivi');
    assert(audio.mixForLit(3, 3).musicMultiplier === 1, '3/3 resta mix pieno');
  });

  check('Settings Manager persiste musica ed effetti senza uscire da 0–1', () => {
    const defaults = createDefaultSettings();
    assert(defaults.music === CONFIG.audio.music, 'default musica');
    const clamped = normalizeSettings({ music: 4, effects: -2 }, defaults);
    assert(clamped.music === 1 && clamped.effects === 0, 'clamp');
    const memory = new Map();
    globalThis.localStorage = {
      getItem: (key) => (memory.has(key) ? memory.get(key) : null),
      setItem: (key, value) => memory.set(key, String(value)),
    };
    saveSettings({ music: 0.33, effects: 0.44, reducedMotion: true });
    const loaded = loadSettings();
    assert(loaded.music === 0.33 && loaded.effects === 0.44 && loaded.reducedMotion === true, 'persistenza');
    delete globalThis.localStorage;
  });

  return results;
}
