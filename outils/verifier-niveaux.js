/*
 * Vérifie les morceaux de niveaux (js/niveaux.js) sans navigateur :
 *  - toutes les rangées d'un morceau ont la même largeur ;
 *  - morceaux ordinaires : 18 à 26 rangées, sol plein sur les 3 dernières, bords libres sur les 5 rangées au-dessus ;
 *  - seules des lettres connues de la légende sont utilisées ;
 *  - le plan de chaque cercle se construit (plusieurs graines) : une seule route, longue, sans descente verticale ;
 *  - les pentes générées (lot 23) ont un sol qui ne fait que descendre, des bords libres et des fosses franchissables.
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
const LEGENDE = new Set('.#=^v~REFGPL|BSDaANVJX'.split(''));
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
for (const c of [].concat(N.GENERIQUES, N.PIEGES, N.RECITS)) verifierMorceau(c, true);
for (const c of N.HAUTS) verifierMorceau(c, true);
for (const k in N.SPECIAUX) verifierMorceau(Object.assign({ id: k }, N.SPECIAUX[k]), ['depart', 'cloche', 'fin', 'sanctuaire'].includes(k));
for (const c of N.MONTEES) verifierMorceau(c, false);
// plans (v5 : une seule route, longue ; aucune montée jouée à l'envers)
for (let z = 1; z <= N.NB_CERCLES; z++) for (const graine of [1, 42, 9001]) {
  const p = N.plan(z, graine);
  if (p.rangees.length !== 1) pb('plan ' + z, 'une seule route attendue');
  const ms = p.rangees[0].morceaux;
  if (z !== N.NB_CERCLES && ms[ms.length - 1].id !== 'fin') pb('plan ' + z, 'la route doit finir par la porte');
  if (ms.length < 30) pb('plan ' + z, `route trop courte (${ms.length} morceaux)`);
  const larg = ms.reduce((a, m) => a + m.rows[0].length, 0);
  if (larg < 1200) pb('plan ' + z, `route trop courte (${larg} tuiles)`);
  if (ms.some(m => /-desc$/.test(m.id))) pb('plan ' + z, 'descente verticale');
  ms.forEach((m, k) => verifierMorceau(Object.assign({}, m, { id: `plan ${z}/${graine} morceau ${k} ${m.id}` }), false));
}
// pentes : bords libres sur 5 rangées au-dessus du sol, sol qui descend sans jamais remonter, fosses de 5 au plus
for (let i = 0; i < 300; i++) {
  let x = i * 2654435761 % 4294967296;
  const rng = () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; };
  const p = N.pente(rng), r = p.rows, w = r[0].length, h = r.length;
  verifierMorceau(Object.assign({}, p, { id: 'pente ' + i + ' ' + p.id }), false);
  for (const c of [0, w - 1]) { const s0 = N.premierSol(r, c); for (let y = s0 - 5; y < s0; y++) if (r[y][c] !== '.') pb('pente ' + i, `bord obstrué (x=${c}, y=${y})`); }
  if (N.premierSol(r, 0) !== N.LIBRE_PENTE) pb('pente ' + i, 'entrée mal placée');
  if (N.premierSol(r, w - 1) !== h - 3) pb('pente ' + i, 'sortie mal placée');
  let prec = 0, trou = 0;
  for (let c = 0; c < w; c++) {
    let y = 0; while (y < h && r[y][c] !== '#' && r[y][c] !== '^' && r[y][c] !== '~') y++;
    if (r[y] && r[y][c] === '^') { trou++; if (trou > 5) pb('pente ' + i, 'fosse trop large'); } else trou = 0;
    if (y < prec - 1 && !p.annexe) pb('pente ' + i, `le sol remonte (x=${c})`);
    prec = Math.max(prec, y);
  }
}
if (problemes.length) { console.error(problemes.join('\n')); process.exit(1); }
console.log('Niveaux : tout est en ordre (' + (N.GENERIQUES.length + N.HAUTS.length + N.MONTEES.length + N.PIEGES.length + N.RECITS.length) + ' morceaux, ' + N.NB_CERCLES + ' cercles).');
