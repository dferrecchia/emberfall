/** Foresta dei Sussurri - 1-9: Il Cuore Corrotto. The final ordinary scheme. */
import layout from '../../assets/worlds/forest/levels/forest-09.json?v=f28' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f23';

const compiled = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-10' },
  hints: [
    { x: 290, y: 570, text: 'Raccogli luce: tieni X per circa un secondo' },
    { x: 970, y: 590, text: 'Prima fiammella - checkpoint' },
    { x: 1120, y: 590, text: 'Il ponte cede; il ramo sotto resta stabile' },
    { x: 1660, y: 590, text: 'Seconda fiammella - checkpoint' },
    { x: 1890, y: 565, text: 'Aspetta le spine o sali sul ramo' },
    { x: 3200, y: 535, text: 'Dal ripiano, guarda a destra e premi C' },
    { x: 3595, y: 580, text: 'Puoi proseguire anche senza aprire il varco' },
    { x: 3830, y: 590, text: 'Terza fiammella - checkpoint' },
    { x: 3940, y: 590, text: 'Aspetta la piattaforma o usa gli appoggi inferiori' },
    { x: 4610, y: 570, text: 'C: allinea le ombre a terra, oppure salta sui rami' },
    { x: 6200, y: 570, text: 'Raccogli luce: X a carica piena colpisce nella vista' },
    { x: 6815, y: 590, text: 'Quarta fiammella - checkpoint' },
    { x: 7300, y: 575, text: 'Il portale conduce alla soglia del Guardiano' },
  ],
});

export const forest09 = {
  ...compiled, difficulty: 4, synthesis: layout.staging,
  lightPuzzles: layout.puzzles, corruptionRoots: layout.corruptionRoots,
};
export { layout as forest09Layout };
export const flameById = Object.fromEntries(layout.flames.map(f => [f.id, f]));
