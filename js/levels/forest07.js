/** Foresta dei Sussurri - 1-7: La Radura Perduta. Exploration in the existing forest pack. */
import layout from '../../assets/worlds/forest/levels/forest-07.json?v=f26' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f23';

const compiled = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-08' },
  hints: [
    { x: 255, y: 565, text: 'Sulle radici si nascondono piccole riserve di luce' },
    { x: 900, y: 610, text: 'Prima fiammella - checkpoint' },
    { x: 1320, y: 565, text: 'Il santuario è in alto: puoi salire da entrambi i lati' },
    { x: 1960, y: 425, text: 'Seconda fiammella - checkpoint in quota' },
    { x: 1800, y: 360, text: 'Segui i germogli: il ramo continua ancora più in alto' },
    { x: 2590, y: 565, text: 'La luce oltre i rami: cerca il terzo santuario' },
    { x: 3290, y: 415, text: 'Terza fiammella - checkpoint in quota' },
    { x: 4070, y: 565, text: 'Esplora la corona della radura, oppure passa a terra' },
    { x: 5020, y: 610, text: 'Quarta fiammella - checkpoint' },
    { x: 5850, y: 600, text: 'Quattro fiammelle accese? Attraversa il portale' },
  ],
});

export const forest07 = { ...compiled, difficulty: 3, exploration: layout.exploration };
export { layout as forest07Layout };
export const flameById = Object.fromEntries(layout.flames.map(f => [f.id, f]));
