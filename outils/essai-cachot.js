/*
 * Essai du lot 16 : la scène du cachot (début de partie), dans le vrai jeu, sans écran.
 *   - une nouvelle partie commence par la scène (état « cine »), le héros caché derrière la herse ;
 *   - la scène va jusqu'au bout toute seule : herse fermée, Prieur parti, héros debout dans la rue, on joue ;
 *   - passée (Échap) pour chaque classe : même état final, et la réplique de la classe existe ;
 *   - la grille ne se franchit pas ; chaque classe a son mot devant chaque gardien ;
 *   - aucune erreur JavaScript.
 * Usage : node outils/essai-cachot.js
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

const CLASSES = ['chasseur', 'saignee', 'penitent', 'fossoyeuse'];

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch();
  const echecs = [], erreurs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };
  const etat = page => page.evaluate(() => {
    const j = G.Jeu, J = j.J, g = j.grille;
    return { etat: j.etat, cache: !!J.cache, x: J.x, w: J.w, pieds: J.y + J.h, grille: g && { x: g.x, cote: g.cote, sol: g.sol, ouv: g.ouv, pretre: g.pretre } };
  });
  const dehors = s => s.grille && (s.grille.cote > 0 ? s.x >= s.grille.x : s.x + s.w <= s.grille.x);

  for (const [i, classe] of CLASSES.entries()) {
    console.log(classe);
    const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => erreurs.push(classe + ' : ' + e.message));
    await page.goto(`http://localhost:${srv.address().port}/#cachot-${classe}`);
    await page.waitForTimeout(500);
    let s = await etat(page);
    verifier(s.etat === 'cine' && s.cache && s.grille, 'la partie s’ouvre sur la scène du cachot, héros derrière la herse');
    if (i === 0) {
      // la scène entière, sans toucher à rien
      await page.waitForFunction(() => G.Jeu.etat === 'jeu', null, { timeout: 60000, polling: 200 }).catch(() => {});
    } else {
      await page.waitForTimeout(2500);
      s = await etat(page);
      verifier(!s.cache, 'après deux secondes et demie, le héros a été jeté dehors');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
    s = await etat(page);
    verifier(s.etat === 'jeu', i === 0 ? 'la scène se termine seule, on joue' : 'Échap passe la scène, on joue');
    verifier(!s.cache && s.grille && s.grille.ouv === 0 && s.grille.pretre === 0, 'herse fermée, Prieur parti, héros visible');
    verifier(dehors(s) && Math.abs(s.pieds - s.grille.sol) < 2, 'le héros est debout dans la rue, du bon côté de la grille');
    // pousser contre la grille pendant une seconde
    const touche = s.grille.cote > 0 ? 'ArrowLeft' : 'ArrowRight';
    await page.keyboard.down(touche); await page.waitForTimeout(1200); await page.keyboard.up(touche);
    s = await etat(page);
    verifier(dehors(s), 'la grille ne se franchit pas');
    const textes = await page.evaluate(c => {
      const R = G.Recit, manque = [];
      if (!R.cachot.heros[c]) manque.push('cachot');
      for (const g of Object.keys(R.motifs)) if (!R.motifs[g][c]) manque.push(g);
      for (const g of ['bouc', 'sonneur', 'avare', 'destrier', 'heresiarque', 'veuve', 'agonisant']) if (!R.motifs[g]) manque.push(g + ' (gardien sans motifs)');
      return manque;
    }, classe);
    verifier(textes.length === 0, 'une réplique au Prieur et un mot devant chaque gardien' + (textes.length ? ' (manque : ' + textes.join(', ') + ')' : ''));
    await page.close();
  }
  verifier(erreurs.length === 0, 'aucune erreur JavaScript' + (erreurs.length ? '\n' + erreurs.join('\n') : ''));
  await navigateur.close(); srv.close();
  console.log(echecs.length ? '\n' + echecs.length + ' échec(s).' : '\nLa grille tient, et l’ordre est donné.');
  process.exit(echecs.length ? 1 : 0);
})();
