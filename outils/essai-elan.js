/*
 * Essai du lot 17 « L'Élan » dans le vrai jeu, sans écran :
 *   courbe d'accélération (de ×1 à ×5), retombée à l'arrêt, dégâts par palier, fenêtre de rebond mural (réussie et
 *   manquée), pas de traversée de mur à ×5 (course et ruée), ennemis qui éclatent au contact dès le palier 3,
 *   boucliers brisés par la vitesse.
 * Usage : node outils/essai-elan.js
 * On creuse une salle d'essai (un long couloir fermé) à la place du niveau : on teste les règles, pas l'adresse.
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch();
  const erreurs = [], echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };

  const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => erreurs.push(e.message + '\n' + (e.stack || '')));
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur-1`);
  await page.waitForTimeout(600);
  // salle d'essai : tout est roche sauf un couloir de 8 tuiles de haut, sol en dessous, murs aux deux bouts
  await page.evaluate(() => {
    const jeu = G.Jeu, niv = jeu.niv, T = G.T;
    const ty0 = 4, ty1 = 12, x0 = 3, x1 = niv.w - 4;
    for (let ty = 0; ty < niv.h; ty++) for (let tx = 0; tx < niv.w; tx++) niv.tuiles[ty * niv.w + tx] = (ty >= ty0 && ty < ty1 && tx >= x0 && tx < x1) ? 0 : 1;
    niv.objets.length = 0; niv.friables.clear && niv.friables.clear(); niv.retractables && (niv.retractables.length = 0);
    jeu.ennemis.length = 0; jeu.calme = false;
    window.__salle = { x0: x0 * T, x1: x1 * T, sol: ty1 * T, T };
    window.__poser = (x, elan) => { const J = jeu.J; G.Joueur.placer(J, x, ty1 * T); J.face = 1; J.invuln = 0; J.elan = elan || 1; J.rueeCd = 0; G.Joueur.recharger(J); };
  });
  const lire = () => page.evaluate(() => { const J = G.Jeu.J; return { elan: J.elan, palier: G.Joueur.palier(J), vx: J.vx, x: J.x, rebondT: J.rebondT, vie: J.vie, sol: J.sol, base: G.Joueur.vitBase(J) }; });
  const S = await page.evaluate(() => window.__salle);
  const tenir = async (touche, ms) => { await page.keyboard.down(touche); await page.waitForTimeout(ms); await page.keyboard.up(touche); };
  const garder = () => page.evaluate(s => { // tant qu'on court, on ramène le héros au début du couloir (la vitesse reste)
    clearInterval(window.__boucle);
    window.__boucle = setInterval(() => { const J = G.Jeu.J; J.invuln = 1; if (J.x > s.x1 - 200) { J.x = s.x0 + 40; G.Jeu.cam.x = J.x - 100; } }, 16);
  }, S);
  const lacher = () => page.evaluate(() => clearInterval(window.__boucle));

  // ---- 1. accélération continue
  console.log('Accélération');
  await page.evaluate(s => window.__poser(s.x0 + 40, 1), S);
  await garder();
  await page.keyboard.down('KeyD');
  const courbe = [];
  for (let i = 0; i < 16; i++) { await page.waitForTimeout(1000); courbe.push(await lire()); }
  await page.keyboard.up('KeyD');
  await lacher();
  console.log('       élan seconde par seconde : ' + courbe.map(c => c.elan.toFixed(1)).join(' '));
  verifier(courbe[1].elan > 1.3 && courbe[1].elan < 2.5, 'l’élan monte en continu en courant (' + courbe[1].elan.toFixed(2) + ' après 2 s)');
  const cinq = courbe.findIndex(c => c.palier >= 5);
  verifier(cinq >= 0 && cinq <= 13, 'palier 5 atteint en courant (' + (cinq + 1) + ' s)');
  const fin = courbe[courbe.length - 1];
  verifier(Math.abs(fin.vx) > fin.base * 4.5, 'au palier 5 on va cinq fois plus vite (' + Math.round(fin.vx) + ' px/s contre ' + Math.round(fin.base) + ')');
  verifier(fin.elan <= 5.0001, 'l’élan plafonne à 5 hors Frénésie (' + fin.elan.toFixed(2) + ')');

  // ---- 2. retombée à l'arrêt
  await page.waitForTimeout(1600);
  const arret = await lire();
  verifier(arret.elan < 1.5, 'planté au sol, l’élan retombe (' + arret.elan.toFixed(2) + ')');

  // ---- 3. plus vite = plus fort
  console.log('Dégâts');
  const deg = await page.evaluate(() => { const J = G.Jeu.J; const r = []; for (const e of [1, 3, 5]) { J.elan = e; r.push(G.Joueur.puissance(J)); } J.elan = 1; return r; });
  verifier(Math.abs(deg[1] / deg[0] - 2) < 0.01 && Math.abs(deg[2] / deg[0] - 3) < 0.01, 'dégâts × 2 au palier 3, × 3 au palier 5 (' + deg.map(d => d.toFixed(2)).join(', ') + ')');

  // ---- 4. rebond mural réussi
  console.log('Rebond mural');
  const versMur = async elan => {
    await page.evaluate(([s, elan]) => { window.__poser(s.x1 - 120, elan); const J = G.Jeu.J; J.vx = G.Joueur.vitBase(J) * (1 + elan - 1); }, [S, elan]);
    await page.keyboard.down('KeyD');
    const t0 = Date.now();
    let e;
    do { await page.waitForTimeout(10); e = await lire(); } while (e.rebondT <= 0 && Date.now() - t0 < 1500);
    await page.keyboard.up('KeyD');
    return e;
  };
  let e = await versMur(3);
  verifier(e.rebondT > 0, 'mur heurté lancé : la fenêtre de rebond s’ouvre (' + e.rebondT.toFixed(2) + ' s)');
  const avant = e.elan;
  await page.keyboard.press('Space');
  await page.waitForTimeout(60);
  e = await lire();
  verifier(e.vx < -e.base * 2, 'Saut dans la fenêtre : on repart dans l’autre sens avec l’élan (' + Math.round(e.vx) + ' px/s)');
  verifier(e.elan > avant, 'le rebond réussi ajoute de l’élan (' + avant.toFixed(2) + ' → ' + e.elan.toFixed(2) + ')');
  // par la ruée
  e = await versMur(3);
  await page.keyboard.press('KeyL');
  await page.waitForTimeout(50);
  e = await lire();
  verifier(e.vx < -e.base * 2, 'Ruée dans la fenêtre : elle repart à l’opposé du mur (' + Math.round(e.vx) + ' px/s)');

  // ---- 5. fenêtre manquée
  e = await versMur(3);
  const avant2 = e.elan;
  await page.waitForTimeout(700);
  e = await lire();
  verifier(e.elan <= avant2 - 0.9, 'fenêtre manquée : un palier de perdu (' + avant2.toFixed(2) + ' → ' + e.elan.toFixed(2) + ')');

  // ---- 6. pas de traversée de mur à ×5
  console.log('Murs à pleine vitesse');
  const traverse = await page.evaluate(async s => {
    const jeu = G.Jeu, niv = jeu.niv, T = s.T, J = jeu.J;
    // un mur d'une tuile d'épaisseur au milieu du couloir
    const tx = Math.floor((s.x0 + 600) / T);
    for (let ty = 0; ty < niv.h; ty++) niv.tuiles[ty * niv.w + tx] = 1;
    window.__poser(s.x0 + 40, 5); J.vx = 2000; // bien plus vite que le jeu ne le permet
    await new Promise(r => setTimeout(r, 400));
    const ok1 = J.x + J.w <= tx * T + 0.5;
    window.__poser(tx * T - 60, 5); J.rueeDx = 1; J.rueeDy = 0; J.rueeT = 0.3; J.rueeTouches = new Set();
    await new Promise(r => setTimeout(r, 400));
    const ok2 = J.x + J.w <= tx * T + 0.5;
    for (let ty = 4; ty < 12; ty++) niv.tuiles[ty * niv.w + tx] = 0;
    return [ok1, ok2];
  }, S);
  verifier(traverse[0], 'course à 2000 px/s contre un mur d’une tuile : on ne passe pas au travers');
  verifier(traverse[1], 'ruée au palier 5 contre un mur d’une tuile : on ne passe pas au travers');

  // ---- 7. les ennemis éclatent au contact dès le palier 3
  console.log('Contact');
  const contact = async elan => page.evaluate(async ([s, elan]) => {
    const jeu = G.Jeu, J = jeu.J;
    window.__poser(s.x0 + 200, elan); J.vx = G.Joueur.vitBase(J) * elan; J.invuln = 0;
    const e = G.Ennemis.creer('fievreux', J.x + 60, s.sol, jeu.zone, Math.random, false);
    e.etourdi = 0; jeu.ennemis.length = 0; jeu.ennemis.push(e);
    const vie = J.vie;
    window.__droite = true;
    await new Promise(r => setTimeout(r, 350));
    const res = { mort: e.mort, blesse: J.vie < vie };
    jeu.ennemis.length = 0;
    return res;
  }, [S, elan]);
  await page.keyboard.down('KeyD');
  let c = await contact(3.2);
  await page.keyboard.up('KeyD');
  verifier(c.mort && !c.blesse, 'palier 3 lancé : le monstre éclate au contact, sans blesser le héros ' + JSON.stringify(c));
  await page.keyboard.down('KeyD');
  c = await contact(1);
  await page.keyboard.up('KeyD');
  verifier(!c.mort, 'palier 1 : le contact ne tue pas ' + JSON.stringify(c));

  // ---- 8. la vitesse brise la garde
  const garde = await page.evaluate(s => {
    const jeu = G.Jeu, J = jeu.J, r = [];
    for (const elan of [1, 3]) {
      window.__poser(s.x0 + 200, elan);
      const e = G.Ennemis.creer('porteCloche', J.x + 30, s.sol, jeu.zone, Math.random, false);
      e.face = -1; e.etat = 'marche'; e.etourdi = 0; e.vie = e.vieMax = 9999;
      jeu.ennemis.length = 0; jeu.ennemis.push(e);
      r.push(G.Combat.toucher(jeu, e, 10, 1, { ruee: true }));
    }
    jeu.ennemis.length = 0;
    return r;
  }, S);
  verifier(garde[0] === false && garde[1] === true, 'bouclier : il pare au palier 1, la vitesse le brise au palier 3 ' + JSON.stringify(garde));

  await navigateur.close(); srv.close();
  if (erreurs.length) { console.log('\nErreurs JavaScript :\n' + erreurs.join('\n')); process.exit(1); }
  if (echecs.length) { console.log('\n' + echecs.length + ' échec(s).'); process.exit(1); }
  console.log('\nL’élan tient la route.');
})();
