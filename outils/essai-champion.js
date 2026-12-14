/*
 * Essai de la 4.5.0 « Le Champion », dans le vrai jeu, sans écran :
 *   chaque partie tire une livrée (jamais celle du champion) qui recolore vraiment le héros ;
 *   l'écart par cercle se calcule contre le champion, et l'écran des reliques le dit ;
 *   plus lent que le champion : il dort déjà près de la cloche, se réveille et parle, puis l'écran de fin ;
 *   plus rapide : il arrive en courant après la fin, puis l'écran de fin ; le nouveau record garde livrée et cercles.
 * Usage : node outils/essai-champion.js [dossier-captures]
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir(), nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const err = []; page.on('pageerror', e => err.push(e.message));
  const captures = process.argv[2];
  let echecs = 0;
  const verifier = (ok, txt, det) => { if (!ok) echecs++; console.log((ok ? '  ok   ' : '  ÉCHEC ') + txt + (det !== undefined ? ' ' + JSON.stringify(det) : '')); };
  const photo = async nom => { if (captures) await page.screenshot({ path: captures + '/' + nom + '.png' }); };
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur`);
  await page.waitForFunction(() => G.Jeu && G.Jeu.J && G.Atlas.pret, null, { timeout: 15000 });

  // un champion Chasseur : 1:40, livrée Azur, ses sept cercles
  const CERCLES = { 1: 10, 2: 15, 3: 15, 4: 15, 5: 15, 6: 15, 7: 15 };
  async function finale(temps) {
    await page.evaluate(C => {
      localStorage.clear(); G.Palmares.oublierCache();
      G.stock.ecrire('palmares', { chasseur: { temps: 100, livree: 'azur', cercles: C } });
      G.Reglages.ecrire('cinematiques', false); document.getElementById('fin').hidden = true;
      G.Jeu.continuer({ version: 4, classe: 'chasseur', zone: 7, graine: 4249, reliques: [] });
    }, CERCLES);
    await page.waitForTimeout(300);
    await page.evaluate(() => { const a = G.Jeu.arenes.find(a => a.boss); G.Joueur.placer(G.Jeu.J, a.x0 + 90, a.sol); G.Jeu.J.invuln = 99; });
    await page.waitForFunction(() => G.Jeu.boss && G.Jeu.boss.etat !== 'eveil', null, { timeout: 8000 }).catch(() => {});
    await page.evaluate(t => { G.Jeu.temps = t; const b = G.Jeu.boss; G.Boss.toucher(G.Jeu, b, b.vie + 10, 1); }, temps);
    await page.waitForFunction(() => !!G.Jeu.finale, null, { timeout: 8000 }).catch(() => {});
  }
  async function sonner() {
    await page.evaluate(async () => { const c = G.Jeu.finale.cloche, J = G.Jeu.J; G.Joueur.placer(J, c.x, c.y); J.invuln = 99; await new Promise(r => setTimeout(r, 100)); });
    await page.keyboard.down('KeyW'); await page.waitForTimeout(150); await page.keyboard.up('KeyW');
  }
  const bulles = () => page.evaluate(() => [...document.querySelectorAll('#bulles .bulle')].map(b => b.textContent).join(' / '));

  // ---- 1. la livrée
  console.log('La livrée');
  const L = await page.evaluate(() => {
    const ids = new Set(); for (let i = 0; i < 60; i++) ids.add(G.Palmares.tirerLivree('azur'));
    const base = G.Sprites.heros.chasseur.repos[0], F = G.RPG.images({ classe: 'chasseur', livree: 'pourpre' }), v = F.repos[0];
    const px = s => { const d = s.d.getContext('2d').getImageData(0, 0, s.d.width, s.d.height).data; let n = 0, k = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { n++; k += d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7; } return { n, k }; };
    const a = px(base), b = px(v);
    return { tirees: [...ids], memeForme: a.n === b.n, autreCouleur: a.k !== b.k, w: v.w === base.w && v.ax === base.ax };
  });
  verifier(!L.tirees.includes('azur') && L.tirees.length >= 5, 'tirée au hasard, jamais celle du champion', L.tirees);
  verifier(L.memeForme && L.autreCouleur && L.w, 'elle recolore le héros sans changer sa forme', { forme: L.memeForme, couleur: L.autreCouleur });

  // ---- 2. les écarts
  console.log('Les écarts par cercle');
  const E = await page.evaluate(C => {
    localStorage.clear(); G.Palmares.oublierCache();
    G.stock.ecrire('palmares', { chasseur: { temps: 100, livree: 'azur', cercles: C } });
    G.Jeu.nouvellePartie('chasseur', true);
    const jeu = G.Jeu;
    jeu.parCercle = { 1: { temps: 8, morts: 0, gardien: 0 }, 2: { temps: 19, morts: 1, gardien: 1 } };
    const e = G.Palmares.ecart(jeu, 2);
    G.UI.relique([], () => {}, e);
    const txt = document.getElementById('relique-chrono').textContent;
    document.getElementById('relique').hidden = true;
    return { e, txt, livree: jeu.livree, ref: jeu.reference && jeu.reference.livree };
  }, CERCLES);
  verifier(E.e.ecartCercle === 4 && E.e.ecartTotal === 2 && E.e.total === 27, 'cercle +0:04, total +0:02 contre le champion', E.e);
  verifier(/1:00|0:19/.test(E.txt) && /\+0:04/.test(E.txt) && /\+0:02/.test(E.txt), 'l’écran des reliques le dit : « ' + E.txt + ' »');
  verifier(E.livree !== 'azur' && E.ref === 'azur', 'la partie a sa livrée (' + E.livree + '), le champion la sienne');

  // ---- 3. plus lent : il dort déjà
  console.log('Plus lent que le champion');
  await finale(160);
  const A = await page.evaluate(() => { const C = G.Jeu.champion; return C && { etat: C.etat, x: C.x, cloche: C.clocheX }; });
  verifier(A && A.etat === 'dort' && Math.abs(A.x - A.cloche) < 40, 'il dort déjà près de la cloche', A);
  await page.waitForTimeout(1500);
  await photo('champion-dort');
  await sonner();
  await page.waitForTimeout(1900);
  const A2 = await page.evaluate(() => ({ etat: G.Jeu.etat, c: G.Jeu.champion && G.Jeu.champion.etat, t: G.Jeu.temps }));
  verifier(A2.etat === 'jeu' && (A2.c === 'reveil' || A2.c === 'debout'), 'la cloche sonne : il se réveille avant l’écran de fin', A2);
  await page.waitForTimeout(1900);
  const b1 = await bulles();
  await photo('champion-reveil');
  const t2 = await page.evaluate(() => G.Jeu.temps);
  verifier(/1:40/.test(b1), 'il dit son temps : « ' + b1 + ' »');
  verifier(Math.abs(t2 - A2.t) < 0.01, 'le chrono est arrêté pendant la scène', { avant: A2.t, apres: t2 });
  await page.waitForFunction(() => G.Jeu.etat === 'fin', null, { timeout: 6000 }).catch(() => {});
  const A3 = await page.evaluate(() => ({ etat: G.Jeu.etat, pal: G.Palmares.lire().chasseur }));
  verifier(A3.etat === 'fin' && A3.pal.temps === 100 && A3.pal.livree === 'azur', 'puis l’écran de fin ; le champion reste champion', A3);

  // ---- 4. plus rapide : il arrive après
  console.log('Plus rapide que le champion');
  await finale(60);
  const B = await page.evaluate(() => ({ etat: G.Jeu.champion && G.Jeu.champion.etat, livree: G.Jeu.livree }));
  verifier(B.etat === null, 'il n’est pas encore là', B);
  await page.evaluate(() => { G.Jeu.parCercle = { 1: { temps: 8, morts: 0, gardien: 0 }, 7: { temps: 9, morts: 0, gardien: 0 } }; });
  await sonner();
  await page.waitForFunction(() => G.Jeu.champion && G.Jeu.champion.etat === 'court', null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(500);
  await photo('champion-court');
  await page.waitForFunction(() => G.Jeu.champion && (G.Jeu.champion.etat === 'souffle' || G.Jeu.champion.etat === 'debout'), null, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(2600);
  const b2 = await bulles();
  await photo('champion-arrive');
  const B2 = await page.evaluate(() => { const C = G.Jeu.champion, J = G.Jeu.J; return { etat: G.Jeu.etat, c: C && C.etat, d: C && Math.abs(C.x - (J.x + J.w / 2)) }; });
  verifier(B2.etat === 'jeu' && B2.d < 40, 'il arrive en courant jusqu’au héros', B2);
  verifier(/fini|1:40|couronne|volé/.test(b2), 'il parle : « ' + b2 + ' »');
  await page.waitForFunction(() => G.Jeu.etat === 'fin', null, { timeout: 7000 }).catch(() => {});
  const B3 = await page.evaluate(() => ({ etat: G.Jeu.etat, pal: G.Palmares.lire().chasseur, battus: G.Jeu.recordsBattus }));
  verifier(B3.etat === 'fin' && B3.pal.temps < 100 && B3.battus.temps, 'puis l’écran de fin : record battu', { temps: B3.pal.temps });
  verifier(B3.pal.livree === B.livree && B3.pal.cercles && B3.pal.cercles[7] >= 9 && B3.pal.cercles[1] === 8, 'le nouveau champion garde sa livrée et ses cercles', { livree: B3.pal.livree, cercles: B3.pal.cercles });
  // l'écran de fin : écart, livrée, « Morts au gardien »
  await page.evaluate(() => { for (let i = 0; i < 12; i++) document.getElementById('fin').click(); });
  await page.waitForTimeout(200);
  const st = await page.evaluate(() => document.getElementById('fin-stats').textContent);
  await photo('champion-fin');
  verifier(/−/.test(st) && /Livrée/.test(st) && /Morts au gardien/.test(st) && /Écart/.test(st), 'l’écran de fin : écart, livrée, morts au gardien');

  verifier(!err.length, 'aucune erreur JavaScript', err.slice(0, 3));
  console.log(echecs ? '\n' + echecs + ' échec(s).' : '\nLe champion attend au bout de la nuit.');
  await nav.close(); srv.close(); process.exit(echecs ? 1 : 0);
})();
