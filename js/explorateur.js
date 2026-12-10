/*
 * Le Dernier Glas : l'explorateur, un agent qui vérifie qu'un cercle se termine (lot « Construction des mondes »).
 *
 * POURQUOI : simuler le vrai héros image par image coûte cher et dépend de l'adresse. L'explorateur joue à un jeu
 * simplifié, sans ennemis, sur la grille de tuiles : il ne retient que ce que le corps du héros PEUT faire.
 *   - marcher et tomber (en dérivant un peu sur le côté) ;
 *   - sauter (4 tuiles), sauter puis se téléporter d'une longueur de ruée dans l'une des 8 directions
 *     (jusqu'à 8 tuiles vers le haut, 8 de côté) : ce sont les mesures du vrai jeu, arrondies vers le bas ;
 *   - se coller à une paroi, c'est pouvoir la monter (sauts muraux), puis se hisser en haut ou sauter de là ;
 *   - traverser une plateforme par en dessous, ou s'en laisser tomber.
 * Le modèle est généreux : s'il dit « impossible », c'est impossible pour un humain aussi.
 *
 * CE QU'IL RAPPORTE : le niveau est découpé en CASES de 16 × 12 tuiles, nommées « V<ligne>-H<colonne> » (V1 en haut,
 * H1 à gauche). Chaque problème donne sa case et sa nature :
 *   - saut impossible : le départ ne mène pas à la porte ; on indique le saut manquant le plus court ;
 *   - cul-de-sac : on peut tomber dans cette case sans pouvoir en ressortir ;
 *   - ex-voto inatteignable.
 * Usage : G.Explorateur.analyser(niv) → { cases, problemes: [{ case, v, h, type, texte, x, y }], atteints, sortants }
 * En jeu : mode « construction » (#construction-<cercle>-<graine>) ; hors jeu : node outils/explorer.js.
 */
