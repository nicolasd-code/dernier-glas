/*
 * Essai du combat v3 « La Ruée » dans le vrai jeu, sans écran :
 *   chaîne Coupure → Revers → Estoc, boîte de ruée élargie en l'air, rebond vers le bas (pogo), mode « ruée seule »
 *   (Frappe lance l'Art), et les verbes des classes : double saut pour tous ; double ruée (Chasseur), grande ruée et suspension (Saignée), la ruée rend les sauts (Pénitent), le saut rend la ruée (Fossoyeuse),
 *   météore et ricochet (Pénitent), triple saut et piétinement (Fossoyeuse) ; puis les cœurs (lot 8) et la gnôle (lot 18).
 * Usage : node outils/essai-ruee.js
 * On prépare chaque situation à la main (ennemis posés, héros placé) : on teste les règles, pas l'adresse.
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch();
  const erreurs = [], echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };

  async function ouvrir(classe) {
    const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => erreurs.push(classe + ' : ' + e.message + '\n' + (e.stack || '')));
    await page.goto(`http://localhost:${srv.address().port}/#essai-${classe}-1`);
    await page.waitForTimeout(500);
    // un terrain plat et dégagé, hors zone calme : 12 tuiles de sol avec 7 tuiles de vide au-dessus
    await page.evaluate(() => {
      const jeu = G.Jeu, niv = jeu.niv, T = G.T;
      jeu.ennemis.length = 0;
      for (let ty = 12; ty < niv.h - 1; ty++) for (let tx = 2; tx < niv.w - 14; tx++) {
        let ok = true;
        for (let i = 0; i < 12 && ok; i++) {
          if (niv.brut(tx + i, ty) !== 1) ok = false;
          for (let j = 1; j <= 7 && ok; j++) if (niv.brut(tx + i, ty - j) !== 0) ok = false;
        }
        if (ok && ![-2, 0, 6, 12, 14].some(i => G.Elements.dansCalme(jeu, (tx + i) * T, ty * T - 10))) { window.__sol = { x: (tx + 2) * T, y: ty * T }; return; }
      }
    });
    await page.evaluate(() => { G.Jeu.J.invuln = 0; G.Jeu.ennemis.length = 0; });
    return page;
  }
  // pose le héros (au sol, ou à h pixels au-dessus) et des ennemis increvables et étourdis aux décalages donnés
  const preparer = (page, opts) => page.evaluate(o => {
    const jeu = G.Jeu, J = jeu.J, s = window.__sol;
    G.Joueur.placer(J, s.x, s.y - (o.h || 0)); J.face = 1; J.rueeCd = 0; J.chaineT = 0; J.etape = 0; J.invuln = 0;
    J.ruees = J.sauts = 0; G.Joueur.recharger(J);
    if (o.h) { J.sol = false; J.vy = 0; }
    jeu.ennemis.length = 0;
    for (const [dx, dy] of o.ennemis || []) {
      const e = G.Ennemis.creer('fievreux', s.x + dx, s.y + (dy || 0), jeu.zone, Math.random, false);
      e.vie = e.vieMax = 9999; e.etourdi = 99; jeu.ennemis.push(e);
      // les ennemis posés en l'air y restent (on teste la boîte de la ruée, pas la gravité)
      if (dy) { const y = e.y; (function figer() { if (e.mort || !jeu.ennemis.includes(e)) return; e.y = y; e.vy = 0; requestAnimationFrame(figer); })(); }
    }
  }, opts);
  const etat = page => page.evaluate(() => { const J = G.Jeu.J; return { etape: J.etape, vy: J.vy, sol: J.sol, ruees: J.ruees, sauts: J.sauts, ecrase: J.ecrase, rueeDx: J.rueeDx, suspendu: J.suspenduT, touches: J.rueeTouches ? J.rueeTouches.size : 0, artT: J.artT, attaque: !!J.attaque, vie: J.vie, vieMax: J.vieMax, x: J.x }; });
  const ruee = async (page, dir, ms) => {
    if (dir) await page.keyboard.down(dir);
    await page.keyboard.press('KeyL');
    await page.waitForTimeout(ms || 200);
    if (dir) await page.keyboard.up(dir);
  };

  // ---- Chasseur : chaîne, boîte élargie, double ruée, ruée seule
  let page = await ouvrir('chasseur');
  console.log('Chasseur');
  await preparer(page, {});
  await page.waitForTimeout(50);
  verifier((await etat(page)).sauts === 1, 'base commune : tout le monde a le double saut (un saut en l’air)');
  // distance d'une ruée en l'air, sans ennemi : référence pour la grande ruée de la Saignée
  const distanceRuee = async page => { await preparer(page, { h: 80 }); await page.evaluate(() => { G.Jeu.J.__x0 = G.Jeu.J.x; }); await ruee(page, 'KeyD', 30); return page.evaluate(() => new Promise(res => { const J = G.Jeu.J; (function f() { if (J.rueeT > 0) requestAnimationFrame(f); else res(J.x - J.__x0); })(); })); };
  const dChasseur = await distanceRuee(page);
  await preparer(page, { ennemis: [[30, 0]] });
  await ruee(page, 'KeyD', 160);
  let e1 = await etat(page);
  verifier(e1.etape === 1 && e1.touches === 1, 'première ruée qui touche : Coupure (étape ' + e1.etape + ')');
  await page.evaluate(() => { const J = G.Jeu.J, e = G.Jeu.ennemis[0]; e.x = J.x + J.w + 16; e.y = J.y + J.h - e.h; J.rueeCd = 0; });
  await ruee(page, 'KeyD', 160);
  e1 = await etat(page);
  verifier(e1.etape === 2, 'ruée enchaînée après avoir touché : Revers (étape ' + e1.etape + ')');
  await page.evaluate(() => { const J = G.Jeu.J, e = G.Jeu.ennemis[0]; e.x = J.x + J.w + 16; e.y = J.y + J.h - e.h; J.rueeCd = 0; });
  await ruee(page, 'KeyD', 160);
  e1 = await etat(page);
  verifier(e1.etape === 3, 'troisième ruée : Estoc (étape ' + e1.etape + ')');
  await page.waitForTimeout(900);
  await page.evaluate(() => { G.Jeu.ennemis.length = 0; G.Jeu.J.rueeCd = 0; });
  await ruee(page, 'KeyD', 160);
  verifier((await etat(page)).etape === 1, 'après une pause, la chaîne repart de la Coupure');
  // boîte élargie : en l'air, un ennemi 14 px sous la trajectoire est quand même fendu
  await preparer(page, { h: 60, ennemis: [[40, -60 + 14 + 20]] });
  await ruee(page, 'KeyD', 160);
  verifier((await etat(page)).touches === 1, 'en l’air, la ruée touche un ennemi décalé de 14 px (boîte élargie)');
  // double ruée
  await preparer(page, { h: 60 });
  await ruee(page, null, 200); await page.evaluate(() => { G.Jeu.J.rueeCd = 0; });
  const r2 = (await etat(page)).ruees;
  verifier(r2 === 1, 'le Chasseur garde une deuxième ruée en l’air (' + r2 + ' restante)');
  // pogo : ruée vers le bas sur un ennemi
  await preparer(page, { h: 40, ennemis: [[0, 0]] });
  await page.keyboard.down('KeyS'); await page.keyboard.press('KeyL'); await page.waitForTimeout(90); await page.keyboard.up('KeyS');
  const pg = await etat(page);
  verifier(pg.vy < -150, 'ruée vers le bas sur un ennemi : rebond (pogo) ' + JSON.stringify(pg));
  // ruée seule : Frappe lance l'Art quand la Ferveur est pleine, et aucune frappe n'existe
  await preparer(page, {});
  await page.evaluate(() => { G.Jeu.J.ferveur = 100; });
  await page.keyboard.press('KeyJ'); await page.waitForTimeout(60);
  const art = await etat(page);
  verifier(art.artT > 0 && !art.attaque, 'mode ruée seule : le bouton Frappe lance l’Art, sans frappe');
  // ---- planches : rester appuyé vers le bas fait descendre au travers (retour de playtest : « je suis bloqué »)
  const planche = await page.evaluate(() => {
    const niv = G.Jeu.niv, T = G.T;
    for (let ty = 4; ty < niv.h - 6; ty++) for (let tx = 3; tx < niv.w - 3; tx++)
      if (niv.brut(tx, ty) === 2 && niv.brut(tx - 1, ty) === 2 && niv.brut(tx + 1, ty) === 2 && [1, 2, 3].every(k => niv.brut(tx, ty - k) === 0 && niv.brut(tx, ty + k) === 0) && !G.Elements.dansCalme(G.Jeu, tx * T, ty * T)) return { x: tx * T + 8, y: ty * T, ty };
    return null;
  });
  if (planche) {
    await page.evaluate(p => { const J = G.Jeu.J; G.Joueur.placer(J, p.x, p.y); J.vx = J.vy = 0; G.Jeu.ennemis.length = 0; }, planche);
    await page.waitForTimeout(80);
    await page.keyboard.down('KeyS'); await page.waitForTimeout(450); await page.keyboard.up('KeyS');
    const yb = await page.evaluate(() => G.Jeu.J.y + G.Jeu.J.h);
    verifier(yb > planche.y + 10, 'maintenir bas sur une planche : on descend au travers (' + Math.round(yb - planche.y) + ' px plus bas)');
  } else verifier(false, 'planche trouvée pour l’essai de descente');
  await page.close();

  page = await ouvrir('saignee');

  // ---- Saignée : double saut et suspension
  console.log('Saignée');
  await preparer(page, { h: 50, ennemis: [[34, -50 + 20]] });
  await page.waitForTimeout(30);
  verifier((await etat(page)).sauts === 1, 'la Saignée a un saut en l’air (double saut)');
  const dSaignee = await distanceRuee(page);
  verifier(dSaignee > dChasseur * 1.7, `grande ruée : la Saignée va deux fois plus loin (${Math.round(dSaignee)} px contre ${Math.round(dChasseur)})`);
  await preparer(page, { h: 50, ennemis: [[34, -50 + 20]] });
  await page.waitForTimeout(30);
  await ruee(page, 'KeyD', 120);
  const s1 = await etat(page);
  verifier(s1.suspendu > 0 && Math.abs(s1.vy) < 60, 'ruée qui touche : la Saignée reste suspendue (' + s1.suspendu.toFixed(2) + ' s)');
  await page.close();

  // ---- Pénitent : météore et ricochet
  page = await ouvrir('penitent');
  console.log('Pénitent');
  await preparer(page, { h: 90 });
  await page.evaluate(() => { G.Jeu.J.sauts = 0; });
  await ruee(page, 'KeyD', 60);
  verifier((await etat(page)).sauts === 1, 'Pénitent : une ruée en l’air lui rend ses sauts');
  await preparer(page, { h: 70 });
  await page.keyboard.down('KeyS'); await page.keyboard.press('KeyL'); await page.waitForTimeout(30);
  verifier((await etat(page)).ecrase, 'ruée vers le bas en l’air : météore');
  await page.keyboard.up('KeyS'); await page.waitForTimeout(400);
  verifier((await etat(page)).sol && !(await etat(page)).ecrase, 'le météore s’abat jusqu’au sol');
  // ricochet : un mur juste devant
  const mur = await page.evaluate(() => {
    const jeu = G.Jeu, niv = jeu.niv, T = G.T;
    for (let ty = 10; ty < niv.h - 2; ty++) for (let tx = 3; tx < niv.w - 3; tx++) {
      if (niv.brut(tx, ty) === 1 && niv.brut(tx, ty - 1) === 1 && niv.brut(tx, ty - 2) === 1 && niv.brut(tx - 1, ty) === 0 && niv.brut(tx - 1, ty - 1) === 0 && niv.brut(tx - 1, ty - 2) === 0 && niv.brut(tx - 2, ty) === 0 && niv.brut(tx - 3, ty) === 0 && niv.brut(tx - 2, ty + 1) === 1 && niv.brut(tx - 3, ty + 1) === 1 && niv.brut(tx - 1, ty + 1) === 1 && !G.Elements.dansCalme(jeu, tx * T, ty * T))
        return { x: (tx - 2) * T + 8, y: (ty + 1) * T };
    }
    return null;
  });
  if (mur) {
    await page.evaluate(m => { const J = G.Jeu.J; G.Joueur.placer(J, m.x, m.y); J.face = 1; J.rueeCd = 0; J.ricochets = 2; G.Jeu.ennemis.length = 0; }, mur);
    await ruee(page, 'KeyD', 100);
    // on laisse à la ruée le temps d'atteindre le mur (le minutage dépend de la charge de la machine)
    const ric = await page.evaluate(async () => { const J = G.Jeu.J; for (let i = 0; i < 50 && !(J.rueeDx < 0 || J.ricochets < 2); i++) await new Promise(r => setTimeout(r, 20)); return J.rueeDx < 0 || J.ricochets < 2; });
    verifier(ric, 'ruée dans un mur : ricochet dans l’autre sens');
  } else verifier(false, 'mur trouvé pour le ricochet');
  await page.close();

  // ---- Fossoyeuse : triple saut et piétinement
  page = await ouvrir('fossoyeuse');
  console.log('Fossoyeuse');
  await preparer(page, {});
  await page.waitForTimeout(50);
  verifier((await etat(page)).sauts === 2, 'la Fossoyeuse a deux sauts en l’air (triple saut)');
  await preparer(page, { h: 90 });
  await page.evaluate(() => { const J = G.Jeu.J; J.ruees = 0; J.coyote = 0; J.murCoyote = 0; });
  await page.keyboard.press('Space'); await page.waitForTimeout(40);
  const fs = await etat(page);
  verifier(fs.ruees === 1 && fs.sauts === 1, 'Fossoyeuse : un saut en l’air lui rend sa ruée ' + JSON.stringify({ ruees: fs.ruees, sauts: fs.sauts }));
  await preparer(page, { h: 34, ennemis: [[-5, 0]] });
  await page.evaluate(() => { G.Jeu.J.vy = 120; G.Jeu.J.sauts = 0; });
  await page.waitForTimeout(150);
  const f1 = await etat(page);
  verifier(f1.vy < -100 && f1.sauts === 2, JSON.stringify(f1) + ' retomber sur un ennemi : piétinement, rebond et sauts rendus');
  await page.close();

  // ---- Cœurs (lot 8) : 5 cœurs, un coup = 1 cœur, un gros coup = 2, riposte = ½ cœur, fiole = 2 cœurs
  page = await ouvrir('chasseur');
  console.log('Cœurs');
  await preparer(page, {});
  await page.waitForTimeout(50);
  const c0 = await etat(page);
  verifier(c0.vie === 5 && c0.vieMax === 5, 'le héros commence avec 5 cœurs (' + c0.vie + '/' + c0.vieMax + ')');
  await page.evaluate(() => { const J = G.Jeu.J; J.invuln = 0; G.Joueur.blesser(J, 14, J.x + 20, G.Jeu); });
  verifier((await etat(page)).vie === 4, 'un coup ordinaire coûte un cœur');
  await page.evaluate(() => { const J = G.Jeu.J; J.invuln = 0; G.Joueur.blesser(J, 30, J.x + 20, G.Jeu); });
  verifier((await etat(page)).vie === 2, 'un gros coup coûte deux cœurs');
  await page.evaluate(() => { const J = G.Jeu.J, s = window.__sol; G.Joueur.placer(J, s.x, s.y); J.face = 1; J.rueeCd = 0; J.blesseT = 0; J.vx = J.vy = 0; G.Joueur.recharger(J); const e = G.Ennemis.creer('fievreux', s.x + 30, s.y, G.Jeu.zone, Math.random, false); e.vie = e.vieMax = 9999; e.etourdi = 99; G.Jeu.ennemis.push(e); });
  await page.waitForTimeout(250); // fin de l'arrêt sur image et du recul de la blessure
  await page.evaluate(() => { const J = G.Jeu.J, s = window.__sol; G.Joueur.placer(J, s.x, s.y); J.face = 1; J.blesseT = 0; J.vx = J.vy = 0; });
  await ruee(page, 'KeyD', 160);
  const rip = await page.evaluate(() => { const J = G.Jeu.J; return { vie: J.vie, riposte: J.riposte, riposteT: +J.riposteT.toFixed(2), touches: J.rueeTouches ? J.rueeTouches.size : 0, ruees: J.ruees, sol: J.sol }; });
  verifier(rip.vie === 2.5, 'riposte : toucher juste après avoir été blessé rend un demi-cœur ' + JSON.stringify(rip));
  await page.evaluate(() => { G.Jeu.ennemis.length = 0; G.Jeu.J.vie = 3; G.Jeu.J.fioles = 1; });
  await page.keyboard.press('KeyF'); await page.waitForTimeout(700);
  const gn = await page.evaluate(() => ({ vie: G.Jeu.J.vie, frenesie: G.Jeu.J.frenesieT > 0, max: G.Jeu.J.elanMax }));
  verifier(gn.vie === 4 && gn.frenesie && gn.max === 7, 'la gnôle rend un cœur et lance la Frénésie (élan jusqu’à 7) ' + JSON.stringify(gn));
  verifier(await page.evaluate(() => { const J = G.Jeu.J; const v = J.vieMax; J.profil = G.RPG.profilVide(); J.rpg.talents = new Set(); for (let i = 0; i < 3; i++) { J.profil.points.vigueur++; J.profil.rang++; G.RPG.ATTRIBUTS.vigueur.point(J); } return J.vieMax === v + 1; }), 'trois points de Vigueur donnent un cœur de plus');
  await page.close();

  await navigateur.close();
  srv.close();
  if (erreurs.length) { console.error('\nERREURS :\n' + erreurs.join('\n')); process.exit(1); }
  if (echecs.length) { console.error('\n' + echecs.length + ' échec(s).'); process.exit(1); }
  console.log('\nLa ruée répond comme prévu.');
})();
