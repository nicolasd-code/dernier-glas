// Lot 25 « Les Arènes » : chaque arène fait la taille d'un niveau, le gardien se bat dans une fenêtre qui suit le héros,
// et le monde réagit à son état (phases 2 et 3). Lancer : node outils/essai-arenes.js [cercles, ex. 1,4]
const { chromium } = require('playwright');
const { servir } = require('./serveur');

// ce que chaque monde doit montrer une fois le gardien en phase 3
const ATTENDU = {
  1: ['bouc', 'des vagues de feu courent au sol', s => s.projectiles.includes('vagueFeu')],
  2: ['sonneur', 'des cloches tombent du beffroi', s => s.projectiles.includes('clocheTombe')],
  3: ['avare', 'il vole des échos quand il blesse', s => s.butin > 0 && s.echos < 500],
  4: ['destrier', 'le fleuve de sang monte', s => s.crue > 4],
  5: ['heresiarque', 'les braseros s’éteignent et la nuit tombe', s => s.eteintes > 0 && s.nuit > 0],
  6: ['veuve', 'des pendus descendent', s => s.pendus >= 2],
  7: ['agonisant', 'sa chair crache des colonnes de sang', s => s.projectiles.includes('colonneSang')]
};

(async () => {
  const cercles = (process.argv[2] || '1,2,3,4,5,6,7').split(',').map(Number);
  const srv = await servir(), nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 960, height: 540 } });
  const err = []; page.on('pageerror', e => err.push(e.message));
  await page.goto(`http://localhost:${srv.address().port}/#essai-chasseur`);
  await page.waitForFunction(() => G.Atlas && G.Atlas.pret, null, { timeout: 10000 }).catch(() => {});
  let echecs = 0;
  const verifier = (ok, txt, det) => { if (!ok) echecs++; console.log((ok ? '  ok   ' : '  ÉCHEC ') + txt + (det !== undefined ? ' (' + det + ')' : '')); };

  for (const z of cercles) {
    const [type, quoi, test] = ATTENDU[z];
    console.log('Cercle ' + z + ' : ' + type);
    await page.evaluate(z => { localStorage.clear(); G.Jeu.continuer({ version: 4, classe: 'chasseur', zone: z, graine: 4242 + z, reliques: [] }); }, z);
    await page.waitForTimeout(300);
    const taille = await page.evaluate(() => {
      const a = G.Jeu.arenes.find(a => a.boss);
      G.Joueur.placer(G.Jeu.J, a.x0 + 90, a.sol); G.Jeu.J.invuln = 999; G.Jeu.echos = 500;
      return { l: Math.round((a.x1 - a.x0) / G.T), h: Math.round((a.sol - a.haut) / G.T) };
    });
    verifier(taille.l >= 90 && taille.h >= 28, 'l’arène fait la taille d’un niveau', taille.l + ' × ' + taille.h + ' tuiles');
    await page.waitForTimeout(400);
    for (let k = 0; k < 8; k++) { await page.keyboard.press('Space'); await page.waitForTimeout(150); }
    await page.waitForTimeout(1500);
    // le héros traverse l'arène : le gardien le suit (fenêtre de combat)
    const suit = await page.evaluate(async () => {
      const jeu = G.Jeu, a = jeu.arene, b = jeu.boss, J = jeu.J;
      if (!b) return null;
      J.x = a.x1 - G.T * 6; J.y = a.sol - J.h; J.vx = 0;
      for (let i = 0; i < 90; i++) await new Promise(r => setTimeout(r, 16));
      return { d: Math.round(Math.abs(b.x + b.w / 2 - (J.x + J.w / 2))), dans: b.x >= a.x0 && b.x + b.w <= a.x1 };
    });
    verifier(suit && suit.d < 420 && suit.dans, 'le gardien suit le héros d’un bout à l’autre de l’arène', suit && suit.d + ' px');
    // phase 3, puis on laisse le monde vivre (le héros encaisse, invulnérabilité courte pour le Trésorier)
    const s = await page.evaluate(async () => {
      const jeu = G.Jeu, b = jeu.boss, J = jeu.J;
      for (const p of [0.6, 0.3]) { b.chocCd = 9; J.elan = 5; G.Boss.toucher(jeu, b, b.vie - b.vieMax * p, 1); J.elan = 1; for (let i = 0; i < 160; i++) await new Promise(r => setTimeout(r, 16)); }
      const vus = new Set(); let crue = 0, nuit = 0;
      for (let i = 0; i < 520; i++) {
        if (b.type === 'avare' && i % 60 === 0) { J.invuln = 0; G.Joueur.blesser(J, 4, b.x, jeu); J.invuln = 999; }
        for (const p of jeu.projectiles) vus.add(p.type);
        if (b.crue) crue = Math.max(crue, b.crue.niv);
        nuit = Math.max(nuit, G.Mondes.obscurite(jeu));
        J.vie = J.vieMax;
        await new Promise(r => setTimeout(r, 16));
      }
      return { phase: b.phase, projectiles: [...vus], butin: b.butin || 0, echos: jeu.echos, crue: Math.round(crue), nuit, eteintes: jeu.lampes.filter(l => l.eteinte).length, pendus: jeu.pendules.filter(p => p.pendu).length };
    });
    verifier(s.phase === 3, 'il est en phase 3', s.phase);
    verifier(test(s), quoi, JSON.stringify({ proj: s.projectiles.filter(t => t !== 'marque').join(','), butin: s.butin, crue: s.crue, nuit: s.nuit, eteintes: s.eteintes, pendus: s.pendus }));
    // il meurt : le monde se rallume, la herse se lève
    const fin = await page.evaluate(async () => {
      const jeu = G.Jeu, b = jeu.boss, a = jeu.arene, J = jeu.J, e0 = jeu.echos;
      b.chocCd = 9; J.elan = 5; G.Boss.toucher(jeu, b, b.vie + 10, 1); J.elan = 1;
      for (let i = 0; i < 200; i++) await new Promise(r => setTimeout(r, 16));
      return { rouverte: !a.fermee || a.etat === 'finale', eteintes: jeu.lampes.filter(l => l.eteinte).length, pendus: jeu.pendules.filter(p => p.pendu).length, rendu: jeu.echos - e0, monde: jeu.projectiles.filter(p => p.monde).length };
    });
    verifier(fin.rouverte && fin.eteintes === 0 && fin.pendus === 0 && fin.monde === 0, 'à sa mort, le monde se calme et l’arène se rouvre', JSON.stringify(fin));
    if (type === 'avare') verifier(fin.rendu >= 2 * s.butin, 'il rend les échos volés au double', fin.rendu);
  }
  verifier(!err.length, 'aucune erreur JavaScript', err.slice(0, 3).join(' | '));
  console.log(echecs ? '\n' + echecs + ' échec(s).' : '\nLes arènes répondent à leurs seigneurs.');
  await nav.close(); srv.close(); process.exit(echecs ? 1 : 0);
})();
