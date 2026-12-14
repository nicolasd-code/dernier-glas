/*
 * Le Dernier Glas : réglages du joueur (onglet Paramètres).
 *
 * Un seul objet, G.Reglages, source de vérité pour tout ce que le joueur peut changer : volumes, vibrations, secousses,
 * intensité du sang, aide au saut (coyote time), flashs, cinématiques, et la table des touches du clavier.
 * Règles :
 *  - chaque réglage a une valeur par défaut dans DEFAUTS : une sauvegarde ancienne ou abîmée ne casse jamais le jeu ;
 *  - lire() ne renvoie que des valeurs valides (bornées ou prises dans la liste des choix) ;
 *  - ecrire() sauvegarde aussitôt et prévient les abonnés (ecouter), pour que son, entrées et rendu s'ajustent seuls.
 * Ajouter un réglage = une ligne dans DEFAUTS (+ une ligne dans l'interface). Rien d'autre à toucher.
 */
(function (G) {
  'use strict';

  // ---------------------------------------------------------------- touches par défaut
  // Deux touches par action (codes KeyboardEvent.code, indépendants de la disposition AZERTY/QWERTY).
  const TOUCHES_DEFAUT = {
    gauche: ['KeyA', 'ArrowLeft'],
    droite: ['KeyD', 'ArrowRight'],
    haut: ['KeyW', 'ArrowUp'],
    bas: ['KeyS', 'ArrowDown'],
    saut: ['Space', 'KeyK'],
    frappe: ['KeyJ', 'KeyX'],
    ruee: ['KeyL', 'ShiftLeft'],
    art: ['KeyI', 'KeyE'],
    fiole: ['KeyF', 'KeyR'],
    pause: ['Escape', 'KeyP']
  };
  // Libellés français des actions, dans l'ordre d'affichage de l'écran de remappage.
  const ACTIONS_LIBELLES = [
    ['gauche', 'Aller à gauche'], ['droite', 'Aller à droite'], ['haut', 'Viser en haut / interagir'], ['bas', 'Viser en bas / descendre'],
    ['saut', 'Sauter'], ['frappe', 'Art (frappe classique : frapper, maintenir pour l’Art)'], ['ruee', 'Ruée'], ['art', 'Art'], ['fiole', 'Gnôle (boire, Frénésie)'], ['pause', 'Pause']
  ];

  // ---------------------------------------------------------------- réglages et bornes
  // type 'nombre' : borné entre min et max ; type 'choix' : une des valeurs listées ; type 'oui' : booléen.
  const DEFAUTS = {
    volumeGeneral: { type: 'nombre', defaut: 0.9, min: 0, max: 1 },
    volumeMusique: { type: 'nombre', defaut: 0.45, min: 0, max: 1 },
    volumeEffets: { type: 'nombre', defaut: 0.8, min: 0, max: 1 },
    musique: { type: 'choix', defaut: 'disque', choix: ['disque', 'rock', 'orgue'] }, // lot 19 : vrais morceaux par défaut
    bruitages: { type: 'oui', defaut: true }, // lot 19 : bruitages enregistrés en plus des sons synthétisés
    vibrations: { type: 'oui', defaut: true },
    secousses: { type: 'nombre', defaut: 1, min: 0, max: 1 },
    sang: { type: 'choix', defaut: 'carnage', choix: ['sobre', 'normal', 'carnage', 'deluge'] }, // lot 15 : carnage par défaut
    aideSaut: { type: 'choix', defaut: 'normale', choix: ['stricte', 'normale', 'genereuse'] },
    fenetreRebond: { type: 'choix', defaut: 'normale', choix: ['courte', 'normale', 'large'] }, // lot 17 : l'élan
    difficulte: { type: 'choix', defaut: 'normale', choix: ['facile', 'normale', 'sansfin'] }, // lot 14
    vitesse: { type: 'choix', defaut: 'nerveuse', choix: ['normale', 'nerveuse', 'frenetique'] }, // lot 15
    flashs: { type: 'oui', defaut: true },          // éclairs plein écran et impact frames (désactivable : photosensibilité)
    cinematiques: { type: 'oui', defaut: true },
    cris: { type: 'oui', defaut: true },            // lot 20 : cris du héros sur les gros moments
    afficherDegats: { type: 'oui', defaut: false },
    frappe: { type: 'oui', defaut: false },          // v3 : frappe classique ; sinon la ruée est la seule attaque
    tailleBoutons: { type: 'choix', defaut: 'grande', choix: ['normale', 'grande', 'enorme'] }, // v3 : boutons tactiles
    spritesDessines: { type: 'oui', defaut: true }, // lot 12 : sprites GothicVania ; non = les sprites faits en code
    decorsDessines: { type: 'oui', defaut: true }   // fonds GothicVania des cercles 1 à 6 ; non = les fonds faits en code
  };

  // Valeurs concrètes derrière les choix (le code de jeu lit ces tables, jamais les chaînes elles-mêmes).
  const SANG = { sobre: 0.45, normal: 2, carnage: 3.2, deluge: 5 };  // multiplicateur de particules de sang (lot 15 : plus)
  const AIDE_SAUT = {                                                // coyote : grâce après le bord ; tampon : saut mémorisé
    stricte: { coyote: 0.08, tampon: 0.1, coyoteMur: 0.06 },
    normale: { coyote: 0.13, tampon: 0.16, coyoteMur: 0.1 },
    genereuse: { coyote: 0.2, tampon: 0.22, coyoteMur: 0.15 }
  };

  // Lot 14 : la difficulté. coups = multiplicateur des cœurs perdus, vieE = vie des monstres, vieB = vie des gardiens.
  // Lue à chaque coup et à chaque apparition : la changer en pleine partie vaut pour la suite.
  const DIFFICULTE = {
    facile: { coups: 0.5, vieE: 0.8, vieB: 0.75, nom: 'Chasse facile' },
    normale: { coups: 1, vieE: 1, vieB: 1, nom: 'Nuit ordinaire' },
    sansfin: { coups: 1.5, vieE: 1.3, vieB: 1.25, nom: 'Nuit sans fin' }
  };

  // Lot 15 : vitesse du jeu. Tout le monde du jeu tourne plus vite (héros, monstres, projectiles, particules) ;
  // les sauts gardent la même forme, seulement plus brève : les niveaux restent franchissables.
  const VITESSE = { normale: 1, nerveuse: 1.15, frenetique: 1.3 };

  const abonnes = [];
  let valeurs = {};

  function valider(cle, v) {
    const D = DEFAUTS[cle];
    if (!D) return undefined;
    if (D.type === 'nombre') return typeof v === 'number' && isFinite(v) ? Math.min(D.max, Math.max(D.min, v)) : D.defaut;
    if (D.type === 'choix') return D.choix.indexOf(v) >= 0 ? v : D.defaut;
    return typeof v === 'boolean' ? v : D.defaut;
  }

  // Une table de touches valide : chaque action connue, deux emplacements (code ou null).
  function validerTouches(t) {
    const out = {};
    for (const a in TOUCHES_DEFAUT) {
      const src = t && Array.isArray(t[a]) ? t[a] : TOUCHES_DEFAUT[a];
      out[a] = [0, 1].map(i => (typeof src[i] === 'string' && src[i]) ? src[i] : null);
    }
    return out;
  }

  function charger() {
    const brut = G.stock.lire('reglages', {}) || {};
    valeurs = {};
    for (const cle in DEFAUTS) valeurs[cle] = valider(cle, brut[cle]);
    // reprise des anciennes clés de la version 1 (son coupé, vibrations)
    if (brut.volumeGeneral === undefined && G.stock.lire('muet', false)) valeurs.volumeGeneral = 0;
    if (brut.vibrations === undefined) valeurs.vibrations = G.stock.lire('vibrer', true) !== false;
    valeurs.touches = validerTouches(brut.touches);
  }
  function sauver() { G.stock.ecrire('reglages', valeurs); }
  function prevenir(cle) { for (const f of abonnes) { try { f(cle, valeurs[cle]); } catch (e) { console.error(e); } } }

  const R = (G.Reglages = {
    DEFAUTS, TOUCHES_DEFAUT, ACTIONS_LIBELLES, SANG, AIDE_SAUT, DIFFICULTE, VITESSE,
    lire: cle => valeurs[cle],
    ecrire(cle, v) {
      if (cle === 'touches') valeurs.touches = validerTouches(v);
      else { const ok = valider(cle, v); if (ok === undefined) return; valeurs[cle] = ok; }
      sauver(); prevenir(cle);
    },
    // Abonnement : f(cle, valeur) à chaque changement. Renvoie une fonction de désabonnement.
    ecouter(f) { abonnes.push(f); return () => { const i = abonnes.indexOf(f); if (i >= 0) abonnes.splice(i, 1); }; },
    // Raccourcis lus à chaque image par le jeu
    sang: () => SANG[valeurs.sang],
    difficulte: () => DIFFICULTE[valeurs.difficulte] || DIFFICULTE.normale,
    vitesse: () => VITESSE[valeurs.vitesse] || 1,
    aideSaut: () => AIDE_SAUT[valeurs.aideSaut],
    // Lot 17 : temps (s) pour rebondir sur un mur heurté à pleine vitesse sans perdre l'élan
    fenetreRebond: () => ({ courte: 0.18, normale: 0.26, large: 0.4 })[valeurs.fenetreRebond] || 0.26,
    // Assigne une touche à une action (emplacement 0 ou 1). Une touche ne sert qu'à une action : on la retire ailleurs.
    assigner(action, emplacement, code) {
      const t = validerTouches(valeurs.touches);
      if (!t[action]) return;
      for (const a in t) for (let i = 0; i < 2; i++) if (t[a][i] === code) t[a][i] = null;
      t[action][emplacement] = code;
      R.ecrire('touches', t);
    },
    reinitialiserTouches() { R.ecrire('touches', TOUCHES_DEFAUT); },
    // Souris : préréglage clavier + souris (deuxième case) : clic gauche ruée, clic droit Art, clic molette fiole
    toucheSouris() { R.assigner('ruee', 1, 'Souris0'); R.assigner('art', 1, 'Souris2'); R.assigner('fiole', 1, 'Souris1'); },
    reinitialiserTout() { G.stock.ecrire('reglages', {}); charger(); for (const cle in valeurs) prevenir(cle); },
    // Nom lisible d'une touche (« Espace », « Q »...). La disposition réelle est demandée au navigateur si possible.
    nomTouche(code) {
      if (!code) return '—';
      const carte = R.carteClavier;
      if (carte && carte.get && carte.get(code)) return carte.get(code).toUpperCase();
      const noms = { Space: 'Espace', ShiftLeft: 'Maj gauche', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl gauche', ControlRight: 'Ctrl droit',
        AltLeft: 'Alt', Escape: 'Échap', Enter: 'Entrée', Tab: 'Tab', Backspace: 'Retour', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
        Souris0: 'Clic gauche', Souris1: 'Clic molette', Souris2: 'Clic droit', Souris3: 'Souris arrière', Souris4: 'Souris avant',
        MoletteHaut: 'Molette ↑', MoletteBas: 'Molette ↓' };
      if (noms[code]) return noms[code];
      if (/^Key[A-Z]$/.test(code)) return code.slice(3);
      if (/^Digit\d$/.test(code)) return code.slice(5);
      return code;
    }
  });

  charger();
  // Disposition du clavier (AZERTY : KeyQ s'affiche « A »). API facultative, absente de certains navigateurs.
  try { if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { R.carteClavier = m; prevenir('touches'); }).catch(() => {}); } catch (e) { /* rien */ }
})(window.G);
