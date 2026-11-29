// Regenerates server/catalog.json (server-side price list) from src/data.ts.
// Run after changing property prices:  npm run catalog
import { build } from 'esbuild';
import fs from 'fs';
const out = '.catalog-tmp.mjs';
await build({ entryPoints: ['src/data.ts'], bundle: true, format: 'esm', outfile: out, loader: { '.jpg': 'empty', '.png': 'empty' }, logLevel: 'silent' });
const { PROPERTIES } = await import('../' + out);
fs.rmSync(out);
const slim = PROPERTIES.map((p) => ({ id: p.id, name: p.name, loc: p.loc, priceNum: p.priceNum,
  roomTiers: p.roomTiers?.map((t) => ({ type: t.type, label: t.label, pricePerSem: t.pricePerSem })) }));
fs.writeFileSync('server/catalog.json', JSON.stringify(slim, null, 2));
console.log(`catalog.json: ${slim.length} properties`);
