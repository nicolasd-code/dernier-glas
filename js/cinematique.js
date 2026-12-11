/*
 * Le Dernier Glas : cinématiques d'entrée des gardiens (v2).
 *
 * Une cinématique est une LISTE DE PLANS construite à partir des répliques de R.cinematiques (recit-v2.js) :
 *   entrée      bandes noires et coins assombris, caméra entre les deux personnages, léger zoom ;
 *               le héros, nerveux, tressaille et recule d'un pas.
 *   répliques   la caméra cadre celui qui parle (zoom plus serré), bulle de texte au-dessus de sa tête ;
 *               le héros se raidit quand le gardien crie (texte en capitales : secousse).
 *   chorégraphie le héros fonce, choc des armes (impact frame, étincelles), les deux sont repoussés ; on joue.
 *
 * Le jeu est figé pendant la scène (état 'cine' : ni ennemis ni physique), seul ce module bouge le héros.
 * Toujours passable (Saut, Frappe, Échap, toucher l'écran), désactivable dans Paramètres (Reglages.cinematiques).
 * Interface avec jeu.js : jouer(jeu, cle, {boss, point}, fin), maj(jeu, dt), focus(), zoom(), bandes().
 * Ajouter une scène : des répliques dans R.cinematiques[cle] ; le découpage en plans se fait tout seul.
 * Lot 16 : chaque classe a son mot à elle devant chaque gardien (R.motifs[cle][classe], dit en dernier, juste avant
 * le choc), et une scène à part, le PROLOGUE (début de partie) : la grille du cachot se lève, on jette le héros dans la
 * rue, la grille retombe, le Prieur lui donne l'ordre à travers les barreaux (R.cachot). La grille est jeu.grille.
 */