(function (G) {
  'use strict';
  const CASE_W = 16, CASE_H = 12;
  // Portées en tuiles (mesurées dans le jeu : saut 4,8 ; saut + ruée vers le haut 9,2 ; saut + ruée de côté 8,9)
  const PORTEES = [
    { haut: 8, cote: 2 },   // saut puis ruée vers le haut
    { haut: 6, cote: 4 },   // saut puis ruée en diagonale
    { haut: 4, cote: 6 },   // saut, ruée de côté vers le haut
    { haut: 2, cote: 8 }    // grand saut avec ruée de côté
  ];
  const DERIVE = 6;         // en tombant, on se décale d'autant de tuiles au plus (plus l'élan d'une ruée)

  function nomCase(tx, ty) { return 'V' + (Math.floor(ty / CASE_H) + 1) + '-H' + (Math.floor(tx / CASE_W) + 1); }

  function analyser(niv, opts) {
    opts = opts || {};
    const W = niv.w, H = niv.h, T = G.T;
    const brut = (x, y) => niv.brut(x, y);
    const appui = t => t === 1 || t === 2 || t === 5;            // on tient dessus
    const plein = t => t === 1 || t === 5;                         // ni le corps ni la tête ne passent
    const corpsLibre = (x, y) => y >= 1 && y < H && x >= 0 && x < W && !plein(brut(x, y)) && !plein(brut(x, y - 1)) && !pique(brut(x, y)) && !pique(brut(x, y - 1));
    const pique = t => t === 3 || t === 4;
    const sol = (x, y) => corpsLibre(x, y) && appui(brut(x, y + 1)) && !pique(brut(x, y + 1));
    const paroi = (x, y) => corpsLibre(x, y) && ((plein(brut(x - 1, y)) && plein(brut(x - 1, y - 1))) || (plein(brut(x + 1, y)) && plein(brut(x + 1, y - 1))));
    const id = (x, y) => y * W + x;
    const estNoeud = (x, y) => sol(x, y) || paroi(x, y);

    // ---- chemins : colonne libre, ligne libre (le corps fait deux tuiles de haut)
    const colonneLibre = (x, y0, y1) => { const a = Math.min(y0, y1), b = Math.max(y0, y1); for (let y = a; y <= b; y++) if (!corpsLibre(x, y)) return false; return true; };
    const ligneLibre = (y, x0, x1) => { const a = Math.min(x0, x1), b = Math.max(x0, x1); for (let x = a; x <= b; x++) if (!corpsLibre(x, y)) return false; return true; };
    // un saut en L : monter dans sa colonne jusqu'au sommet, filer de côté, redescendre dans la colonne d'arrivée
    function arc(x0, y0, x1, y1, montee) {
      const sommetMin = Math.min(y0, y1);
      for (let s = sommetMin; s >= y0 - montee && s >= 1; s--) {
        if (!colonneLibre(x0, y0, s)) return false; // plafond : plus haut ne passera pas non plus
        if (ligneLibre(s, x0, x1) && colonneLibre(x1, s, y1)) return true;
      }
      return false;
    }
    // chute depuis (x, y) en se décalant de dx (d'abord de côté, puis à la verticale) : renvoie la case d'arrivée
    function chute(x, y, dx) {
      const x1 = x + dx;
      if (x1 < 0 || x1 >= W || !ligneLibre(y, x, x1)) return null;
      let yy = y;
      while (yy + 1 < H && corpsLibre(x1, yy + 1) && !appui(brut(x1, yy + 1))) yy++;
      if (yy + 1 >= H) return null;          // le vide
      if (pique(brut(x1, yy + 1))) return null; // les pics renvoient en arrière : pas un chemin
      return sol(x1, yy) ? [x1, yy] : null;
    }

    // ---- voisins d'un nœud (sol ou paroi)
    function voisins(x, y, f) {
      // marcher
      for (const d of [-1, 1]) if (estNoeud(x + d, y)) f(x + d, y);
      // paroi : on la monte et on la descend ; en haut, on se hisse sur le rebord
      if (paroi(x, y)) {
        if (estNoeud(x, y - 1)) f(x, y - 1);
        for (const d of [-1, 1]) if (plein(brut(x + d, y)) && !plein(brut(x + d, y - 1)) && sol(x + d, y - 1)) f(x + d, y - 1);
        for (const d of [-1, 1]) if (plein(brut(x + d, y)) && corpsLibre(x, y - 1) && corpsLibre(x, y - 2) && sol(x + d, y - 2)) f(x + d, y - 2);
      }
      // traverser une plateforme vers le bas
      if (brut(x, y + 1) === 2) { const c = chute(x, y + 1, 0); if (c) f(c[0], c[1]); }
      // tomber en dérivant
      for (let dx = -DERIVE; dx <= DERIVE; dx++) { const c = chute(x, y, dx); if (c && (c[0] !== x || c[1] !== y)) f(c[0], c[1]); }
      // sauter (plus une ruée)
      for (const P of PORTEES) for (let dy = -P.haut; dy <= 0; dy++) for (let dx = -P.cote; dx <= P.cote; dx++) {
        const x1 = x + dx, y1 = y + dy;
        if ((dx || dy) && estNoeud(x1, y1) && arc(x, y, x1, y1, P.haut)) f(x1, y1);
      }
      // sauter puis retomber plus bas, de plus loin
      for (const d of [-1, 1]) for (let k = 2; k <= 8; k++) {
        const x1 = x + d * k;
        let s = -1;
        for (let h = 0; h <= 3 && y - h >= 1; h++) if (colonneLibre(x, y, y - h) && ligneLibre(y - h, x, x1)) { s = y - h; break; }
        if (s < 0) continue;
        const c = chute(x1, s, 0);
        if (c) f(c[0], c[1]);
      }
    }

    // ---- graphe : parcours depuis le départ, et parcours inverse depuis l'objectif
    const objets = niv.objets;
    const pied = o => [Math.floor(o.x / T), Math.floor(o.y / T) - 1];
    const depart = objets.find(o => o.type === 'S');
    const porte = objets.find(o => o.type === 'D');
    const cibleArene = !porte && niv.morceaux.find(m => m.arene);
    const versNoeud = (x, y) => { for (let k = 0; k < 6; k++) { if (sol(x, y + k)) return [x, y + k]; } return [x, y]; };
    const [sx, sy] = versNoeud(...pied(depart));
    const cibles = new Set();
    if (porte) { const [px, py] = versNoeud(...pied(porte)); for (let d = -1; d <= 1; d++) if (estNoeud(px + d, py)) cibles.add(id(px + d, py)); }
    else if (cibleArene) for (let x = cibleArene.x0 + 4; x < cibleArene.x0 + cibleArene.w - 4; x++) { const y = cibleArene.oy + cibleArene.sg - 1; if (sol(x, y)) cibles.add(id(x, y)); }

    const atteints = new Set([id(sx, sy)]), file = [[sx, sy]], aretes = new Map();
    while (file.length) {
      const [x, y] = file.pop(), k = id(x, y), sortie = [];
      voisins(x, y, (a, b) => { const j = id(a, b); sortie.push(j); if (!atteints.has(j)) { atteints.add(j); file.push([a, b]); } });
      aretes.set(k, sortie);
    }
    // qui peut rejoindre la porte ? (parcours à rebours, sur les nœuds atteints)
    const inverse = new Map();
    for (const [k, l] of aretes) for (const j of l) { if (!inverse.has(j)) inverse.set(j, []); inverse.get(j).push(k); }
    const sortants = new Set();
    const pile = [];
    for (const c of cibles) if (atteints.has(c)) { sortants.add(c); pile.push(c); }
    while (pile.length) { const k = pile.pop(); for (const j of inverse.get(k) || []) if (!sortants.has(j)) { sortants.add(j); pile.push(j); } }

    const problemes = [];
    const ajouter = (x, y, type, texte) => problemes.push({ case: nomCase(x, y), v: Math.floor(y / CASE_H) + 1, h: Math.floor(x / CASE_W) + 1, x, y, type, texte, morceau: (niv.morceauA(x * T + 8, y * T + 8) || {}).id });

    // 1. la porte (ou le gardien) est-elle atteinte ? Sinon : le saut manquant le plus court
    if (!cibles.size) ajouter(sx, sy, 'objectif', 'aucune porte ni arène de gardien dans ce cercle');
    else if (!sortants.has(id(sx, sy))) {
      // nœuds d'où l'on rejoint la porte sans aide (parcours à rebours complet, même hors de ce qu'on atteint)
      const versPorte = noeudsVersCibles();
      let meilleur = null;
      for (const k of atteints) {
        const x = k % W, y = Math.floor(k / W);
        for (const j of versPorte) {
          const x1 = j % W, y1 = Math.floor(j / W), d = Math.abs(x1 - x) + Math.max(0, y - y1) * 2 + Math.max(0, y1 - y) * 0.2;
          if (!meilleur || d < meilleur.d) meilleur = { d, x, y, x1, y1 };
        }
      }
      if (meilleur) {
        const monte = meilleur.y - meilleur.y1, loin = Math.abs(meilleur.x1 - meilleur.x);
        // de la roche sur la ligne droite entre les deux ? alors c'est un mur ou un plafond, pas un saut trop long
        let roche = false;
        const n = Math.max(Math.abs(meilleur.x1 - meilleur.x), Math.abs(meilleur.y1 - meilleur.y));
        for (let i = 1; i < n; i++) if (plein(brut(Math.round(meilleur.x + (meilleur.x1 - meilleur.x) * i / n), Math.round(meilleur.y + (meilleur.y1 - meilleur.y) * i / n)))) roche = true;
        const ecart = (monte > 0 ? monte + ' tuiles plus haut, ' : monte < 0 ? -monte + ' tuiles plus bas, ' : '') + loin + ' tuiles de côté';
        ajouter(meilleur.x, meilleur.y, 'saut', (roche ? 'passage bouché par la roche vers la case ' : 'saut impossible vers la case ') + nomCase(meilleur.x1, meilleur.y1) + ' (' + ecart + ')');
      } else ajouter(sx, sy, 'saut', 'la porte est inatteignable, même en partant de tout près');
    }
    // 2. culs-de-sac : atteints mais sans retour vers la porte (une ligne par case)
    if (sortants.size) {
      const vus = new Set();
      for (const k of atteints) {
        if (sortants.has(k)) continue;
        const x = k % W, y = Math.floor(k / W), n = nomCase(x, y);
        if (vus.has(n)) continue;
        vus.add(n);
        ajouter(x, y, 'cul-de-sac', 'on peut y tomber sans pouvoir en ressortir');
      }
    }
    // 3. ex-voto
    for (const o of objets) if (o.type === 'O') {
      const [x, y] = versNoeud(...pied(o));
      if (!atteints.has(id(x, y))) ajouter(x, y, 'ex-voto', 'ex-voto inatteignable');
    }

    function noeudsVersCibles() {
      // tous les nœuds du niveau : on construit les arêtes à la demande pour remonter depuis la porte
      const tous = [];
      for (let y = 1; y < H - 1; y++) for (let x = 0; x < W; x++) if (estNoeud(x, y)) tous.push(id(x, y));
      const inv = new Map();
      for (const k of tous) voisins(k % W, Math.floor(k / W), (a, b) => { const j = id(a, b); if (!inv.has(j)) inv.set(j, []); inv.get(j).push(k); });
      const ok = new Set(cibles), p = Array.from(cibles);
      while (p.length) { const k = p.pop(); for (const j of inv.get(k) || []) if (!ok.has(j)) { ok.add(j); p.push(j); } }
      return ok;
    }

    return { cases: { w: CASE_W, h: CASE_H, nx: Math.ceil(W / CASE_W), ny: Math.ceil(H / CASE_H) }, problemes, atteints, sortants, depart: [sx, sy] };
  }

  G.Explorateur = { analyser, nomCase, CASE_W, CASE_H, PORTEES };
})(window.G);
