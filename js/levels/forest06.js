/** Foresta dei Sussurri - 1-6: Il Sentiero delle Ombre. Same forest compiler and pack. */
import layout from '../../assets/worlds/forest/levels/forest-06.json?v=f25' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f23';

const compiled = compileForestLevel(layout, {
  next: { worldId: 'forest', schemeId: 'forest-07' },
  hints: [
    { x: 250, y: 545, text: 'Tocca X: una piccola onda costa 10 luce' },
    { x: 1050, y: 590, text: 'Prima fiammella - checkpoint' },
    { x: 1280, y: 540, text: 'Ricaricati: tieni X per circa un secondo' },
    { x: 1570, y: 530, text: 'Con poca luce usa i rami o salta le ombre' },
    { x: 2050, y: 590, text: 'Seconda fiammella - checkpoint' },
    { x: 2260, y: 530, text: 'C: il raggio costa 40 e colpisce in linea' },
    { x: 3320, y: 590, text: 'Terza fiammella - checkpoint' },
    { x: 3510, y: 530, text: 'Raccogli luce per la mega onda: 80' },
    { x: 3660, y: 535, text: 'Tieni X fino a carica piena (2 s)' },
    { x: 4590, y: 530, text: 'Scegli: salta, usa i rami o attacca' },
    { x: 5190, y: 590, text: 'Quarta fiammella - checkpoint' },
    { x: 5660, y: 580, text: 'Attraversa il portale con quattro fiammelle' },
  ],
});

export const forest06 = { ...compiled, difficulty: 3, combatStaging: layout.staging };
export { layout as forest06Layout };
export const flameById = Object.fromEntries(layout.flames.map(f => [f.id, f]));
