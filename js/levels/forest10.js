/** Foresta dei Sussurri – 1-10, boss arena. Boss is separate from ordinary enemies. */
import layout from '../../assets/worlds/forest/levels/forest-10.json?v=f29' with { type: 'json' };
import { compileForestLevel } from './compileForestLevel.js?v=f23';
export const forest10 = {
  ...compileForestLevel(layout, {next:null,hints:[]}),
  difficulty:5, boss:{...layout.boss},
};
export {layout as forest10Layout};
