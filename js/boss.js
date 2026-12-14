/*
 * Le Dernier Glas : les boss.
 *  - Frère Aldric, le Sonneur Pendu (fin du deuxième cercle) : balance sa cloche, bondit et fend le sol, fait sonner
 *    le glas (anneaux qu'on traverse en ruée), et à mi-vie fait pleuvoir les cloches du clocher.
 *  - L'Agonisant (fin du dernier cercle) : une tête divine qui flotte, pleure des larmes de sang en couronne, fait
 *    jaillir des mains du sol, regarde (rayon), puis s'effondre, épuisé : c'est le moment de frapper.
 * Toute attaque est annoncée ; tirer au tromblon pendant un élan brise le boss un instant.
 * Lot 24 (v6) : ce qui est commun aux sept boss (géants, garde percée à élan 5, choc, répliques, trois phases avec
 * transition, carte-titre, mort mise en scène) vit dans seigneurs.js (G.Seigneurs).
 * Les gardiens des cercles 1, 3 à 6 (lot 13) vivent dans gardiens.js et s'inscrivent dans G.Boss.TYPES :
 *   { nom, vie, seuils: [fractions de vie où la phase change], cri: [texte par phase], creer(b), maj(b, dt, jeu),
 *     dessiner(b, ctx, cx, cy, couche), boites?(b) }
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, FX = G.Effets;

  const TYPES = {};

  function creer(type, vraie, zone) {
    const D = TYPES[type], arene = G.Seigneurs.fenetre(vraie, G.Jeu); // lot 25 : le gardien combat dans une fenêtre qui suit le héros
    if (D) {
      const b = { type, nom: D.nom, x: (arene.x0 + arene.x1) / 2, y: arene.sol - 30, w: 20, h: 30, vx: 0, vy: 0, face: -1,
        vie: D.vie, vieMax: D.vie, etat: 'eveil', t: 1.6, phase: 1, flash: 0, elan: false, mort: false, anim: 0, arene, epuise: 0, sol: true };
      D.creer(b);
      G.Seigneurs.creer(b);
      return b;
    }
    let b;
    if (type === 'sonneur') {
      b = { type, nom: 'Frère Aldric, le Sonneur Pendu', x: arene.x1 - 80, y: arene.sol - 36, w: 14, h: 36, vx: 0, vy: 0, face: -1,
        vie: 620, vieMax: 620, etat: 'eveil', t: 1.6, phase: 1, flash: 0, elan: false, mort: false, anim: 0, arene,
        cloche: { a: 70, x: 0, y: 0 }, sol: true, epuise: 0 };
    } else b = { type, nom: 'L’Agonisant', x: (arene.x0 + arene.x1) / 2 - 18, y: arene.sol - 210, w: 36, h: 52, vx: 0, vy: 0, face: -1,
      vie: 1100, vieMax: 1100, etat: 'eveil', t: 2.2, phase: 1, flash: 0, elan: false, mort: false, anim: 0, arene,
      cible: null, epuise: 0, rayon: null, bouche: 0 };
    G.Seigneurs.creer(b);
    return b;
  }

  function boites(b) { const D = TYPES[b.type]; return D && D.boites ? D.boites(b) : [[b.x, b.y, b.w, b.h]]; }

  function toucher(jeu, b, deg, dir) {
    if (b.mort) return;
    // lot 24 : la garde (le coup rebondit, sauf à élan 5) et le choc
    if (!G.Seigneurs.frapper(jeu, b, deg)) return;
    const k = b.epuise > 0 ? 1.5 : 1;
    b.vie -= deg * k; b.flash = 0.08;
    G.Joueur.aTouche(jeu.J, deg);
    jeu.ajouterCombo(1);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    FX.sang(cx, cy, dir, 20, 1.2); if (Math.random() < 0.35) FX.geyser(cx, cy, -dir * 0.6, 0.35, 70); FX.etincelles(cx - dir * 6, cy, 5, '#ffffff', 0.6);
    G.Son.jouer('touche', 0.7); FX.arreter(0.04); FX.secouer(2.5); G.Entree.vibre(14);
    if (b.vie <= 0) mourir(jeu, b);
    else { const s = G.Seigneurs.seuils(b); if (b.phase <= s.length && b.vie < b.vieMax * s[b.phase - 1]) changerPhase(jeu, b, b.phase + 1); }
  }
  function briser(jeu, b) {
    b.etat = 'brise'; b.t = 1.1; b.elan = false; b.epuise = 1.1;
    FX.texte('BRISÉ', b.x + b.w / 2, b.y - 8, '#ffd27a', 1); G.Son.jouer('bouclier');
  }
  function changerPhase(jeu, b, p) {
    b.phase = p;
    FX.ralentir(0.3, 0.5);
    FX.texte('PHASE ' + p, b.x + b.w / 2, b.y - 14, '#ff4d58', 1.6);
    const D = TYPES[b.type];
    if (D && D.phase) D.phase(b, p, jeu);
    G.Seigneurs.transition(jeu, b, p); // lot 24 : courte scène, boss intouchable, l'arène répond
  }
  function mourir(jeu, b) {
    b.mort = true; b.vie = 0;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    FX.ralentir(0.2, 1.4); FX.flash('#ffffff', 0.5); FX.secouer(14);
    for (let k = 0; k < 4; k++) jeu.retards.push({ t: k * 0.25, f: () => { FX.sang(cx + (Math.random() - 0.5) * 30, cy + (Math.random() - 0.5) * 30, 0, 70, 2); FX.geyser(cx + (Math.random() - 0.5) * 20, cy, (Math.random() - 0.5) * 2, 1.6, 180); FX.lambeaux(cx, cy, 0, 8); FX.explosion(cx + (Math.random() - 0.5) * 30, cy, 20); G.Son.jouer('tue'); } });
    G.Son.jouer('gong');
    jeu.vus.add(b.type);
    G.Seigneurs.mourir(jeu, b); // dernier mot, réplique du héros, caméra
    G.Combat.semerEchos(jeu, cx, cy, 200);
    jeu.projectiles.forEach(p => { if (p.camp === 'e') p.mort = true; });
    jeu.bossVaincu(b);
  }

  // ---------------------------------------------------------------- Frère Aldric
  function majSonneur(b, dt, jeu) {
    const J = jeu.J, A = b.arene, jx = J.x + J.w / 2, bx = b.x + b.w / 2;
    const vitesse = (b.phase >= 2 ? 1.3 : 1) * (b.vit || 1);
    b.t -= dt * vitesse;
    if (b.epuise > 0) b.epuise -= dt;
    const E = b.E || 1, epaule = () => [bx + b.face * 2 * E, b.y + 12 * E];
    const posCloche = (ang, r) => { const [ex, ey] = epaule(); const a = ang * Math.PI / 180; return [ex + Math.cos(a) * r * b.face, ey + Math.sin(a) * r]; };
    let clocheDanger = false;
    switch (b.etat) {
      case 'eveil':
        b.cloche.a = 80;
        if (b.t <= 0) { b.etat = 'idle'; b.t = 0.8; G.Son.cloche(110, 0.3, 5); }
        break;
      case 'brise':
        b.vx = 0; if (b.t <= 0) { b.etat = 'idle'; b.t = 0.3; }
        break;
      case 'idle': {
        b.face = jx > bx ? 1 : -1; b.vx = b.face * 38; b.cloche.a = 80 + Math.sin(b.anim * 3) * 8;
        if (b.t <= 0) {
          const d = Math.abs(jx - bx), r = Math.random();
          let att;
          if (b.phase >= 2 && r < 0.22) att = 'pluie';
          else if (d < 90) att = r < 0.6 ? 'balancier' : 'glas';
          else att = r < 0.55 ? 'saut' : r < 0.8 ? 'glas' : 'balancier';
          b.etat = att + 'Armer'; b.elan = true; b.vx = 0;
          b.t = { balancier: 0.6, saut: 0.4, glas: 0.55, pluie: 0.5 }[att];
          G.Son.jouer('elan'); b.alerte = 0.3;
        }
        break;
      }
      case 'balancierArmer': b.cloche.a = U.lerp(b.cloche.a, -150, dt * 8); if (b.t <= 0) { b.etat = 'balancier'; b.t = 0.38; b.elan = false; G.Son.jouer('lameLourde'); b.vx = b.face * 90; } break;
      case 'balancier':
        b.cloche.a = U.lerp(-150, 50, 1 - Math.max(0, b.t) / 0.38); clocheDanger = true; b.vx *= 0.9;
        if (b.t <= 0) { b.etat = 'repos'; b.t = 0.6; FX.secouer(4); }
        break;
      case 'sautArmer': b.cloche.a = 100; if (b.t <= 0) {
        b.etat = 'saut'; b.elan = false; const tx = U.clamp(jx, A.x0 + 30, A.x1 - 30); b.vx = (tx - bx) / 0.72; b.vy = -440; b.sol = false; G.Son.jouer('cri', 0.6);
      } break;
      case 'saut':
        b.vy += 1220 * dt; b.cloche.a = -60; clocheDanger = true;
        if (b.y + b.h >= A.sol && b.vy > 0) {
          b.y = A.sol - b.h; b.vy = 0; b.vx = 0; b.sol = true; b.etat = 'repos'; b.t = 0.7;
          G.Combat.onde(jeu, bx, A.sol, 1, 'e', 18); G.Combat.onde(jeu, bx, A.sol, -1, 'e', 18);
          if (b.phase >= 2) jeu.retards.push({ t: 0.25, f: () => { G.Combat.onde(jeu, bx, A.sol, 1, 'e', 18); G.Combat.onde(jeu, bx, A.sol, -1, 'e', 18); } });
          FX.poussiere(bx, A.sol, 20, 0); FX.secouer(9); G.Son.jouer('ecrase'); G.Son.cloche(150, 0.15, 2.5);
          if (Math.abs(jx - bx) < 30 && J.y + J.h > A.sol - 30) G.Joueur.blesser(J, 22, bx, jeu);
        }
        break;
      case 'glasArmer': b.cloche.a = U.lerp(b.cloche.a, -95, dt * 8); if (b.t <= 0) {
        b.etat = 'glas'; b.t = b.phase >= 2 ? 1.0 : 0.6; b.elan = false;
        const [cx, cy] = posCloche(-95, 22 * E);
        const sonner = () => { jeu.projectiles.push({ type: 'anneauGlas', x: cx, y: cy, r: 2, vr: 190, vie: 1.5, vie0: 1.5, deg: 18, camp: 'e', vx: 0, vy: 0, touches: new Set() }); G.Son.cloche(98, 0.3, 4); FX.secouer(6); FX.lumiere(cx, cy, 70, 0.8, 0.3, '#f3d48e'); };
        sonner(); if (b.phase >= 2) jeu.retards.push({ t: 0.5, f: sonner });
      } break;
      case 'glas': b.cloche.a = -95 + Math.sin(b.anim * 30) * 6; if (b.t <= 0) { b.etat = 'repos'; b.t = 0.5; } break;
      case 'pluieArmer': b.cloche.a = -95; if (b.t <= 0) {
        b.etat = 'repos'; b.t = 1.4; b.elan = false; G.Son.cloche(196, 0.25, 4);
        for (let k = 0; k < (b.phase >= 3 ? 11 : 7); k++) {
          const x = A.x0 + 24 + Math.random() * (A.x1 - A.x0 - 48);
          jeu.projectiles.push({ type: 'marque', x, y: A.sol - 2, vx: 0, vy: 0, r: 8, vie: 0.7 + k * 0.12, vie0: 0.7 + k * 0.12, camp: 'n', deg: 0, touches: new Set() });
          jeu.retards.push({ t: 0.7 + k * 0.12, f: () => jeu.projectiles.push({ type: 'clocheTombe', x, y: A.haut + 4, vx: 0, vy: 120, r: 7, h: 14, vie: 2, vie0: 2, deg: 18, camp: 'e', touches: new Set() }) });
        }
      } break;
      case 'repos': b.vx *= 0.85; b.cloche.a = U.lerp(b.cloche.a, 80, dt * 4); if (b.t <= 0) { b.etat = 'idle'; b.t = (b.phase >= 2 ? 0.35 : 0.65) + Math.random() * 0.4; } break;
    }
    if (b.etat !== 'saut' && !b.sol) b.vy += 1220 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y + b.h > A.sol) { b.y = A.sol - b.h; b.vy = 0; b.sol = true; }
    b.x = U.clamp(b.x, A.x0 + 6, A.x1 - b.w - 6);
    const [cxl, cyl] = posCloche(b.cloche.a, 22 * E);
    b.cloche.x = cxl; b.cloche.y = cyl;
    if (clocheDanger && U.chevauche(cxl - 8 * E, cyl - 6 * E, 16 * E, 14 * E, J.x, J.y, J.w, J.h)) G.Joueur.blesser(J, 24, cxl, jeu);
    // contact
    if (b.etat !== 'eveil' && U.chevauche(b.x + 2, b.y + 6, b.w - 4, b.h - 6, J.x, J.y, J.w, J.h)) G.Joueur.blesser(J, 14, bx, jeu);
  }

  // ---------------------------------------------------------------- L'Agonisant
  function majAgonisant(b, dt, jeu) {
    const J = jeu.J, A = b.arene, jx = J.x + J.w / 2, jy = J.y + J.h / 2;
    const vit = (b.phase === 3 ? 1.2 : b.phase === 2 ? 1.15 : 1) * (b.vit || 1); // la rage de la phase 3 (seigneurs.js) s'y ajoute
    const E = b.E || 1;
    b.t -= dt * vit;
    if (b.epuise > 0) b.epuise -= dt;
    if (b.bouche > 0) b.bouche -= dt;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    b.face = jx > cx ? 1 : -1;
    const hautVol = A.sol - 150 - b.h;
    switch (b.etat) {
      case 'eveil':
        b.y = U.lerp(b.y, hautVol, dt * 1.5);
        if (b.t <= 0) { b.etat = 'flotte'; b.t = 1; G.Son.jouer('gong'); }
        break;
      case 'brise': if (b.t <= 0) { b.etat = 'flotte'; b.t = 0.4; } break;
      case 'flotte': {
        if (!b.cible || Math.random() < dt * 0.5) b.cible = { x: A.x0 + 60 + Math.random() * (A.x1 - A.x0 - 120), y: hautVol + Math.random() * 40 };
        b.x = U.lerp(b.x, b.cible.x - b.w / 2, dt * 1.6); b.y = U.lerp(b.y, b.cible.y + Math.sin(b.anim * 2) * 8, dt * 1.6);
        if (b.t <= 0) {
          const r = Math.random();
          const att = r < 0.28 ? 'larmes' : r < 0.52 ? 'mains' : r < 0.76 ? 'regard' : 'chute';
          b.etat = att + 'Armer'; b.elan = true;
          b.t = { larmes: 0.6, mains: 0.4, regard: 0.85, chute: 0.5 }[att];
          if (att === 'regard') b.rayon = { a: Math.atan2(jy - (cy - 6), jx - cx), actif: false };
          if (att === 'larmes') b.bouche = 1.5;
          G.Son.jouer('elan'); b.alerte = 0.3;
          if (b.phase >= 2 && Math.random() < 0.35 && jeu.ennemis.filter(e => !e.mort).length < 4) jeu.invoquer('ombre', 2, cx, cy);
        }
        break;
      }
      case 'larmesArmer': if (b.t <= 0) {
        b.elan = false; b.etat = 'larmes'; b.t = b.phase === 3 ? 1.6 : 0.6; b.tir = 0; b.rot = Math.random() * 6;
        if (b.phase < 3) {
          const n = b.phase === 2 ? 16 : 12;
          for (let w = 0; w < (b.phase === 2 ? 2 : 1); w++) jeu.retards.push({ t: w * 0.35, f: () => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + w * 0.2; G.Combat.tirer(jeu, cx, cy + 10, Math.cos(a) * 88, Math.sin(a) * 88, 'larmeSang', 'e', 16, 5); } G.Son.jouer('projectile'); } });
        }
      } break;
      case 'larmes':
        if (b.phase === 3) { b.tir -= dt; if (b.tir <= 0) { b.tir = 0.07; b.rot += 0.45; for (let k = 0; k < 3; k++) { const a = b.rot + k * Math.PI * 2 / 3; G.Combat.tirer(jeu, cx, cy + 10, Math.cos(a) * 95, Math.sin(a) * 95, 'larmeSang', 'e', 15, 5); } } }
        if (b.t <= 0) { b.etat = 'flotte'; b.t = 0.9; }
        break;
      case 'mainsArmer': if (b.t <= 0) {
        b.elan = false; b.etat = 'flotte'; b.t = 1.6;
        const n = b.phase === 1 ? 3 : 4;
        for (let k = 0; k < n; k++) jeu.retards.push({ t: k * 0.42, f: () => {
          const x = U.clamp(jeu.J.x + jeu.J.w / 2 + jeu.J.vx * 0.25, A.x0 + 12, A.x1 - 12);
          jeu.projectiles.push({ type: 'marque', x, y: A.sol - 2, vx: 0, vy: 0, r: 9, vie: 0.55, vie0: 0.55, camp: 'n', deg: 0, touches: new Set() });
          G.Son.jouer('choc');
          jeu.retards.push({ t: 0.55, f: () => { jeu.projectiles.push({ type: 'main', x, y: A.sol - 16, vx: 0, vy: 0, r: 9, h: 36, vie: 0.55, vie0: 0.55, deg: 20, camp: 'e', touches: new Set() }); FX.sang(x, A.sol, 0, 12); FX.secouer(4); G.Son.jouer('tue'); } });
        } });
      } break;
      case 'regardArmer': {
        // le regard suit le héros, puis se fige juste avant de tirer
        if (b.t > 0.25) b.rayon.a = Math.atan2(jy - (cy - 6), jx - cx);
        if (b.t <= 0) { b.elan = false; b.etat = 'regard'; b.t = b.phase === 3 ? 0.9 : 0.4; b.rayon.actif = true; b.rayon.vr = b.phase === 3 ? (Math.random() < 0.5 ? -1 : 1) * 0.9 : 0; G.Son.jouer('nova'); FX.secouer(6); }
        break;
      }
      case 'regard': {
        b.rayon.a += (b.rayon.vr || 0) * dt;
        const ox = cx, oy = cy - 6, dx = Math.cos(b.rayon.a), dy = Math.sin(b.rayon.a);
        const px = jx - ox, py = jy - oy, proj = px * dx + py * dy;
        if (proj > 0 && Math.abs(px * dy - py * dx) < 8) G.Joueur.blesser(J, 26, ox, jeu);
        if (Math.random() < 0.7) { const l = 40 + Math.random() * 300; FX.particule(ox + dx * l, oy + dy * l, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.2, '#ffd860', 1, FX.EMIS); }
        if (b.t <= 0) { b.etat = 'flotte'; b.t = 0.8; b.rayon = null; }
        break;
      }
      case 'chuteArmer': b.y -= dt * 30; if (b.t <= 0) { b.etat = 'chute'; b.elan = false; b.vy = 300; } break;
      case 'chute':
        b.vy += 1400 * dt; b.y += b.vy * dt;
        if (b.y + b.h >= A.sol) {
          b.y = A.sol - b.h; b.vy = 0; b.etat = 'epuise'; b.t = 2.0; b.epuise = 2.0;
          G.Combat.onde(jeu, cx, A.sol, 1, 'e', 18); G.Combat.onde(jeu, cx, A.sol, -1, 'e', 18);
          FX.poussiere(cx, A.sol, 24, 0); FX.secouer(12); G.Son.jouer('ecrase'); G.Son.jouer('gong');
          if (Math.abs(jx - cx) < 20 + 20 * E && J.y + J.h > A.sol - 50) G.Joueur.blesser(J, 24, cx, jeu);
        }
        break;
      case 'epuise': if (b.t <= 0) { b.etat = 'flotte'; b.t = 0.6; } break;
    }
    b.x = U.clamp(b.x, A.x0 + 4, A.x1 - b.w - 4);
    if (b.etat !== 'eveil' && b.etat !== 'epuise' && U.chevauche(b.x + 6, b.y + 6, b.w - 12, b.h - 10, J.x, J.y, J.w, J.h)) G.Joueur.blesser(J, 16, cx, jeu);
  }

  // Garde-fou : un gardien ne quitte jamais son arène (sinon la porte reste fermée et le joueur est bloqué).
  // Position invalide (NaN) : il revient au centre ; les gardiens du registre sont aussi bornés en hauteur.
  function garderDansArene(b) {
    const A = b.arene; if (!A) return;
    if (!isFinite(b.x) || !isFinite(b.y)) { b.x = (A.x0 + A.x1) / 2 - b.w / 2; b.y = A.sol - b.h - (b.vole ? 90 : 0); b.vx = b.vy = 0; }
    if (!isFinite(b.vx)) b.vx = 0;
    if (!isFinite(b.vy)) b.vy = 0;
    b.x = U.clamp(b.x, A.x0 + 4, A.x1 - b.w - 4);
    if (TYPES[b.type]) b.y = U.clamp(b.y, A.haut - 8, A.sol - b.h);
  }
  function maj(b, dt, jeu) {
    if (b.mort) return;
    b.anim += dt;
    if (b.flash > 0) b.flash -= dt;
    if (b.alerte > 0) b.alerte -= dt;
    if (G.Gardiens) G.Gardiens.majProjectiles(jeu, dt, b.arene);
    // lot 24 : choc et transition de phase sont communs aux sept boss
    if (!G.Seigneurs.maj(jeu, b, dt)) {
      if (TYPES[b.type]) TYPES[b.type].maj(b, dt, jeu);
      else if (b.type === 'sonneur') majSonneur(b, dt, jeu); else majAgonisant(b, dt, jeu);
    }
    garderDansArene(b);
    // anneaux du glas
    for (const p of jeu.projectiles) if (p.type === 'anneauGlas' && !p.mort) {
      p.r += p.vr * dt;
      const J = jeu.J, d = Math.hypot(J.x + J.w / 2 - p.x, J.y + J.h / 2 - p.y);
      if (Math.abs(d - p.r) < 7) G.Joueur.blesser(J, p.deg, p.x, jeu);
    }
  }

  function dessiner(b, ctx, cx, cy, couche) {
    if (b.mort) return;
    const S = G.Sprites;
    if (TYPES[b.type]) TYPES[b.type].dessiner(b, ctx, cx, cy, couche);
    else if (b.type === 'sonneur') {
      const s = S.sonneur, des = dessine('sonneur');
      let img = s.repos;
      if (b.etat.indexOf('Armer') > 0) img = b.etat === 'sautArmer' ? s.accroupi : b.etat === 'glasArmer' || b.etat === 'pluieArmer' ? s.glas : s.armer;
      else if (b.etat === 'balancier') img = s.frappe;
      else if (b.etat === 'glas') img = s.glas;
      else if (b.etat === 'idle') img = s.marche[Math.floor(b.anim * 3) % 2];
      const E = b.E || 1, x = b.x + b.w / 2 - cx, y = b.y + b.h - cy + 1;
      // corde du pendu, qui monte vers le noir
      if (couche === 0) {
        ctx.fillStyle = '#5e422b';
        const hx = Math.round(x + b.face * E), hy = Math.round(y - 40 * E);
        for (let k = 0; k < 90; k++) ctx.fillRect(hx + Math.round(Math.sin(k * 0.2 + b.anim) * 1.5 * k / 60), hy - k, E, 1);
        // chaîne vers la cloche
        const ex = b.x + b.w / 2 + b.face * 2 * E - cx, ey = b.y + 12 * E - cy;
        ctx.fillStyle = '#5a6072';
        for (let k = 0; k <= 12; k++) ctx.fillRect(Math.round(ex + (b.cloche.x - cx - ex) * k / 12), Math.round(ey + (b.cloche.y - cy - ey) * k / 12), E, E);
      }
      if (des) {
        // lot 24 : Aldric dessiné (Ars Notoria), une forme par phase ; il s'agite quand il arme
        const v = b.etat.indexOf('Armer') > 0 || b.etat === 'glas' || b.etat === 'balancier' ? 14 : 8;
        img = cadre(des['p' + Math.min(3, b.phase)], b.anim * v);
        if (couche === 0) echelle(ctx, x, y, E, () => G.Pixel.dessiner(ctx, img, x, y, b.face, b.flash > 0 ? 1 : 0));
      } else echelle(ctx, x, y, E, () => G.Pixel.dessiner(ctx, img, x, y, b.face, couche === 1 ? 2 : b.flash > 0 ? 1 : 0));
      if (couche === 0) echelle(ctx, b.cloche.x - cx, b.cloche.y - cy + 8 * E, E, () => G.Pixel.dessiner(ctx, s.cloche, b.cloche.x - cx, b.cloche.y - cy + 8 * E, 1, b.flash > 0 ? 1 : 0));
    } else if (dessine('agonisant')) {
      // lot 24 : le dieu de chair (Ars Notoria) ; il se tourne vers le héros pour le regarder et pleurer
      const des = dessine('agonisant'), E = b.E || 1, t = b.anim;
      const x = Math.round(b.x + b.w / 2 - cx), y = Math.round(b.y + b.h - cy);
      const face = b.etat === 'regardArmer' || b.etat === 'regard' || b.etat === 'larmes' || b.etat === 'larmesArmer';
      const img = face ? cadre(des.face, t * 10) : cadre(des.repos, t * 9);
      if (couche === 0) {
        // auréole rouillée derrière la tête, filets de chair qui tournent autour du corps
        ctx.strokeStyle = b.rage ? '#c23a2a' : '#9a7430'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y - b.h * 0.86, (16 + Math.sin(t * 2)) * E, 15 * E, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#692b37';
        for (let k = 0; k < 7; k++) { const a = t * 0.6 + k * 0.9; for (let i = 0; i < 18; i++) ctx.fillRect(Math.round(x + Math.cos(a + i * 0.05) * (14 + i) * E * 0.8), Math.round(y - b.h * 0.45 + i * 1.5 * E + Math.sin(t * 3 + k) * 2), 2, 2); }
        echelle(ctx, x, y, E, () => G.Pixel.dessiner(ctx, img, x, y, face ? 1 : b.face, b.flash > 0 ? 1 : 0));
      }
      rayon(b, ctx, cx, cy, couche);
    } else {
      const s = S.agonisant;
      const img = b.etat === 'regardArmer' || b.etat === 'regard' ? s.regard : b.bouche > 0 || b.etat === 'larmes' ? s.ouvert : s.repos;
      const x = Math.round(b.x + b.w / 2 - cx), y = Math.round(b.y + b.h - cy), E = b.E || 1;
      const c = couche === 1 ? img.ed : b.flash > 0 ? img.bd : img.d;
      ctx.save(); ctx.translate(x, y); ctx.scale(E, E); ctx.translate(-x, -y);
      if (couche === 0) {
        // auréole et chair
        const t = b.anim;
        ctx.strokeStyle = '#9a7430'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y - 30, 42 + Math.sin(t * 2) * 2, 40, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#692b37';
        for (let k = 0; k < 7; k++) { const a = t * 0.6 + k * 0.9; for (let i = 0; i < 18; i++) ctx.fillRect(Math.round(x + Math.cos(a + i * 0.05) * (20 + i)), Math.round(y - 10 + i * 1.5 + Math.sin(t * 3 + k) * 2), 2, 2); }
      }
      if (c) ctx.drawImage(c, x - img.w, y - img.h * 2 + 4, img.w * 2, img.h * 2);
      ctx.restore();
      rayon(b, ctx, cx, cy, couche);
    }
    if (couche === 1 && b.alerte > 0) { const s = S.etoileRouge; ctx.drawImage(s, Math.round(b.x + b.w / 2 - cx - 4), Math.round(b.y - cy - 10)); }
    G.Seigneurs.dessiner(b, ctx, cx, cy, couche);
  }
  // Planches dessinées des deux boss historiques (atlas.js, lot 24) ; null sans atlas
  const dessine = cle => (G.Atlas && G.Atlas.gardiens && G.Atlas.gardiens[cle]) || null;
  const cadre = (a, i) => (Array.isArray(a) ? a[((Math.floor(i) % a.length) + a.length) % a.length] : a);
  // Le regard de l'Agonisant : un trait rouge qui vise, puis un rayon blanc
  function rayon(b, ctx, cx, cy, couche) {
      if (couche === 1 && b.rayon) {
        const ox = b.x + b.w / 2 - cx, oy = b.y + b.h / 2 - 6 - cy, dx = Math.cos(b.rayon.a), dy = Math.sin(b.rayon.a);
        ctx.strokeStyle = b.rayon.actif ? '#fff6d8' : '#ff4d58';
        ctx.lineWidth = b.rayon.actif ? 7 + Math.sin(b.anim * 60) * 2 : 1;
        ctx.globalAlpha = b.rayon.actif ? 1 : 0.5 + 0.5 * Math.sin(b.anim * 30);
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + dx * 600, oy + dy * 600); ctx.stroke();
        if (b.rayon.actif) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 12; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + dx * 600, oy + dy * 600); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
  }
  // Dessine f() agrandi de E autour du point (x, y) (les pieds) : le gigantisme des boss (lot 24)
  function echelle(ctx, x, y, E, f) {
    if (!E || E === 1) { f(); return; }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(E, E); ctx.translate(-Math.round(x), -Math.round(y)); f(); ctx.restore();
  }

  function dessinerProjectile(p, ctx, x, y) {
    switch (p.type) {
      case 'anneauGlas':
        ctx.strokeStyle = '#f3d48e'; ctx.globalAlpha = Math.min(1, p.vie / p.vie0 * 1.5);
        ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; break;
      case 'larmeSang':
        ctx.fillStyle = '#b5182d'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#ff4d58'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(x - 1, y - 1, 2, 2); break;
      case 'marque': {
        const k = 1 - p.vie / p.vie0;
        ctx.fillStyle = '#ff4d58'; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(k * 20));
        ctx.fillRect(x - 8, y - 1, 16, 2); ctx.fillRect(x - 1, y - 4 - Math.round(k * 6), 2, 4);
        ctx.globalAlpha = 1; break;
      }
      case 'main': {
        const des = dessine('agonisant');
        if (des) {
          // une tentacule de sang qui sort du sol, puis ondule
          const v = p.vie0 - p.vie, img = v < 0.22 ? cadre(des.tentMonte, v / 0.22 * des.tentMonte.length) : cadre(des.tentOndule, v * 14);
          G.Pixel.dessiner(ctx, img, x, y + 18, p.x % 2 ? 1 : -1, 0);
          break;
        }
        const m = G.Sprites.agonisant.main, k = Math.min(1, (p.vie0 - p.vie) * 8); ctx.drawImage(m.d, 0, 0, m.w, Math.round(m.h * k), x - Math.floor(m.w / 2), y + 18 - Math.round(m.h * k * 2), m.w, Math.round(m.h * k * 2)); break; }
      case 'clocheTombe': G.Pixel.dessiner(ctx, G.Sprites.sonneur.cloche, x, y + 8, 1, 0); break;
      default: if (!G.Seigneurs.dessinerProjectile(p, ctx, x, y) && G.Gardiens) G.Gardiens.dessinerProjectile(p, ctx, x, y);
    }
  }

  G.Boss = { TYPES, creer, boites, toucher, briser, maj, dessiner, dessinerProjectile, echelle };
})(window.G);
