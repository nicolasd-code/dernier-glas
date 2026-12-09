/*
 * Test de fumée : ouvre le jeu dans Chromium sans écran, lance une partie de chaque classe sur chaque cercle demandé,
 * simule quelques secondes de jeu (marche, saut, frappe, ruée) et échoue à la moindre erreur JavaScript.
 * Usage : node outils/fumee.js [cercles] [--captures]
 *   ex. node outils/fumee.js 1,4,7 --captures   (les captures vont dans outils/captures/)
 * Ce n'est pas une suite de tests complète : c'est le filet minimal à passer avant chaque commit.
 */
'use strict';
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const RACINE = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };

// Petit serveur statique : les modules se chargent comme sur l'hébergement réel (pas de file://).
function servir() {
  return new Promise(ok => {
    const srv = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
      const f = path.join(RACINE, url === '/' ? 'index.html' : url);
      if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, () => ok(srv));
  });
}

(async () => {
  const args = process.argv.slice(2);
  const cercles = (args.find(a => /^\d/.test(a)) || '1').split(',').map(Number);
  const captures = args.includes('--captures');
  const classes = (args.find(a => a.startsWith('--classes=')) || '').slice(10).split(',').filter(Boolean);
  const srv = await servir();
  const port = srv.address().port;
  const navigateur = await chromium.launch();
  const erreurs = [];
  if (captures) fs.mkdirSync(path.join(__dirname, 'captures'), { recursive: true });
  const listeClasses = classes.length ? classes : ['chasseur', 'saignee', 'penitent', 'fossoyeuse'];
  for (const classe of listeClasses) for (const z of cercles) {
    const page = await navigateur.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => erreurs.push(`[${classe} ${z}] ${e.message}\n${e.stack || ''}`));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text()) && !/Failed to load resource/.test(m.text())) erreurs.push(`[${classe} ${z}] console: ${m.text()}`); });
    await page.goto(`http://localhost:${port}/#essai-${classe}-${z}`);
    await page.waitForTimeout(600);
    // un peu de tout : courir, sauter, frapper, foncer
    const k = page.keyboard;
    await k.down('KeyD'); await page.waitForTimeout(500);
    for (let i = 0; i < 6; i++) {
      await k.press('Space'); await page.waitForTimeout(120);
      await k.press('KeyJ'); await page.waitForTimeout(90);
      await k.press('KeyL'); await page.waitForTimeout(150);
    }
    await k.up('KeyD');
    await page.waitForTimeout(400);
    const etat = await page.evaluate(() => ({ etat: G.Jeu.etat, zone: G.Jeu.zone, x: Math.round(G.Jeu.J.x), y: Math.round(G.Jeu.J.y), morceaux: G.Jeu.niv.morceaux.length }));
    console.log(classe.padEnd(11), 'cercle', z, JSON.stringify(etat));
    if (captures) await page.screenshot({ path: path.join(__dirname, 'captures', `${classe}-${z}.png`) });
    await page.close();
  }
  await navigateur.close();
  srv.close();
  if (erreurs.length) { console.error('\nERREURS :\n' + erreurs.join('\n')); process.exit(1); }
  console.log('\nAucune erreur.');
})();