(function (G) {
  'use strict';
  const U = G.util, FX = G.Effets;

  let C = null; // scène en cours : { plans, i, t, jeu, boss, point, fin, x0, focus, zoom, bandes }

  // Durée de lecture d'une réplique : 1,3 s + 45 ms par caractère, bornée
  const duree = texte => U.clamp(1.3 + texte.length * 0.045, 1.6, 4.2);
  const cri = texte => texte.length > 3 && texte === texte.toUpperCase() && /[A-Z]/.test(texte);

  function construire(cle, classe) {
    if (cle === 'cachot') return construirePrologue(classe);
    const lignes = ((G.Recit.cinematiques && G.Recit.cinematiques[cle]) || []).slice();
    const motif = G.Recit.motifs && G.Recit.motifs[cle] && G.Recit.motifs[cle][classe];
    if (motif) lignes.push({ qui: 'heros', texte: motif });
    const plans = [{ type: 'entree', d: 1.1 }];
    for (const l of lignes) plans.push({ type: 'replique', qui: l.qui, texte: l.texte, d: duree(l.texte) });
    plans.push({ type: 'choregraphie', d: 1.15 });
    plans.push({ type: 'sortie', d: 0.45 });
    return plans;
  }

  // Le prologue : grille qui se lève, héros jeté dehors, grille qui retombe, le Prieur parle derrière les barreaux
  function construirePrologue(classe) {
    const P = G.Recit.cachot, plans = [{ type: 'ouverture', d: 1.3 }, { type: 'jet', d: 0.75 }, { type: 'fermeture', d: 0.9 }, { type: 'apparition', d: 0.7 }];
    for (const t of P.ordre) plans.push({ type: 'replique', qui: 'boss', texte: t, d: duree(t) });
    const h = P.heros[classe];
    if (h) plans.push({ type: 'replique', qui: 'heros', texte: h, d: duree(h), releve: true });
    plans.push({ type: 'replique', qui: 'boss', texte: P.adieu, d: duree(P.adieu) });
    plans.push({ type: 'depart', d: 0.9 });
    return plans;
  }

  // Position (tête) de chaque acteur, en pixels du monde
  function tete(qui) {
    const J = C.jeu.J;
    if (qui === 'heros') return { x: J.x + J.w / 2, y: J.y - 4 };
    const b = C.boss;
    if (b) return { x: b.x + b.w / 2, y: b.y - 6 };
    return { x: C.point.x, y: C.point.y };
  }
  const milieu = () => { const a = tete('heros'), b = tete('boss'); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 20 }; };

  function jouer(jeu, cle, ctx, fin) {
    if (!G.Reglages.lire('cinematiques')) { fin(); return false; }
    const J = jeu.J;
    C = { plans: construire(cle, jeu.classe), i: 0, t: 0, jeu, boss: ctx.boss || null, point: ctx.point || { x: J.x + 120, y: J.y - 40 }, nom: ctx.nom || '', fin, x0: J.x, focus: null, zoom: 1, bandes: 0, passee: false };
    C.cote = Math.sign(tete('boss').x - (J.x + J.w / 2)) || 1;
    J.face = C.cote; J.vx = 0; J.vy = 0; J.attaque = null; J.rueeT = 0;
    C.focus = { x: J.x + J.w / 2, y: J.y };
    if (cle === 'cachot') preparerPrologue(jeu);
    jeu.etat = 'cine';
    document.body.classList.add('en-cine'); // masque annonces et boutons tactiles (css), le cadre reste propre
    G.Entree.relacherTout();
    commencerPlan();
    return true;
  }

  function commencerPlan() {
    const P = C.plans[C.i];
    C.t = 0;
    G.Bulles.cacher('cine');
    if (!P) return terminer();
    if (P.type === 'replique') {
      const h = tete(P.qui), fort = cri(P.texte);
      G.Bulles.dire('cine', P.texte, h.x, h.y - 6, { nom: P.qui === 'heros' ? G.Recit.classes[C.jeu.classe].nom : C.boss ? C.boss.nom : C.nom, style: fort ? 'cri' : 'parole' });
      if (P.qui === 'boss') { if (fort) { FX.secouer(5); G.Son.jouer('cri'); } else G.Son.cloche(98, 0.08, 2); }
      else G.Son.jouer('pas');
    }
    if (P.type === 'entree') G.Son.cloche(82, 0.15, 4);
    if (P.type === 'ouverture') { G.Son.jouer('porte'); G.Son.cloche(70, 0.12, 5); }
    if (P.type === 'fermeture') {
      const Gr = C.jeu.grille; Gr.ouv = 0;
      const x = Gr.x - Gr.cote * 11;
      FX.secouer(9); FX.etincelles(x, Gr.sol - 1, 18, '#ffd27a', 1); FX.etincelles(x, Gr.sol - 1, 10, '#ffffff');
      G.Son.jouer('porte'); G.Son.jouer('bouclier'); G.Son.jouer('choc'); G.Entree.vibre(80);
    }
  }

  // ---------------------------------------------------------------- prologue
  // jeu.grille = { x : bord de la façade côté rue, sol, cote (+1 : façade à gauche, rue à droite), ouv (0 fermée,
  // 1 levée), pretre (0 à 1 : la silhouette et sa lanterne derrière les barreaux) }
  function preparerPrologue(jeu) {
    const Gr = jeu.grille, J = jeu.J;
    C.prologue = true;
    C.porte = Gr.x - Gr.cote * 11;                       // milieu de l'embrasure
    C.chute = Gr.x + Gr.cote * 44;                       // là où le héros retombe
    C.x0 = C.chute - J.w / 2;
    C.cote = -Gr.cote;                                   // le héros, à terre, regarde la grille
    C.point = { x: C.porte, y: Gr.sol - 30 };
    Gr.ouv = 0; Gr.pretre = 0;
    J.cache = true; J.face = Gr.cote;
    J.x = C.porte - J.w / 2; J.y = Gr.sol - J.h; J.sol = true;
    C.focus = { x: (C.porte + C.chute) / 2, y: Gr.sol - 30 };
  }

  function majPrologue(P, J, k) {
    const Gr = C.jeu.grille, sol = Gr.sol - J.h;
    let cible = { x: (C.porte + C.chute) / 2, y: Gr.sol - 24 }, zoom = 1.45;
    switch (P.type) {
      case 'ouverture':
        C.bandes = Math.min(1, C.t / 0.4);
        Gr.ouv = U.clamp((C.t - 0.25) / 0.9, 0, 1) * 0.92; // la herse monte par à-coups
        if (Math.random() < 0.08) FX.secouer(1.5);
        break;
      case 'jet': {
        // poussé dehors d'un coup de hampe : vol bas, roulé, à genoux dans la boue
        J.cache = false; J.face = -Gr.cote;
        const r = Math.min(1, C.t / 0.45);
        J.x = U.lerp(C.porte, C.chute, 1 - Math.pow(1 - r, 2)) - J.w / 2;
        J.y = sol - Math.sin(r * Math.PI) * 12; J.sol = r >= 1;
        J.blesseT = r < 1 ? 1 : 0; J.atterrit = r < 1 ? 0 : 9;
        Gr.hampe = C.t < 0.3 ? Math.sin(C.t / 0.3 * Math.PI) : 0;
        if (r >= 1 && !C.roule) {
          C.roule = true; FX.secouer(4); G.Son.jouer('atterrit'); G.Son.jouer('choc');
          for (let i = 0; i < 10; i++) FX.particule(C.chute, Gr.sol, Gr.cote * (20 + Math.random() * 60), -30 - Math.random() * 50, 0.5, '#3a2a2e', 1, 0);
        }
        break;
      }
      case 'fermeture':
        Gr.hampe = 0; zoom = 1.6;
        cible = { x: C.porte, y: Gr.sol - 22 };
        break;
      case 'apparition':
        Gr.pretre = Math.min(1, C.t / 0.6);
        cible = { x: C.porte * 0.6 + C.chute * 0.4, y: Gr.sol - 24 };
        break;
      case 'replique':
        if (P.releve) { J.atterrit = C.t < 0.35 ? 9 : 0; J.face = -Gr.cote; }
        cible = P.qui === 'heros' ? { x: C.chute * 0.7 + C.porte * 0.3, y: Gr.sol - 22 } : { x: C.porte * 0.7 + C.chute * 0.3, y: Gr.sol - 26 };
        zoom = 1.6;
        G.Bulles.deplacer('cine', P.qui === 'heros' ? C.chute : C.porte, (P.qui === 'heros' ? J.y - 4 : Gr.sol - 34) - 6);
        break;
      case 'depart':
        // le Prieur recule dans le noir, le héros se tourne vers la ville
        Gr.pretre = 1 - k; J.atterrit = 0; J.face = Gr.cote;
        C.bandes = 1 - k; zoom = U.lerp(1.6, 1, k);
        cible = { x: J.x + J.w / 2 + Gr.cote * 40, y: Gr.sol - 40 };
        break;
    }
    return { cible, zoom };
  }

  function terminer() {
    const J = C.jeu.J, fin = C.fin;
    G.Bulles.cacher('cine');
    if (C.prologue) { // passé ou fini : grille fermée, Prieur parti, le héros debout dans la rue
      const Gr = C.jeu.grille;
      Gr.ouv = 0; Gr.pretre = 0; Gr.hampe = 0;
      J.cache = false; J.blesseT = 0; J.atterrit = 0; J.sol = true; J.face = Gr.cote;
      J.x = C.x0; J.y = Gr.sol - J.h;
    }
    J.vx = 0; J.x = U.clamp(J.x, C.x0 - 40, C.x0 + 40);
    C.jeu.etat = 'jeu';
    document.body.classList.remove('en-cine');
    C = null;
    G.Entree.oublier();
    fin();
  }

  function passer() { if (C && !C.passee) { C.passee = true; terminer(); } }

  // ---------------------------------------------------------------- animation
  function maj(jeu, dt) {
    if (!C) return;
    if (G.Entree.prendre('saut', 0.3) || G.Entree.prendre('frappe', 0.3) || G.Entree.prendre('pause', 0.3)) { passer(); return; }
    const P = C.plans[C.i], J = jeu.J;
    C.t += dt;
    const k = Math.min(1, C.t / P.d);
    let cible = milieu(), zoom = 1.3;
    if (C.prologue) ({ cible, zoom } = majPrologue(P, J, k));
    else switch (P.type) {
      case 'entree': {
        C.bandes = Math.min(1, C.t / 0.5);
        zoom = 1 + 0.3 * k;
        // nerveux : tressaille (deux à-coups) puis recule d'un pas
        J.x = C.x0 - C.cote * 6 * U.clamp((C.t - 0.55) / 0.3, 0, 1) + (C.t < 0.5 ? Math.round(Math.sin(C.t * 60)) * 0.6 : 0);
        J.vx = C.t > 0.55 && C.t < 0.85 ? -C.cote * 20 : 0;
        break;
      }
      case 'replique': {
        const h = tete(P.qui);
        cible = { x: h.x * 0.7 + milieu().x * 0.3, y: h.y + 16 };
        zoom = 1.55;
        G.Bulles.deplacer('cine', h.x, h.y - 6);
        // le héros se raidit pendant que le gardien parle : petits tremblements, regard fixe
        if (P.qui === 'boss') J.x = C.x0 - C.cote * 6 + (Math.random() < 0.15 ? (Math.random() - 0.5) * 2 : 0);
        else J.x = C.x0 - C.cote * 6 + C.cote * 4 * Math.min(1, C.t / 0.4); // il avance en parlant
        J.face = C.cote;
        break;
      }
      case 'choregraphie': {
        zoom = 1.3 + 0.4 * Math.sin(Math.min(1, C.t / 0.45) * Math.PI / 2);
        const b = tete('boss'), depart = C.x0 - C.cote * 2;
        const arrivee = depart + C.cote * Math.max(20, Math.min(80, Math.abs(b.x - depart) - 26));
        if (C.t < 0.3) { // élan
          J.x = U.lerp(depart, arrivee, (C.t / 0.3) * (C.t / 0.3)); J.vx = C.cote * 300; J.rueeT = 0.02;
          if (Math.random() < 0.7) FX.traine(G.Joueur.image(J), J.x + J.w / 2, J.y + J.h, J.face, 0.18, G.Joueur.couleurRuee(J));
        } else if (!C.choc) { // choc
          C.choc = true; J.rueeT = 0; J.vx = 0;
          const x = J.x + J.w / 2 + C.cote * 10, y = J.y + J.h / 2;
          FX.impact(0.09, C.boss ? [J, C.boss] : [J]); FX.arreter(0.09);
          FX.etincelles(x, y, 26, '#ffffff', 1.3); FX.etincelles(x, y, 12, '#ffd27a'); FX.anneau(x, y, 3, 30, 0.25, '#ffffff');
          FX.lumiere(x, y, 90, 1, 0.3, '#ffd27a'); FX.secouer(10);
          G.Son.jouer('bouclier'); G.Son.jouer('choc'); G.Entree.vibre(60);
        } else { // repoussé
          const r = U.clamp((C.t - 0.3) / 0.5, 0, 1);
          J.x = U.lerp(arrivee, C.x0 - C.cote * 10, 1 - Math.pow(1 - r, 3)); J.vx = r < 1 ? -C.cote * 80 : 0;
        }
        break;
      }
      case 'sortie':
        C.bandes = 1 - k; zoom = U.lerp(1.3, 1, k);
        break;
    }
    // caméra : glissement doux vers la cible, zoom aussi
    C.focus.x = U.lerp(C.focus.x, cible.x, 1 - Math.exp(-5 * dt));
    C.focus.y = U.lerp(C.focus.y, cible.y, 1 - Math.exp(-5 * dt));
    C.zoom = U.lerp(C.zoom, zoom, 1 - Math.exp(-4 * dt));
    if (C.t >= P.d) { C.i++; commencerPlan(); }
  }

  G.Cinematique = {
    jouer, maj, passer,
    active: () => !!C,
    focus: () => (C ? C.focus : null),
    zoom: () => (C ? C.zoom : 1),
    bandes: () => (C ? C.bandes : 0)
  };
})(window.G);
