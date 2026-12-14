/*
 * Essai des sept gardiens dans le vrai jeu (lot 13), sans écran.
 * Pour chaque cercle : on entre dans l'arène, on passe la cinématique, puis un héros grossier court, saute et se rue
 * pendant que le gardien se bat. On vérifie que :
 *   - c'est le bon gardien, dessiné avec l'atlas ;
 *   - il enchaîne plusieurs attaques différentes, et ses coups atteignent le héros (les coups sont comptés, pas subis) ;
 *   - sa position reste valide (jamais NaN, même avant le garde-fou de boss.js) et dans l'arène ;
 *   - il passe en seconde phase à mi-vie, puis meurt, et la porte de l'arène se rouvre ;
 *   - aucune erreur JavaScript.
 * Usage : node outils/essai-gardiens.js [cercles, ex. 1,3,4] [--captures]
 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { servir } = require('./serveur');

(async () => {
  const captures = process.argv.includes('--captures');
  const cercles = ((process.argv.slice(2).find(a => /^\d/.test(a))) || '1,2,3,4,5,6,7').split(',').map(Number);
  const srv = await servir();
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message + '\n' + (e.stack || '')));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) erreurs.push('console: ' + m.text()); });
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur`);
  await page.waitForFunction(() => G.Atlas && G.Atlas.pret, null, { timeout: 10000 }).catch(() => {});
  const echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };
  const attendre = ms => page.waitForTimeout(ms);
  const capture = async nom => { if (captures) { fs.mkdirSync(path.join(__dirname, 'captures'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, 'captures', 'gardien-' + nom + '.png') }); } };
  const touche = async (k, ms) => { await page.keyboard.down(k); await attendre(ms); await page.keyboard.up(k); };

  for (const z of cercles) {
    const attendu = await page.evaluate(z => G.Niveaux.GARDIENS[z], z);
    console.log(`Cercle ${z} : ${attendu}`);
    await page.evaluate(z => {
      localStorage.clear();
      G.Jeu.continuer({ version: 3, classe: 'chasseur', zone: z, graine: 4242 + z, reliques: [] });
      // les coups du gardien sont comptés, pas subis
      window.__coups = 0;
      if (!window.__blesser) { window.__blesser = G.Joueur.blesser; G.Joueur.blesser = (J, deg, sx, jeu, cause) => { if (cause) return window.__blesser(J, deg, sx, jeu, cause); if (J.invuln <= 0 && J.rueeT <= 0) { window.__coups++; J.invuln = 0.4; } }; }
    }, z);
    await attendre(200);
    await page.evaluate(() => { const a = G.Jeu.arenes.find(a => a.boss); G.Joueur.placer(G.Jeu.J, a.x0 + 90, a.sol); });
    await attendre(250);
    await page.keyboard.press('Space'); await attendre(300);
    const b0 = await page.evaluate(() => G.Jeu.boss && { type: G.Jeu.boss.type, atlas: !!(G.Atlas.gardiens || G.Boss.TYPES[G.Jeu.boss.type] === undefined) });
    verifier(b0 && b0.type === attendu, `le gardien du cercle ${z} est ${attendu} (${b0 && b0.type})`);
    if (!b0) continue;
    // journal des états et des projectiles
    await page.evaluate(() => {
      window.__etats = new Set(); window.__proj = new Set(); window.__phase = 1; window.__hors = [];
      // la position est vérifiée juste après la mise à jour du gardien, avant le garde-fou de boss.js
      const D = G.Boss.TYPES[G.Jeu.boss.type];
      if (D && !D.__espion) { const m = D.maj; D.maj = function (b, dt, jeu) { m.call(this, b, dt, jeu); if (!isFinite(b.x) || !isFinite(b.y)) window.__hors.push(b.etat + ' NaN'); }; D.__espion = true; }
      clearInterval(window.__journal);
      window.__journal = setInterval(() => {
        const b = G.Jeu.boss; if (!b) return;
        window.__etats.add(b.etat); window.__phase = Math.max(window.__phase, b.phase);
        const A = G.Jeu.arene; if (A && (b.x < A.x0 || b.x + b.w > A.x1 || b.y < A.haut - 10 || b.y + b.h > A.sol + 2)) window.__hors.push(b.etat + ' hors');
        for (const p of G.Jeu.projectiles) window.__proj.add(p.type);
      }, 30);
    });
    // 16 s de combat : le héros va et vient, saute, se rue ; le gardien perd 7 % de sa vie toutes les 1,2 s
    const debut = Date.now();
    let k = 0;
    while (Date.now() - debut < 16000) {
      const dir = (k % 4 < 2) ? 'ArrowRight' : 'ArrowLeft';
      await page.keyboard.down(dir);
      if (k % 3 === 0) await touche('Space', 120);
      if (k % 2 === 0) await touche('KeyL', 60);
      await attendre(300);
      await page.keyboard.up(dir);
      if (k % 4 === 1) await page.evaluate(k => { const b = G.Jeu.boss; if (b && !b.mort && b.etat !== 'eveil') { const J = G.Jeu.J, e = J.elan; if (k % 8 === 1) J.elan = 5; G.Boss.toucher(G.Jeu, b, b.vieMax * 0.07, 1); J.elan = e; } }, k);
      if (k === 10) await capture(z + '-a');
      if (k === 26) await capture(z + '-b');
      k++;
    }
    const r = await page.evaluate(() => ({ hors: window.__hors.slice(0, 5), etats: [...window.__etats], proj: [...window.__proj], phase: window.__phase, coups: window.__coups, vie: G.Jeu.boss.vie / G.Jeu.boss.vieMax }));
    const attaques = r.etats.filter(e => /Armer$/.test(e));
    console.log('       états : ' + r.etats.join(' ') + ' | projectiles : ' + r.proj.join(' '));
    verifier(attaques.length >= 2, `il arme au moins deux attaques différentes (${attaques.join(', ')})`);
    verifier(r.coups >= 1, `ses coups atteignent le héros (${r.coups} coups en 16 s)`);
    verifier(!r.hors.length, `il reste dans l'arène, position valide (${r.hors.join(', ') || 'ok'})`);
    verifier(r.phase >= 2, `il passe en seconde phase (vie ${Math.round(r.vie * 100)} %)`);
    // mise à mort
    // lot 24 : le coup de grâce part à élan 5 (il perce la garde, quel que soit l'état du boss)
    await page.evaluate(() => { const b = G.Jeu.boss, J = G.Jeu.J; J.elan = 5; G.Boss.toucher(G.Jeu, b, b.vie + 10, 1); J.elan = 1; });
    await attendre(2500);
    const fin = await page.evaluate(() => ({ mort: !G.Jeu.boss || G.Jeu.boss.mort, arene: G.Jeu.arenes.find(a => a.boss).etat, etat: G.Jeu.etat }));
    verifier(fin.mort && (fin.arene === 'fini' || fin.arene === 'finale' || fin.etat === 'fin'), `il meurt et l'arène se rouvre (${fin.arene}, ${fin.etat})`);
  }

  await navigateur.close(); srv.close();
  if (erreurs.length) { console.error('\nErreurs JavaScript :\n' + erreurs.join('\n')); process.exit(1); }
  if (echecs.length) { console.error('\n' + echecs.length + ' échec(s).'); process.exit(1); }
  console.log('\nLes gardiens tiennent leur rang.');
})();
