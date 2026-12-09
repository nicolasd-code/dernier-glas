/*
 * Vérifie les morceaux de niveaux (js/niveaux.js) sans navigateur :
 *  - toutes les rangées d'un morceau ont la même largeur ;
 *  - morceaux ordinaires : 18 à 26 rangées, sol plein sur les 3 dernières, bords libres sur les 5 rangées au-dessus ;
 *  - seules des lettres connues de la légende sont utilisées ;
 *  - le plan de chaque cercle se construit (plusieurs graines) et les puits sont cohérents.
 * Usage : node outils/verifier-niveaux.js     (code de sortie 1 en cas de problème)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { window: {}, console };
ctx.window.G = {};
vm.createContext(ctx);
for (const f of ['base.js', 'niveaux.js']) {
  let src = fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
  if (f === 'base.js') src = src.replace(/G\.stock = \{[\s\S]*?\n  \};/, 'G.stock = { lire: (k, d) => d, ecrire() {} };');
  vm.runInContext(src, ctx);
}
const N = ctx.window.G.Niveaux;
const LEGENDE = new Set('.#=^v~RKEFGPL|BSDaANVJXc$'.split(''));
const problemes = [];
const pb = (id, m) => problemes.push(`${id} : ${m}`);

function verifierMorceau(c, ordinaire) {
  const r = c.rows, w = r[0].length;
  r.forEach((l, y) => { if (l.length !== w) pb(c.id, `rangée ${y} de largeur ${l.length} au lieu de ${w}`); for (const ch of l) if (!LEGENDE.has(ch)) pb(c.id, `lettre inconnue « ${ch} » rangée ${y}`); });
  if (!ordinaire) return;
  const h = r.length;
  if (h > 26 || h < 18) pb(c.id, `${h} rangées (attendu 18 à 26, complété à 26 par le haut)`);
  for (let y = h - 3; y < h; y++) for (const x of [0, w - 1]) if (r[y][x] !== '#') pb(c.id, `sol absent au bord (x=${x}, y=${y})`);
  for (let y = h - 8; y < h - 3; y++) for (const x of [0, w - 1]) if (r[y][x] !== '.') pb(c.id, `bord obstrué (x=${x}, y=${y}) : « ${r[y][x]} »`);
}
for (const c of [].concat(N.GENERIQUES, N.PIEGES, N.ENIGMES, N.RECITS)) verifierMorceau(c, true);
for (const c of N.HAUTS) verifierMorceau(c, true);
for (const k in N.SPECIAUX) verifierMorceau(Object.assign({ id: k }, N.SPECIAUX[k]), ['depart', 'cloche', 'fin', 'sanctuaire'].includes(k));
for (const c of N.MONTEES) verifierMorceau(c, false);
// les énigmes ont trois clochettes, une herse et un reliquaire
for (const c of N.ENIGMES) {
  const t = c.rows.join('');
  if ((t.match(/c/g) || []).length !== 3) pb(c.id, 'une énigme doit avoir 3 clochettes');
  if (!t.includes('K') || !t.includes('$')) pb(c.id, 'herse (K) ou reliquaire ($) manquant');
}
// plans
for (let z = 1; z <= N.NB_CERCLES; z++) for (const graine of [1, 42, 9001]) {
  const p = N.plan(z, graine);
  if (p.rangees.length !== 3) pb('plan ' + z, 'trois rangées attendues');
  p.rangees.forEach((rg, k) => rg.morceaux.forEach(m => verifierMorceau(Object.assign({}, m, { id: `plan ${z}/${graine} rangée ${k} ${m.id}` }), false)));
}
const pu = N.puits(8, 40, 'g', () => 0.3);
verifierMorceau({ id: 'puits', rows: pu }, false);
if (pu[7][0] !== '.' || pu[39][0] !== '.' || pu[8][0] !== '#' || pu[40][0] !== '#') pb('puits', 'ouvertures mal placées');

if (problemes.length) { console.error(problemes.join('\n')); process.exit(1); }
console.log('Niveaux : tout est en ordre (' + (N.GENERIQUES.length + N.HAUTS.length + N.MONTEES.length + N.PIEGES.length + N.ENIGMES.length + N.RECITS.length) + ' morceaux, ' + N.NB_CERCLES + ' cercles).');
