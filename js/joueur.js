/*
 * Le Dernier Glas : le héros. Tout est réglé pour la nervosité :
 *  - accélération quasi instantanée, freinage sec, gravité plus forte à la descente, saut coupé quand on relâche,
 *    sommet de saut un peu suspendu (précision), temps de grâce au bord du vide (coyote) et saut mémorisé ;
 *  - glissade et saut contre les murs, ruée dans les huit directions (invulnérable pendant la ruée) ;
 *  - v3 « La Ruée » : la ruée EST l'attaque. Elle fend ce qu'elle traverse (combat.js, traverser), s'enchaîne
 *    (Coupure → Revers → Estoc) et rebondit vers le haut quand on la lance vers le bas sur un ennemi ou des pics ;
 *    la frappe d'origine n'existe plus qu'en option (Paramètres, « Frappe classique ») ;
 *  - les classes ont les mêmes chiffres (vitesse, dégâts, vie) et se distinguent par leurs VERBES : sauts et ruées
 *    en l'air, suspension, météore et ricochet, piétinement (voir CLASSES) ;
 *  - v3 : la vie se compte en CŒURS (5 au départ, par quarts pour les petits soins) ; un coup coûte 1 cœur, un gros
 *    coup 2 (voir coeursPerdus) ;
 *  - riposte : toucher un ennemi peu après avoir été blessé rend un demi-cœur (comme dans Bloodborne) ;
 *  - Ferveur : se remplit en frappant, se dépense en Art ; fioles de sang pour se soigner ;
 *  - v4 « L'Élan » (lot 17) : « si ça ne marche pas, as-tu essayé en allant 5 fois plus vite ? » La jauge d'élan
 *    monte tant qu'on fonce (course, ruée, mises à mort, rebonds), de ×1 à ×5 de la vitesse ; plus vite = plus fort.
 *    Un mur heurté lancé ouvre une fenêtre de rebond (Saut ou Ruée pour repartir avec tout l'élan). Voir ELAN.
 *  - lot 18 : la Gnôle (bouton Fiole) se boit sans s'arrêter et lance la Frénésie : l'élan monte jusqu'à 7 paliers.
 *    L'Art devient le Hurlement (combat.js), lancé en pleine course.
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, E = G.Entree, FX = G.Effets;

  const K = {
    GRAV: 1500, CHUTE: 1.55, COUPE: 2.0, SOMMET: 0.55, SAUT: 488, SAUT2: 430, CHUTE_MAX: 440, MUR_GLISSE: 72,
    ACC_SOL: 2700, ACC_AIR: 1900, FREIN_SOL: 3400, FREIN_AIR: 1300, // coyote et tampon : voir G.Reglages.aideSaut()
    RUEE_V: 430, RUEE_T: 0.14, RUEE_CD: 0.26, MUR_VX: 200, MUR_VY: 370, MUR_VERROU: 0.13, REBOND: 365,
    CHAINE: 0.75,        // v3 : délai pour enchaîner la ruée suivante après une ruée qui a touché
    METEORE_V: 640       // v3 : vitesse de chute du météore du Pénitent
  };

  // v3 : mêmes chiffres pour tous (playtest : « on met toutes les classes à la même vitesse, au même dégât »).
  // Base commune (playtest 2) : tout le monde a le DOUBLE SAUT et UNE ruée en l'air. Chaque classe change une règle
  // du mouvement :
  //   sauts  : sauts en l'air en plus du premier (1 = double saut, la base ; 2 = triple saut)
  //   ruees  : ruées en l'air en plus de la première (1 = double ruée)
  //   rueeLongue / rueeVit : la ruée dure plus longtemps et va plus vite (× durée × vitesse = × distance)
  //   rueeRendSauts : lancer une ruée rend tous les sauts ; sautRendRuee : chaque saut en l'air rend la ruée
  //   rueeCd : recharge de la ruée (s) ; suspension : la ruée qui touche fige en l'air (s) ;
  //   meteore : la ruée vers le bas devient un plongeon jusqu'au sol ; ricochet : une ruée dans un mur repart ;
  //   briseGarde : traverse les boucliers ; pietine : retomber sur un ennemi l'étourdit et rend les sauts.
  // vie, degats, cadence et portee ne servent qu'à la frappe classique (option) et aux anciennes formules.
  const COMMUN = { vie: 100, vitesse: 140, degats: 12, cadence: 0.22, portee: [34, 28], armure: 1, ferveur: 6, sauts: 1, ruees: 0, rueeCd: 0.26 };
  const CLASSES = {
    chasseur: Object.assign({}, COMMUN, { art: 'tromblon', ruees: 1, rueeCd: 0.18, verbe: 'doubleRuee' }),
    saignee: Object.assign({}, COMMUN, { art: 'hemorragie', rueeLongue: 1.5, rueeVit: 1.35, suspension: 0.42, verbe: 'grandeRuee' }), // ruée × 2 de distance
    penitent: Object.assign({}, COMMUN, { art: 'sentence', rueeRendSauts: true, meteore: true, ricochet: 2, briseGarde: true, verbe: 'rueeRendSauts' }),
    fossoyeuse: Object.assign({}, COMMUN, { art: 'exhumation', sauts: 2, sautRendRuee: true, pietine: true, verbe: 'sautRendRuee' })
  };
  // Sauts et ruées disponibles en l'air (base de la classe + reliques + talents). Un seul endroit pour les recharger.
  const sautsMax = J => J.D.sauts + J.mods.sauts;
  const rueesMax = J => 1 + J.D.ruees + J.mods.ruees;
  function recharger(J) { J.sauts = Math.max(J.sauts, sautsMax(J)); J.ruees = Math.max(J.ruees, rueesMax(J)); J.ricochets = J.D.ricochet || 0; }
  // Mode « ruée seule » (par défaut) : pas de frappe, le bouton Frappe lance l'Art.
  const frappeClassique = () => G.Reglages.lire('frappe');
  // ---- cœurs (v3) : toutes les quantités de vie du héros sont en cœurs ; on arrondit au quart de cœur.
  const COEURS = 5, FIOLE = 1, RIPOSTE = 0.5, GROS_COUP = 22; // lot 18 : la gnôle rend un cœur (et la Frénésie)
  const FRENESIE_T = 6; // durée de la Frénésie (s), doublée par le talent « Double ration »
  const quart = v => Math.round(v * 4) / 4;
  // Cœurs perdus pour des dégâts « bruts » (les valeurs historiques des ennemis, 12 à 44) : 1, ou 2 pour un gros coup.
  // Les cercles profonds frappent plus fort (dégâts des ennemis × 1,08 par cercle) : leurs coups passent à 2 cœurs.
  function coeursPerdus(J, deg, jeu, danger) {
    const base = danger ? 1 : deg >= GROS_COUP ? 2 : 1;
    return Math.max(0.25, quart(base * (J.envers ? 1.25 : 1) * (G.Reglages ? G.Reglages.difficulte().coups : 1)));
  }
  const COUT_ART = 34;
  // L'Art coûte un quart de moins avec le talent « Art allégé » (Foi 6).
  const coutArt = J => (G.RPG.a(J, 'artAllege') ? Math.round(COUT_ART * 0.75) : COUT_ART);
  // Multiplicateur de dégâts du héros : reliques, rang (Force, Fureur) et Envers. Un seul endroit pour tous les coups.
  const puissance = J => J.mods.degats * G.RPG.multDegats(J) * (J.envers ? 1.2 : 1) * (J.elan ? multVitesse(J) : 1);
  let idAttaque = 1;

  // ---- lot 17 : l'élan. J.elan va de 1 à J.elanMax (5 ; 7 en Frénésie, lot 18). Le palier est sa partie entière.
  const ELAN = {
    COURSE: 0.42,     // gain par seconde quand on fonce dans la direction tenue (au sol comme en l'air)
    RUEE: 0.08, TUE: 0.3, REBOND: 0.6, POGO: 0.2, RICOCHET: 0.3,
    ARRET: 3.2,       // perte par seconde quand on reste (presque) à l'arrêt au sol plus de 0,3 s
    DEMI_TOUR: 0.75,  // demi-tour au sol lancé
    VIT: 1,           // vitesse × (1 + VIT × (élan − 1)) : ×5 au palier 5
    ACC: 0.35, RUEE_V: 0.3, DEGATS: 0.5,
    SEUIL_MUR: 1.6    // vitesse (× vitesse de base) au-dessus de laquelle un mur ouvre la fenêtre de rebond
  };
  const NOMS_PALIERS = { 2: 'ÉLAN', 3: 'FURIE', 4: 'BOLIDE', 5: 'CINQ FOIS PLUS VITE', 6: 'IVRE', 7: 'DÉLIRE' };
  const COUL_PALIERS = { 1: '#8a7f98', 2: '#efe7d8', 3: '#ffd27a', 4: '#ff9a3c', 5: '#ff4d58', 6: '#ff5ad2', 7: '#ffffff' };
  const palier = J => Math.floor(J.elan + 1e-6);
  const vitBase = J => J.D.vitesse * J.rpg.vitesse;
  // ×1 à ×5 de 1 à 5 ; en Frénésie, les paliers 6 et 7 ajoutent un demi chacun (×6 au palier 7 : au-delà on ne voit plus rien)
  const multElan = J => J.elan <= 5 ? 1 + ELAN.VIT * (J.elan - 1) : 5 + 0.5 * (J.elan - 5);
  function frenesie(J) {
    J.frenesieT = FRENESIE_T * (G.RPG.a(J, 'doubleEnvers') ? 2 : 1);
    J.elanMax = 7;
    gagnerElan(J, 1);
    FX.texte('FRÉNÉSIE', J.x + J.w / 2, J.y - 20, '#ff4d58', 1);
    FX.flash('#b5182d', 0.25); FX.secouer(5);
    crier(J, 'frenesie', 0.6);
  }
  const vRuee = J => K.RUEE_V * (J.D.rueeVit || 1) * (1 + ELAN.RUEE_V * (J.elan - 1));
  function gagnerElan(J, v) {
    const avant = palier(J);
    J.elan = Math.min(J.elanMax, J.elan + v);
    const p = palier(J);
    if (p > avant && p >= 2) {
      FX.texte(NOMS_PALIERS[p] || 'ÉLAN ' + p, J.x + J.w / 2, J.y - 12, COUL_PALIERS[p] || '#ffffff', 0.8);
      FX.anneau(J.x + J.w / 2, J.y + J.h / 2, 3, 12 + p * 3, 0.22, COUL_PALIERS[p] || '#ffffff');
      G.Son.jouer('echo', 10 + p * 2);
      if (p === 5 && avant < 5) crier(J, 'palier5');
    }
  }
  // Lot 20 : un cri sur les gros moments (désactivable). Le Pénitent n'a plus de langue : il ne crie pas.
  function crier(J, cle, chance) {
    if (J.classe === 'penitent' || (J.criT || 0) > 0 || !G.Reglages.lire('cris') || (chance !== undefined && Math.random() > chance)) return;
    const L = G.Recit.cris && G.Recit.cris[cle];
    if (!L || !L.length) return;
    J.criT = 2.5;
    FX.texte(L[Math.floor(Math.random() * L.length)], J.x + J.w / 2, J.y - 26, '#ffffff', 1);
  }
  function perdreElan(J, v) { J.elan = Math.max(1, J.elan - v); }
  // Multiplicateur de dégâts dû à la vitesse : × (1 + 0,5 par palier au-dessus du premier)
  const multVitesse = J => 1 + ELAN.DEGATS * (palier(J) - 1);

  function creer(classe) {
    const D = CLASSES[classe];
    const J = {
      classe, D, x: 0, y: 0, w: 10, h: 20, vx: 0, vy: 0, face: 1, sol: false, murG: false, murD: false,
      vie: COEURS, vieMax: COEURS, riposte: 0, riposteT: 0, ferveur: 0, fioles: 3, fiolesMax: 3,
      coyote: 0, sauts: D.sauts, ruees: 1 + D.ruees, ricochets: D.ricochet || 0, suspenduT: 0, etape: 0, chaineT: 0, chaineTouche: false, rueeT: 0, rueeCd: 0, rueeDx: 0, rueeDy: 0, verrou: 0, descendre: 0,
      attaque: null, attaqueCd: 0, combo: 0, comboT: 0, artT: 0, boireT: 0, ecrase: false,
      invuln: 0, blesseT: 0, mort: false, animT: 0, atterrit: 0, traineT: 0, pasT: 0, sang: 0, frenesie: 0, frenesieT: 0, empreinteT: 0,
      elan: 1, elanMax: 5, arretT: 0, demiTour: false, rebondT: 0, rebondCote: 0, rebondV: 0, rebondRate: false,
      sur: { x: 0, y: 0 }, surT: 0, solAvant: false, glisse: false,
      mods: { degats: 1, sauts: 0, riposte: 1, rueeBlesse: 0, lumiere: 0, ferveur: 1, soin: 1, vol: D.vol || 0, ames: 8, combo: 1, ruees: 0 },
      reliques: [], envers: false, ames: 0, frappes: 0
    };
    G.RPG.initialiser(J); // J.profil (rang, points) et J.rpg (valeurs dérivées)
    return J;
  }

  function placer(J, x, y) { J.x = x - J.w / 2; J.y = y - J.h; J.vx = J.vy = 0; J.sur.x = J.x; J.sur.y = J.y; J.rueeT = 0; J.attaque = null; J.ecrase = false; J.elan = 1; J.rebondT = 0; J.arretT = 0; J.frenesieT = 0; J.elanMax = 5; J.boireT = 0; }

  // ---------------------------------------------------------------- commandes et physique
  function maj(J, dt, jeu) {
    const niv = jeu.niv;
    if (J.mort) return;
    J.animT += dt;
    for (const k of ['criT', 'serieT', 'invuln', 'blesseT', 'attaqueCd', 'rueeCd', 'verrou', 'descendre', 'atterrit', 'artT', 'comboT', 'chaineT', 'suspenduT']) if (J[k] > 0) J[k] -= dt;
    if (J.comboT <= 0) J.combo = 0;
    // riposte : le demi-cœur reste récupérable 1,5 s, puis s'efface
    if (J.riposteT > 0) J.riposteT -= dt; else J.riposte = 0;
    if (J.coyote > 0) J.coyote -= dt;
    if (J.murCoyote > 0) J.murCoyote -= dt;
    J.sautT = (J.sautT || 0) + dt;
    // Aide au saut (réglable) : coyote = grâce après avoir quitté le bord ; tampon = saut demandé un peu trop tôt.
    const AIDE = G.Reglages.aideSaut();

    // lot 18 : fin de la Frénésie, l'élan redescend à 5 paliers au plus
    if (J.frenesieT > 0) { J.frenesieT -= dt; if (J.frenesieT <= 0) { J.frenesieT = 0; J.elanMax = 5; J.elan = Math.min(J.elan, 5); FX.texte('DÉGRISÉ', J.x + J.w / 2, J.y - 12, '#8a7f98', 0.6); } }
    // lot 15 : sang collé au héros, qui goutte et marque le sol
    if (J.sang > 0) {
      J.sang = Math.max(0, J.sang - dt * 0.012);
      if (Math.random() < dt * 9 * J.sang) G.Effets.particule(J.x + 1 + Math.random() * (J.w - 2), J.y + 6 + Math.random() * 10, (Math.random() - 0.5) * 10, 10, 1.2, Math.random() < 0.5 ? '#7a0a16' : '#a3121f', 1, G.Effets.GRAV | G.Effets.COLLE);
      J.empreinteT -= dt;
      if (J.sol && Math.abs(J.vx) > 40 && J.empreinteT <= 0 && J.sang > 0.15) { J.empreinteT = 0.16; G.Effets.particule(J.x + J.w / 2 - J.face * 2, J.y + J.h - 1, 0, 60, 0.2, '#5a0812', 1, G.Effets.GRAV | G.Effets.COLLE); }
    }
    const base = vitBase(J), vit = base * multElan(J), pal = palier(J);
    // traînée et lignes de vitesse : elles montent avec l'élan
    if (pal >= 3 && Math.abs(J.vx) > base * 1.5 && J.rueeT <= 0) {
      J.traineT -= dt;
      if (J.traineT <= 0) { J.traineT = pal >= 5 ? 0.025 : 0.045; G.Effets.traine(image(J), J.x + J.w / 2, J.y + J.h, J.face, 0.12 + pal * 0.02, COUL_PALIERS[pal] || '#ff4d58'); }
      if (pal >= 4 && Math.random() < dt * 30) FX.particule(J.x + J.w / 2 - Math.sign(J.vx) * 8, J.y + 2 + Math.random() * (J.h - 4), -J.vx * 0.3, 0, 0.12, Math.random() < 0.5 ? '#ffffff' : COUL_PALIERS[pal], 1, FX.EMIS);
    }
    const fantome = G.RPG.a(J, 'rueeFantome');
    // aura de l'attribut dominant : le personnage montre ce qu'il est devenu
    const aura = G.RPG.couleur(J);
    if (aura && J.profil.rang >= 4 && Math.random() < 0.06 + J.profil.rang * 0.006) FX.particule(J.x + Math.random() * J.w, J.y + J.h - Math.random() * J.h, 0, -20, 0.6, aura, 1, FX.EMIS | FX.MONTE);
    const dir = E.droite ? 1 : E.gauche ? -1 : 0;

    // ---- lot 17 : fenêtre de rebond mural (ouverte par un mur heurté lancé, voir plus bas)
    let rebondRuee = 0;
    if (J.rebondT > 0) {
      J.rebondT -= dt;
      if (E.recent('saut', AIDE.tampon)) {
        E.consommer('saut');
        const v = Math.min(Math.max(J.rebondV, vit), vit * 1.3) * 1.05;
        J.vx = J.rebondCote * v; J.vy = J.sol ? -K.SAUT * 0.82 : -K.MUR_VY; J.sol = false; J.coyote = 0;
        J.sautT = 0; J.face = J.rebondCote; J.verrou = 0.18;
        reussirRebond(J);
      } else if (E.recent('ruee', 0.12)) {
        rebondRuee = J.rebondCote; J.rueeCd = 0; // la ruée part ci-dessous, dans l'autre sens
      } else if (J.rebondT <= 0) {
        // fenêtre manquée : rebond mou, un palier de perdu
        J.vx = J.rebondCote * 60; perdreElan(J, 1);
        FX.texte('RATÉ', J.x + J.w / 2, J.y - 8, '#8a7f98', 0.5);
      }
    }

    // ---- lot 18 : la gnôle. Une gorgée au vol, sans s'arrêter ni lâcher la ruée ; au bout : un cœur et la Frénésie.
    if (J.boireT > 0) {
      J.boireT -= dt;
      if (J.boireT <= 0) {
        soigner(J, FIOLE * J.mods.soin * J.rpg.soin); J.riposte = 0;
        if (G.RPG.a(J, 'fioleArdente')) J.ferveur = Math.min(100, J.ferveur + 33);
        frenesie(J);
        for (let k = 0; k < 8; k++) FX.particule(J.x + J.w / 2 + J.face * 4, J.y + 5, J.face * (30 + Math.random() * 60), -20 - Math.random() * 40, 0.4, Math.random() < 0.5 ? '#e2a43c' : '#ffd27a', 1, FX.GRAV);
        FX.lumiere(J.x + J.w / 2, J.y + 8, 60, 0.8, 0.4, '#e2a43c');
        G.Son.jouer('gnole');
      }
    } else if (E.recent('fiole', 0.15) && J.fioles > 0) {
      E.consommer('fiole');
      J.fioles--; J.boireT = 0.3 / Math.max(1, J.mods.soin * 0.8); G.Son.jouer('boire');
    } else if (E.recent('fiole', 0.15)) { E.consommer('fiole'); G.Son.jouer('bouclier', 0.4); }

    // ---- gnôle automatique : au dernier cœur, le héros boit seul
    if (J.boireT <= 0 && J.fioles > 0 && J.vie <= 1 && J.vie > 0 && J.rueeT <= 0) {
      J.fioles--; J.boireT = 0.22; G.Son.jouer('boire');
      FX.texte('GNÔLE', J.x + J.w / 2, J.y - 8, '#e2a43c', 0.7);
    }
    // ---- Art : maintenir Frappe quand la Ferveur est pleine (frappe classique) ; en mode « ruée seule », Frappe = Art
    const classique = frappeClassique();
    if (!classique && E.recent('frappe', 0.12)) { E.consommer('frappe'); if (J.ferveur >= coutArt(J) && J.rueeT <= 0) { J.ferveur -= coutArt(J); J.attaque = null; G.Combat.art(J, jeu); } else G.Son.jouer('bouclier', 0.4); }
    if (classique && E.tenu('frappe')) {
      J.tenuFrappe = (J.tenuFrappe || 0) + dt;
      if (J.tenuFrappe >= 0.4 && !J.artPris && J.ferveur >= coutArt(J) && J.rueeT <= 0) {
        J.artPris = true; J.ferveur -= coutArt(J); J.attaque = null; G.Combat.art(J, jeu);
      }
    } else { J.tenuFrappe = 0; J.artPris = false; }

    // ---- ruée
    if (J.rueeT <= 0 && E.recent('ruee', 0.12) && J.rueeCd <= 0 && (J.sol || J.ruees > 0 || rebondRuee)) {
      E.consommer('ruee');
      let dx = E.x, dy = E.y;
      const m = Math.hypot(dx, dy);
      if (m < 0.35) { dx = J.face; dy = 0; } else {
        // huit directions
        const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        dx = Math.cos(a); dy = Math.sin(a);
        if (Math.abs(dx) < 0.01) dx = 0; if (Math.abs(dy) < 0.01) dy = 0;
      }
      if (J.sol && dy > 0) dy = 0, dx = dx || J.face;
      // rebond par la ruée : elle repart toujours à l'opposé du mur (en diagonale vers le haut si on le demande)
      if (rebondRuee) {
        if (dy < 0) { dx = rebondRuee * Math.SQRT1_2; dy = -Math.SQRT1_2; } else { dx = rebondRuee; dy = 0; }
        J.ruees = Math.max(J.ruees, 1);
        reussirRebond(J);
      } else gagnerElan(J, ELAN.RUEE);
      if (dx) J.face = dx > 0 ? 1 : -1;
      // chaîne : une ruée lancée peu après une ruée qui a touché passe à l'étape suivante (Coupure → Revers → Estoc)
      J.etape = J.chaineT > 0 && J.chaineTouche ? J.etape % 3 + 1 : 1;
      J.chaineTouche = false; J.chaineT = 0;
      J.rueeDx = dx; J.rueeDy = dy; J.rueeT = K.RUEE_T * (J.D.rueeLongue || 1) * (fantome ? 1.25 : 1);
      J.rueeCd = J.D.rueeCd * (1 - Math.min(0.4, J.rpg.recharge)) * (fantome ? 0.5 : 1); J.invuln = Math.max(J.invuln, J.rueeT + 0.06);
      if (!J.sol) J.ruees--;
      if (J.D.rueeRendSauts && !J.sol) J.sauts = Math.max(J.sauts, sautsMax(J)); // Pénitent : la ruée rend les sauts
      J.attaque = null; J.ecrase = false; J.traineT = 0; J.rueeTouches = new Set(); J.coupeT = 0; J.suspenduT = 0; J.rebond = false;
      J.rueeX0 = J.x + J.w / 2; J.rueeY0 = J.y + J.h / 2;
      G.Son.jouer('ruee'); E.vibre(12);
      FX.poussiere(J.x + J.w / 2, J.y + J.h, 8, -J.face);
      // météore du Pénitent : la ruée droit vers le bas, en l'air, devient un plongeon jusqu'au sol (onde de choc)
      if (J.D.meteore && dy > 0.9 && !J.sol) {
        J.rueeT = 0; J.ecrase = true; J.invuln = Math.max(J.invuln, 0.35);
        J.attaque = { t: 0, dur: 9, dir: 'bas', id: idAttaque++, fin: false, touches: new Set(), meteore: true };
        G.Son.jouer('lameLourde');
      }
      signatureDepart(J, dx, dy);
    }

    // ---- art (compétence de classe)
    if (E.recent('art', 0.12) && J.ferveur >= coutArt(J) && J.rueeT <= 0) {
      E.consommer('art');
      J.ferveur -= coutArt(J);
      G.Combat.art(J, jeu);
    } else if (E.recent('art', 0.12) && J.ferveur < coutArt(J)) { E.consommer('art'); }

    // ---- frappe (option « frappe classique » seulement)
    if (classique && (E.recent('frappe', 0.14) || (E.tenu('frappe') && J.tenuFrappe > 0.16)) && J.attaqueCd <= 0 && J.rueeT <= 0 && !J.ecrase) {
      E.consommer('frappe');
      G.Combat.frapper(J, jeu);
    }

    if (J.rueeT > 0) {
      J.rueeT -= dt;
      if (J.rueeDy > 0.5) J.descendre = Math.max(J.descendre, 0.05); // une ruée vers le bas traverse les planches
      const vr = vRuee(J);
      J.vx = J.rueeDx * vr; J.vy = J.rueeDy * vr;
      J.traineT -= dt;
      if (J.coupeT > 0) J.coupeT -= dt;
      if (J.traineT <= 0) { J.traineT = 0.018; FX.traine(image(J), J.x + J.w / 2, J.y + J.h, J.face, 0.24, couleurRuee(J)); }
      signatureTrainee(J);
      G.Combat.traverser(J, jeu);
      // ruée vers le bas sur des pics : on rebondit dessus au lieu de s'y empaler
      if (J.rueeT > 0 && J.rueeDy > 0.5 && G.Monde.pics(niv, { x: J.x - 2, y: J.y + 4, w: J.w + 4, h: J.h + 6 })) { J.rueeT = 0; rebondir(J); FX.etincelles(J.x + J.w / 2, J.y + J.h + 2, 8, '#ffffff'); G.Son.jouer('bouclier'); }
      if (J.rueeT <= 0 && J.rebond) J.rebond = false; // rebond (pogo, pics) : on garde l'élan vers le haut
      else if (J.rueeT <= 0) {
        // lot 17 : la ruée ne casse pas l'élan, on garde au moins la vitesse de course
        J.vx = Math.sign(J.vx) * Math.max(Math.abs(J.vx) * 0.65, Math.min(Math.abs(J.vx), vit));
        J.vy = J.rueeDy < 0 ? J.vy * 0.45 : J.vy * 0.3;
        // la chaîne reste ouverte un instant si la ruée a touché
        J.chaineT = J.chaineTouche ? K.CHAINE : 0;
      }
    } else if (J.ecrase) {
      J.vx = 0; J.vy = J.attaque && J.attaque.meteore ? K.METEORE_V : 560;
      if (J.attaque && J.attaque.meteore && Math.random() < 0.8) signatureTrainee(J, true);
    } else {
      // ---- horizontal
      const lent = J.attaque && J.sol && J.classe === 'penitent' ? 0.35 : 1; // lot 18 : on boit sans ralentir
      const cible = dir * vit * lent;
      const kAcc = 1 + ELAN.ACC * (J.elan - 1);
      let acc;
      if (J.verrou > 0) acc = K.ACC_AIR * 0.35 * kAcc;
      else if (J.sol) acc = dir ? (Math.sign(J.vx) !== dir && J.vx ? K.FREIN_SOL * kAcc : K.ACC_SOL * kAcc) : K.FREIN_SOL;
      else acc = dir ? K.ACC_AIR * kAcc : K.FREIN_AIR;
      // lot 17 : demi-tour au sol lancé = élan perdu (une fois par demi-tour)
      if (J.sol && dir && J.vx && Math.sign(J.vx) !== dir && Math.abs(J.vx) > base * 1.5) {
        if (!J.demiTour) { J.demiTour = true; perdreElan(J, ELAN.DEMI_TOUR); FX.poussiere(J.x + J.w / 2, J.y + J.h, 6, Math.sign(J.vx)); }
      } else if (!dir || Math.sign(J.vx) === dir) J.demiTour = false;
      J.vx = U.approche(J.vx, cible, acc * dt);
      // lot 17 : foncer dans la direction tenue fait monter l'élan
      if (dir && Math.sign(J.vx) === dir && Math.abs(J.vx) >= Math.abs(cible) * 0.85 && lent === 1 && J.rebondT <= 0) gagnerElan(J, ELAN.COURSE * dt);
      if (dir && !J.attaque && J.verrou <= 0) J.face = dir;

      // ---- descendre d'une plateforme (planche) : bas + saut, ou simplement rester appuyé vers le bas un instant
      if (J.sol && J.solTuile === 2 && E.bas && !dir && J.rueeT <= 0) {
        J.basT = (J.basT || 0) + dt;
        if (J.basT > 0.2) { J.descendre = 0.22; J.y += 1; J.coyote = 0; J.basT = 0; G.stock.ecrire('aideDescendre', true); G.Bulles.cacher('aide-descendre'); }
      } else J.basT = 0;
      // aide : tant qu'on n'a jamais traversé une planche, une bulle l'explique quand on se tient dessus
      if (J.sol && J.solTuile === 2 && !G.stock.lire('aideDescendre', false) && !jeu.construction) G.Bulles.dire('aide-descendre', 'Maintiens <b>bas</b> pour descendre à travers la planche', J.x + J.w / 2, J.y - 18, { style: 'inscription', duree: 0.4 });

      // ---- saut
      const murG = J.murG || contact(J, niv, -1), murD = J.murD || contact(J, niv, 1);
      const contreMur = !J.sol && (murG || murD);
      // coyote mural : on peut encore sauter du mur quelques centièmes après l'avoir lâché
      if (contreMur) { J.murCoyote = AIDE.coyoteMur; J.murCote = murG ? 1 : -1; }
      if (E.recent('saut', AIDE.tampon)) {
        if (J.sol || J.coyote > 0) {
          // bas + saut sur une plateforme : on la traverse (et pas de coyote, sinon le saut repartirait aussitôt)
          if (E.bas && J.sol && J.solTuile === 2) { J.descendre = 0.22; J.y += 1; J.coyote = 0; E.consommer('saut'); G.stock.ecrire('aideDescendre', true); G.Bulles.cacher('aide-descendre'); }
          else { E.consommer('saut'); sauter(J, K.SAUT); G.Son.jouer('saut'); FX.poussiere(J.x + J.w / 2, J.y + J.h, 5, 0); }
        } else if (contreMur || J.murCoyote > 0) {
          E.consommer('saut');
          const cote = contreMur ? (murG ? 1 : -1) : J.murCote;
          J.murCoyote = 0;
          J.vx = cote * K.MUR_VX; J.vy = -K.MUR_VY; J.sautT = 0; J.face = cote; J.verrou = K.MUR_VERROU;
          recharger(J);
          G.Son.jouer('saut'); FX.poussiere(cote > 0 ? J.x : J.x + J.w, J.y + J.h / 2, 6, cote);
        } else if (J.sauts > 0) {
          E.consommer('saut');
          J.sauts--; sauter(J, K.SAUT2); G.Son.jouer('doubleSaut');
          if (J.D.sautRendRuee) J.ruees = Math.max(J.ruees, rueesMax(J)); // Fossoyeuse : chaque saut en l'air rend la ruée
          FX.anneau(J.x + J.w / 2, J.y + J.h, 2, 12, 0.2, J.D.sauts >= 2 ? '#8dffc8' : '#b7abc3');
          FX.poussiere(J.x + J.w / 2, J.y + J.h, 6, 0, '#8a7f98');
        }
      }
      // ---- gravité (la Saignée suspendue après une ruée qui touche flotte un instant)
      let g = K.GRAV;
      if (J.suspenduT > 0) { g = 0; J.vy = U.approche(J.vy, 0, 2400 * dt); if (Math.random() < 0.3) FX.particule(J.x + Math.random() * J.w, J.y + J.h, 0, 40, 0.4, '#c42a3a', 1, 0); }
      if (J.vy > 0) g *= K.CHUTE;
      else if (!E.tenu('saut') && J.sautT > 0.14) g *= K.COUPE;
      else if (Math.abs(J.vy) < 45) g *= K.SOMMET;
      J.vy += g * dt;
      J.glisse = false;
      const pousseMur = (dir < 0 && (J.murG || contact(J, niv, -1))) || (dir > 0 && (J.murD || contact(J, niv, 1)));
      if (!J.sol && J.vy > 0 && pousseMur) {
        J.vy = Math.min(J.vy, K.MUR_GLISSE); J.glisse = true;
        if (Math.random() < 0.3) FX.poussiere(dir > 0 ? J.x + J.w : J.x, J.y + 4, 1, -dir);
      }
      if (J.vy > K.CHUTE_MAX) J.vy = K.CHUTE_MAX;
    }

    // ---- déplacement (pas courts)
    J.solAvant = J.sol;
    const pas = Math.max(1, Math.ceil(Math.max(Math.abs(J.vx), Math.abs(J.vy)) * dt / 4));
    for (let i = 0; i < pas; i++) {
      const vyAvant = J.vy;
      G.Monde.deplacer(niv, J, J.vx * dt / pas, J.vy * dt / pas, J.descendre > 0);
      if (J.plafond && vyAvant < 0) glisserCoin(J, niv);
      if ((J.murG || J.murD) && !J.sol && J.rueeT <= 0) hisser(J, niv);
      if (J.sol && J.vy > 0) J.vy = 0;
      if (J.plafond && J.vy < 0) J.vy = 0;
    }
    if ((J.murG && J.vx < 0) || (J.murD && J.vx > 0)) {
      // ricochet du Pénitent : une ruée dans un mur repart dans l'autre sens, rendue (deux fois avant de toucher le sol)
      if (J.rueeT > 0 && J.D.ricochet && J.rueeDx && J.ricochets > 0) { ricocher(J); gagnerElan(J, ELAN.RICOCHET); }
      // lot 17 : mur heurté lancé (ou en ruée) : la fenêtre de rebond s'ouvre
      else if (J.rebondT <= 0 && (Math.abs(J.vx) >= base * ELAN.SEUIL_MUR || (J.rueeT > 0 && J.rueeDx))) ouvrirRebond(J);
      else if (J.rueeT <= 0) J.vx = 0;
    }
    if (J.rebondT > 0) { J.vx = 0; if (!J.sol && J.vy > 30) J.vy = 30; } // collé au mur le temps de la fenêtre
    if (!J.sol && J.D.pietine && J.vy > 40 && J.rueeT <= 0 && !J.ecrase) pietiner(J, jeu);
    if (J.sol) {
      J.coyote = AIDE.coyote; J.sauts = sautsMax(J); J.ruees = rueesMax(J); J.ricochets = J.D.ricochet || 0;
      G.Monde.marcherSur(niv, J.solX, J.solY);
      if (!J.solAvant) atterrir(J, jeu);
      // position sûre (pour revenir après les pics ou le vide)
      J.surT -= dt;
      if (J.surT <= 0 && J.solTuile === 1 && !G.Monde.pics(niv, { x: J.x - 12, y: J.y, w: J.w + 24, h: J.h + 4 }) && niv.brut(J.solX, J.solY) === 1) {
        J.surT = 0.2; J.sur.x = J.x; J.sur.y = J.y;
      }
      if (Math.abs(J.vx) > 40) { J.pasT -= dt; if (J.pasT <= 0) { J.pasT = 0.26; G.Son.jouer('pas'); if (Math.random() < 0.5) FX.poussiere(J.x + J.w / 2, J.y + J.h, 1, -J.face); } }
    } else if (J.solAvant && J.vy >= 0 && J.descendre <= 0) {
      // on vient de quitter le sol sans sauter (marche dans le vide) : la grâce commence maintenant
      J.coyote = AIDE.coyote;
    }

    // ---- lot 17 : rester planté au sol fait retomber l'élan
    if (J.sol && Math.abs(J.vx) < base * 0.4 && J.rueeT <= 0 && J.rebondT <= 0) {
      J.arretT += dt;
      if (J.arretT > 0.3) perdreElan(J, ELAN.ARRET * dt);
    } else J.arretT = 0;

    // ---- dangers
    if (J.y > niv.pxH + 30) { blesser(J, 15, J.x, jeu, 'vide'); return; }
    if (G.Monde.pics(niv, J) && J.rueeT <= 0) {
      if (J.attaque && J.attaque.dir === 'bas' && J.vy > 0) { rebondir(J); }
      else blesser(J, 15, J.x, jeu, 'pics');
    }
    if (J.x < 0) J.x = 0;
  }

  // Tête contre un coin de plafond : on glisse de quelques pixels au lieu de s'arrêter
  function glisserCoin(J, niv) {
    const libre = x => { const ty = Math.floor((J.y - 1) / T); return !G.Monde.solide(niv, Math.floor((x + 0.5) / T), ty) && !G.Monde.solide(niv, Math.floor((x + J.w - 0.5) / T), ty); };
    for (let d = 1; d <= 6; d++) for (const s of [-1, 1]) if (libre(J.x + s * d)) { J.x += s * d; J.y -= 1; J.plafond = false; return; }
  }
  // Rebord manqué de peu : si le haut du mur est à moins de 10 pixels sous les pieds... au-dessus, on se hisse
  function hisser(J, niv) {
    const cote = J.murD ? 1 : -1;
    const tx = Math.floor((cote > 0 ? J.x + J.w + 1 : J.x - 1) / T);
    const tyPied = Math.floor((J.y + J.h - 1) / T);
    for (let ty = tyPied; ty >= tyPied - 1; ty--) {
      const haut = ty * T;
      if (J.y + J.h - haut > 12 || J.y + J.h - haut <= 0) continue;
      if (!G.Monde.solide(niv, tx, ty) || G.Monde.solide(niv, tx, ty - 1) || G.Monde.solide(niv, tx, ty - 2)) continue;
      J.y = haut - J.h; J.x += cote * 2; J.vy = Math.min(J.vy, 0); return;
    }
  }

  // Couleur de la ruée : celle de la classe, puis celle de l'attribut dominant à partir du rang 8 (évolution visible)
  const COUL_CLASSE = { chasseur: '#c9b8f0', saignee: '#ff4d58', penitent: '#f3d48e', fossoyeuse: '#8dffc8' };
  function couleurRuee(J) {
    if (J.envers) return '#9ff6ff';
    if (J.profil && J.profil.rang >= 8 && G.RPG.couleur(J)) return G.RPG.couleur(J);
    return COUL_CLASSE[J.classe];
  }

  function contact(J, niv, cote) {
    const tx = Math.floor((cote > 0 ? J.x + J.w + 1.5 : J.x - 1.5) / T);
    return G.Monde.solide(niv, tx, Math.floor((J.y + 3) / T)) && G.Monde.solide(niv, tx, Math.floor((J.y + J.h - 3) / T));
  }

  function sauter(J, v) { J.sautT = 0; J.vy = -v; J.sol = false; J.coyote = 0; J.atterrit = 0; }

  function atterrir(J, jeu) {
    J.atterrit = 0.07;
    if (J.ecrase) { J.ecrase = false; G.Combat.ecrasement(J, jeu); return; }
    FX.poussiere(J.x + J.w / 2, J.y + J.h, 4, 0);
    G.Son.jouer('atterrit');
  }

  // Ricochet (Pénitent) : la ruée qui heurte un mur repart dans l'autre sens, pleine durée
  function ricocher(J) {
    J.ricochets--;
    J.rueeDx = -J.rueeDx; J.face = J.rueeDx > 0 ? 1 : -1;
    J.rueeT = K.RUEE_T; J.vx = J.rueeDx * vRuee(J); J.rueeTouches = new Set();
    J.invuln = Math.max(J.invuln, J.rueeT + 0.06);
    const x = J.rueeDx > 0 ? J.x : J.x + J.w, y = J.y + J.h / 2;
    FX.etincelles(x, y, 12, '#f3d48e'); FX.anneau(x, y, 2, 16, 0.18, '#f3d48e'); FX.lumiere(x, y, 40, 0.9, 0.15, '#f3d48e');
    FX.secouer(3); G.Son.jouer('bouclier'); E.vibre(20);
  }

  // Lot 17 : rebond mural. Le mur heurté lancé fige le héros contre lui une fraction de seconde (réglable,
  // plus longue pour le Pénitent) ; Saut ou Ruée pendant ce temps le renvoie dans l'autre sens avec tout l'élan.
  function ouvrirRebond(J) {
    J.rebondCote = J.vx > 0 ? -1 : 1;
    J.rebondV = Math.abs(J.vx);
    J.rebondT = G.Reglages.fenetreRebond() * (J.classe === 'penitent' ? 1.3 : 1);
    J.rueeT = 0; J.vx = 0; J.rueeCd = 0;
    recharger(J);
    const x = J.rebondCote > 0 ? J.x : J.x + J.w, y = J.y + J.h / 2;
    FX.etincelles(x, y, 6, '#ffffff'); FX.poussiere(x, y, 4, J.rebondCote);
    G.Son.jouer('atterrit');
  }
  function reussirRebond(J) {
    J.rebondT = 0;
    gagnerElan(J, ELAN.REBOND);
    const x = J.rebondCote > 0 ? J.x : J.x + J.w, y = J.y + J.h / 2, c = COUL_PALIERS[palier(J)] || '#ffffff';
    FX.etincelles(x, y, 14, '#ffffff'); FX.anneau(x, y, 2, 18, 0.18, c); FX.lumiere(x, y, 44, 0.9, 0.12, c);
    FX.arreter(0.05); FX.secouer(3);
    FX.texte('REBOND', J.x + J.w / 2, J.y - 8, c, 0.5);
    G.Son.jouer('bouclier'); E.vibre(25);
    J.rebonds = (J.rebonds || 0) + 1;
    crier(J, 'rebond', 0.3);
  }

  // Piétinement (Fossoyeuse) : retomber sur un ennemi l'étourdit, rebondit et rend tous les sauts et ruées
  function pietiner(J, jeu) {
    const pied = J.y + J.h;
    const sur = (x, y, w) => J.x + J.w > x + 1 && J.x < x + w - 1 && pied >= y - 2 && pied <= y + 9;
    let cible = null;
    for (const e of jeu.ennemis) if (!e.mort && !e.D.fixe && sur(e.x, e.y, e.w)) { cible = e; break; }
    if (!cible && jeu.boss && !jeu.boss.mort) for (const r of G.Boss.boites(jeu.boss)) if (sur(r[0], r[1], r[2])) { cible = jeu.boss; break; }
    if (!cible) return;
    const cx = J.x + J.w / 2;
    if (cible === jeu.boss) G.Boss.toucher(jeu, cible, 8 * puissance(J), J.face);
    else { G.Combat.toucher(jeu, cible, 8 * puissance(J), J.face, { vertical: 'bas', pietine: true }); if (!cible.mort) { cible.etourdi = Math.max(cible.etourdi, 1.0); cible.alerte = 0; } }
    J.y = Math.min(J.y, cible.y - J.h - 1);
    rebondir(J); J.vy = -K.REBOND * 1.05;
    FX.anneau(cx, pied, 2, 18, 0.2, '#8dffc8'); FX.poussiere(cx, pied, 8, 0, '#5a4636');
    for (let k = 0; k < 6; k++) FX.particule(cx + (Math.random() - 0.5) * 10, pied, (Math.random() - 0.5) * 120, -60 - Math.random() * 90, 0.5, '#5a4636', 1, 0);
    G.Style.ajouter(jeu, 'pietine', cx, pied);
    G.Son.jouer('ecrase'); FX.secouer(3); E.vibre(25);
  }

  // ---------------------------------------------------------------- signatures visuelles de la ruée (par classe)
  // Chasseur : entailles en X et images rémanentes violettes ; Saignée : brume de sang ; Pénitent : rayons dorés ;
  // Fossoyeuse : feux follets verts et mottes de terre. Les entailles au contact sont dans combat.js (fendre).
  function signatureDepart(J, dx, dy) {
    const x = J.rueeX0, y = J.rueeY0, cc = couleurRuee(J);
    FX.anneau(x, y, 2, 14, 0.18, cc);
    for (let k = 0; k < 10; k++) FX.particule(x, y + (Math.random() - 0.5) * 14, -dx * (120 + Math.random() * 180), -dy * (120 + Math.random() * 180) + (Math.random() - 0.5) * 40, 0.2 + Math.random() * 0.15, cc, 1, FX.EMIS | FX.FROTTE);
    if (J.classe === 'chasseur') { FX.entaille(x - 7, y - 7, x + 7, y + 7, cc, 0.14); FX.entaille(x - 7, y + 7, x + 7, y - 7, cc, 0.14); }
    else if (J.classe === 'saignee') FX.sang(x, y, -J.face, 8, 0.5);
    else if (J.classe === 'penitent') { FX.lumiere(x, y, 50, 0.9, 0.2, cc); for (let k = -1; k <= 1; k++) FX.particule(x + k * 5, y, 0, -260, 0.22, '#fff2c8', 1, FX.EMIS); }
    else if (J.classe === 'fossoyeuse') { if (J.sol) for (let k = 0; k < 6; k++) FX.particule(x, J.y + J.h, -dx * 60 + (Math.random() - 0.5) * 80, -80 - Math.random() * 80, 0.5, '#5a4636', 1, 0); }
  }
  function signatureTrainee(J, meteore) {
    const cc = couleurRuee(J), x = J.x + J.w / 2, y = J.y + J.h / 2, dx = meteore ? 0 : J.rueeDx, dy = meteore ? 1 : J.rueeDy;
    // lignes de vitesse (communes)
    for (let k = 0; k < 2; k++) FX.particule(x - dx * 6 + (Math.random() - 0.5) * 6, J.y + 3 + Math.random() * (J.h - 4), -dx * 60, -dy * 60, 0.12, k ? '#ffffff' : cc, 1, FX.EMIS);
    if (J.classe === 'chasseur') {
      if (Math.random() < 0.5) FX.particule(x - dx * 10, y + (Math.random() - 0.5) * 12, -dx * 20, -dy * 20, 0.3, '#7a5ac8', 1, FX.EMIS);
    } else if (J.classe === 'saignee') {
      for (let k = 0; k < 2; k++) FX.particule(x - dx * 8 + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 14, -dx * 30 + (Math.random() - 0.5) * 30, 30 + Math.random() * 40, 0.45, k ? '#8a1020' : '#ff4d58', 1, 0);
    } else if (J.classe === 'penitent') {
      if (Math.random() < 0.6) FX.particule(x + (Math.random() - 0.5) * 10, y + 8, 0, -180 - Math.random() * 120, 0.18, '#f3d48e', 1, FX.EMIS);
      if (meteore && Math.random() < 0.5) FX.lumiere(x, y, 30, 0.7, 0.08, cc);
    } else if (J.classe === 'fossoyeuse') {
      if (Math.random() < 0.6) FX.particule(x - dx * 8 + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 20, -30 - Math.random() * 30, 0.6, '#8dffc8', 1, FX.EMIS | FX.MONTE);
      if (Math.random() < 0.25) FX.particule(x, y + 6, -dx * 40, 20, 0.4, '#5a4636', 1, 0);
    }
  }

  function rebondir(J) {
    J.vy = -K.REBOND; recharger(J); J.ecrase = false; J.rebond = true; gagnerElan(J, ELAN.POGO);
    if (J.attaque) J.attaque.fin = true;
    J.coyote = 0;
  }

  // ---------------------------------------------------------------- dégâts
  function blesser(J, deg, sx, jeu, cause) {
    if (J.mort) return;
    const danger = cause === 'pics' || cause === 'vide';
    if (!danger && (J.invuln > 0 || J.rueeT > 0)) return;
    if (!danger && jeu.calme) return; // zone calme : rien ne t'y atteint
    if (danger && J.invuln > 0.5 && cause === 'pics') { // déjà en train de revenir
      J.x = J.sur.x; J.y = J.sur.y; J.vx = J.vy = 0; return;
    }
    // talent Seconde peau : un coup sur quatre ne t'entame pas (les pics et le vide si)
    if (!danger && Math.random() < G.RPG.esquive(J)) {
      J.invuln = 0.6; FX.texte('SECONDE PEAU', J.x + J.w / 2, J.y - 8, '#e2b85c', 0.7); FX.etincelles(J.x + J.w / 2, J.y + 8, 8, '#e2b85c'); G.Son.jouer('bouclier'); return;
    }
    const d = coeursPerdus(J, deg, jeu, danger);
    J.vie = quart(J.vie - d);
    J.riposte = Math.min(RIPOSTE * J.mods.riposte, d);
    J.riposteT = 1.5;
    J.blesseT = 0.28; J.invuln = 1.0; J.boireT = 0; J.combo = 0;
    perdreElan(J, 1); J.rebondT = 0; // lot 17 : un coup coûte un palier, pas tout
    G.Style.blesse();
    if (!(J.D.superArmure && J.attaque) || danger) { J.attaque = null; J.ecrase = false; }
    const k = sx < J.x + J.w / 2 ? 1 : -1;
    if (!J.D.superArmure || danger) { J.vx = k * 170; J.vy = -230; } else { J.vx = k * 60; }
    J.rueeT = 0;
    FX.sang(J.x + J.w / 2, J.y + 8, k, 18);
    FX.secouer(danger ? 6 : 8); FX.arreter(0.11); FX.flash('#b5182d', 0.25);
    G.Son.jouer('blesse'); E.vibre(danger ? 50 : 70);
    if (danger) {
      J.x = J.sur.x; J.y = J.sur.y; J.vx = J.vy = 0; J.riposte = 0;
      FX.ames(J.x + J.w / 2, J.y + J.h / 2, 12, '#b7abc3');
    }
    if (J.vie <= 0) { J.vie = 0; jeu.chute(); }
    else if (jeu.boss && G.Seigneurs) G.Seigneurs.heroBlesse(jeu); // lot 24 : le boss se moque
  }

  function soigner(J, v) { J.vie = Math.min(J.vieMax, quart(J.vie + v)); }

  // Frapper un ennemi rend une partie de la vie perdue (riposte) et nourrit la Ferveur
  function aTouche(J, deg) {
    // toucher un adversaire rend la ruée et le saut en l'air
    if (!J.sol && (J.ruees < rueesMax(J) || J.sauts < sautsMax(J))) {
      G.Effets.anneau(J.x + J.w / 2, J.y + J.h / 2, 3, 13, 0.16, couleurRuee(J));
      G.Son.jouer('echo', 14);
    }
    recharger(J); J.rueeCd = Math.min(J.rueeCd, 0.05);
    if (J.riposte > 0 && J.riposteT > 0) {
      soigner(J, J.riposte); J.riposte = 0;
      G.Effets.ames(J.x + J.w / 2, J.y + 6, 6, '#ff8a5a'); G.Effets.texte('RIPOSTE', J.x + J.w / 2, J.y - 8, '#ff8a5a', 0.6);
    }
    // lot 18 : la Ferveur se remplit plus vite à haute vitesse (+25 % par palier)
    J.ferveur = Math.min(100, J.ferveur + J.D.ferveur * J.mods.ferveur * J.rpg.ferveur * (1 + 0.25 * (palier(J) - 1)));
    J.frappes++;
  }

  // ---------------------------------------------------------------- image courante
  function image(J) {
    const F = G.RPG.images(J); // le héros, recoloré selon son attribut dominant (évolution)
    if (J.boireT > 0 && J.sol && Math.abs(J.vx) < 25) return F.boire; // à l'arrêt seulement : en course, il boit au vol
    if (J.blesseT > 0) return F.blesse;
    if (J.rueeT > 0) return J.coupeT > 0 ? F.traversee : F.ruee;
    if (J.artT > 0 && J.classe === 'chasseur') return F.tir;
    if (J.artT > 0) return F.frappeHaut;
    if (J.ecrase) return F.frappeBas;
    const A = J.attaque;
    if (A && !A.fin) {
      if (A.dir === 'haut') return F.frappeHaut;
      if (A.dir === 'bas') return F.frappeBas;
      if (J.D.tir) return F.tir;
      return A.t < A.dur * 0.3 ? F.armer : F.frappe;
    }
    if (J.glisse) return F.mur;
    if (!J.sol) return J.vy < 0 ? F.saut : F.chute;
    if (J.atterrit > 0) return F.atterrit;
    if (Math.abs(J.vx) > 25) {
      // les sprites dessinés ont toute une animation (F.course), ceux faits en code quatre poses
      const n = F.course ? F.course.length : 4;
      const k = Math.floor(J.animT / (0.3 / Math.max(0.8, Math.abs(J.vx) / 120) / n)) % n;
      return F.course ? F.course[k] : F['course' + k];
    }
    if (F.repos) return F.repos[Math.floor(J.animT / 0.16) % F.repos.length];
    return Math.floor(J.animT / 0.55) % 2 ? F.repos1 : F.repos0;
  }

  function dessiner(J, ctx, cx, cy, emissif) {
    if (J.mort || J.cache) return; // cache : encore dans le cachot (prologue)
    if (!emissif && J.invuln > 0 && J.rueeT <= 0 && Math.floor(J.invuln * 16) % 2) ctx.globalAlpha = 0.45;
    const img = image(J);
    G.Pixel.dessiner(ctx, img, J.x + J.w / 2 - cx, J.y + J.h - cy + 1, J.face, emissif ? 2 : 0);
    // lot 15 : le sang des autres, collé sur le héros
    if (!emissif && J.sang > 0.05 && G.Reglages.sang() >= 1) {
      const s = G.Pixel.souillure(img);
      if (s) { const a = ctx.globalAlpha; ctx.globalAlpha = a * Math.min(0.95, J.sang); G.Pixel.dessiner(ctx, s, J.x + J.w / 2 - cx, J.y + J.h - cy + 1, J.face, 0); }
    }
    ctx.globalAlpha = 1;
    // lot 18 : la flasque portée à la bouche pendant la gorgée
    if (J.boireT > 0 && !emissif) {
      const fx = Math.round(J.x + J.w / 2 - cx + J.face * 3), fy = Math.round(J.y - cy + 3);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(fx - 1, fy - 1, 3, 5); ctx.fillStyle = '#e2a43c'; ctx.fillRect(fx, fy, 1, 3);
    }
    // évolution : yeux qui brillent (rang 8), couronne d'épines (rang 14), dans la couleur de l'attribut dominant
    const c = G.RPG.couleur(J);
    if (emissif && c && J.rueeT <= 0) {
      const hx = Math.round(J.x + J.w / 2 - cx + J.face * 2), hy = Math.round(J.y - cy + 3 + (J.blesseT > 0 ? 1 : 0));
      ctx.fillStyle = c;
      if (J.profil.rang >= 8) { ctx.fillRect(hx, hy + 2, 1, 1); ctx.globalAlpha = 0.35; ctx.drawImage(G.Sprites.lueur(16, c), hx - 16, hy + 2 - 16); ctx.globalAlpha = 1; }
      if (J.profil.rang >= 14) for (let k = -3; k <= 3; k += 2) { ctx.fillRect(hx - J.face * 2 + k, hy - 4, 1, 1); ctx.fillRect(hx - J.face * 2 + k + 1, hy - 5 - (k & 2 ? 1 : 0), 1, 1); }
    }
  }

  G.Joueur = { crier, FRENESIE_T, frenesie, ELAN, NOMS_PALIERS, COUL_PALIERS, palier, vitBase, multElan, multVitesse, gagnerElan, perdreElan, COEURS, FIOLE, quart, coeursPerdus, couleurRuee, K, CLASSES, COUT_ART, coutArt, puissance, creer, placer, maj, blesser, soigner, aTouche, rebondir, recharger, sautsMax, rueesMax, frappeClassique, image, dessiner, nouvelId: () => idAttaque++ };
})(window.G);
