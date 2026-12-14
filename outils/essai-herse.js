// Lot 25 (4.2.1) : la herse ferme toute la hauteur de l'arène. Le héros, lancé tout en haut contre chaque mur, reste dedans.
const { chromium } = require('playwright');
const { servir } = require('./serveur');
(async () => {
  const srv = await servir(); const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 960, height: 540 } });
  let echec = false; const err = []; page.on('pageerror', e => err.push(e.message));
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur`);
  await page.waitForFunction(() => G.Atlas && G.Atlas.pret, null, { timeout: 10000 }).catch(() => {});
  for (const z of [1, 2, 3, 7]) {
    await page.evaluate(z => { localStorage.clear(); G.Jeu.continuer({ version: 4, classe: 'chasseur', zone: z, graine: 4242 + z, reliques: [] }); }, z);
    await page.waitForTimeout(300);
    await page.evaluate(() => { const a = G.Jeu.arenes.find(a => a.boss); G.Joueur.placer(G.Jeu.J, a.x0 + 120, a.sol); G.Jeu.J.invuln = 999; });
    await page.waitForTimeout(500);
    for (let k = 0; k < 8; k++) { await page.keyboard.press('Space'); await page.waitForTimeout(150); }
    const r = await page.evaluate(async () => {
      const jeu = G.Jeu, a = jeu.arenes.find(a => a.boss), J = jeu.J, T = G.T, out = [];
      // le héros saute très haut près du mur droit, en fonçant vers lui
      for (const cote of [1, -1]) {
        J.x = cote > 0 ? a.x1 - T * 3 : a.x0 + T * 3; J.y = a.haut + 4; J.vx = cote * 600; J.vy = -300;
        for (let i = 0; i < 60; i++) { J.vx = cote * 600; await new Promise(r => setTimeout(r, 16)); }
        out.push(J.x > a.x0 + T - 2 && J.x + J.w < a.x1 - T + 2);
      }
      return { fermee: a.fermee, dedans: out, boss: !!jeu.boss };
    });
    const bon = r.fermee && r.dedans.every(Boolean); if (!bon) echec = true; console.log((bon ? '  ok   ' : '  ÉCHEC ') + 'cercle ' + z + ' : le héros reste dans l’arène fermée', JSON.stringify(r));
  }
  const ok = !err.length && !echec; console.log(ok ? 'La herse tient.' : 'La herse cède.'); await nav.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
