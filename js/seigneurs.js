/*
 * Le Dernier Glas : les Seigneurs (lot 24, version 6). Ce qui fait d'un gardien un boss, pour les sept à la fois.
 * Playtest de la 4.1 : « des boss plus impressionnants, de vraies mécaniques, de vrais caractères, de belles
 * cinématiques, des musiques uniques, des phases ; et toujours pouvoir lui faire mal à élan 5, même quand il est
 * invulnérable, et même lui sera choqué ».
 *
 *  - FICHES : titre, surnom, péché, échelle (gigantisme), morceau, seuils de phase, répliques et garde de chaque boss.
 *  - Garde : le boss est intouchable pendant l'éveil, les transitions de phase et ses états propres (garde(b)).
 *    Un coup ordinaire rebondit (« INTOUCHABLE »). À élan 5 ou plus, le coup PERCE la garde.
 *  - Choqué : tout coup à élan 5 ou plus (une fois toutes les CHOC_CD secondes) laisse le boss sidéré : « ?! », il en
 *    tombe s'il volait, il bafouille une réplique, le héros se moque, et il prend une fois et demie les dégâts.
 *  - Répliques en combat : il se moque quand il blesse le héros, il râle quand il prend un gros coup, il crie en
 *    changeant de phase, il a un dernier mot ; le héros répond (par classe ; le Pénitent par gestes).
 *  - Transition de phase : scène courte sans couper le jeu (boss intouchable, caméra sur lui, débris du plafond).
 *  - Carte-titre : nom et surnom en grand à l'entrée en combat ; mort ralentie avec dernier mot.
 * Interface avec boss.js : fiche(type), creer(b), garde(b), frapper(jeu, b, deg) (renvoie le facteur de dégâts, 0 si
 * paré), transition(jeu, b, p), maj(jeu, b, dt) (vrai si l'état commun a pris la main), mourir(jeu, b), dessiner(...).
 * Avec jeu.js : debut(jeu, b) (carte-titre et musique), focus(), heroBlesse(jeu).
 */
