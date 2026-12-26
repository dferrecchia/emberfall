/**
 * Foresta dei Sussurri — schema 2, Il labirinto delle radici.
 * Layout di progetto: assets/worlds/forest/levels/forest-02.json
 * Coordinate JSON: piedi/base per entità a terra, centro per volanti e pickup.
 * Coordinate motore: Ember/nemici/pickup in alto-sinistra della hitbox.
 */
import layout from '../../assets/worlds/forest/levels/forest-02.json?v=bounce2' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=bounce2';

export const forest02 = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-03' },
  hints: [
    { x: 80, y: 500, text: 'Raccogli i frammenti di luce' },
    { x: 360, y: 500, text: 'Salta il varco e atterra in sicurezza' },
    { x: 860, y: 500, text: 'Passa sul santuario per accenderlo' },
    { x: 1380, y: 500, text: 'Il fungo elastico lancia verso la piattaforma alta' },
    { x: 1140, y: 430, text: 'Dal ramo alto, colpisci il sigillo con C' },
    { x: 1280, y: 500, text: 'I rovi si saltano o cadono con la luce' },
    { x: 1680, y: 500, text: 'I due sentieri si riuniscono più avanti' },
    { x: 2140, y: 500, text: 'Salta il varco verso la radura' },
    { x: 2320, y: 500, text: 'Seconda fiammella · checkpoint' },
    { x: 2720, y: 500, text: 'Ricaricati prima delle ombre' },
    { x: 3180, y: 500, text: 'Il fungo lancia verso i rami alti' },
    { x: 2940, y: 500, text: 'Una mega onda pulisce l\'inquadratura' },
    { x: 3640, y: 500, text: 'I rovi si saltano o cadono con la luce' },
    { x: 4180, y: 500, text: 'Il cristallo viola anticipa le spine' },
    { x: 4240, y: 455, text: 'I rami alti evitano le spine' },
    { x: 4760, y: 500, text: 'Terza fiammella · checkpoint' },
    { x: 4980, y: 448, text: 'Il portale si apre quando tutte le fiammelle sono accese' },
  ],
});

export { layout as forest02Layout };
export const flameById = Object.fromEntries(layout.flames.map((flame) => [flame.id, flame]));
