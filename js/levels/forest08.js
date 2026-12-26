/** Foresta dei Sussurri - 1-8: La Selva Spezzata. Precision on the original forest pack. */
import layout from '../../assets/worlds/forest/levels/forest-08.json?v=f28' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f23';

const compiled = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-09' },
  hints: [
    { x: 850, y: 570, text: 'Prima fiammella - checkpoint' },
    { x: 980, y: 570, text: 'Il ponte cede: salta o resta sul ramo più basso' },
    { x: 2250, y: 570, text: 'Aspetta la piattaforma di legno; puoi usare i rami sotto' },
    { x: 3000, y: 570, text: 'Seconda fiammella - checkpoint' },
    { x: 3660, y: 570, text: 'Attraversa il ponte prima che crolli' },
    { x: 4280, y: 570, text: 'Terza fiammella - checkpoint' },
    { x: 4900, y: 570, text: 'Sali quando la piattaforma si avvicina alla sponda' },
    { x: 5770, y: 570, text: 'Quarta fiammella - checkpoint' },
    { x: 6000, y: 570, text: 'Due salti sui gradini di pietra' },
    { x: 6580, y: 570, text: 'Attraversa il portale con tutte le fiammelle' },
  ],
});

export const forest08 = { ...compiled, difficulty: 4, precision: layout.precision };
export { layout as forest08Layout };
export const flameById = Object.fromEntries(layout.flames.map(f => [f.id, f]));