(function (G) {
  'use strict';
  const U = G.util, FX = G.Effets;
  const CHOC_CD = 5;      // secondes entre deux « choqué » (sinon un héros à élan 5 l'assommerait sans fin)
  const CHOC_T = 1.6;     // durée du choc ; la fenêtre de dégâts ×1,5 dure autant
  const TRANSITION_T = 2.0;

  // ---------------------------------------------------------------- les fiches
  const FICHES = {
    bouc: {
      titre: 'Maître Ansel', surnom: 'le Bouc du Bûcher', peche: 'Crédulité', echelle: 2.4, morceau: 'deferlante-impie',
      garde: b => b.etat === 'brasier' || b.etat === 'brasierArmer',
      dit: {
        moque: ['Ça te brûle ? J’ai un onguent.', 'Un sou la guérison !', 'Tu y as cru, hein ?', 'Approchez, approchez !'],
        aie: ['Mes cornes !', 'Remboursez-moi !', 'Ça, c’est pas dans le contrat !'],
        garde: ['Le feu me protège, mécréant !', 'Touche pas, ça brûle !'],
        choque: ['Mais… je brûlais ! Comment ?!', 'Hé ! On ne touche pas la marchandise !', 'C’était… une offre limitée…'],
        phase2: 'LE BÛCHER S’ALLUME !', phase3: 'TOUT DOIT BRÛLER ! TOUT EST EN SOLDE !',
        mort: 'Remboursé… intégralement…'
      }
    },
    sonneur: {
      titre: 'Frère Aldric', surnom: 'le Sonneur Pendu', peche: 'Obéissance', echelle: 2.4, morceau: 'boss-9',
      garde: b => b.etat === 'glas' || b.etat === 'glasArmer',
      dit: {
        moque: ['Dong.', 'Tu entends ? Elle sonne pour toi.', 'Quarante ans, et toujours en rythme.'],
        aie: ['Ma corde !', 'Pas la cloche !', 'Mes oreilles saignent déjà, merci.'],
        garde: ['La cloche couvre tout. Même toi.'],
        choque: ['Tu… tu as sonné plus fort que moi ?!', 'On n’interrompt pas le glas !', 'Hein ?! Quoi ? J’entends plus rien !'],
        phase2: 'LE CLOCHER TOUT ENTIER !', phase3: 'QU’ELLES SONNENT TOUTES !',
        mort: '… enfin… le silence…'
      }
    },
    avare: {
      titre: 'Le Trésorier', surnom: 'des Ossuaires', peche: 'Avarice', echelle: 2.2, morceau: 'balle-d-argent',
      garde: b => b.etat === 'obolesArmer' || b.etat === 'chainesArmer',
      dit: {
        moque: ['Ça fera trois échos.', 'Inscrit au registre.', 'Payé. Merci.', 'Intérêts composés !'],
        aie: ['Mes comptes !', 'Une erreur de calcul !', 'Ça va vous coûter cher !'],
        garde: ['Mes pièces me protègent.', 'On ne frappe pas un créancier.'],
        choque: ['Ce n’était… pas… budgété ?!', 'Neuf cent… quoi ? J’ai perdu le fil !', 'Remboursez la différence !'],
        phase2: 'QUE TOUT SE PAIE !', phase3: 'JE PRENDS TOUT ! MÊME TES OS !',
        mort: 'Le compte… n’est pas… rond…'
      }
    },
    destrier: {
      titre: 'Le Destrier', surnom: 'du Batelier', peche: 'Colère', echelle: 2, morceau: 'marteau-du-berserker',
      garde: b => b.etat === 'cabreArmer',
      dit: {
        moque: ['(il hennit, ravi)', '(il piaffe en te regardant)', 'HIII-HI-HI !'],
        aie: ['(il hennit de rage)', 'HRRRN !'],
        garde: ['(il se cabre : rien ne passe)'],
        choque: ['(ses yeux lui sortent de la tête)', '(il s’assoit comme un chien, sidéré)', 'HIIIIIN ?!'],
        phase2: 'HHHRRRAAAH !', phase3: '(le fleuve répond à son cri)',
        mort: '(il regarde le fleuve, et se couche)'
      }
    },
    heresiarque: {
      titre: 'Sœur Ysolde', surnom: 'l’Hérésiarque', peche: 'Hérésie', echelle: 2.2, morceau: 'boss-8',
      garde: b => b.etat === 'chante' || b.etat === 'croixArmer',
      dit: {
        moque: ['Pénitence !', 'Agenouille-toi.', 'Je t’avais prévenu.', 'C’était écrit. Page neuf.'],
        aie: ['Blasphème !', 'Mes ailes !', 'Tu n’as pas le droit !'],
        garde: ['Ma foi me garde.', 'On n’interrompt pas une prière.'],
        choque: ['Ce n’était dans aucun livre !', 'Hérésie ! Une vraie, cette fois !', 'Je… je dois relire mes notes ?!'],
        phase2: 'J’AI DOUTÉ. PLUS JAMAIS !', phase3: 'QUE LA LUMIÈRE TE JUGE !',
        mort: 'J’avais raison… laissez-le mourir…'
      }
    },
    veuve: {
      titre: 'La Veuve', surnom: 'à la Lanterne', peche: 'Désespoir', echelle: 2.2, morceau: 'monolithe',
      // à sa corde, elle ne craint rien tant qu'elle ne s'arrête pas pour respirer
      garde: b => !b.libre && b.etat !== 'souffle',
      dit: {
        moque: ['Reste.', 'Encore un pour ma collection.', 'Tu lui ressembles, quand tu souffres.'],
        aie: ['Pas le visage !', 'Ma lanterne !', 'Tu es comme lui.'],
        garde: ['La corde me tient. Pas toi.', 'Attends que je respire, malpoli.'],
        choque: ['Tu… tu as couru… pour moi ?!', 'Même lui n’allait pas si vite…', 'Oh. Oh ! Ooh…'],
        phase2: 'JE LÂCHE LA CORDE !', phase3: 'RESTEZ TOUS AVEC MOI !',
        mort: 'Je le vois… il m’attend…'
      }
    },
    agonisant: {
      titre: 'L’Agonisant', surnom: 'le Dieu qui saigne', peche: 'Agonie', echelle: 2.4, morceau: 'boss-10', morceau3: 'thrash-plutonien',
      garde: b => b.etat === 'larmes' || b.etat === 'regard',
      dit: {
        moque: ['SOUFFRE AVEC MOI.', 'TU SAIGNES. BIEN.', 'BOIS.'],
        aie: ['ENCORE ?', 'MILLE ANS… ET ÇA ?', 'AÏE.'],
        garde: ['ON NE TOUCHE PAS UN DIEU.'],
        choque: ['UN MORTEL… PLUS RAPIDE QUE MOI ?!', 'QUOI ?! MÊME PAS MAL… SI. UN PEU.', 'JE N’AVAIS PAS PRÉVU ÇA. JE PRÉVOIS TOUT.'],
        phase2: 'JE M’ÉVEILLE.', phase3: 'J’AI FAIM !',
        mort: 'ACHÈVE… OU SONNE…'
      }
    }
  };
  const SEUILS = [0.66, 0.33];

  // Le héros répond. Le Pénitent n'a plus de langue : des gestes.
  const HEROS = {
    choque: {
      chasseur: ['Surprise.', 'Tu comptais finir ta phrase ?', 'Cinq fois plus vite, mon grand.', 'Tu as vu un fantôme ? Non. Moi.'],
      saignee: ['Oh, la tête qu’il fait ! Je note.', 'Ne bouge pas, j’examine.', 'Pupilles dilatées. Excellent.'],
      fossoyeuse: ['C’est la tête qu’ils font tous, avant le trou.', 'Facturé.', 'Ça, c’était gratuit.'],
      penitent: ['(il lui tapote la joue)', '(il mime : « bouh ! »)', '(il lui fait un clin d’œil)']
    },
    garde: {
      chasseur: ['Bon. Plus vite, alors.', 'Tu te caches ? J’accélère.'],
      saignee: ['Une carapace. J’adore les carapaces.'],
      fossoyeuse: ['Ça se creuse, une garde. Faut de l’élan.'],
      penitent: ['(il recule, prend son élan, et sourit)']
    },
    phase: {
      chasseur: ['Il se fâche. Mignon.', 'Deuxième service ? Volontiers.', 'Ah, enfin du sérieux.'],
      saignee: ['Il change de couleur. Intéressant.', 'Ça s’aggrave. Parfait.'],
      fossoyeuse: ['Plus il gesticule, plus le trou est grand.', 'Je rallonge la pelle.'],
      penitent: ['(il regarde une montre imaginaire)', '(il bâille, puis craque ses doigts)']
    },
    mort: {
      chasseur: ['Suivant.', 'Et ça se disait seigneur.', 'Même pas transpiré.'],
      saignee: ['Diagnostic : mort.', 'Je garde un morceau, pour plus tard.'],
      fossoyeuse: ['Un de plus. Je mets ça sur ta note.', 'Pelle, trou, rideau.'],
      penitent: ['(il salue, très bas, avec ironie)', '(il fait le signe de croix… à l’envers)']
    }
  };

  const fiche = type => FICHES[type] || null;
  const hasard = l => l[Math.floor(Math.random() * l.length)];
  const cri = s => s.length > 3 && s === s.toUpperCase() && /[A-ZÀ-Ý]/.test(s);

  // ---------------------------------------------------------------- paroles
  let focusT = 0, focusB = null;
  function dire(b, texte, duree) {
    if (!texte || !G.Bulles) return;
    const F = fiche(b.type);
    G.Bulles.dire('seigneur', texte, b.x + b.w / 2, b.y - 4, { style: cri(texte) ? 'cri' : 'parole', nom: F ? F.titre : b.nom, duree: duree || U.clamp(1.4 + texte.length * 0.05, 1.8, 3.6) });
    b.parleT = (duree || 2.4) + 1.2;
  }
  function parler(b, cle, chance) {
    const F = fiche(b.type);
    if (!F || b.mort || (b.parleT || 0) > 0 || (chance !== undefined && Math.random() > chance)) return;
    const l = F.dit[cle];
    if (!l) return;
    dire(b, Array.isArray(l) ? hasard(l) : l);
  }
  function heros(jeu, cle, delai) {
    const J = jeu.J, L = HEROS[cle] && HEROS[cle][J.classe];
    if (!L || !G.Bulles || !G.Reglages.lire('cris')) return;
    const texte = hasard(L);
    const go = () => { if (!J.mort) G.Bulles.dire('heros-seigneur', texte, J.x + J.w / 2, J.y - 6, { style: 'parole', duree: U.clamp(1.4 + texte.length * 0.05, 1.8, 3.2) }); };
    if (delai) jeu.retards.push({ t: delai, f: go }); else go();
  }

  // ---------------------------------------------------------------- naissance, carte-titre, musique
  function creer(b) {
    const F = fiche(b.type);
    b.E = (F && F.echelle) || 1;
    b.chocCd = 0; b.parleT = 0; b.gardeT = 0;
    if (b.E !== 1) {
      const cx = b.x + b.w / 2, bas = b.y + b.h;
      b.w = Math.round(b.w * b.E); b.h = Math.round(b.h * b.E);
      b.x = cx - b.w / 2; b.y = bas - b.h;
    }
  }
  function debut(jeu, b) {
    const F = fiche(b.type);
    G.Son.musique(F && F.morceau ? 'boss:' + b.type : 'boss');
    carte(b, jeu.zone);
  }
  function carte(b, zone) {
    const F = fiche(b.type), el = document.getElementById('carte-seigneur');
    if (!el || !F) return;
    const Z = G.Recit.zones && G.Recit.zones[zone];
    el.querySelector('.cs-nom').textContent = F.titre;
    el.querySelector('.cs-surnom').textContent = F.surnom;
    el.querySelector('.cs-peche').textContent = (Z ? Z.nom + ' · ' : '') + F.peche;
    el.hidden = true; void el.offsetWidth; el.hidden = false;
    clearTimeout(carte.t); carte.t = setTimeout(() => { el.hidden = true; }, 3600);
    G.Son.jouer('gong'); FX.secouer(6);
  }

  // ---------------------------------------------------------------- garde et choc
  function garde(b) {
    if (b.etat === 'eveil' || b.etat === 'transition') return true;
    if (b.etat === 'choque') return false;
    const F = fiche(b.type);
    return !!(F && F.garde && F.garde(b));
  }
  // Facteur des dégâts d'un coup du héros : 0 (paré par la garde), 1, ou plus. S'occupe du choc et des répliques.
  function frapper(jeu, b, deg) {
    const J = jeu.J, cinq = G.Joueur.palier(J) >= 5, cx = b.x + b.w / 2;
    if (garde(b) && !cinq) {
      if ((b.gardeT || 0) <= 0) {
        b.gardeT = 0.5;
        FX.texte('INTOUCHABLE', cx, b.y - 10, '#c8c8d8', 0.7); FX.etincelles(cx, b.y + b.h / 2, 10, '#fff6d8');
        G.Son.jouer('bouclier'); FX.arreter(0.03);
        if (!b.gardeDit) { b.gardeDit = true; parler(b, 'garde'); heros(jeu, 'garde', 1.4); }
      }
      J.vx = -J.face * 180; J.rueeT = 0;
      return 0;
    }
    if (cinq && b.etat !== 'eveil' && b.etat !== 'transition' && b.chocCd <= 0) { choquer(jeu, b); return 1.5; }
    if (cinq && garde(b)) { FX.texte('PERCÉ !', cx, b.y - 10, '#ffd27a', 0.7); return 1; }
    if ((deg >= 40 || J.etape === 3) && Math.random() < 0.5) parler(b, 'aie');
    return 1;
  }
  function choquer(jeu, b) {
    const J = jeu.J, cx = b.x + b.w / 2;
    b.chocCd = CHOC_CD; b.etat = 'choque'; b.t = CHOC_T; b.epuise = CHOC_T; b.elan = false; b.alerte = 0; b.jet = null;
    if (b.rayon) b.rayon = null;
    FX.texte('CHOQUÉ', cx, b.y - 22, '#ff4d58', 1.3);
    FX.impact(0.12, [J, b]); FX.arreter(0.16); FX.ralentir(0.35, 0.5); FX.secouer(10); FX.flash('#ffffff', 0.18);
    FX.etincelles(cx, b.y + b.h / 2, 24, '#ffd27a', 1.4);
    G.Son.jouer('gong'); G.Son.jouer('hurlement', 0.6); G.Entree.vibre(80);
    b.parleT = 0; parler(b, 'choque');
    heros(jeu, 'choque', 1.1);
    if (G.Style && G.Style.ajouter) G.Style.ajouter(jeu, 'choque', cx, b.y);
  }

  // ---------------------------------------------------------------- phases
  function seuils(b) { return (fiche(b.type) && fiche(b.type).seuils) || SEUILS; }
  function transition(jeu, b, p) {
    const A = b.arene, cx = b.x + b.w / 2;
    b.etat = 'transition'; b.t = TRANSITION_T; b.elan = false; b.alerte = 0; b.jet = null; b.vx = 0; b.rayon = null;
    focusB = b; focusT = 1.3;
    // les projectiles ennemis s'éteignent : la scène est lisible, et on ne meurt pas d'un tir resté en l'air
    for (const q of jeu.projectiles) if (q.camp === 'e' || q.type === 'marque') q.mort = true;
    b.parleT = 0; parler(b, 'phase' + p);
    heros(jeu, 'phase', 1.6);
    // l'arène répond : le plafond lâche des pierres (marquées au sol), plus nombreuses à chaque phase
    if (A) for (let k = 0; k < 3 + p * 2; k++) {
      const x = A.x0 + 24 + Math.random() * (A.x1 - A.x0 - 48), t = 0.6 + k * 0.14;
      jeu.projectiles.push({ type: 'marque', x, y: A.sol - 2, vx: 0, vy: 0, r: 8, vie: t + 0.35, vie0: t + 0.35, camp: 'n', deg: 0, touches: new Set() });
      jeu.projectiles.push({ type: 'eboulis', x, y: A.haut + 6, vx: 0, vy: 0, r: 6, h: 10, vie: t + 2, vie0: t + 2, attente: t, deg: 16, camp: 'e', gardien: true, chute: true, actif: false, touches: new Set(), persiste: true, traverse: true,
        alActif: q => { q.vy = 420; } });
    }
    FX.secouer(12); FX.flash('#ffffff', 0.2); G.Son.jouer('gong'); G.Son.jouer('explose', 0.5);
    for (let k = 0; k < 18; k++) FX.particule(cx + (Math.random() - 0.5) * b.w, b.y + Math.random() * b.h, (Math.random() - 0.5) * 120, -60 - Math.random() * 120, 0.8, p >= 3 ? '#ff4d58' : '#ffd27a', 1, FX.EMIS);
    if (p >= 3) { b.vit = (b.vit || 1) * 1.15; b.rage = true; const F = fiche(b.type); if (F && F.morceau3) G.Son.musique('boss:' + b.type + ':3'); }
    if (G.Mondes) G.Mondes.transition(jeu, b, p); // lot 25 : le monde du gardien s'abîme d'une phase à l'autre
  }

  // ---------------------------------------------------------------- mise à jour commune
  // Vrai si l'état commun (choc, transition) a pris la main : le boss ne joue pas son propre tour.
  // ---------------------------------------------------------------- lot 25 : la fenêtre de combat
  // L'arène fait la taille d'un niveau (quatre écrans) : le gardien ne reste pas planté au milieu. Il se bat dans une
  // fenêtre de FEN pixels qui suit le héros, bornée par la vraie arène ; elle remplace l'arène dans son code (b.arene),
  // la vraie reste dans b.arene.vraie. Ses bords ne sont pas des murs : on ne s'y assomme pas (gardiens.js, murVrai).
  // Le plafond de la fenêtre monte avec le héros quand il grimpe aux étages (éboulis, cloches et vols le suivent).
  const FEN = 32 * 16, MARGE_H = 15 * 16;
  function fenetre(A, jeu) {
    const Z = { vraie: A, m: A.m, boss: A.boss, solRang: A.solRang, x0: A.x0, x1: A.x1, sol: A.sol, haut: Math.max(A.haut, A.sol - MARGE_H) };
    const J = jeu && jeu.J;
    // au début, la fenêtre s'ouvre devant le héros, vers le cœur de l'arène
    if (J) { const hx = J.x + J.w / 2, c = (A.x0 + A.x1) / 2; centrer(Z, hx + Math.sign(c - hx) * FEN * 0.25); }
    return Z;
  }
  function centrer(Z, c) {
    const A = Z.vraie;
    if (A.x1 - A.x0 <= FEN + 2 * 16) { Z.x0 = A.x0; Z.x1 = A.x1; return; } // petite arène : toute l'arène
    c = U.clamp(c, A.x0 + FEN / 2, A.x1 - FEN / 2);
    Z.x0 = c - FEN / 2; Z.x1 = c + FEN / 2;
  }
  function majFenetre(jeu, b, dt) {
    const Z = b.arene; if (!Z || !Z.vraie || !jeu.J) return;
    const J = jeu.J, hx = J.x + J.w / 2, c = (Z.x0 + Z.x1) / 2, marge = FEN * 0.2;
    if (hx > c + marge) centrer(Z, hx - marge); else if (hx < c - marge) centrer(Z, hx + marge);
    const A = Z.vraie, cible = U.clamp(J.y + J.h - MARGE_H, A.haut, A.sol - MARGE_H);
    Z.haut = U.lerp(Z.haut, cible, Math.min(1, dt * 2));
  }

  function maj(jeu, b, dt) {
    majFenetre(jeu, b, dt);
    if (G.Mondes) G.Mondes.maj(jeu, b, dt); // lot 25 : l'arène réagit à l'état du gardien
    if (b.chocCd > 0) b.chocCd -= dt;
    if (b.parleT > 0) b.parleT -= dt;
    if (b.gardeT > 0) b.gardeT -= dt;
    if (G.Bulles) G.Bulles.deplacer('seigneur', b.x + b.w / 2, b.y - 4);
    if (b.etat !== 'choque' && b.etat !== 'transition') return false;
    const A = b.arene;
    b.t -= dt;
    if (b.etat === 'choque') {
      // il en tombe (sauf la Veuve, que sa corde retient), il tremble
      const corde = b.type === 'veuve' && !b.libre;
      if (!corde) {
        b.vy = (b.vy || 0) + 1400 * dt; b.y += b.vy * dt;
        if (b.y + b.h >= A.sol) { if (b.vy > 300) { FX.poussiere(b.x + b.w / 2, A.sol, 14, 0); FX.secouer(5); G.Son.jouer('ecrase', 0.6); } b.y = A.sol - b.h; b.vy = 0; }
      }
      b.vx *= Math.pow(0.02, dt); b.x += b.vx * dt;
      if (Math.random() < dt * 6) FX.particule(b.x + b.w / 2 + (Math.random() - 0.5) * b.w * 0.6, b.y + 4, (Math.random() - 0.5) * 40, -50, 0.5, '#9ad8ff', 1, 0); // gouttes de sueur
    } else {
      // transition : il se redresse au milieu de l'arène, intouchable
      const vol = b.vole || b.type === 'agonisant';
      if (vol && b.type !== 'veuve') { b.x = U.lerp(b.x, (A.x0 + A.x1) / 2 - b.w / 2, dt * 2); b.y = U.lerp(b.y, A.sol - b.h - 110, dt * 2); }
      else if (b.y + b.h < A.sol && !(b.type === 'veuve' && !b.libre)) { b.vy = (b.vy || 0) + 1220 * dt; b.y = Math.min(A.sol - b.h, b.y + b.vy * dt); }
      if (Math.random() < dt * 20) FX.particule(b.x + Math.random() * b.w, b.y + b.h, (Math.random() - 0.5) * 30, -90, 0.6, b.rage ? '#ff4d58' : '#ffd27a', 1, FX.EMIS);
    }
    if (b.t <= 0) {
      b.vy = 0;
      b.etat = G.Boss.TYPES[b.type] ? 'repos' : b.type === 'sonneur' ? 'idle' : 'flotte';
      b.t = 0.35;
    }
    return true;
  }

  // ---------------------------------------------------------------- mort
  function mourir(jeu, b) {
    if (G.Mondes) G.Mondes.mourir(jeu, b);
    const x = b.x + b.w / 2, y = b.y - 4, F = fiche(b.type);
    focusB = { x: x - 0.5, y: b.y, w: 1, h: b.h }; focusT = 1.6;
    if (F && G.Bulles) G.Bulles.dire('seigneur', F.dit.mort, x, y, { style: cri(F.dit.mort) ? 'cri' : 'parole', nom: F.titre, duree: 3.2 });
    if (b.type !== 'agonisant') heros(jeu, 'mort', 1.9);
  }

  // Le héros blessé pendant un combat de boss : le boss se moque (pas à chaque fois)
  function heroBlesse(jeu) {
    const b = jeu.boss;
    if (b && !b.mort && b.etat !== 'eveil') parler(b, 'moque', 0.7);
    if (b && G.Mondes) G.Mondes.blesse(jeu, b);
  }

  // Caméra : un court instant sur le boss (transition, mort)
  function focus() {
    if (focusT <= 0 || !focusB) return null;
    return { x: focusB.x + focusB.w / 2, y: focusB.y + focusB.h / 2 };
  }
  function majFocus(dt) { if (focusT > 0) focusT -= dt; }

  // ---------------------------------------------------------------- dessin (par-dessus le boss)
  function dessiner(b, ctx, cx, cy, couche) {
    if (couche === 0 && G.Mondes) G.Mondes.dessiner(G.Jeu, b, ctx, cx, cy);
    if (couche !== 1 || b.mort) return;
    const x = Math.round(b.x + b.w / 2 - cx), t = b.anim;
    if (garde(b) && b.etat !== 'eveil') {
      // la garde : un halo pâle qui palpite autour du boss
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 9);
      ctx.strokeStyle = b.etat === 'transition' ? '#ffd27a' : '#c8c8e8'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, Math.round(b.y + b.h / 2 - cy), b.w / 2 + 6, b.h / 2 + 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (b.etat === 'choque') {
      // « ?! » énorme, qui sautille
      // à côté de la tête (au-dessus, il y a sa bulle)
      const y = Math.round(b.y - cy + 2 - Math.abs(Math.sin(t * 10)) * 5), xx = x + Math.round(b.w / 2) + 4;
      G.Pixel.texte(ctx, '?!', xx + 1, y + 1, '#13120f', 'g', 3);
      G.Pixel.texte(ctx, '?!', xx, y, (t * 8 | 0) % 2 ? '#ffd27a' : '#ff4d58', 'g', 3);
    }
    if (b.rage && Math.random() < 0.3) FX.particule(b.x + Math.random() * b.w, b.y + b.h * 0.3 + Math.random() * b.h * 0.7, 0, -40, 0.4, '#ff4d58', 1, FX.EMIS);
  }
  function dessinerProjectile(p, ctx, x, y) {
    if (p.type !== 'eboulis') return G.Mondes ? G.Mondes.dessinerProjectile(p, ctx, x, y) : false;
    if (p.actif === false) return true;
    ctx.fillStyle = '#3a3238'; ctx.fillRect(x - 5, y - 5, 10, 10);
    ctx.fillStyle = '#5a5058'; ctx.fillRect(x - 4, y - 5, 6, 4);
    ctx.fillStyle = '#1e181c'; ctx.fillRect(x + 1, y + 1, 4, 4);
    if (Math.random() < 0.3) FX.particule(p.x, p.y - 5, (Math.random() - 0.5) * 20, -10, 0.3, '#5a5058', 1, 0);
    return true;
  }

  G.Seigneurs = { FICHES, HEROS, SEUILS, CHOC_CD, FEN, fenetre, majFenetre, fiche, creer, debut, carte, garde, frapper, choquer, seuils, transition, maj, mourir, heroBlesse, focus, majFocus, dessiner, dessinerProjectile, dire, parler };
})(window.G);
