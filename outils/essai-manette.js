/*
 * Essai de la manette et des boutons tactiles (lot 11), avec une manette simulée (navigator.getGamepads remplacé) :
 *   navigation dans les menus (croix, A, B), Start qui ouvre puis ferme la pause, aucune action de jeu pendant un menu,
 *   indicateur « Manette connectée », taille des boutons tactiles (réglage à 3 crans).
 * Usage : node outils/essai-manette.js
 */
'use strict';
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const erreurs = [], echecs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) erreurs.push('console: ' + m.text()); });
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };
  // une manette simulée : 17 boutons, 4 axes
  await page.addInitScript(() => {
    const pad = { id: 'Manette d’essai (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = pad;
    navigator.getGamepads = () => [pad, null, null, null];
  });
  const url = `http://localhost:${srv.address().port}/`;
  await page.goto(url); await page.waitForTimeout(400);
  const bouton = async (i, ms = 90) => { await page.evaluate(i => { __pad.buttons[i].pressed = true; }, i); await page.waitForTimeout(ms); await page.evaluate(i => { __pad.buttons[i].pressed = false; }, i); await page.waitForTimeout(90); };
  const focus = () => page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.textContent.trim().slice(0, 30)));
  const ecran = () => page.evaluate(() => { const m = G.Entree.menuOuvert(); return m && m.id; });

  console.log('Menus');
  await page.evaluate(() => dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: __pad })));
  verifier(await page.evaluate(() => !document.getElementById('info-manette').hidden && /Manette connectée/.test(document.getElementById('info-manette').textContent)), 'indicateur « Manette connectée »');
  verifier(await page.evaluate(() => document.body.classList.contains('manette')), 'le corps passe en mode manette');
  verifier(await ecran() === 'titre', 'écran titre ouvert');
  await bouton(13); // bas : premier focus
  const f1 = await focus();
  await bouton(13);
  const f2 = await focus();
  verifier(f1 && f2 && f1 !== f2, 'la croix déplace le focus (' + f1 + ' → ' + f2 + ')');
  // aller jusqu'à Paramètres
  for (let n = 0; n < 8 && (await focus()) !== 'b-parametres'; n++) await bouton(13);
  verifier(await focus() === 'b-parametres', 'on atteint « Paramètres » à la croix');
  await bouton(0);
  verifier(await ecran() === 'parametres', 'A ouvre les Paramètres');
  await bouton(1);
  verifier(await ecran() === 'titre', 'B revient au titre');
  await page.evaluate(() => document.getElementById('b-jouer').focus());
  await bouton(0);
  const apres = await ecran();
  verifier(apres === 'prologue' || apres === 'classes', 'A sur « Commencer » lance la partie (' + apres + ')');
  if (apres === 'prologue') { await bouton(1); }
  verifier(await ecran() === 'classes', 'B passe le prologue : choix de la classe');
  // le saut (A) ne doit pas faire sauter le héros d'un menu ; on choisit une classe avec A
  await bouton(13);
  await bouton(0);
  await page.waitForTimeout(600);
  // si une cinématique joue, on la passe avec la souris
  for (let n = 0; n < 6 && await page.evaluate(() => G.Jeu.etat !== 'jeu'); n++) { await page.mouse.click(480, 270); await page.waitForTimeout(300); }
  verifier(await page.evaluate(() => G.Jeu.etat === 'jeu'), 'la partie commence (état ' + await page.evaluate(() => G.Jeu.etat) + ')');

  console.log('Pause');
  await page.waitForTimeout(300);
  await page.evaluate(() => { __pad.buttons[9].pressed = true; });
  await page.waitForTimeout(250); // Start tenu : la pause s'ouvre et ne se referme pas
  verifier(await ecran() === 'pause', 'Start ouvre la pause, et la garde ouverte tant qu\'on le tient');
  await page.evaluate(() => { __pad.buttons[9].pressed = false; }); await page.waitForTimeout(100);
  const y0 = await page.evaluate(() => G.Jeu.J.y);
  await bouton(0); await bouton(13); // A et bas dans la pause : rien ne doit bouger dans le jeu
  verifier(await page.evaluate(y0 => Math.abs(G.Jeu.J.y - y0) < 1, y0), 'le héros ne bouge pas pendant la pause');
  await page.evaluate(() => { if (G.Entree.menuOuvert() && G.Entree.menuOuvert().id !== 'pause') document.getElementById('b-param-fermer').click(); });
  if (await ecran() !== 'pause') await bouton(1);
  await bouton(9);
  verifier(await ecran() === null && await page.evaluate(() => G.Jeu.etat === 'jeu'), 'Start dans la pause reprend la partie');

  console.log('Boutons tactiles');
  await page.evaluate(() => document.body.classList.remove('manette')); // au toucher, les boutons reviennent
  const taille = async t => page.evaluate(t => { G.Reglages.ecrire('tailleBoutons', t); return document.querySelector('.t-saut').getBoundingClientRect().width; }, t);
  const n = await taille('normale'), g = await taille('grande'), e = await taille('enorme');
  verifier(Math.round(n) === 92 && g > n * 1.2 && e > g * 1.15, `trois tailles de boutons (${Math.round(n)} / ${Math.round(g)} / ${Math.round(e)} px)`);
  verifier(await page.evaluate(() => G.Reglages.DEFAUTS.tailleBoutons.defaut === 'grande'), 'grands boutons par défaut');
  await page.evaluate(() => G.Reglages.ecrire('tailleBoutons', 'grande'));

  await navigateur.close();
  srv.close();
  if (erreurs.length) { console.error('\nERREURS :\n' + erreurs.join('\n')); process.exit(1); }
  if (echecs.length) { console.error('\n' + echecs.length + ' échec(s).'); process.exit(1); }
  console.log('\nManette et boutons : tout est en ordre.');
})();
