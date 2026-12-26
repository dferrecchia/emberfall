/** Foresta dei Sussurri — 1-5: Il tempio dimenticato. Same forest compiler and pack. */
import layout from '../../assets/worlds/forest/levels/forest-05.json?v=f24' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f23';

const compiled = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-06' },
  hints: [
    { x: 200, y: 605, text: 'Raccogli luce: il raggio C costa 40' },
    { x: 400, y: 567, text: 'Sulla pietra, guarda a destra e premi C' },
    { x: 720, y: 566, text: 'La porta si apre quando il raggio colpisce il disco' },
    { x: 815, y: 625, text: 'Prima fiammella — checkpoint' },
    { x: 1320, y: 515, text: 'Sali fino alla pietra di mira' },
    { x: 1430, y: 465, text: 'Raggio verso destra: il sigillo è in linea' },
    { x: 1910, y: 576, text: 'Senza luce? Risali da questo lato' },
    { x: 1750, y: 465, text: 'Seconda fiammella — checkpoint in quota' },
    { x: 2310, y: 575, text: 'La nicchia è raggiungibile anche da sinistra' },
    { x: 2830, y: 495, text: 'Ora guarda a sinistra e usa C' },
    { x: 2385, y: 495, text: 'Terza fiammella — checkpoint in quota' },
    { x: 3450, y: 625, text: 'Raccogli luce: tre ombre sono in fila' },
    { x: 3700, y: 550, text: 'Puoi anche evitare le ombre sui rami alti' },
    { x: 4870, y: 625, text: 'Quarta fiammella — checkpoint' },
    { x: 5290, y: 580, text: 'Il portale si apre con quattro fiammelle' },
  ],
});

export const forest05 = { ...compiled, difficulty: 3, templeRuins: layout.templeRuins, lightPuzzles: layout.puzzles };
export { layout as forest05Layout };
export const flameById = Object.fromEntries(layout.flames.map(f => [f.id, f]));
