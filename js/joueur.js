/*
 * Le Dernier Glas : le héros. Tout est réglé pour la nervosité :
 *  - accélération quasi instantanée, freinage sec, gravité plus forte à la descente, saut coupé quand on relâche,
 *    sommet de saut un peu suspendu (précision), temps de grâce au bord du vide (coyote) et saut mémorisé ;
 *  - double saut, glissade et saut contre les murs, ruée dans les huit directions (invulnérable pendant la ruée) ;
 *  - frappe de côté, vers le haut, vers le bas (rebond sur les ennemis et les pics, qui rend sauts et ruées) ;
 *  - riposte : la vie perdue reste un instant récupérable en frappant (comme dans Bloodborne) ;
 *  - Ferveur : se remplit en frappant, se dépense en Art ; fioles de sang pour se soigner.
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, E = G.Entree, FX = G.Effets;

  const K = {
    GRAV: 1500, CHUTE: 1.55, COUPE: 2.0, SOMMET: 0.55, SAUT: 470, SAUT2: 430, CHUTE_MAX: 440, MUR_GLISSE: 72,
    ACC_SOL: 2700, ACC_AIR: 1900, FREIN_SOL: 3400, FREIN_AIR: 1300, // coyote et tampon : voir G.Reglages.aideSaut()
    RUEE_V: 430, RUEE_T: 0.14, RUEE_CD: 0.26, MUR_VX: 200, MUR_VY: 370, MUR_VERROU: 0.13, REBOND: 365
  };

  const CLASSES = {
    chasseur: { vie: 100, vitesse: 140, degats: 12, cadence: 0.2, portee: [30, 26], art: 'tromblon', armure: 1, ferveur: 7 },
    saignee: { vie: 80, vitesse: 148, degats: 6, cadence: 0.13, tir: true, art: 'hemorragie', armure: 1, ferveur: 4.5, vol: 3 },
    penitent: { vie: 140, vitesse: 126, degats: 22, cadence: 0.36, portee: [44, 34], art: 'sentence', armure: 0.8, superArmure: true, ferveur: 9 },
    // v2 : allonge de la pelle, cadence moyenne ; elle « récolte » : chaque mise à mort remplit la Ferveur (ferveurMort)
    fossoyeuse: { vie: 115, vitesse: 134, degats: 15, cadence: 0.26, portee: [40, 28], art: 'exhumation', armure: 0.95, ferveur: 5, ferveurMort: 12 }
  };
  const COUT_ART = 34;
  // L'Art coûte un quart de moins avec le talent « Art allégé » (Foi 6).
  const coutArt = J => (G.RPG.a(J, 'artAllege') ? Math.round(COUT_ART * 0.75) : COUT_ART);
  // Multiplicateur de dégâts du héros : reliques, rang (Force, Fureur) et Envers. Un seul endroit pour tous les coups.
  const puissance = J => J.mods.degats * G.RPG.multDegats(J) * (J.envers ? 1.2 : 1);
  let idAttaque = 1;

  function creer(classe) {
    const D = CLASSES[classe];
    const J = {
      classe, D, x: 0, y: 0, w: 10, h: 20, vx: 0, vy: 0, face: 1, sol: false, murG: false, murD: false,
      vie: D.vie, vieMax: D.vie, riposte: 0, riposteT: 0, ferveur: 0, fioles: 3, fiolesMax: 3,
      coyote: 0, sauts: 1, ruees: 1, rueeT: 0, rueeCd: 0, rueeDx: 0, rueeDy: 0, verrou: 0, descendre: 0,
      attaque: null, attaqueCd: 0, combo: 0, comboT: 0, artT: 0, boireT: 0, ecrase: false,
      invuln: 0, blesseT: 0, mort: false, animT: 0, atterrit: 0, traineT: 0, pasT: 0,
      sur: { x: 0, y: 0 }, surT: 0, solAvant: false, glisse: false,
      mods: { degats: 1, sauts: 0, riposte: 1, rueeBlesse: 0, lumiere: 0, ferveur: 1, soin: 1, vol: D.vol || 0, ames: 8, combo: 1, ruees: 0 },
      reliques: [], envers: false, ames: 0, frappes: 0
    };
    G.RPG.initialiser(J); // J.profil (rang, points) et J.rpg (valeurs dérivées)
    return J;
  }

  function placer(J, x, y) { J.x = x - J.w / 2; J.y = y - J.h; J.vx = J.vy = 0; J.sur.x = J.x; J.sur.y = J.y; J.rueeT = 0; J.attaque = null; J.ecrase = false; }

  // ---------------------------------------------------------------- commandes et physique
  function maj(J, dt, jeu) {
    const niv = jeu.niv;
    if (J.mort) return;
    J.animT += dt;
    for (const k of ['invuln', 'blesseT', 'attaqueCd', 'rueeCd', 'verrou', 'descendre', 'atterrit', 'artT', 'comboT']) if (J[k] > 0) J[k] -= dt;
    if (J.comboT <= 0) J.combo = 0;
    // riposte : retenue un instant, puis s'efface
    if (J.riposteT > 0) J.riposteT -= dt; else if (J.riposte > 0) J.riposte = Math.max(0, J.riposte - dt * 22);
    if (J.coyote > 0) J.coyote -= dt;
    if (J.murCoyote > 0) J.murCoyote -= dt;
    J.sautT = (J.sautT || 0) + dt;
    // Aide au saut (réglable) : coyote = grâce après avoir quitté le bord ; tampon = saut demandé un peu trop tôt.
    const AIDE = G.Reglages.aideSaut();

    const vit = J.D.vitesse * J.rpg.vitesse;
    const fantome = G.RPG.a(J, 'rueeFantome');
    // aura de l'attribut dominant : le personnage montre ce qu'il est devenu
    const aura = G.RPG.couleur(J);
    if (aura && J.profil.rang >= 4 && Math.random() < 0.06 + J.profil.rang * 0.006) FX.particule(J.x + Math.random() * J.w, J.y + J.h - Math.random() * J.h, 0, -20, 0.6, aura, 1, FX.EMIS | FX.MONTE);
    const dir = E.droite ? 1 : E.gauche ? -1 : 0;

    // ---- fiole
    if (J.boireT > 0) {
      J.boireT -= dt;
      if (J.boireT <= 0) {
        const soin = J.vieMax * 0.4 * J.mods.soin * J.rpg.soin;
        J.vie = Math.min(J.vieMax, J.vie + soin); J.riposte = 0;
        if (G.RPG.a(J, 'fioleArdente')) J.ferveur = Math.min(100, J.ferveur + 33);
        FX.ames(J.x + J.w / 2, J.y + 4, 14, '#ff4d58');
        FX.lumiere(J.x + J.w / 2, J.y + 8, 60, 0.8, 0.4);
        G.Son.jouer('fiole');
      }
    } else if (E.recent('fiole', 0.15) && J.fioles > 0 && J.vie < J.vieMax && !J.attaque && J.rueeT <= 0) {
      E.consommer('fiole');
      J.fioles--; J.boireT = 0.42 / Math.max(1, J.mods.soin * 0.8); G.Son.jouer('boire');
    } else if (E.recent('fiole', 0.15) && (J.fioles <= 0 || J.vie >= J.vieMax)) { E.consommer('fiole'); }

    // ---- fiole automatique : quand la vie tombe sous 30 %, le héros boit seul
    if (J.boireT <= 0 && J.fioles > 0 && J.vie < J.vieMax * 0.3 && J.vie > 0 && J.rueeT <= 0) {
      J.fioles--; J.boireT = 0.22; G.Son.jouer('boire');
      FX.texte('FIOLE', J.x + J.w / 2, J.y - 8, '#ff4d58', 0.7);
    }
    // ---- Art : maintenir Frappe quand la Ferveur est pleine
    if (E.tenu('frappe')) {
      J.tenuFrappe = (J.tenuFrappe || 0) + dt;
      if (J.tenuFrappe >= 0.4 && !J.artPris && J.ferveur >= coutArt(J) && J.rueeT <= 0) {
        J.artPris = true; J.ferveur -= coutArt(J); J.attaque = null; G.Combat.art(J, jeu);
      }
    } else { J.tenuFrappe = 0; J.artPris = false; }

    // ---- ruée
    if (J.rueeT <= 0 && E.recent('ruee', 0.12) && J.rueeCd <= 0 && J.boireT <= 0 && (J.sol || J.ruees > 0)) {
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
      if (dx) J.face = dx > 0 ? 1 : -1;
      J.rueeDx = dx; J.rueeDy = dy; J.rueeT = K.RUEE_T * (J.classe === 'saignee' ? 1.15 : 1) * (fantome ? 1.25 : 1);
      J.rueeCd = K.RUEE_CD * (1 - Math.min(0.4, J.rpg.recharge)) * (fantome ? 0.5 : 1); J.invuln = Math.max(J.invuln, J.rueeT + 0.06);
      if (!J.sol) J.ruees--;
      J.attaque = null; J.ecrase = false; J.traineT = 0; J.rueeTouches = new Set(); J.coupeT = 0;
      J.rueeX0 = J.x + J.w / 2; J.rueeY0 = J.y + J.h / 2;
      G.Son.jouer('ruee'); E.vibre(12);
      FX.poussiere(J.x + J.w / 2, J.y + J.h, 8, -J.face);
      // éclat de départ : anneau, étincelles projetées vers l'arrière
      const cc = couleurRuee(J);
      FX.anneau(J.rueeX0, J.rueeY0, 2, 14, 0.18, cc);
      for (let k = 0; k < 10; k++) FX.particule(J.rueeX0, J.rueeY0 + (Math.random() - 0.5) * 14, -dx * (120 + Math.random() * 180), -dy * (120 + Math.random() * 180) + (Math.random() - 0.5) * 40, 0.2 + Math.random() * 0.15, cc, 1, FX.EMIS | FX.FROTTE);
    }

    // ---- art (compétence de classe)
    if (E.recent('art', 0.12) && J.ferveur >= coutArt(J) && J.boireT <= 0 && J.rueeT <= 0) {
      E.consommer('art');
      J.ferveur -= coutArt(J);
      G.Combat.art(J, jeu);
    } else if (E.recent('art', 0.12) && J.ferveur < coutArt(J)) { E.consommer('art'); }

    // ---- frappe
    if ((E.recent('frappe', 0.14) || (E.tenu('frappe') && J.tenuFrappe > 0.16)) && J.attaqueCd <= 0 && J.boireT <= 0 && J.rueeT <= 0 && !J.ecrase) {
      E.consommer('frappe');
      G.Combat.frapper(J, jeu);
    }

    if (J.rueeT > 0) {
      J.rueeT -= dt;
      J.vx = J.rueeDx * K.RUEE_V; J.vy = J.rueeDy * K.RUEE_V;
      J.traineT -= dt;
      if (J.coupeT > 0) J.coupeT -= dt;
      if (J.traineT <= 0) { J.traineT = 0.018; FX.traine(image(J), J.x + J.w / 2, J.y + J.h, J.face, 0.24, couleurRuee(J)); }
      // lignes de vitesse
      for (let k = 0; k < 2; k++) FX.particule(J.x + J.w / 2 - J.rueeDx * 6 + (Math.random() - 0.5) * 6, J.y + 3 + Math.random() * (J.h - 4), -J.rueeDx * 60, -J.rueeDy * 60, 0.12, k ? '#ffffff' : couleurRuee(J), 1, FX.EMIS);
      G.Combat.traverser(J, jeu);
      if (J.rueeT <= 0) { J.vx *= 0.65; J.vy = J.rueeDy < 0 ? J.vy * 0.45 : J.vy * 0.3; }
    } else if (J.ecrase) {
      J.vx = 0; J.vy = 560;
    } else {
      // ---- horizontal
      const lent = J.boireT > 0 ? 0.4 : J.attaque && J.sol && J.classe === 'penitent' ? 0.35 : 1;
      const cible = dir * vit * lent;
      let acc;
      if (J.verrou > 0) acc = K.ACC_AIR * 0.35;
      else if (J.sol) acc = dir ? (Math.sign(J.vx) !== dir && J.vx ? K.FREIN_SOL : K.ACC_SOL) : K.FREIN_SOL;
      else acc = dir ? K.ACC_AIR : K.FREIN_AIR;
      J.vx = U.approche(J.vx, cible, acc * dt);
      if (dir && !J.attaque && J.verrou <= 0) J.face = dir;

      // ---- saut
      const murG = J.murG || contact(J, niv, -1), murD = J.murD || contact(J, niv, 1);
      const contreMur = !J.sol && (murG || murD);
      // coyote mural : on peut encore sauter du mur quelques centièmes après l'avoir lâché
      if (contreMur) { J.murCoyote = AIDE.coyoteMur; J.murCote = murG ? 1 : -1; }
      if (E.recent('saut', AIDE.tampon) && J.boireT <= 0) {
        if (J.sol || J.coyote > 0) {
          // bas + saut sur une plateforme : on la traverse (et pas de coyote, sinon le saut repartirait aussitôt)
          if (E.bas && J.sol && J.solTuile === 2) { J.descendre = 0.22; J.y += 1; J.coyote = 0; E.consommer('saut'); }
          else { E.consommer('saut'); sauter(J, K.SAUT); G.Son.jouer('saut'); FX.poussiere(J.x + J.w / 2, J.y + J.h, 5, 0); }
        } else if (contreMur || J.murCoyote > 0) {
          E.consommer('saut');
          const cote = contreMur ? (murG ? 1 : -1) : J.murCote;
          J.murCoyote = 0;
          J.vx = cote * K.MUR_VX; J.vy = -K.MUR_VY; J.sautT = 0; J.face = cote; J.verrou = K.MUR_VERROU;
          J.ruees = 1 + J.mods.ruees; J.sauts = 1 + J.mods.sauts;
          G.Son.jouer('saut'); FX.poussiere(cote > 0 ? J.x : J.x + J.w, J.y + J.h / 2, 6, cote);
        } else if (J.sauts > 0) {
          E.consommer('saut');
          J.sauts--; sauter(J, K.SAUT2); G.Son.jouer('doubleSaut');
          FX.anneau(J.x + J.w / 2, J.y + J.h, 2, 12, 0.2, '#b7abc3');
          FX.poussiere(J.x + J.w / 2, J.y + J.h, 6, 0, '#8a7f98');
        }
      }
      // ---- gravité
      let g = K.GRAV;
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
    if ((J.murG && J.vx < 0) || (J.murD && J.vx > 0)) { if (J.rueeT <= 0) J.vx = 0; }
    if (J.sol) {
      J.coyote = AIDE.coyote; J.sauts = 1 + J.mods.sauts; J.ruees = 1 + J.mods.ruees;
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

  function rebondir(J) {
    J.vy = -K.REBOND; J.sauts = 1 + J.mods.sauts; J.ruees = 1 + J.mods.ruees; J.ecrase = false;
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
    let d = deg * J.D.armure * G.RPG.multRecus(J) * (J.envers ? 1.25 : 1) * (jeu.difficulte || 1);
    J.vie -= d;
    J.riposte = Math.min(J.riposte + d, J.vieMax);
    J.riposteT = 0.9;
    J.blesseT = 0.28; J.invuln = 1.0; J.boireT = 0; J.combo = 0;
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
  }

  function soigner(J, v) { J.vie = Math.min(J.vieMax, J.vie + v); }

  // Frapper un ennemi rend une partie de la vie perdue (riposte) et nourrit la Ferveur
  function aTouche(J, deg) {
    // toucher un adversaire rend la ruée et le saut en l'air
    const rmax = 1 + J.mods.ruees, smax = 1 + J.mods.sauts;
    if (!J.sol && (J.ruees < rmax || J.sauts < smax)) {
      G.Effets.anneau(J.x + J.w / 2, J.y + J.h / 2, 3, 13, 0.16, couleurRuee(J));
      G.Son.jouer('echo', 14);
    }
    J.ruees = Math.max(J.ruees, rmax); J.sauts = Math.max(J.sauts, smax); J.rueeCd = Math.min(J.rueeCd, 0.05);
    if (J.riposte > 0) {
      const gain = Math.min(J.riposte, deg * 0.75 * J.mods.riposte);
      J.vie = Math.min(J.vieMax, J.vie + gain); J.riposte -= gain;
      if (gain > 0.5) G.Effets.ames(J.x + J.w / 2, J.y + 6, 2, '#ff8a5a');
    }
    J.ferveur = Math.min(100, J.ferveur + J.D.ferveur * J.mods.ferveur * J.rpg.ferveur);
    J.frappes++;
  }

  // ---------------------------------------------------------------- image courante
  function image(J) {
    const F = G.RPG.images(J); // le héros, recoloré selon son attribut dominant (évolution)
    if (J.boireT > 0) return F.boire;
    if (J.blesseT > 0) return F.blesse;
    if (J.rueeT > 0) return J.coupeT > 0 ? F.traversee : F.ruee;
    if (J.artT > 0 && J.classe === 'chasseur') return F.tir;
    if (J.artT > 0) return F.frappeHaut;
    if (J.ecrase) return F.frappeBas;
    const A = J.attaque;
    if (A && !A.fin) {
      if (A.dir === 'haut') return F.frappeHaut;
      if (A.dir === 'bas') return F.frappeBas;
      if (J.classe === 'saignee') return F.tir;
      return A.t < A.dur * 0.3 ? F.armer : F.frappe;
    }
    if (J.glisse) return F.mur;
    if (!J.sol) return J.vy < 0 ? F.saut : F.chute;
    if (J.atterrit > 0) return F.atterrit;
    if (Math.abs(J.vx) > 25) {
      const k = Math.floor(J.animT / (0.3 / Math.max(0.8, Math.abs(J.vx) / 120) / 4)) % 4;
      return F['course' + k];
    }
    return Math.floor(J.animT / 0.55) % 2 ? F.repos1 : F.repos0;
  }

  function dessiner(J, ctx, cx, cy, emissif) {
    if (J.mort) return;
    if (!emissif && J.invuln > 0 && J.rueeT <= 0 && Math.floor(J.invuln * 16) % 2) ctx.globalAlpha = 0.45;
    const img = image(J);
    G.Pixel.dessiner(ctx, img, J.x + J.w / 2 - cx, J.y + J.h - cy + 1, J.face, emissif ? 2 : 0);
    ctx.globalAlpha = 1;
    // évolution : yeux qui brillent (rang 8), couronne d'épines (rang 14), dans la couleur de l'attribut dominant
    const c = G.RPG.couleur(J);
    if (emissif && c && J.rueeT <= 0) {
      const hx = Math.round(J.x + J.w / 2 - cx + J.face * 2), hy = Math.round(J.y - cy + 3 + (J.blesseT > 0 ? 1 : 0));
      ctx.fillStyle = c;
      if (J.profil.rang >= 8) { ctx.fillRect(hx, hy + 2, 1, 1); ctx.globalAlpha = 0.35; ctx.drawImage(G.Sprites.lueur(16, c), hx - 16, hy + 2 - 16); ctx.globalAlpha = 1; }
      if (J.profil.rang >= 14) for (let k = -3; k <= 3; k += 2) { ctx.fillRect(hx - J.face * 2 + k, hy - 4, 1, 1); ctx.fillRect(hx - J.face * 2 + k + 1, hy - 5 - (k & 2 ? 1 : 0), 1, 1); }
    }
  }

  G.Joueur = { couleurRuee, K, CLASSES, COUT_ART, coutArt, puissance, creer, placer, maj, blesser, soigner, aTouche, rebondir, image, dessiner, nouvelId: () => idAttaque++ };
})(window.G);
