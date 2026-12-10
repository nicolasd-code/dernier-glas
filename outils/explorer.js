/*
 * Lance l'explorateur (js/explorateur.js) sur les cercles, sans navigateur et sans ennemis.
 * Il dit si chaque cercle se termine, et sinon où est le problème, case par case (V<ligne>-H<colonne>).
 * Usage : node outils/explorer.js [cercles] [--graines=1,42,9001]
 *   ex. node outils/explorer.js            → les 7 cercles, 5 graines chacun
 *       node outils/explorer.js 3 --graines=12345
 * Pour voir une case dans le jeu : ouvrir index.html#construction-<cercle>-<graine> (quadrillage, pas d'ennemis).
 * Code de sortie 1 s'il y a un problème.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { window: {}, console };
ctx.window.G = {};
vm.createContext(ctx);
for (const f of ['base.js', 'niveaux.js', 'monde.js', 'explorateur.js']) {
  let src = fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
  if (f === 'base.js') src = src.replace(/G\.stock = \{[\s\S]*?\n  \};/, 'G.stock = { lire: (k, d) => d, ecrire() {} };');
  vm.runInContext(src, ctx);
}
const G = ctx.window.G;
G.Decor = { peindreMorceau: () => null }; // pas d'images : on ne regarde que les tuiles

const args = process.argv.slice(2);
const cercles = (args.find(a => /^\d/.test(a)) || '1,2,3,4,5,6,7').split(',').map(Number);
const graines = ((args.find(a => a.startsWith('--graines=')) || '').slice(10) || '1,42,777,9001,123456').split(',').map(Number);
// --controle : on casse exprès un niveau (un mur de 14 tuiles devant la porte) pour vérifier que l'explorateur le voit
if (args.includes('--controle')) {
  const niv = G.Monde.construire(1, 1 + 7919);
  const porte = niv.objets.find(o => o.type === 'D'), px = Math.floor(porte.x / 16), py = Math.floor(porte.y / 16) - 1;
  for (const dx of [-6, -5, 5, 6]) for (let y = py - 14; y <= py; y++) niv.tuiles[y * niv.w + px + dx] = 1;
  for (let x = px - 6; x <= px + 6; x++) niv.tuiles[(py - 14) * niv.w + x] = 1;
  const r = G.Explorateur.analyser(niv);
  console.log('Contrôle (porte murée) :');
  for (const p of r.problemes) console.log(`  problème case ${p.case} (vertical ${p.v}, horizontal ${p.h}) : ${p.texte}`);
  process.exit(r.problemes.some(p => p.type === 'saut') ? 0 : 1);
}
let total = 0;
for (const z of cercles) for (const g of graines) {
  const t0 = Date.now();
  const graine = g + z * 7919; // même formule que le jeu (jeu.js, chargerZone)
  const niv = G.Monde.construire(z, graine);
  const r = G.Explorateur.analyser(niv);
  const ms = Date.now() - t0;
  const titre = `cercle ${z}, graine ${g} (${niv.w}×${niv.h} tuiles, ${r.cases.nx}×${r.cases.ny} cases, ${niv.morceaux.length} morceaux, ${ms} ms)`;
  if (!r.problemes.length) { console.log('  ok   ' + titre); continue; }
  total += r.problemes.length;
  console.log('  ÉCHEC ' + titre);
  for (const p of r.problemes) console.log(`         problème case ${p.case} (vertical ${p.v}, horizontal ${p.h}) : ${p.texte}  [morceau ${p.morceau || '?'}, tuile ${p.x},${p.y}]`);
}
if (total) { console.error(`\n${total} problème(s). Pour voir : index.html#construction-<cercle>-<graine>`); process.exit(1); }
console.log('\nTous les cercles se terminent.');
