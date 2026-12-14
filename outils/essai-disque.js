/*
 * Essai du lot 19 « Le Vrai Rock » dans le vrai jeu, sans écran :
 *   chaque fichier de musique et de bruitage existe ; un vrai morceau joue (le temps avance) et son titre s'affiche ;
 *   la route, le sanctuaire (même morceau, étouffé), le gardien (autre liste) et la fin ont chacun leur morceau ;
 *   la Frénésie accélère le morceau ; les réglages basculent vers le rock synthé et reviennent ;
 *   les bruitages enregistrés sont chargés ; un fichier manquant fait reprendre le morceau suivant.
 * Usage : node outils/essai-disque.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { servir } = require('./serveur');

(async () => {
  const srv = await servir();
  const navigateur = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const erreurs = [], echecs = [];
  const verifier = (ok, quoi) => { console.log((ok ? '  ok   ' : '  ÉCHEC ') + quoi); if (!ok) echecs.push(quoi); };
  const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur-1`);
  await page.waitForTimeout(2500);

  // 1. fichiers
  const { pistes, listes } = await page.evaluate(() => ({ pistes: Object.keys(G.Son.PISTES), listes: G.Son.LISTES }));
  const manquants = pistes.filter(id => !fs.existsSync(path.join(__dirname, '..', 'assets', 'musique', id + '.mp3')));
  verifier(pistes.length >= 20 && !manquants.length, `${pistes.length} morceaux, tous présents (${manquants.join(', ') || 'aucun manquant'})`);
  const horsListe = pistes.filter(id => !Object.values(listes).some(l => l.includes(id)));
  verifier(!horsListe.length, 'chaque morceau est dans une liste (' + (horsListe.join(', ') || 'ok') + ')');
  const sons = fs.readdirSync(path.join(__dirname, '..', 'assets', 'sons')).filter(f => f.endsWith('.mp3'));
  verifier(sons.length >= 70, sons.length + ' bruitages enregistrés');

  // 2. un vrai morceau joue sur la route
  await page.mouse.click(300, 300);
  await page.evaluate(() => { G.Son.init(); G.Son.musique(1); });
  await page.waitForTimeout(3500);
  let e = await page.evaluate(() => G.Son.etatDisque());
  verifier(listes.route.includes(e.id) && !e.pause && e.t > 1, `un morceau de route joue (${e.id}, ${e.t.toFixed(1)} s)`);
  const bandeau = await page.evaluate(() => (document.getElementById('disque') || {}).textContent || '');
  verifier(/♪ .+ · .+/.test(bandeau), 'son titre s’affiche (' + bandeau + ')');
  verifier(e.bruitages >= 70, e.bruitages + ' bruitages chargés');
  const route = e.id;

  // 3. sanctuaire : même morceau, étouffé ; retour sur la route : toujours lui
  await page.evaluate(() => G.Son.musique('calme')); await page.waitForTimeout(400);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(e.id === route && e.calme, 'au sanctuaire, le morceau continue, étouffé');
  await page.evaluate(() => G.Son.musique(1)); await page.waitForTimeout(400);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(e.id === route && !e.calme, 'en sortant, le même morceau reprend à plein');

  // 4. Frénésie : le morceau accélère
  await page.evaluate(() => { G.Joueur.frenesie(G.Jeu.J); }); await page.waitForTimeout(500);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(e.vitesse > 1.05, 'la Frénésie accélère le morceau (×' + e.vitesse + ')');

  // 5. gardien, puis fin au coup de boule
  await page.evaluate(() => G.Son.musique('boss')); await page.waitForTimeout(2000);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(listes.boss.includes(e.id) && !e.pause, 'le gardien a son morceau (' + e.id + ')');
  await page.evaluate(() => { G.Jeu.finType = 'boule'; G.Son.musique('fin'); }); await page.waitForTimeout(1500);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(listes['fin-boule'].includes(e.id), 'la fin au coup de boule a le sien (' + e.id + ')');

  // 6. réglage : rock synthé (plus de disque), puis retour
  await page.evaluate(() => G.Reglages.ecrire('musique', 'rock')); await page.waitForTimeout(500);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(e.id === null, 'réglé sur « Rock synthé », le disque s’arrête');
  await page.evaluate(() => { G.Reglages.ecrire('musique', 'disque'); G.Son.musique(1); }); await page.waitForTimeout(2500);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(!!e.id && !e.pause, 'revenu sur « Vrai rock », un morceau rejoue (' + e.id + ')');

  // 7. un fichier introuvable : on passe au suivant
  await page.route('**/assets/musique/**', r => r.abort());
  await page.evaluate(() => { G.Son.musique('boss'); }); await page.waitForTimeout(2500);
  e = await page.evaluate(() => G.Son.etatDisque());
  verifier(!erreurs.length, 'un fichier qui ne vient pas ne casse rien (morceau : ' + e.id + ')');
  await page.unroute('**/assets/musique/**');

  verifier(!erreurs.length, 'aucune erreur JavaScript' + (erreurs.length ? ' : ' + erreurs.join(' | ') : ''));
  await navigateur.close(); srv.close();
  console.log(echecs.length ? `\n${echecs.length} échec(s).` : '\nLe vrai rock tourne.');
  process.exit(echecs.length ? 1 : 0);
})();
