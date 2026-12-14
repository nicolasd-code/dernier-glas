/*
 * Le Dernier Glas : le champion (4.5.0). Le record de temps de la classe, avec la livrée de sa partie, attend le héros
 * à la fin du jeu, dans l'arène de l'Agonisant :
 *  - plus lent que lui : il est déjà là, assoupi contre la cloche, et il ronfle. Il apparaît dès que le chrono dépasse
 *    son temps (ou tout de suite si c'est déjà le cas en arrivant à terre). À la fin, il se réveille et le dit.
 *  - plus rapide : la fin arrive, puis lui, en courant, essoufflé : « C'est déjà fini ? ».
 * Pendant la scène (quelques secondes), le chrono est arrêté et le héros ne craint rien ; l'écran de fin suit.
 * jeu.champion = { R (référence : temps, livrée), sol, x0, x1, clocheX, etat, t, rt, x, face, mur, scene, repliques }
 */
(function (G) {
  'use strict';
  const FX = G.Effets;
  const VITESSE = 150;

  const LENT_1 = ['Hein ?… Ah, te voilà.', 'Rrrr… hm ? Enfin !', 'Pfff… t’en as mis, du temps.', 'Zzz… hein ? C’est toi ? Déjà ?… Non, pas déjà.'];
  const LENT_2 = [
    (T, D) => 'Moi, j’avais fini en ' + T + '. ' + D + ' de sieste, merci.',
    (T, D) => 'J’ai sonné tout ça en ' + T + '. Tu me dois ' + D + '.',
    (T, D) => T + ', moi. Je commençais à avoir froid.'
  ];
  const VITE_1 = ['Attends… c’est déjà fini ?', 'Hé ! C’est déjà fini ?!', 'Quoi ? Mais… j’arrive à peine !'];
  const VITE_2 = [
    (T, D) => 'Moi, c’était ' + T + '… Bon. ' + D + '. Garde ma place au chaud.',
    (T, D) => D + ' ? Tu as couru, ou tu as volé ?',
    (T, D) => 'Je te laisse la couronne. Pour cette nuit.'
  ];
  const hasard = L => L[Math.floor(Math.random() * L.length)];
  // les répliques ont leur propre horloge (C.rt), remise à zéro à chaque nouvelle série
  function programmer(C, L) { C.repliques = L; C.rt = 0; }

  // à l'arrivée dans la finale (commencerFinale) : la référence est celle prise au début de la partie
  function preparer(jeu, sol, x0, x1, cloche) {
    const R = jeu.reference;
    jeu.champion = null;
    if (!R || !R.temps || jeu.construction) return;
    const C = (jeu.champion = { R, sol, x0, x1, clocheX: cloche.x, etat: null, t: 0, rt: 0, x: 0, face: 1, repliques: [] });
    if (jeu.temps > R.temps) coucher(jeu, C, false);
  }
  // assis contre la cloche, côté arène, le menton sur la poitrine
  function coucher(jeu, C, arrive) {
    const mur = C.clocheX < (C.x0 + C.x1) / 2 ? -1 : 1;
    C.x = C.clocheX - mur * 26; C.mur = mur; C.face = -mur; C.etat = 'dort'; C.t = 0;
    if (arrive) { FX.poussiere(C.x, C.sol, 10, 0, '#8a7a6a'); G.Son.jouer('pas'); }
    programmer(C, [{ t: arrive ? 0.3 : 1.2, s: 'Rrrrr… pfffiou…', d: 2.4 }]);
  }

  // Le jeu finit (jeu.finir) : renvoie vrai si la scène du champion commence ; suite() reprend la fin après elle.
  function finir(jeu, type, suite) {
    const C = jeu.champion, J = jeu.J;
    if (!C || C.scene) return false;
    const R = C.R, d = jeu.temps - R.temps, T = G.util.temps(R.temps), D = G.Palmares.signe(d);
    C.scene = { suite, t: 0, fin: 0 };
    J.invuln = 30;
    if (d >= 0) {
      if (!C.etat) coucher(jeu, C, true);
      C.reveil = 0.7;
      programmer(C, [{ t: 0.9, s: hasard(LENT_1), d: 2 }, { t: 3, s: hasard(LENT_2)(T, D), d: 2.6 }]);
      C.scene.fin = 5.8;
      jeu.retards.push({ t: 1.2, f: () => FX.texte(D, J.x + J.w / 2, J.y - 26, '#ff6a6a', 2.4) });
    } else {
      // il arrive du côté le plus dégagé de la fenêtre, à un écran de là
      const hx = J.x + J.w / 2, cote = hx - C.x0 > C.x1 - hx ? -1 : 1;
      C.x = hx + cote * 200; C.face = -cote; C.etat = 'attend'; C.t = 0; C.depart = 0.9;
      C.scene.fin = 99; // fixée à l'arrivée
      jeu.retards.push({ t: 0.6, f: () => { FX.texte('NOUVEAU RECORD ' + D.replace('−', '-'), hx, J.y - 30, '#ffd27a', 2.6); G.Son.jouer('relique', 0.7); } });
    }
    return true;
  }

  function dire(C, s, d) { G.Bulles.dire('champion', s, C.x, C.sol - 34, { nom: 'Ton champion', duree: d }); }

  function maj(jeu, dt) {
    const C = jeu.champion, J = jeu.J;
    if (!C) return;
    C.t += dt; C.rt += dt;
    // plus lent que lui, et pas encore là : il arrive, et se couche
    if (!C.etat && !C.scene && jeu.finale && !jeu.finale.fin && jeu.temps > C.R.temps) coucher(jeu, C, true);
    for (const r of C.repliques) if (!r.fait && C.rt >= r.t) { r.fait = true; dire(C, r.s, r.d); }
    if (C.etat === 'dort' && !C.scene && C.rt > 7) programmer(C, [{ t: 0, s: hasard(['Rrrrr… pfffiou…', 'Zzz… mmh… sonne pas si fort…', 'Rrrr… cinq minutes…']), d: 2.2 }]);
    const hx = J.x + J.w / 2;
    if (C.etat === 'dort' && C.reveil !== undefined && (C.reveil -= dt) <= 0) { C.etat = 'reveil'; C.t = 0; C.reveil = undefined; G.Son.jouer('pas'); }
    if (C.etat === 'reveil' && C.t > 0.5) C.etat = 'debout';
    if (C.etat === 'debout') C.face = Math.sign(hx - C.x) || C.face;
    if (C.etat === 'attend' && C.t >= C.depart) { C.etat = 'court'; C.t = 0; }
    if (C.etat === 'court') {
      const cible = hx - Math.sign(hx - C.x) * 26;
      C.face = Math.sign(cible - C.x) || C.face;
      C.x += C.face * VITESSE * dt;
      if (C.t > 0.15 && Math.floor(C.t / 0.15) !== Math.floor((C.t - dt) / 0.15)) FX.poussiere(C.x, C.sol, 2, -C.face, '#8a7a6a');
      if (Math.abs(cible - C.x) < 3 || C.t > 4) {
        C.etat = 'souffle'; C.t = 0; C.face = Math.sign(hx - C.x) || C.face;
        programmer(C, [{ t: 0.2, s: hasard(VITE_1), d: 2 }, { t: 2.3, s: hasard(VITE_2)(G.util.temps(C.R.temps), G.Palmares.signe(jeu.temps - C.R.temps)), d: 2.6 }]);
        C.scene.fin = C.scene.t + 5;
      }
    }
    if (C.etat === 'souffle' && C.t > 1.1) { C.etat = 'debout'; C.t = 0; }
    if (C.scene) {
      C.scene.t += dt;
      G.Bulles.deplacer('champion', C.x, C.sol - 34);
      if (C.scene.t >= C.scene.fin && !C.scene.fini) { C.scene.fini = true; G.Bulles.cacher('champion'); C.scene.suite(); }
    }
  }

  function dessiner(jeu, g, cx, cy) {
    const C = jeu.champion;
    if (!C || !C.etat || C.etat === 'attend') return;
    const F = G.RPG.images({ classe: jeu.classe, livree: C.R.livree });
    if (!F) return;
    const x = Math.round(C.x - cx), y = Math.round(C.sol - cy);
    let img;
    if (C.etat === 'dort') {
      // accroupi, il dodeline (une respiration lente) ; les Z montent de sa tête
      img = F.atterrit || F.boire;
      G.Pixel.dessiner(g, img, x, y + 1 + (Math.sin(C.t * 2.2) > 0.6 ? 1 : 0), C.face, 0);
      for (let k = 0; k < 3; k++) {
        const p = (C.t * 0.45 + k / 3) % 1;
        g.globalAlpha = Math.min(1, (1 - p) * 1.6);
        G.Pixel.texte(g, 'Z', x + C.face * (4 + p * 8), y - 22 - p * 18, '#cfd6ff', 'c');
      }
      g.globalAlpha = 1;
    } else {
      if (C.etat === 'court') img = F.course ? F.course[Math.floor(C.t / 0.06) % F.course.length] : F['course' + (Math.floor(C.t / 0.08) % 4)];
      else if (C.etat === 'reveil' || C.etat === 'souffle') img = F.atterrit;
      else img = F.repos ? F.repos[Math.floor(C.t / 0.16) % F.repos.length] : (Math.floor(C.t / 0.55) % 2 ? F.repos1 : F.repos0);
      G.Pixel.dessiner(g, img, x, y + 1, C.face, 0);
    }
    // son nom : son temps, en or
    G.Pixel.texte(g, 'CHAMPION ' + G.util.temps(C.R.temps), x, y - (C.etat === 'dort' ? 48 : 40), '#ffd27a', 'c');
  }

  function oublier(jeu) { jeu.champion = null; G.Bulles.cacher('champion'); }

  G.Champion = { preparer, finir, maj, dessiner, oublier };
})(window.G);
