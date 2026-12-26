/** Foresta dei Sussurri — schema 3: Le chiome danzanti.
 * Layout: assets/worlds/forest/levels/forest-03.json.
 * Compiled by the same data-driven loader as forest02.
 */
import layout from '../../assets/worlds/forest/levels/forest-03.json?v=f22' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f22';

export const forest03 = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-04' },
  hints: [
    { x: 805, y: 655, text: 'Prima fiammella — checkpoint' },
    { x: 945, y: 650, text: 'Sali lungo i rami; il fungo è una scorciatoia' },
    { x: 1660, y: 370, text: 'Seconda fiammella — checkpoint in quota' },
    { x: 1790, y: 385, text: 'Aspetta la radice mobile, oppure risali dal basso' },
    { x: 2310, y: 315, text: 'Terza fiammella — checkpoint in quota' },
    { x: 2820, y: 660, text: 'Ricaricati prima delle ombre' },
    { x: 3660, y: 650, text: 'Sali verso l’ultima luce' },
    { x: 4210, y: 425, text: 'Quarta fiammella — checkpoint' },
    { x: 4390, y: 440, text: 'La radice mobile è facoltativa' },
    { x: 5220, y: 610, text: 'Il portale si apre con quattro fiammelle' },
  ],
});

export { layout as forest03Layout };
export const flameById = Object.fromEntries(layout.flames.map(f => [f.id, f]));

