/*
 * Le Dernier Glas : le rang de style (inspiré d'Ultrakill).
 *
 * Intention de design : le combo récompense la VITESSE (ne pas s'arrêter), le style récompense la VARIÉTÉ.
 * Chaque action rapporte des points ; une action répétée s'use (fraîcheur), une action différente est fraîche.
 * Les points fondent avec le temps (plus vite aux rangs hauts) et une blessure en fait perdre beaucoup.
 * Effets en jeu : multiplicateur d'échos (jusqu'à ×1,6 en SSS) et rang affiché à la fin de chaque épreuve.
 *
 * Pour ajouter une action stylée : un appel G.Style.ajouter(jeu, 'cle', x, y) là où elle se produit, et une ligne
 * dans ACTIONS (points de base, libellé affiché). Rien d'autre à toucher.
 */
(function (G) {
  'use strict';
  const U = G.util;

  // cle: [points, libellé (null : pas d'affichage)]
  const ACTIONS = {
    frappe: [6, null], aerien: [10, null], ruee: [14, null], tir: [6, null], art: [26, '+ART'],
    tue: [16, null], tueAerien: [26, '+MORT AÉRIENNE'], tueRuee: [30, '+TRAVERSÉE MORTELLE'], massacre: [50, '+MASSACRE'],
    visceral: [40, '+VISCÉRAL'], execution: [34, '+EXÉCUTION'], piege: [45, '+PIÈGÉ'], ecrase: [28, '+ÉCRASÉ'],
    explose: [36, '+DÉFLAGRATION'], bainDeSang: [12, null],
    revers: [20, null], estoc: [40, '+ESTOC'], pietine: [22, '+PIÉTINÉ'], pogo: [16, null], ricochet: [18, null], exvoto: [30, '+EX-VOTO'],
    choque: [60, '+CHOQUÉ']
  };
  // seuils de points ; au-delà du dernier, SSS
  const RANGS = [
    { nom: 'D', min: 0, coul: '#8f8597', fonte: 14 }, { nom: 'C', min: 60, coul: '#9fd8ff', fonte: 12 },
    { nom: 'B', min: 140, coul: '#7fe0a0', fonte: 10 }, { nom: 'A', min: 240, coul: '#ffd27a', fonte: 8 },
    { nom: 'S', min: 360, coul: '#ff8a2a', fonte: 6 }, { nom: 'SS', min: 500, coul: '#ff4d58', fonte: 5 },
    { nom: 'SSS', min: 660, coul: '#ff4d58', fonte: 4 }
  ];
  const MAX = 800;

  const S = { points: 0, fraicheur: {}, pic: 0, journal: [] };

  function reinitialiser() { S.points = 0; S.fraicheur = {}; S.pic = 0; S.journal.length = 0; }
  function indice() { let i = 0; for (let k = 0; k < RANGS.length; k++) if (S.points >= RANGS[k].min) i = k; return i; }
  function rang() { return RANGS[indice()]; }

  // La fraîcheur d'une action baisse de 18 % à chaque usage et remonte doucement (≈ 3 s pour revenir).
  function ajouter(jeu, cle, x, y) {
    const A = ACTIONS[cle];
    if (!A) return;
    const f = S.fraicheur[cle] === undefined ? 1 : S.fraicheur[cle];
    const gain = A[0] * (0.25 + 0.75 * f);
    S.fraicheur[cle] = Math.max(0, f - 0.18);
    const avant = indice();
    S.points = Math.min(MAX, S.points + gain);
    S.pic = Math.max(S.pic, S.points);
    if (A[1]) { S.journal.unshift({ s: A[1], t: 1.6 }); if (S.journal.length > 4) S.journal.length = 4; }
    const apres = indice();
    if (apres > avant && apres >= 3 && x !== undefined) G.Son.jouer('combo', apres * 4);
  }
  function blesse() { S.points = Math.max(0, S.points * 0.55 - 30); }

  function maj(dt) {
    const i = indice();
    S.points = Math.max(0, S.points - dt * (4 + i * 5)); // les hauts rangs se méritent en continu
    for (const k in S.fraicheur) S.fraicheur[k] = Math.min(1, S.fraicheur[k] + dt * 0.3);
    for (const j of S.journal) j.t -= dt;
    if (S.journal.length && S.journal[S.journal.length - 1].t <= 0) S.journal.pop();
  }

  // Multiplicateur d'échos : ×1 en D, ×1,6 en SSS
  function multEchos() { return 1 + indice() * 0.1; }

  // Le meilleur rang atteint depuis le dernier appel (fin d'épreuve), puis remise du pic au niveau actuel.
  function bilan() { let i = 0; for (let k = 0; k < RANGS.length; k++) if (S.pic >= RANGS[k].min) i = k; S.pic = S.points; return RANGS[i]; }

  // HUD : grosse lettre + jauge + journal des actions, ancré en haut à droite sous le combo (x = bord droit)
  function dessiner(g, x, y, t) {
    if (S.points < 8 && !S.journal.length) return;
    const R = rang(), i = indice(), suiv = RANGS[i + 1];
    const k = suiv ? (S.points - R.min) / (suiv.min - R.min) : 1;
    const tremble = i >= 5 ? Math.round(Math.sin(t * 40) * 1) : 0;
    G.Pixel.texte(g, R.nom, x + tremble, y, R.coul, 'd', 2);
    g.fillStyle = '#0b0810'; g.fillRect(x - 31, y + 15, 32, 3);
    g.fillStyle = R.coul; g.fillRect(x - 30, y + 16, Math.round(30 * U.clamp(k, 0, 1)), 1);
    S.journal.forEach((j, n) => { g.globalAlpha = Math.min(1, j.t / 0.4); G.Pixel.texte(g, j.s, x, y + 21 + n * 8, n ? '#b7abc3' : '#efe7d8', 'd'); });
    g.globalAlpha = 1;
  }

  G.Style = Object.assign(S, { ACTIONS, RANGS, reinitialiser, ajouter, blesse, maj, rang, indice, multEchos, bilan, dessiner });
})(window.G);
