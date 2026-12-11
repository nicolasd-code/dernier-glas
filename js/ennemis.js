/*
 * Le Dernier Glas : les ennemis ordinaires. Chaque attaque est annoncée (élan + reflet rouge + son) pour que
 * l'esquive soit toujours possible : la difficulté vient du nombre et du rythme, jamais de la surprise.
 * États communs : patrouille, chasse, armer (élan), frappe, repos, etourdi.
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, FX = G.Effets, M = G.Monde;

  const DEFS = {
    fievreux: { w: 10, h: 20, vie: 24, deg: 15, vit: 30, course: 80, echos: 8 },
    torche: { w: 10, h: 20, vie: 26, deg: 16, vit: 30, course: 84, echos: 9, lumiere: 40 },
    bete: { w: 20, h: 12, vie: 30, deg: 18, vit: 50, course: 128, echos: 12 },
    corbeau: { w: 10, h: 7, vie: 9, deg: 12, vole: true, echos: 6 },
    pleureuse: { w: 12, h: 18, vie: 22, deg: 14, vole: true, fantome: true, echos: 12 },
    porteCloche: { w: 14, h: 20, vie: 55, deg: 20, vit: 34, course: 40, echos: 18, bouclier: true },
    pelerin: { w: 10, h: 19, vie: 9, deg: 24, vit: 50, course: 102, echos: 8, lumiere: 34 },
    gargouille: { w: 12, h: 12, vie: 32, deg: 14, fixe: true, echos: 14 },
    ombre: { w: 10, h: 13, vie: 14, deg: 14, vole: true, fantome: true, echos: 4 },
    // v2 : ennemis des cercles 4 à 6. Ils réutilisent une intelligence existante (ia) avec d'autres réglages et une
    // silhouette recolorée (sprites.js) : de nouveaux rythmes sans nouveau code de comportement.
    noye: { w: 10, h: 20, vie: 40, deg: 18, vit: 22, course: 62, echos: 12, ia: 'fievreux' },        // lent, encaisse
    damne: { w: 10, h: 20, vie: 30, deg: 20, vit: 36, course: 96, echos: 12, lumiere: 44, ia: 'torche' }, // brûle
    harpie: { w: 10, h: 7, vie: 18, deg: 16, vole: true, echos: 10, ia: 'corbeau' }                    // pique plus fort
  };
  // Tirages par cercle : [type, poids]. E = au sol, F = volants. Chaque cercle introduit au plus une nouveauté.
  const POOLS = {
    E: {
      1: [['fievreux', 4], ['torche', 3], ['bete', 2], ['pelerin', 2]],
      2: [['fievreux', 3], ['porteCloche', 3], ['pelerin', 2], ['bete', 1]],
      3: [['bete', 3], ['porteCloche', 2], ['pelerin', 3], ['fievreux', 2]],
      4: [['noye', 4], ['bete', 2], ['porteCloche', 2], ['pelerin', 1]],                 // le Fleuve Pourpre
      5: [['damne', 4], ['pelerin', 3], ['porteCloche', 2], ['bete', 1]],                // la Cité de Dis
      6: [['bete', 3], ['noye', 2], ['damne', 2], ['porteCloche', 2]],                  // le Bois des Pendus
      7: [['bete', 3], ['porteCloche', 3], ['damne', 2], ['pelerin', 2]]                 // la Gorge du Dieu
    },
    F: {
      1: [['corbeau', 1]], 2: [['pleureuse', 2], ['corbeau', 1]], 3: [['pleureuse', 2], ['corbeau', 1]],
      4: [['pleureuse', 2], ['corbeau', 2]], 5: [['harpie', 1], ['pleureuse', 2]], 6: [['harpie', 3], ['ombre', 1]],
      7: [['pleureuse', 2], ['ombre', 1], ['harpie', 2]]
    }
  };

  function creer(type, x, y, zone, rng, elite) {
    const D = DEFS[type];
    const k = 1 + 0.15 * (zone - 1); // v2 : sept cercles, la montée en niveau du héros suit
    const e = {
      type, D, x: x - D.w / 2, y: y - D.h, w: D.w, h: D.h, vx: 0, vy: 0, face: rng() < 0.5 ? -1 : 1,
      vie: Math.round(D.vie * k * (elite ? 1.9 : 1) * (G.Reglages ? G.Reglages.difficulte().vieE : 1)), vieMax: 0, deg: D.deg * (1 + 0.08 * (zone - 1)) * (elite ? 1.25 : 1),
      etat: 'patrouille', t: rng() * 2, flash: 0, etourdi: 0, brise: 0, elite: !!elite, mort: false, sol: false,
      x0: x, y0: y, anim: rng() * 3, alerte: 0, touche: 0, aggro: false, phase: rng() * 6.28, cd: 1 + rng() * 1.5
    };
    e.vieMax = e.vie;
    return e;
  }

  function centre(e) { return [e.x + e.w / 2, e.y + e.h / 2]; }
  function versJoueur(e, J) { return (J.x + J.w / 2) - (e.x + e.w / 2); }
  function armer(e, t) { e.etat = 'armer'; e.t = t; e.alerte = 0.3; G.Son.jouer('elan'); }

  // ---------------------------------------------------------------- intelligences
  function marcheur(e, dt, jeu, opts) {
    const J = jeu.J, niv = jeu.niv;
    const dx = versJoueur(e, J), dy = (J.y + J.h) - (e.y + e.h);
    const voit = Math.abs(dx) < (opts.vue || 150) && Math.abs(dy) < 56 && !J.mort;
    if (voit) e.aggro = true;
    if (Math.abs(dx) > 260) e.aggro = false;
    switch (e.etat) {
      case 'patrouille':
        e.vx = e.face * e.D.vit;
        if (!M.solDevant(niv, e, e.face) || M.murDevant(niv, e, e.face)) e.face = -e.face;
        if (e.aggro) e.etat = 'chasse';
        break;
      case 'chasse': {
        e.face = dx > 0 ? 1 : -1;
        const devant = M.solDevant(niv, e, e.face) && !M.murDevant(niv, e, e.face);
        e.vx = devant && Math.abs(dx) > (opts.portee || 26) * 0.6 ? e.face * e.D.course : 0;
        e.cd -= dt;
        if (Math.abs(dx) < (opts.portee || 30) && Math.abs(dy) < 30 && e.cd <= 0) { armer(e, opts.elan || 0.4); e.vx = 0; }
        if (!e.aggro) e.etat = 'patrouille';
        break;
      }
      case 'armer':
        e.vx = U.approche(e.vx, 0, 900 * dt);
        e.t -= dt;
        if (e.t <= 0) { e.etat = 'frappe'; e.t = opts.frappe || 0.2; opts.surFrappe && opts.surFrappe(e, jeu); }
        break;
      case 'frappe':
        e.t -= dt;
        if (opts.pendantFrappe) opts.pendantFrappe(e, dt, jeu);
        if (e.t <= 0) { e.etat = 'repos'; e.t = opts.repos || 0.5; e.cd = 0.3 + Math.random() * 0.6; }
        break;
      case 'repos':
        e.vx = U.approche(e.vx, 0, 700 * dt);
        e.t -= dt; if (e.t <= 0) e.etat = 'chasse';
        break;
    }
  }

  const IA = {
    fievreux(e, dt, jeu) {
      marcheur(e, dt, jeu, {
        portee: 34, elan: 0.42, frappe: 0.18, repos: 0.55,
        surFrappe: e => { e.vx = e.face * 230; },
        pendantFrappe: (e, dt, jeu) => { e.vx = U.approche(e.vx, 0, 900 * dt); coup(e, jeu, e.face > 0 ? e.x + e.w : e.x - 18, e.y + 4, 18, 10); }
      });
    },
    torche(e, dt, jeu) {
      marcheur(e, dt, jeu, {
        portee: 38, elan: 0.45, frappe: 0.2, repos: 0.6,
        surFrappe: e => { e.vx = e.face * 200; FX.feu(e.x + e.w / 2 + e.face * 12, e.y + 6, 10, 60); G.Son.jouer('feu'); },
        pendantFrappe: (e, dt, jeu) => { e.vx = U.approche(e.vx, 0, 900 * dt); coup(e, jeu, e.face > 0 ? e.x + e.w : e.x - 20, e.y, 20, 14); }
      });
    },
    bete(e, dt, jeu) {
      marcheur(e, dt, jeu, {
        vue: 190, portee: 110, elan: 0.32, frappe: 0.6, repos: 0.45,
        surFrappe: (e, jeu) => { if (e.sol) { const dx = versJoueur(e, jeu.J); e.vx = U.clamp(dx * 2.4, -250, 250); e.vy = -300; G.Son.jouer('cri'); } },
        pendantFrappe: (e, dt, jeu) => { if (e.sol && e.t < 0.45) e.t = 0; coup(e, jeu, e.x, e.y, e.w, e.h); }
      });
    },
    porteCloche(e, dt, jeu) {
      marcheur(e, dt, jeu, {
        portee: 52, elan: 0.65, frappe: 0.15, repos: 0.9,
        surFrappe: (e, jeu) => {
          const sx = e.x + e.w / 2 + e.face * 14, sy = e.y + e.h;
          G.Combat.onde(jeu, sx, sy, 1, 'e', e.deg * 0.9); G.Combat.onde(jeu, sx, sy, -1, 'e', e.deg * 0.9);
          FX.poussiere(sx, sy, 14, 0); FX.secouer(4); G.Son.jouer('choc'); G.Son.jouer('bouclier');
          coup(e, jeu, e.face > 0 ? e.x + e.w : e.x - 22, e.y + 4, 22, 16);
        }
      });
      // tourne lentement : on peut le prendre à revers
      if (e.etat === 'chasse') { const v = versJoueur(e, jeu.J) > 0 ? 1 : -1; if (v !== e.face) { e.tourne = (e.tourne || 0) + dt; if (e.tourne < 0.55) e.face = -v; else e.tourne = 0; } }
    },
    pelerin(e, dt, jeu) {
      const J = jeu.J, dx = versJoueur(e, J), dy = (J.y + J.h) - (e.y + e.h);
      if (e.etat === 'meche') {
        e.vx = U.approche(e.vx, 0, 500 * dt); e.t -= dt;
        if (Math.random() < 0.5) FX.feu(e.x + e.w / 2, e.y + 2, 1, 40);
        if (e.t <= 0) G.Combat.exploser(jeu, e);
        return;
      }
      if (Math.abs(dx) < 170 && Math.abs(dy) < 60 && G.Monde.voit(jeu.niv, e.x + e.w / 2, e.y + 4, J.x + J.w / 2, J.y + 4)) e.aggro = true; // il faut le voir
      if (e.aggro) {
        e.face = dx > 0 ? 1 : -1;
        e.vx = M.solDevant(jeu.niv, e, e.face) ? e.face * e.D.course : 0;
        if (Math.abs(dx) < 30 && Math.abs(dy) < 30) { e.etat = 'meche'; e.t = 0.7; e.alerte = 0.7; G.Son.jouer('sifflement'); }
      } else {
        e.vx = e.face * e.D.vit;
        if (!M.solDevant(jeu.niv, e, e.face) || M.murDevant(jeu.niv, e, e.face)) e.face = -e.face;
      }
    },
    corbeau(e, dt, jeu) {
      const J = jeu.J, jx = J.x + J.w / 2, jy = J.y + J.h / 2, [ex, ey] = centre(e);
      const d = Math.hypot(jx - ex, jy - ey);
      // il faut le voir (pas à travers la roche) pour s'éveiller ; perdu de vue 2,5 s, il retourne à sa ronde
      const vu = d < 170 && G.Monde.voit(jeu.niv, ex, ey, jx, jy);
      if (!e.aggro) { e.vx = Math.sin(e.anim) * 20; e.vy = Math.cos(e.anim * 1.3) * 10; if (vu) { e.aggro = true; e.perdu = 0; } return; }
      e.perdu = vu ? 0 : (e.perdu || 0) + dt;
      if (e.perdu > 2.5 && e.etat !== 'pique') { e.aggro = false; e.etat = 'patrouille'; return; }
      switch (e.etat) {
        case 'pique':
          e.t -= dt;
          if (e.t <= 0 || e.murG || e.murD || e.sol || e.plafond) { e.etat = 'patrouille'; e.cd = 1.2 + Math.random(); }
          coup(e, jeu, e.x, e.y, e.w, e.h);
          break;
        case 'armer':
          e.vx *= 0.9; e.vy = -30; e.t -= dt;
          if (e.t <= 0) { const a = Math.atan2(jy - ey, jx - ex); e.vx = Math.cos(a) * 270; e.vy = Math.sin(a) * 270; e.face = e.vx > 0 ? 1 : -1; e.etat = 'pique'; e.t = 0.6; G.Son.jouer('cri', 1.3); }
          break;
        default: {
          const cx = jx - e.face * 60, cy = jy - 52 + Math.sin(e.anim * 2) * 8;
          e.vx = U.approche(e.vx, U.clamp((cx - ex) * 2.5, -130, 130), 500 * dt);
          e.vy = U.approche(e.vy, U.clamp((cy - ey) * 2.5, -110, 110), 500 * dt);
          e.face = jx > ex ? 1 : -1;
          e.cd -= dt;
          if (e.cd <= 0 && d < 150 && vu) armer(e, 0.35);
        }
      }
    },
    pleureuse(e, dt, jeu) {
      const J = jeu.J, jx = J.x + J.w / 2, jy = J.y + J.h / 2, [ex, ey] = centre(e);
      const d = Math.hypot(jx - ex, jy - ey);
      if (d < 200 && G.Monde.voit(jeu.niv, ex, ey, jx, jy)) e.aggro = true; // pas à travers la roche
      if (!e.aggro) { e.vx = Math.sin(e.anim * 0.7) * 12; e.vy = Math.sin(e.anim * 1.7) * 8; return; }
      e.face = jx > ex ? 1 : -1;
      const cx = jx - e.face * 95, cy = jy - 40 + Math.sin(e.anim * 1.5) * 10;
      e.vx = U.approche(e.vx, U.clamp((cx - ex) * 1.2, -60, 60), 200 * dt);
      e.vy = U.approche(e.vy, U.clamp((cy - ey) * 1.2, -60, 60), 200 * dt);
      if (e.etat === 'armer') {
        e.t -= dt; e.vx *= 0.9; e.vy *= 0.9;
        if (e.t <= 0) {
          e.etat = 'patrouille'; e.cd = 2 + Math.random();
          const a = Math.atan2(jy - ey, jx - ex), n = e.elite ? 5 : 3;
          for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.28; G.Combat.tirer(jeu, ex, ey - 4, Math.cos(b) * 95, Math.sin(b) * 95, 'larme', 'e', e.deg); }
          G.Son.jouer('projectile');
        }
      } else { e.cd -= dt; if (e.cd <= 0 && d < 190) armer(e, 0.55); }
    },
    gargouille(e, dt, jeu) {
      const J = jeu.J, jx = J.x + J.w / 2, jy = J.y + J.h / 2, [ex, ey] = centre(e);
      const d = Math.hypot(jx - ex, jy - ey);
      e.vx = e.vy = 0;
      const devant = (jx - ex) * e.face > -8;
      if (e.etat === 'armer') {
        e.t -= dt;
        if (e.t <= 0) {
          e.etat = 'patrouille'; e.cd = 2.1;
          const a = Math.atan2(jy - ey, jx - ex);
          G.Combat.tirer(jeu, ex + e.face * 6, ey + 2, Math.cos(a) * 135, Math.sin(a) * 135, 'feu', 'e', e.deg);
          G.Son.jouer('feu');
        }
      } else { e.cd -= dt; if (e.cd <= 0 && d < 230 && devant && M.voit(jeu.niv, ex + e.face * 8, ey, jx, jy)) armer(e, 0.55); }
    },
    ombre(e, dt, jeu) {
      const J = jeu.J, jx = J.x + J.w / 2, jy = J.y + J.h / 2, [ex, ey] = centre(e);
      const d = Math.hypot(jx - ex, jy - ey);
      e.face = jx > ex ? 1 : -1;
      if (e.etat === 'pique') { e.t -= dt; coup(e, jeu, e.x, e.y, e.w, e.h); if (e.t <= 0) { e.etat = 'patrouille'; e.cd = 1 + Math.random(); } return; }
      if (e.etat === 'armer') { e.vx *= 0.85; e.vy *= 0.85; e.t -= dt; if (e.t <= 0) { const a = Math.atan2(jy - ey, jx - ex); e.vx = Math.cos(a) * 230; e.vy = Math.sin(a) * 230; e.etat = 'pique'; e.t = 0.35; } return; }
      const a = Math.atan2(jy - ey, jx - ex);
      e.vx = U.approche(e.vx, Math.cos(a) * 70 + Math.sin(e.anim * 3) * 20, 300 * dt);
      e.vy = U.approche(e.vy, Math.sin(a) * 70 + Math.cos(e.anim * 2.3) * 20, 300 * dt);
      e.cd -= dt; if (e.cd <= 0 && d < 70) armer(e, 0.3);
      coup(e, jeu, e.x + 2, e.y + 2, e.w - 4, e.h - 4, 0.6);
    }
  };

  // Zone d'attaque d'un ennemi : touche le héros
  // Lot 17 : lancé dès le palier 3 d'élan, le héros fait éclater au contact les ennemis ordinaires (les élites au palier 5).
  function coup(e, jeu, x, y, w, h, k) {
    const J = jeu.J;
    if (!U.chevauche(x, y, w, h, J.x, J.y, J.w, J.h)) return;
    if (eclate(e, J)) {
      const dx = Math.sign(J.vx) || J.face;
      G.Effets.texte('ÉCLATÉ', e.x + e.w / 2, e.y - 6, G.Joueur.COUL_PALIERS[G.Joueur.palier(J)], 0.6);
      G.Combat.tuer(jeu, e, dx);
      return;
    }
    G.Joueur.blesser(J, e.deg * (k || 1), e.x + e.w / 2, jeu);
  }
  function eclate(e, J) {
    const p = G.Joueur.palier(J);
    if (e.mort || p < 3 || (e.elite && p < 5) || e.D.fixe) return false;
    return Math.abs(J.vx) >= G.Joueur.vitBase(J) * 2.2 || J.rueeT > 0;
  }

  // ---------------------------------------------------------------- mise à jour commune
  function maj(e, dt, jeu) {
    e.anim += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.alerte > 0) e.alerte -= dt;
    const D = e.D;
    if (e.etourdi > 0) {
      e.etourdi -= dt; if (e.brise > 0) e.brise -= dt;
      e.vx = U.approche(e.vx, 0, 600 * dt);
      if (!D.vole) e.vy += 1300 * dt; else e.vy *= 0.9;
    } else {
      IA[D.ia || e.type](e, dt, jeu);
      if (!D.vole && !D.fixe) e.vy += 1300 * dt;
    }
    if (e.vy > 420) e.vy = 420;
    if (D.fixe) return;
    if (D.fantome) { e.x += e.vx * dt; e.y += e.vy * dt; return; }
    const pas = Math.max(1, Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vy)) * dt / 4));
    for (let i = 0; i < pas; i++) {
      M.deplacer(jeu.niv, e, e.vx * dt / pas, e.vy * dt / pas, false);
      if (e.sol && e.vy > 0) e.vy = 0;
      if (e.plafond && e.vy < 0) e.vy = 0;
    }
    if (!D.vole && (e.y > jeu.niv.pxH + 20 || M.pics(jeu.niv, e))) { G.Combat.tuer(jeu, e, 0, true); }
    // contact
    if (!D.vole && e.etourdi <= 0 && e.type !== 'pelerin') coup(e, jeu, e.x + 2, e.y + 3, e.w - 4, e.h - 3, 0.7);
  }

  // ---------------------------------------------------------------- dessin
  function image(e) {
    const S = G.Sprites, a = e.anim, s0 = S[e.type]; // s0 : le jeu d'images du type (variantes recolorées incluses)
    // une animation (tableau) : l'image à la cadence c ; les sprites faits en code en ont 2, les dessinés davantage
    // (à cadence égale en images, ils vont donc plus vite : c est multiplié par le nombre d'images / 2)
    const anim = (v, c) => Array.isArray(v) ? v[Math.floor(a * c * Math.max(1, v.length / 2)) % v.length] : v;
    switch (e.D.ia || e.type) {
      case 'fievreux': case 'torche': { const s = s0; if (e.etat === 'armer') return s.armer; if (e.etat === 'frappe') return s.frappe; return Math.abs(e.vx) > 5 ? anim(s.marche, Math.abs(e.vx) > 50 ? 9 : 5) : s.repos; }
      case 'bete': { const s = s0; if (e.etat === 'armer') return s.armer; if (!e.sol) return s.saut; return anim(s.course, Math.abs(e.vx) > 60 ? 12 : 5); }
      case 'corbeau': return e.etat === 'pique' ? s0.pique : anim(s0.vol, 10);
      case 'pleureuse': return e.etat === 'armer' ? s0.lance : anim(s0.flotte, 3);
      case 'porteCloche': { const s = s0; if (e.etat === 'armer') return s.armer; if (e.etat === 'frappe' || e.etat === 'repos') return s.frappe; return Math.abs(e.vx) > 5 ? anim(s.marche, 4) : s.repos; }
      case 'pelerin': return e.etat === 'meche' ? s0.meche : anim(s0.course, 8);
      case 'gargouille': return e.etat === 'armer' ? s0.crache : anim(s0.repos, 3);
      case 'ombre': return anim(s0.flotte, 6);
    }
    return null;
  }

  function dessiner(e, ctx, cx, cy, couche) {
    const img = image(e);
    if (!img) return;
    const x = e.x + e.w / 2 - cx, y = e.y + e.h - cy + 1 + (e.type === 'gargouille' ? 2 : 0);
    if (couche === 0) {
      if (e.D.fantome) ctx.globalAlpha = 0.82;
      if (e.elite) { ctx.globalAlpha = 0.5; G.Pixel.dessiner(ctx, img, x - 1, y, e.face, 1); G.Pixel.dessiner(ctx, img, x + 1, y, e.face, 1); ctx.globalAlpha = e.D.fantome ? 0.82 : 1; }
      // les sprites dessinés n'ont pas de pose d'élan marquée : ils clignotent en blanc pendant qu'ils arment
      const blanc = e.flash > 0 || (e.type === 'pelerin' && e.etat === 'meche' && Math.floor(e.t * 14) % 2 === 0) || (img.hd && e.etat === 'armer' && Math.floor(e.anim * 12) % 2 === 0);
      G.Pixel.dessiner(ctx, img, x, y, e.face, blanc ? 1 : 0);
      ctx.globalAlpha = 1;
    } else {
      G.Pixel.dessiner(ctx, img, x, y, e.face, 2);
      if (e.elite) { ctx.globalAlpha = 0.35; ctx.drawImage(G.Sprites.lueur(16, '#ff2b3c'), Math.round(x - 16), Math.round(y - e.h / 2 - 16)); ctx.globalAlpha = 1; }
      if (e.alerte > 0) {
        const s = G.Sprites.etoileRouge, k = e.alerte > 0.2 ? 1 : 0.6;
        ctx.globalAlpha = k;
        ctx.drawImage(s, Math.round(x + e.face * (e.w / 2 - 1) - s.width / 2), Math.round(y - e.h - 2 - s.height / 2));
        ctx.globalAlpha = 1;
      }
      if (e.etourdi > 0) { const t = e.anim * 6; for (let k = 0; k < 3; k++) { ctx.fillStyle = e.brise > 0 ? '#ff4d58' : '#ffd27a'; ctx.fillRect(Math.round(x + Math.cos(t + k * 2.1) * 7), Math.round(y - e.h - 4 + Math.sin(t + k * 2.1) * 2), 1, 1); } }
    }
  }

  G.Ennemis = { DEFS, POOLS, creer, maj, dessiner, image };
})(window.G);
