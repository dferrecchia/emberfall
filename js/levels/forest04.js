/** Foresta dei Sussurri — 1-4: La palude delle ombre. Same forest compiler and pack. */
import layout from '../../assets/worlds/forest/levels/forest-04.json?v=f23' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f23';

const compiled = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-05' },
  hints: [
    { x: 810, y: 545, text: 'Prima fiammella: riparati tra le radici' },
    { x: 1260, y: 540, text: 'Il ponte scricchiola: passa o scendi sul ramo' },
    { x: 1565, y: 530, text: 'Le spine avvisano prima di emergere. Sali sui rami' },
    { x: 1930, y: 490, text: 'Aspetta tra le trappole, oppure resta in alto' },
    { x: 2600, y: 545, text: 'Seconda fiammella: rifugio e riserva di luce' },
    { x: 3210, y: 545, text: 'Il ramo basso resta anche se il ponte cede' },
    { x: 3520, y: 545, text: 'Terza fiammella: ancora un tratto di spine' },
    { x: 3830, y: 500, text: 'Salta sui rami per evitare le spine' },
    { x: 4420, y: 490, text: 'Ultima trappola: osserva il ritmo' },
    { x: 4790, y: 545, text: 'Quarta fiammella — checkpoint' },
    { x: 5310, y: 505, text: 'Il portale si apre con quattro fiammelle' },
  ],
});

export const forest04 = { ...compiled, difficulty: 2, visualPools: layout.visualPools };
export { layout as forest04Layout };
export const flameById = Object.fromEntries(layout.flames.map(f => [f.id, f]));
