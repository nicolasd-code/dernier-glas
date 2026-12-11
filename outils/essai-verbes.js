/*
 * Essai du lot 18 « Les verbes à pleine vitesse » dans le vrai jeu, sans écran :
 *   le Hurlement se lance en pleine course sans ralentir, son onde part devant, frappe loin, grandit avec l'élan et
 *   brise les projectiles ; la touche de chaque classe (plombs du Chasseur, soin de la Saignée, rebonds du Pénitent,
 *   morts de la Fossoyeuse) ; la Gnôle se boit en courant et lance la Frénésie (élan jusqu'à 7, puis retour à 5) ;
 *   la mort ramène le héros dans la flamme à la dernière cloche, avec une réplique, sans écran d'échec ni Envers.
 * Usage : node outils/essai-verbes.js
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch();
  const erreurs = [], echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };
  const attendre = ms => new Promise(r => setTimeout(r, ms));

  // ouvre une partie de la classe et creuse un long couloir fermé à la place du niveau
  async function ouvrir(classe) {
    const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => erreurs.push(classe + ' : ' + e.message + '\n' + (e.stack || '')));
    await page.goto(`http://localhost:${srv.address().port}/#essai-${classe}-1`);
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const jeu = G.Jeu, niv = jeu.niv, T = G.T;
      const ty0 = 4, ty1 = 12, x0 = 3, x1 = niv.w - 4;
      for (let ty = 0; ty < niv.h; ty++) for (let tx = 0; tx < niv.w; tx++) niv.tuiles[ty * niv.w + tx] = (ty >= ty0 && ty < ty1 && tx >= x0 && tx < x1) ? 0 : 1;
      niv.objets.length = 0; jeu.ennemis.length = 0; jeu.cloches.length = 0; jeu.portes.length = 0;
      window.__salle = { x0: x0 * T, x1: x1 * T, sol: ty1 * T };
      window.__poser = (x, elan) => { const J = jeu.J; G.Joueur.placer(J, x, ty1 * T); J.face = 1; J.invuln = 0; J.elan = elan || 1; J.rueeCd = 0; J.ferveur = 100; G.Joueur.recharger(J); };
      window.__monstre = (x, vie) => { const e = G.Ennemis.creer('fievreux', x, ty1 * T, jeu.zone, Math.random, false); e.vie = e.vieMax = vie || 9999; e.etourdi = 0; jeu.ennemis.push(e); return e; };
    });
    return page;
  }

  // ---- Chasseur : Hurlement en course, onde, plombs, projectiles brisés
  let page = await ouvrir('chasseur');
  console.log('Hurlement (Chasseur)');
  await page.keyboard.down('KeyD');
  await page.evaluate(() => { const s = window.__salle; window.__poser(s.x0 + 40, 4); const J = G.Jeu.J; J.vx = G.Joueur.vitBase(J) * G.Joueur.multElan(J); });
  await page.waitForTimeout(150);
  const h = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J;
    const e = window.__monstre(J.x + 260);
    jeu.projectiles.push({ x: J.x + 120, y: J.y + 10, vx: -10, vy: 0, r: 3, vie: 4, vie0: 4, deg: 10, camp: 'e', type: 'larme', touches: new Set(), cassable: true });
    const vAvant = J.vx;
    return { vAvant, eId: jeu.ennemis.indexOf(e) };
  });
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(40);
  const h2 = await page.evaluate(() => { const jeu = G.Jeu, J = jeu.J, w = jeu.projectiles.find(p => p.type === 'hurlement'); return { vx: J.vx, w: w ? { vx: w.vx, h: w.h } : null, plombs: jeu.projectiles.filter(p => p.type === 'plomb').length, ferveur: J.ferveur }; });
  verifier(h2.w && h2.ferveur < 100, 'l’Art lance le Hurlement (onde ' + JSON.stringify(h2.w) + ')');
  verifier(h2.vx > h.vAvant * 0.85, 'le Hurlement ne ralentit pas (' + Math.round(h.vAvant) + ' → ' + Math.round(h2.vx) + ' px/s)');
  verifier(h2.w && h2.w.vx > h2.vx, 'l’onde part plus vite que le héros (' + (h2.w && Math.round(h2.w.vx)) + ')');
  verifier(h2.plombs >= 5, 'le tromblon tire dans le cri (' + h2.plombs + ' plombs)');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  const h3 = await page.evaluate(() => { const jeu = G.Jeu, e = jeu.ennemis[0]; return { touche: e.vie < e.vieMax, larme: !jeu.projectiles.some(p => p.type === 'larme' && !p.mort) }; });
  verifier(h3.touche, 'l’onde frappe un monstre loin devant');
  verifier(h3.larme, 'l’onde brise les projectiles ennemis');
  // taille selon l'élan
  const tailles = await page.evaluate(() => {
    const jeu = G.Jeu, J = jeu.J, s = window.__salle, r = [];
    for (const elan of [1, 5]) { window.__poser(s.x0 + 40, elan); jeu.projectiles.length = 0; G.Combat.art(J, jeu); r.push(jeu.projectiles.find(p => p.type === 'hurlement').h); }
    jeu.projectiles.length = 0; return r;
  });
  verifier(tailles[1] > tailles[0] * 1.6, 'l’onde grandit avec l’élan (' + tailles.map(Math.round).join(' → ') + ' px)');

  // ---- Gnôle et Frénésie
  console.log('Gnôle');
  await page.evaluate(() => { const s = window.__salle; window.__poser(s.x0 + 40, 3); G.Jeu.J.fioles = 2; });
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(300);
  const v0 = await page.evaluate(() => G.Jeu.J.vx);
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(150);
  const g1 = await page.evaluate(() => { const J = G.Jeu.J; return { vx: J.vx, boit: J.boireT > 0 }; });
  await page.waitForTimeout(400);
  const g2 = await page.evaluate(() => { const J = G.Jeu.J; return { frenesie: J.frenesieT > 0, max: J.elanMax, elan: J.elan }; });
  verifier(g1.boit && g1.vx > v0 * 0.85, 'on boit la gnôle sans ralentir (' + Math.round(v0) + ' → ' + Math.round(g1.vx) + ' px/s)');
  verifier(g2.frenesie && g2.max === 7, 'la gnôle lance la Frénésie : l’élan monte jusqu’à 7 ' + JSON.stringify(g2));
  const g3 = await page.evaluate(async () => {
    const J = G.Jeu.J; J.elan = 7;
    await new Promise(r => setTimeout(r, 200));
    const p7 = G.Joueur.palier(J), deg = G.Joueur.multVitesse(J);
    J.frenesieT = 0.05;
    await new Promise(r => setTimeout(r, 200));
    return { p7, deg, apres: J.elan, max: J.elanMax };
  });
  await page.keyboard.up('KeyD');
  verifier(g3.p7 === 7 && g3.deg === 4, 'palier 7 en Frénésie : dégâts × 4 ' + JSON.stringify(g3));
  verifier(g3.max === 5 && g3.apres <= 5, 'fin de la Frénésie : retour à 5 paliers ' + JSON.stringify(g3));

  // ---- Résurrection dans la flamme
  console.log('Résurrection');
  const r = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, s = window.__salle;
    jeu.point = { x: s.x0 + 100, y: s.sol };
    window.__poser(s.x0 + 600, 1);
    const morts = jeu.morts;
    J.vie = 0.25; J.fioles = 0; J.invuln = 0;
    G.Joueur.blesser(J, 999, J.x + 50, jeu);
    const mortAussitot = J.mort;
    await new Promise(r => setTimeout(r, 2600));
    const bulles = [...document.querySelectorAll('#bulles .bulle')].map(b => b.textContent);
    const ecranMort = document.getElementById('mort');
    return { mortAussitot, etat: jeu.etat, vivant: !J.mort, envers: J.envers, x: Math.round(J.x + J.w / 2 - jeu.point.x), morts: jeu.morts - morts, vie: J.vie, bulles,
      replique: bulles.some(t => G.Recit.resurrection.concat(G.Recit.resurrectionClasse.chasseur).indexOf(t) >= 0), ecran: ecranMort ? getComputedStyle(ecranMort).display !== 'none' && !ecranMort.hidden && !ecranMort.classList.contains('cache') : false };
  });
  verifier(r.mortAussitot && r.etat === 'jeu' && r.vivant, 'mort, puis retour à la vie tout seul ' + JSON.stringify({ etat: r.etat, vivant: r.vivant }));
  verifier(!r.envers, 'plus d’Envers');
  verifier(Math.abs(r.x) < 4 && r.vie === 5, 'il revient à la dernière cloche, vie pleine (écart ' + r.x + ' px)');
  verifier(r.replique, 'il lâche une réplique : « ' + r.bulles.join(' / ') + ' »');
  verifier(r.morts === 1, 'la mort est comptée');
  const cri2 = await page.evaluate(() => { const J = G.Jeu.J; J.criT = 0; J.elan = 4.9; G.Joueur.gagnerElan(J, 0.2); return J.criT > 0; });
  verifier(cri2, 'le Chasseur crie en passant au palier 5');
  verifier(!r.ecran, 'pas d’écran d’échec');
  await page.close();

  // ---- Saignée : l'onde soigne
  page = await ouvrir('saignee');
  console.log('Saignée');
  const sg = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, s = window.__salle;
    window.__poser(s.x0 + 100, 3); J.vie = 2;
    window.__monstre(J.x + 60); window.__monstre(J.x + 90);
    G.Combat.art(J, jeu);
    // on attend que l'onde ait fini sa course (le minutage dépend de la charge de la machine)
    for (let i = 0; i < 100 && jeu.projectiles.some(p => p.type === 'hurlement' && !p.mort); i++) await new Promise(r => setTimeout(r, 20));
    return J.vie;
  });
  verifier(sg > 2, 'le Hurlement de la Saignée la soigne (2 → ' + sg + ' cœurs)');
  await page.close();

  // ---- Pénitent : l'onde rebondit sur les murs
  page = await ouvrir('penitent');
  console.log('Pénitent');
  const pn = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, s = window.__salle;
    window.__poser(s.x1 - 60, 1);
    G.Combat.art(J, jeu);
    const w = jeu.projectiles.find(p => p.type === 'hurlement');
    await new Promise(r => setTimeout(r, 300));
    return { vx: w.vx, rebonds: w.rebonds };
  });
  verifier(pn.vx < 0 && pn.rebonds < 2, 'l’onde du Pénitent rebondit sur le mur ' + JSON.stringify(pn));
  const pg = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, s = window.__salle;
    jeu.point = { x: s.x0 + 100, y: s.sol };
    window.__poser(s.x0 + 400, 1); J.vie = 0.25; J.fioles = 0; J.invuln = 0;
    G.Joueur.blesser(J, 999, J.x + 50, jeu);
    await new Promise(r => setTimeout(r, 2600));
    return [...document.querySelectorAll('#bulles .bulle')].map(b => b.textContent).join(' / ');
  });
  verifier(/^\(.*\)$/.test(pg.trim()), 'le Pénitent, sans langue, revient avec un geste : « ' + pg + ' »');
  // cris : palier 5 atteint
  const cri = await page.evaluate(() => { const J = G.Jeu.J; J.criT = 0; J.elan = 4.9; G.Joueur.gagnerElan(J, 0.2); return J.criT; });
  verifier(cri === 0, 'le Pénitent ne crie pas au palier 5');
  await page.close();

  // ---- Fossoyeuse : les morts jaillissent le long de l'onde
  page = await ouvrir('fossoyeuse');
  console.log('Fossoyeuse');
  const fs = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, s = window.__salle;
    window.__poser(s.x0 + 60, 1);
    G.Combat.art(J, jeu);
    let n = 0;
    for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 25)); n = Math.max(n, jeu.projectiles.filter(p => p.type === 'os').length); }
    return n;
  });
  verifier(fs >= 3, 'les morts jaillissent le long de l’onde de la Fossoyeuse (' + fs + ')');
  await page.close();

  await navigateur.close(); srv.close();
  if (erreurs.length) { console.log('\nErreurs JavaScript :\n' + erreurs.join('\n')); process.exit(1); }
  if (echecs.length) { console.log('\n' + echecs.length + ' échec(s).'); process.exit(1); }
  console.log('\nLes verbes tiennent à pleine vitesse.');
})();
