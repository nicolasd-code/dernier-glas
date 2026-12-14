/*
 * Essai du lot 21 « La fin à deux voies » dans le vrai jeu, sans écran :
 *   l'Agonisant tombé, l'arène reste fermée avec sa tête à un bout et la cloche à l'autre ;
 *   Haut devant la cloche donne la fin de la cloche ; un coup de boule en dessous du palier 5 renvoie le héros
 *   (le dieu encaisse, le héros se moque de lui-même) ; au palier 5, le coup de boule tue le dieu et donne l'autre fin ;
 *   mourir pendant la finale ramène dans l'arène, sans refaire le combat ; les Chroniques comptent chaque fin.
 * Usage : node outils/essai-fin.js
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch();
  const erreurs = [], echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };

  // ouvre le septième cercle, entre dans l'arène, passe la cinématique et abat l'Agonisant
  async function finale(page) {
    await page.evaluate(() => { localStorage.clear(); G.Palmares.oublierCache(); G.Reglages.ecrire('cinematiques', false); G.Jeu.continuer({ version: 3, classe: 'chasseur', zone: 7, graine: 4249, reliques: [] }); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { const a = G.Jeu.arenes.find(a => a.boss); G.Joueur.placer(G.Jeu.J, a.x0 + 90, a.sol); G.Jeu.J.invuln = 99; });
    await page.waitForFunction(() => G.Jeu.boss && G.Jeu.boss.etat !== 'eveil', null, { timeout: 8000 }).catch(() => {}); // il ne prend pas de coups en s'éveillant
    await page.evaluate(() => { const b = G.Jeu.boss; G.Boss.toucher(G.Jeu, b, b.vie + 10, 1); });
    await page.waitForFunction(() => !!G.Jeu.finale, null, { timeout: 8000 }).catch(() => {});
    return page.evaluate(() => { const F = G.Jeu.finale, a = G.Jeu.arenes.find(a => a.boss); return F && { tete: F.tete, cloche: F.cloche, arene: a.etat, fermee: a.fermee, x0: a.x0, x1: a.x1, sol: a.sol, etat: G.Jeu.etat }; });
  }

  const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => erreurs.push(e.message + '\n' + (e.stack || '')));
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur`);
  await page.waitForTimeout(500);

  // ---- 1. la finale s'installe
  console.log('La finale');
  let f = await finale(page);
  verifier(!!f, 'l’Agonisant tombé, la finale commence (pas d’écran de fin tout de suite)');
  if (!f) { await navigateur.close(); srv.close(); process.exit(1); }
  verifier(f.etat === 'jeu' && f.arene === 'finale' && f.fermee, 'l’arène reste fermée : on joue la fin ' + JSON.stringify({ etat: f.etat, arene: f.arene, fermee: f.fermee }));
  const ecart = Math.abs((f.tete.x + f.tete.w / 2) - f.cloche.x);
  // lot 25 : l'arène fait quatre écrans ; la tête et la cloche tombent aux deux bouts de la fenêtre du combat (32 tuiles)
  verifier(ecart > Math.min(f.x1 - f.x0, 32 * 16) * 0.6, 'la tête et la cloche sont aux deux bouts de la fenêtre du combat (' + Math.round(ecart) + ' px)');

  // ---- 2. coup de boule trop lent : le dieu encaisse
  const lent = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, t = jeu.finale.tete, dir = t.face > 0 ? -1 : 1; // la tête regarde vers le héros
    const x = dir > 0 ? t.x - 12 : t.x + t.w + 12;
    G.Joueur.placer(J, x, t.y + t.h); J.elan = 3; J.vx = dir * 400; J.invuln = 99;
    let vx = 0;
    for (let i = 0; i < 40 && t.rebondT <= 0; i++) await new Promise(r => requestAnimationFrame(r));
    vx = J.vx;
    await new Promise(r => setTimeout(r, 100));
    return { vx, dir, fin: jeu.finale && jeu.finale.fin, etat: jeu.etat, bulles: [...document.querySelectorAll('#bulles .bulle')].map(b => b.textContent).join(' / ') };
  });
  verifier(!lent.fin && lent.etat === 'jeu' && Math.sign(lent.vx) === -lent.dir, 'palier 3 : le dieu encaisse et renvoie le héros ' + JSON.stringify({ vx: Math.round(lent.vx), fin: lent.fin }));
  verifier(lent.bulles.length > 0, 'le héros se moque de lui-même : « ' + lent.bulles + ' »');

  // ---- 3. mourir pendant la finale
  const mort = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J; J.invuln = 0; J.vie = 0.25; J.fioles = 0;
    G.Joueur.blesser(J, 999, J.x + 30, jeu, 'pics');
    await new Promise(r => setTimeout(r, 2600));
    const a = jeu.arenes.find(a => a.boss);
    return { etat: jeu.etat, finale: !!jeu.finale, boss: !!jeu.boss, arene: a.etat, dedans: J.x > a.x0 && J.x < a.x1 };
  });
  verifier(mort.etat === 'jeu' && mort.finale && !mort.boss && mort.dedans, 'mourir pendant la finale ramène dans l’arène, sans refaire le combat ' + JSON.stringify(mort));

  // ---- 4. la cloche
  const cl = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, c = jeu.finale.cloche;
    G.Joueur.placer(J, c.x, c.y); J.invuln = 99;
    await new Promise(r => setTimeout(r, 100));
    return true;
  });
  await page.keyboard.down('KeyW'); await page.waitForTimeout(150); await page.keyboard.up('KeyW');
  await page.waitForTimeout(1500);
  const r1 = await page.evaluate(() => ({ etat: G.Jeu.etat, type: G.Jeu.finType, texte: document.getElementById('fin-texte').textContent, bon: document.getElementById('fin-texte').textContent === G.Recit.fin[0], tele: G.Jeu.telemetrie().finsType }));
  verifier(cl && r1.etat === 'fin' && r1.type === 'cloche' && r1.bon && r1.tele && r1.tele.cloche === 1, 'Haut devant la cloche : la fin de la cloche ' + JSON.stringify({ etat: r1.etat, type: r1.type, texte: r1.texte }));

  // ---- 5. le coup de boule au palier 5
  console.log('Le coup de boule');
  await page.evaluate(() => { document.querySelectorAll('.ecran-menu').forEach(e => { e.hidden = true; }); });
  f = await finale(page);
  verifier(!!f, 'nouvelle finale');
  const boule = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J, t = jeu.finale.tete, dir = t.face > 0 ? -1 : 1;
    const x = dir > 0 ? t.x - 50 : t.x + t.w + 50;
    G.Joueur.placer(J, x, t.y + t.h); J.elan = 5; J.vx = dir * 700; J.invuln = 99;
    await new Promise(r => setTimeout(r, 300));
    return { fin: jeu.finale && jeu.finale.fin };
  });
  verifier(boule.fin === 'boule', 'palier 5, tête la première : COUP DE BOULE (' + boule.fin + ')');
  await page.waitForTimeout(3500);
  const r2 = await page.evaluate(() => ({ etat: G.Jeu.etat, type: G.Jeu.finType, texte: document.getElementById('fin-texte').textContent, bon: document.getElementById('fin-texte').textContent === G.Recit.finBoule[0], tele: G.Jeu.telemetrie().finsType }));
  verifier(r2.etat === 'fin' && r2.type === 'boule' && r2.bon, 'l’autre fin : le dieu éclate, la cloche se fend ' + JSON.stringify({ etat: r2.etat, texte: r2.texte }));
  verifier(r2.tele && r2.tele.boule === 1, 'les Chroniques comptent la fin obtenue ' + JSON.stringify(r2.tele));

  await navigateur.close(); srv.close();
  if (erreurs.length) { console.log('\nErreurs JavaScript :\n' + erreurs.join('\n')); process.exit(1); }
  if (echecs.length) { console.log('\n' + echecs.length + ' échec(s).'); process.exit(1); }
  console.log('\nLes deux fins répondent.');
})();
