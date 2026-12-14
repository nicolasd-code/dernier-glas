/*
 * Essai des éléments interactifs (v2) dans le vrai jeu, sans écran :
 *   zone calme (ennemis repoussés, sauvegarde), autel (achat d'un rang, talent, sauvegarde v3), stèle (bulle),
 *   témoin (répliques puis fiole), ex-voto (ramassé, compté, sauvegardé ; quatre donnent un cœur),
 *   bain de sang, cinématique, bouton « Je suis coincé », migration des sauvegardes v1 et v2.
 * Usage : node outils/essai-elements.js [--captures]
 * Le héros est téléporté d'un élément à l'autre : on teste la logique, pas la jouabilité (c'est le rôle du playtest).
 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { servir } = require('./serveur');

(async () => {
  const captures = process.argv.includes('--captures');
  const srv = await servir();
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message + '\n' + (e.stack || '')));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) erreurs.push('console: ' + m.text()); });
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur`);
  await page.waitForTimeout(500);
  const echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };
  const attendre = ms => page.waitForTimeout(ms);
  const capture = async nom => { if (captures) { fs.mkdirSync(path.join(__dirname, 'captures'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, 'captures', 'elements-' + nom + '.png') }); } };

  // 1. Trouver un cercle et une graine qui contiennent un témoin et un sanctuaire
  const choix = await page.evaluate(() => {
    for (let g = 1; g < 400; g++) for (let z = 2; z <= 7; z++) {
      const niv = G.Monde.construire(z, g + z * 7919);
      const t = new Set(niv.objets.map(o => o.type));
      if (t.has('O') && t.has('V') && t.has('A')) return { z, g };
    }
    return null;
  });
  verifier(!!choix, 'un cercle avec ex-voto, témoin et autel existe ' + JSON.stringify(choix));
  if (!choix) process.exit(1);
  await page.evaluate(c => { localStorage.clear(); G.Jeu.continuer({ version: 3, classe: 'chasseur', zone: c.z, graine: c.g, reliques: [], echos: 5000, exvoto: {} }); }, choix);
  await attendre(300);
  const tp = (x, y) => page.evaluate(([x, y]) => { const J = G.Jeu.J; G.Joueur.placer(J, x, y); J.vx = 0; J.vy = 0; J.invuln = 99; }, [x, y]);

  // 2. Autel et zone calme
  const autel = await page.evaluate(() => { const a = G.Jeu.el.autels[0]; return { x: a.x, y: a.y }; });
  await tp(autel.x, autel.y); await attendre(300);
  verifier(await page.evaluate(() => G.Jeu.calme), 'l’autel est dans une zone calme');
  verifier(await page.evaluate(() => !!G.Jeu.el.autelProche), 'l’autel est repéré quand on s’approche');
  const dedans = await page.evaluate(() => {
    const J = G.Jeu.J, e = G.Ennemis.creer('fievreux', J.x + 10, J.y, G.Jeu.zone, Math.random, false);
    G.Jeu.ennemis.push(e); return true;
  });
  await attendre(200);
  verifier(await page.evaluate(() => !G.Jeu.ennemis.some(e => !e.mort && G.Elements.dansCalme(G.Jeu, e.x + e.w / 2, e.y + e.h / 2))), 'aucun ennemi ne reste dans la zone calme' + (dedans ? '' : ''));
  await page.keyboard.down('KeyW'); await attendre(80); await page.keyboard.up('KeyW'); await attendre(150);
  verifier(await page.evaluate(() => G.Jeu.etat === 'autel' && !document.getElementById('autel').hidden), 'HAUT ouvre l’écran de l’autel');
  await capture('autel');
  for (let i = 0; i < 3; i++) { await page.click('.carte-attribut >> nth=0'); await attendre(80); }
  const apres = await page.evaluate(() => ({ rang: G.Jeu.J.profil.rang, force: G.Jeu.J.profil.points.force, talents: Array.from(G.Jeu.J.rpg.talents), msg: document.getElementById('autel-message').textContent, sauve: JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /partie/.test(k)))) }));
  verifier(apres.rang === 3 && apres.force === 3, 'trois rangs achetés en Force (' + apres.rang + ')');
  verifier(apres.talents.includes('execution'), 'le talent du palier 3 est éveillé (' + apres.msg + ')');
  verifier(apres.sauve && apres.sauve.version === 4 && apres.sauve.profil.points.force === 3, 'la sauvegarde v4 contient le profil');
  await page.click('#b-autel-fermer'); await attendre(100);
  verifier(await page.evaluate(() => G.Jeu.etat === 'jeu'), 'fermer l’autel rend la main');

  // 3. Stèle : bulle d'inscription
  const stele = await page.evaluate(() => { const s = G.Jeu.el.steles[0]; return s && { x: s.x, y: s.y }; });
  if (stele) {
    await tp(stele.x, stele.y); await attendre(250);
    verifier(await page.evaluate(() => document.querySelectorAll('#bulles .bulle[data-style="inscription"]').length === 1), 'une stèle affiche son inscription');
    await capture('stele');
  }

  // 4. Témoin : il parle, puis s'éteint en laissant une fiole
  const temoin = await page.evaluate(() => { const v = G.Jeu.el.temoins[0]; return { x: v.x, y: v.y }; });
  await tp(temoin.x, temoin.y); await attendre(300);
  verifier(await page.evaluate(() => [...document.querySelectorAll('#bulles .bulle')].some(b => b.querySelector('.bulle-nom'))), 'le témoin parle (bulle avec son nom)');
  await capture('temoin');
  await page.evaluate(() => { for (const v of G.Jeu.el.temoins) v.t = 0; });
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { for (const v of G.Jeu.el.temoins) v.t = 0; }); await attendre(60); }
  verifier(await page.evaluate(() => G.Jeu.el.temoins[0].eteint && G.Jeu.butins.some(b => b.type === 'fiole')), 'le témoin s’éteint et laisse une fiole');

  // 5. Ex-voto : on le ramasse en le touchant, il est compté et sauvegardé ; quatre ex-voto = un cœur de plus
  const ev = await page.evaluate(() => { const v = G.Jeu.el.exvoto[0]; return { x: v.x, y: v.y, coeurs: G.Jeu.J.vieMax }; });
  await tp(ev.x, ev.y); await attendre(200);
  verifier(await page.evaluate(() => G.Jeu.el.exvoto[0].pris && G.Jeu.nbExvoto() === 1), 'un ex-voto se ramasse en le touchant');
  verifier(await page.evaluate(() => (G.Jeu.lireSauvegarde().exvoto[G.Jeu.zone] || []).length === 1), 'l’ex-voto ramassé est sauvegardé');
  await page.evaluate(() => { for (let i = 10; i < 13; i++) G.Jeu.ramasserExvoto(i); });
  verifier(await page.evaluate(c => G.Jeu.J.vieMax === c + 1, ev.coeurs), 'quatre ex-voto donnent un cœur de plus');
  await page.evaluate(() => { G.Jeu.exvoto[G.Jeu.zone] = G.Jeu.exvoto[G.Jeu.zone].slice(0, 1); G.Jeu.sauver(); });
  // « Je suis coincé » : retour à la dernière cloche
  await page.evaluate(() => { G.Joueur.placer(G.Jeu.J, 40, 40); });
  await page.evaluate(() => G.Jeu.decoincer()); await attendre(50);
  verifier(await page.evaluate(() => Math.abs(G.Jeu.J.x + G.Jeu.J.w / 2 - G.Jeu.point.x) < 2), '« Je suis coincé » ramène à la dernière cloche');

  // 6. Combat (lot 5) : une ruée à travers trois ennemis déclenche l'impact frame, tuer au contact soigne, le style monte
  // sur le sol du témoin (hors zone calme), du côté où il y a de la place ; ennemis étourdis : ils ne frappent pas
  await tp(temoin.x, temoin.y); await attendre(150);
  const sens = await page.evaluate(() => {
    const jeu = G.Jeu, J = jeu.J, niv = jeu.niv, T = G.T;
    const libre = d => { for (let k = 1; k <= 5; k++) for (const dy of [4, 14]) if (niv.tuile(Math.floor((J.x + J.w / 2 + d * k * T) / T), Math.floor((J.y + dy) / T)) === 1) return false; return true; };
    const d = libre(1) ? 1 : -1;
    J.invuln = 0; J.vie = J.vieMax * 0.4; J.face = d; J.rueeCd = 0; J.ruees = 2;
    jeu.ennemis.length = 0; G.Style.reinitialiser();
    for (let i = 0; i < 3; i++) { const e = G.Ennemis.creer('fievreux', J.x + J.w / 2 + d * (20 + i * 14) - 5, J.y, jeu.zone, Math.random, false); e.vie = 1; e.etourdi = 10; jeu.ennemis.push(e); }
    return d;
  });
  await page.evaluate(() => {
    window.__vie = G.Jeu.J.vie; window.__impact = 0;
    const f = G.Effets.impact; G.Effets.impact = function (t, c) { window.__impact = Math.max(window.__impact, c.length); return f.call(this, t, c); };
  });
  const touche = sens > 0 ? 'KeyD' : 'KeyA';
  await page.keyboard.down(touche); await page.keyboard.press('KeyL'); await attendre(40); await capture('impact'); await attendre(260); await page.keyboard.up(touche);
  const combat = await page.evaluate(() => ({ impact: window.__impact, morts: G.Jeu.ennemis.filter(e => e.mort).length + (3 - G.Jeu.ennemis.length), soin: G.Jeu.J.vie - window.__vie, style: Math.round(G.Style.points), rang: G.Style.rang().nom }));
  verifier(combat.impact >= 3, 'la ruée à travers plusieurs ennemis déclenche une impact frame (' + combat.impact + ' silhouettes)');
  verifier(combat.soin > 0, 'tuer au contact soigne (bain de sang : +' + combat.soin + ' cœur)');
  verifier(combat.style > 0, 'le style monte (' + combat.style + ' points, rang ' + combat.rang + ')');

  // 7. Cinématique d'un gardien : elle fige le jeu, cadre, zoome, fait parler, puis rend la main ; elle se passe
  const arene = await page.evaluate(() => {
    for (let g = 1; g < 200; g++) for (let z = 1; z <= 7; z++) {
      const niv = G.Monde.construire(z, g + z * 7919);
      const m = niv.morceaux.find(m => m.boss);
      if (m) return { z, g, boss: m.boss };
    }
    return null;
  });
  verifier(!!arene, 'un cercle avec un gardien existe ' + JSON.stringify(arene));
  const entrerArene = async () => {
    await page.evaluate(c => { localStorage.clear(); G.Jeu.continuer({ version: 3, classe: 'chasseur', zone: c.z, graine: c.g, reliques: [] }); }, arene);
    await attendre(200);
    await page.evaluate(() => { const a = G.Jeu.arenes.find(a => a.boss); G.Joueur.placer(G.Jeu.J, (a.x0 + a.x1) / 2 - 60, a.sol); G.Jeu.J.invuln = 99; });
    await attendre(250);
  };
  await entrerArene();
  verifier(await page.evaluate(() => G.Jeu.etat === 'cine' && G.Cinematique.bandes() > 0), 'entrer dans l’arène du gardien lance la cinématique');
  await attendre(2600);
  const cine = await page.evaluate(() => ({ zoom: G.Cinematique.zoom(), bulles: document.querySelectorAll('#bulles .bulle').length }));
  verifier(cine.zoom > 1.2 && cine.bulles === 1, 'la caméra zoome et une réplique s’affiche (zoom ' + cine.zoom.toFixed(2) + ')');
  await capture('cinematique');
  await page.waitForFunction(() => G.Jeu.etat === 'jeu', null, { timeout: 20000 }).catch(() => {});
  verifier(await page.evaluate(() => G.Jeu.etat === 'jeu' && !!G.Jeu.boss && document.querySelectorAll('#bulles .bulle').length === 0), 'la cinématique se termine et le combat commence');
  await entrerArene();
  await page.keyboard.press('Space'); await attendre(150);
  verifier(await page.evaluate(() => G.Jeu.etat === 'jeu' && !G.Cinematique.active()), 'Saut passe la cinématique');

  // 8. Migration d'une sauvegarde v1 (4 zones)
  const migree = await page.evaluate(() => {
    G.stock.ecrire('partie', { classe: 'saignee', zone: 4, echos: 120, tues: 3, morts: 1, temps: 50, comboMax: 4, reliques: [], graine: 42 });
    return G.Jeu.lireSauvegarde();
  });
  verifier(migree && migree.version === 4 && migree.zone === 7 && migree.echosTotal === 120 && !!migree.exvoto, 'une sauvegarde v1 est migrée (zone 4 → cercle 7, v4)');
  const v2 = await page.evaluate(() => { G.stock.ecrire('partie', { version: 2, classe: 'penitent', zone: 3, echos: 10, reliques: [], graine: 7, profil: null, enigmes: [2] }); return G.Jeu.lireSauvegarde(); });
  verifier(v2 && v2.version === 4 && !v2.enigmes && v2.exvoto && v2.zone === 3, 'une sauvegarde v2 est migrée en v4 (énigmes oubliées, ex-voto vides)');
  const v3 = await page.evaluate(() => { G.stock.ecrire('partie', { version: 3, classe: 'chasseur', zone: 5, echos: 10, reliques: [], graine: 7, point: { x: 999, y: 99 }, exvoto: { 2: [0] } }); return G.Jeu.lireSauvegarde(); });
  verifier(v3 && v3.version === 4 && v3.point === null && v3.exvoto[2][0] === 0, 'une sauvegarde v3 est migrée en v4 (grand monde : on reprend au seuil du cercle)');
  await page.evaluate(s => G.Jeu.continuer(s), migree); await attendre(200);
  verifier(await page.evaluate(() => G.Jeu.zone === 7 && G.Jeu.classe === 'saignee' && G.Jeu.etat === 'jeu'), 'la partie migrée se reprend');

  await navigateur.close(); srv.close();
  if (erreurs.length) { console.error('\nErreurs JavaScript :\n' + erreurs.join('\n')); process.exit(1); }
  if (echecs.length) { console.error('\n' + echecs.length + ' échec(s).'); process.exit(1); }
  console.log('\nTous les éléments répondent.');
})();
