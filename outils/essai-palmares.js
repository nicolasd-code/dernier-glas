// 4.4.0 : le palmarès. Les records (mises à mort, combo, élan 5 tenu) s'écrivent en jouant, survivent à un
// rechargement, s'annoncent seulement quand ils battent un ancien record ; le temps s'écrit à la fin.
const { chromium } = require('playwright');
const { servir } = require('./serveur');
(async () => {
  const srv = await servir(), nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 960, height: 540 } });
  const err = []; page.on('pageerror', e => err.push(e.message));
  const url = `http://localhost:${srv.address().port}/#essai-chasseur`;
  let echecs = 0;
  const verifier = (ok, txt, det) => { if (!ok) echecs++; console.log((ok ? '  ok   ' : '  ÉCHEC ') + txt + (det !== undefined ? ' (' + JSON.stringify(det) + ')' : '')); };
  await page.goto(url);
  await page.waitForFunction(() => G.Jeu && G.Jeu.J, null, { timeout: 10000 });
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (/palmares|records/.test(k)) localStorage.removeItem(k); G.Palmares.oublierCache(); G.Jeu.nouvellePartie('chasseur', true); });
  await page.waitForTimeout(500);
  // première partie : on tue, on tient l'élan 5 deux secondes ; rien n'est annoncé (pas d'ancien record)
  const a = await page.evaluate(async () => {
    const jeu = G.Jeu, J = jeu.J; jeu.etat = 'jeu'; J.invuln = 999;
    const textes = []; const t0 = G.Effets.texte; G.Effets.texte = (s, ...r) => { textes.push(s); return t0(s, ...r); };
    jeu.tues = 12; jeu.comboMax = 4;
    for (let i = 0; i < 150; i++) { J.elan = 5.5; await new Promise(r => setTimeout(r, 16)); }
    J.elan = 1; await new Promise(r => setTimeout(r, 600));
    G.Effets.texte = t0;
    return { pal: G.Palmares.lire().chasseur, annonces: textes.filter(s => /RECORD/.test(s)).length };
  });
  verifier(a.pal && a.pal.tues === 12 && a.pal.combo === 4 && a.pal.elan >= 1.5, 'les records s’écrivent en jouant', a.pal);
  verifier(a.annonces === 0, 'pas d’annonce à la toute première partie', a.annonces);
  // rechargement : ils sont toujours là
  await page.reload();
  await page.waitForFunction(() => G.Jeu && G.Jeu.J, null, { timeout: 10000 });
  const b = await page.evaluate(() => G.Palmares.lire().chasseur);
  verifier(b && b.tues === 12 && b.elan >= 1.5, 'ils survivent au rechargement de la page', b);
  // seconde partie : on bat les mises à mort, l'annonce tombe une fois
  const c = await page.evaluate(async () => {
    G.Jeu.nouvellePartie('chasseur', true);
    const jeu = G.Jeu, J = jeu.J; jeu.etat = 'jeu'; J.invuln = 999;
    const textes = []; const t0 = G.Effets.texte; G.Effets.texte = (s, ...r) => { textes.push(s); return t0(s, ...r); };
    jeu.tues = 13; await new Promise(r => setTimeout(r, 700));
    jeu.tues = 20; await new Promise(r => setTimeout(r, 700));
    G.Effets.texte = t0;
    return { tues: G.Palmares.lire().chasseur.tues, annonces: textes.filter(s => /RECORD/.test(s)) };
  });
  verifier(c.tues === 20 && c.annonces.length === 1, 'un record battu s’annonce une seule fois', c);
  // fin : le temps s'écrit (plus petit est mieux), l'écran de fin le dit
  const d = await page.evaluate(async () => {
    const jeu = G.Jeu; jeu.temps = 600; jeu.finir('cloche'); const t1 = G.Palmares.lire().chasseur.temps;
    G.Jeu.nouvellePartie('chasseur', true); jeu.etat = 'jeu'; jeu.temps = 500; jeu.finir('boule');
    return { t1, t2: G.Palmares.lire().chasseur.temps, battus: jeu.recordsBattus };
  });
  verifier(d.t1 === 600 && d.t2 === 500 && d.battus.temps, 'le meilleur temps s’écrit à la fin, et se bat', d);
  verifier(!err.length, 'aucune erreur JavaScript', err.slice(0, 3));
  console.log(echecs ? '\n' + echecs + ' échec(s).' : '\nLe palmarès tient ses comptes.');
  await nav.close(); srv.close(); process.exit(echecs ? 1 : 0);
})();
