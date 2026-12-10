/*
 * Essai du lot 14 : difficulté et télémétrie locale, dans le vrai jeu, sans écran.
 *   - la difficulté change la vie des gardiens et des monstres et le poids des coups ;
 *   - une mort compte dans le cercle (et « gardien » si elle a lieu dans l'arène) ;
 *   - finir un cercle remplit la télémétrie ; les Chroniques et l'écran de fin affichent les tableaux ;
 *   - aucune erreur JavaScript.
 * Usage : node outils/essai-difficulte.js
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message + '\n' + (e.stack || '')));
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur`);
  await page.waitForTimeout(600);
  const echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };

  // vie du gardien et des monstres selon la difficulté
  const mesure = async niveau => page.evaluate(async niveau => {
    localStorage.clear(); G.Reglages.ecrire('difficulte', niveau);
    G.Jeu.continuer({ version: 3, classe: 'chasseur', zone: 1, graine: 77, reliques: [] });
    await new Promise(r => setTimeout(r, 150));
    const a = G.Jeu.arenes.find(a => a.boss); G.Joueur.placer(G.Jeu.J, a.x0 + 90, a.sol);
    await new Promise(r => setTimeout(r, 300));
    const e = G.Ennemis.creer(Object.keys(G.Ennemis.DEFS)[0], 0, 0, 1, () => 0.5, false);
    return { boss: G.Jeu.boss && G.Jeu.boss.vieMax, monstre: e.vie, coups: G.Reglages.difficulte().coups };
  }, niveau);
  const f = await mesure('facile'), n = await mesure('normale'), s = await mesure('sansfin');
  console.log('  facile', JSON.stringify(f), ' normale', JSON.stringify(n), ' sans fin', JSON.stringify(s));
  verifier(f.boss < n.boss && n.boss < s.boss, 'la vie du gardien suit la difficulté');
  verifier(f.monstre < n.monstre && n.monstre < s.monstre, 'la vie des monstres suit la difficulté');
  verifier(f.coups < n.coups && n.coups < s.coups, 'le poids des coups suit la difficulté');

  // une mort dans l'arène
  const t = await page.evaluate(async () => {
    const J = G.Jeu.J; J.invuln = 0; J.rueeT = 0; J.vie = 0.25; J.envers = true; G.Jeu.enversUtilise = 9; // pas de seconde chance : une vraie mort
    G.Joueur.blesser(J, 999, J.x + 50, G.Jeu);
    await new Promise(r => setTimeout(r, 300));
    const pc = JSON.parse(JSON.stringify(G.Jeu.parCercle));
    const tele = G.Jeu.telemetrie();
    return { pc, tele };
  });
  verifier(t.pc[1] && t.pc[1].morts === 1 && t.pc[1].gardien === 1, 'la mort compte dans le cercle 1, face au gardien (' + JSON.stringify(t.pc[1]) + ')');
  verifier(t.tele.cercles[1] && t.tele.cercles[1].morts === 1, 'la télémétrie garde la mort');
  verifier(t.pc[1] && t.pc[1].temps > 0, 'le temps du cercle avance');

  const ch = await page.evaluate(() => { document.getElementById('b-chroniques').click(); return document.getElementById('chroniques-corps').innerHTML; });
  verifier(/Ta nuit en chiffres/.test(ch) && /table-cercles/.test(ch), 'les Chroniques affichent la nuit en chiffres');
  const fin = await page.evaluate(() => {
    G.UI.fin(); const el = document.getElementById('fin');
    for (let i = 0; i < 12; i++) el.click();
    return document.getElementById('fin-stats').innerHTML;
  });
  verifier(/Difficulté/.test(fin) && /table-cercles/.test(fin), 'l’écran de fin montre la difficulté et le détail par cercle');

  if (erreurs.length) { console.log(erreurs.join('\n')); echecs.push('erreurs JS'); }
  await navigateur.close(); srv.close();
  console.log(echecs.length ? `\n${echecs.length} échec(s).` : '\nLa difficulté et les chiffres répondent.');
  process.exit(echecs.length ? 1 : 0);
})();
