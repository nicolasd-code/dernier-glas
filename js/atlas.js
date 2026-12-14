/*
 * Le Dernier Glas : sprites dessinés (lot 12). Charge assets/sprites.png (fabriquée par outils/atlas.py à partir des
 * planches GothicVania de Luis Zuno, domaine public) et remplace les jeux d'images des héros et des monstres.
 *
 *  - Repli : tant que l'image n'est pas chargée, si elle manque, ou si le joueur coupe « Sprites dessinés » dans les
 *    Paramètres, les sprites faits en code (sprites.js) restent. Le jeu marche toujours sans le dossier assets/.
 *  - Les images sont deux fois plus fines que le jeu (hd = 2) : voir G.Pixel.dessinerHD et le tampon de jeu.js.
 *  - Les tables HEROS et ENNEMIS disent quelle image de l'atlas joue quelle pose : [animation, image] pour une
 *    image, 'animation' seule pour toute l'animation (un tableau). Ajouter un monstre : une ligne ici, une ligne dans
 *    outils/atlas.py (ANIMS).
 */
(function (G) {
  'use strict';
  const U = G.util;

  const HEROS = {
    // Chasseur : l'homme à la faux (GothicVania). Lot 16 : les trois autres ont enfin leur propre planche (LuizMelo,
    // CC0) : la Saignée est la chasseresse encapuchonnée (recolorée pourpre), le Pénitent le chevalier en armure, la
    // Fossoyeuse la guerrière blême à la cape. Les traînées de coup des planches sont retirées : le jeu dessine les siennes.
    chasseur: { repos: 'ch.idle', course: 'ch.run', saut: ['ch.jump', 0], chute: ['ch.jump', 2], mur: ['ch.jump', 3], ruee: ['ch.attack', 1], traversee: ['ch.attack', 2], armer: ['ch.attack', 0], frappe: ['ch.attack', 2], frappeHaut: ['ch.attack', 3], frappeBas: ['ch.jump', 3], blesse: ['ch.hurt', 0], boire: ['ch.crouch', 0], atterrit: ['ch.crouch', 0], tir: ['ch.attack', 3] },
    saignee: { repos: 'sa.repos', course: 'sa.course', saut: ['sa.saut', 0], chute: ['sa.chute', 0], mur: ['sa.chute', 1], ruee: ['sa.coup3', 3], traversee: ['sa.coup3', 5], armer: ['sa.coup3', 1], frappe: ['sa.coup3', 4], frappeHaut: ['sa.coup2', 1], frappeBas: ['sa.coup1', 2], blesse: ['sa.blesse', 0], boire: ['sa.genou', 2], atterrit: ['sa.genou', 2], tir: ['sa.coup3', 4] },
    penitent: { repos: 'pe.repos', course: 'pe.course', saut: ['pe.saut', 0], chute: ['pe.chute', 0], mur: ['pe.chute', 2], ruee: ['pe.coup2', 6], traversee: ['pe.coup1', 6], armer: ['pe.coup2', 0], frappe: ['pe.coup2', 6], frappeHaut: ['pe.coup1', 1], frappeBas: ['pe.chute', 1], blesse: ['pe.blesse', 0], boire: ['pe.genou', 6], atterrit: ['pe.genou', 6], tir: ['pe.coup2', 6] },
    fossoyeuse: { repos: 'fo.repos', course: 'fo.course', saut: ['fo.saut', 0], chute: ['fo.chute', 0], mur: ['fo.chute', 2], ruee: ['fo.coup3', 3], traversee: ['fo.coup3', 2], armer: ['fo.coup3', 0], frappe: ['fo.coup3', 3], frappeHaut: ['fo.coup3', 1], frappeBas: ['fo.chute', 1], blesse: ['fo.blesse', 0], boire: ['fo.genou', 3], atterrit: ['fo.genou', 3], tir: ['fo.coup3', 3] }
  };
  const ENNEMIS = {
    fievreux: { repos: ['ville.chapeauRepos', 0], marche: 'ville.chapeau', armer: ['ville.chapeauRepos', 2], frappe: ['ville.chapeau', 3] },
    torche: { repos: ['ville.barbuRepos', 0], marche: 'ville.barbu', armer: ['ville.barbuRepos', 2], frappe: ['ville.barbu', 3] },
    noye: { repos: ['chose2', 0], marche: 'chose2', armer: ['chose2', 1], frappe: ['chose2', 3] },
    damne: { repos: ['goule2', 0], marche: 'goule2', armer: ['goule2', 3], frappe: ['goule2', 8] },
    bete: { course: 'chien.run', saut: ['chien.jump', 2], armer: ['chien.idle', 0] },
    corbeau: { vol: 'crane', pique: ['crane', 0] },
    harpie: { vol: 'crane2', pique: ['crane2', 0] },
    pleureuse: { flotte: 'spectre', lance: ['spectre.cri', 2] },
    porteCloche: { repos: ['sorcier', 0], marche: ['sorcier', [0, 1, 2, 3, 4]], armer: ['sorcier', 7], frappe: ['sorcier', 10] },
    pelerin: { course: 'ville.vieux', meche: ['ville.vieux', 0] },
    gargouille: { repos: 'araignee', crache: ['araignee', 2] },
    ombre: { flotte: 'fantome' }
  };

  // Gardiens (lot 13) : toujours dessinés quand l'atlas est là (ils n'ont pas de version faite en code)
  const GARDIENS = {
    bouc: { repos: 'bouc.repos', souffle: 'bouc.souffle', brasier: 'bouc.brasier', boule: 'bouc.boule' },
    avare: { repos: 'demon.repos', attaque: 'demon.attaque', souffle: 'demon.souffle' },
    destrier: { repos: 'cheval.repos', galop: 'cheval.galop' },
    heresiarque: { repos: 'ange.repos', attaque: 'ange.attaque' },
    veuve: { flotte: 'veuve' },
    // lot 24 : Ars Notoria (Balmer d'après Redshrike, CC-BY 3.0)
    sonneur: { p1: 'aldric.1', p2: 'aldric.2', p3: 'aldric.3' },
    agonisant: { repos: 'dieu.repos', face: 'dieu.face', tentMonte: 'tentacule.monte', tentOndule: 'tentacule.ondule', colMonte: 'colonne.monte', colTient: 'colonne.tient' }
  };

  const A = (G.Atlas = { pret: false, actif: false, jeux: null, proceduraux: null, gardiens: null });

  function construire(img) {
    const D = G.ATLAS_DONNEES, cache = {};
    const image = (nom, i) => {
      const k = nom + ':' + i;
      if (cache[k]) return cache[k];
      const f = D.anims[nom] && D.anims[nom][i];
      if (!f) throw new Error('atlas : image manquante ' + k);
      const c = U.toile(f[2], f[3]);
      c.getContext('2d').drawImage(img, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      return (cache[k] = G.Pixel.depuisImage(c, f[4], f[5], (D.echelles && D.echelles[nom]) || D.hd));
    };
    const lire = v => {
      if (typeof v === 'string') return D.anims[v].map((_, i) => image(v, i));
      if (Array.isArray(v[1])) return v[1].map(i => image(v[0], i));
      return image(v[0], v[1]);
    };
    const jeu = t => { const o = {}; for (const k in t) o[k] = lire(t[k]); return o; };
    const heros = {};
    for (const id in HEROS) {
      const F = jeu(HEROS[id]);
      // les noms des poses fixes du jeu procédural (aperçus, anciennes formules) restent valables
      F.repos0 = F.repos[0]; F.repos1 = F.repos[Math.min(1, F.repos.length - 1)];
      for (let k = 0; k < 4; k++) F['course' + k] = F.course[Math.floor(k * F.course.length / 4)];
      heros[id] = F;
    }
    const ennemis = {};
    for (const id in ENNEMIS) ennemis[id] = jeu(ENNEMIS[id]);
    const gardiens = {};
    for (const id in GARDIENS) gardiens[id] = jeu(GARDIENS[id]);
    return { heros, ennemis, gardiens };
  }

  // Met les sprites dessinés (oui) ou ceux faits en code (non) dans G.Sprites
  A.appliquer = function (oui) {
    const S = G.Sprites;
    if (!A.proceduraux) { A.proceduraux = { heros: S.heros }; for (const id in ENNEMIS) A.proceduraux[id] = S[id]; }
    const src = oui && A.jeux ? Object.assign({ heros: A.jeux.heros }, A.jeux.ennemis) : A.proceduraux;
    // héros : les classes sans planche dessinée gardent leur sprite fait en code
    S.heros = oui && A.jeux ? Object.assign({}, A.proceduraux.heros, A.jeux.heros) : A.proceduraux.heros;
    for (const id in ENNEMIS) S[id] = src[id];
    A.actif = !!(oui && A.jeux);
    S.version = (S.version || 0) + 1; // les variantes du héros (évolution) sont refaites
  };

  A.charger = function () {
    if (!G.ATLAS_DONNEES) return;
    const img = new Image();
    img.onload = () => {
      try { A.jeux = construire(img); A.gardiens = A.jeux.gardiens; A.pret = true; } catch (e) { console.warn(e); return; }
      A.appliquer(G.Reglages.lire('spritesDessines'));
    };
    img.onerror = () => console.warn('atlas : assets/sprites.png introuvable, les sprites faits en code restent');
    img.src = 'assets/sprites.png';
    G.Reglages.ecouter(cle => { if (cle === 'spritesDessines') A.appliquer(G.Reglages.lire('spritesDessines')); });
  };
})(window.G);
