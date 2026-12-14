/*
 * Le Dernier Glas : les gardiens des cercles 1, 3, 4, 5 et 6 (lot 13). Frère Aldric (cercle 2) et l'Agonisant (7)
 * restent dans boss.js.
 *  - Maître Ansel, le Bouc du Bûcher (1, Crédulité) : crache le feu, bondit, charge et s'assomme contre les murs ;
 *    à mi-vie il s'embrase et fait jaillir des colonnes de feu marquées au sol.
 *  - Le Trésorier des Ossuaires (3, Avarice) : vole ; souffle un jet de feu au ras du sol depuis un bord de l'arène,
 *    jette des oboles qui rebondissent, plonge et reste à terre ; à mi-vie ses chaînes balaient le sol.
 *  - Le Destrier du Batelier (4, Colère) : charge d'un mur à l'autre (assommé au choc), se cabre (ondes), bondit ;
 *    à mi-vie il enchaîne deux charges et laisse du feu de sang derrière lui.
 *  - Sœur Ysolde, l'Hérésiarque (5, Hérésie) : vole ; éventail de plumes, colonnes de jugement, plongeon ; à mi-vie
 *    elle se téléporte et trace des croix de lumière.
 *  - La Veuve à la Lanterne (6, Désespoir) : se balance au bout de sa corde, jette sa lanterne, fait tomber des
 *    nœuds coulants ; à mi-vie elle lâche la corde et vous poursuit.
 * Règles communes (lisibilité avant tout, la ruée est la seule attaque) :
 *  - toute attaque est armée (étoile rouge, élan : un tir de tromblon la brise) ;
 *  - chaque gardien offre une fenêtre claire (assommé, à terre, épuisé) où il prend une fois et demie les dégâts ;
 *  - un coup simple ôte un cœur, un gros coup (charge, plongeon) deux.
 * Sprites : GothicVania (Luis Zuno, domaine public), via G.Atlas.gardiens ; sans atlas, une silhouette sombre.
 * Lot 24 : la garde, le CHOQUÉ à élan 5, les trois phases, les répliques et le gigantisme (b.E) vivent dans seigneurs.js.
 */
(function (G) {
  'use strict';
  const U = G.util, FX = G.Effets;
  const GRAV = 1220;

  // ---------------------------------------------------------------- outils communs
  const planche = cle => (G.Atlas && G.Atlas.gardiens ? G.Atlas.gardiens[cle] : null);
  function image(cle, pose, i) {
    const s = planche(cle);
    if (!s || !s[pose]) return null;
    const a = s[pose];
    return Array.isArray(a) ? a[((Math.floor(i) % a.length) + a.length) % a.length] : a;
  }
  function dessinerImage(ctx, img, b, x, y, couche, face) {
    if (couche === 1 && img && img.hd) return; // pas de calque lumineux pour les images dessinées
    if (!img) { if (couche === 0) silhouette(ctx, b, x, y); return; }
    // lot 24 : le gigantisme (b.E, seigneurs.js) agrandit l'image autour des pieds
    G.Boss.echelle(ctx, x, y, b.E, () => G.Pixel.dessiner(ctx, img, x, y, face || b.face, b.flash > 0 ? 1 : 0));
  }
  // Repli sans atlas : une masse sombre, deux yeux rouges
  function silhouette(ctx, b, x, y) {
    ctx.fillStyle = b.flash > 0 ? '#ffffff' : '#140a12';
    ctx.fillRect(Math.round(x - b.w / 2), Math.round(y - b.h), b.w, b.h);
    ctx.fillStyle = '#ff4d58';
    const ey = Math.round(y - b.h + 6), ex = Math.round(x + b.face * b.w * 0.2);
    ctx.fillRect(ex - 3, ey, 2, 2); ctx.fillRect(ex + 2, ey, 2, 2);
  }

  const centre = b => [b.x + b.w / 2, b.y + b.h / 2];
  const heros = jeu => [jeu.J.x + jeu.J.w / 2, jeu.J.y + jeu.J.h / 2];
  function armer(b, att, t) { b.etat = att + 'Armer'; b.att = att; b.t = t; b.elan = true; b.alerte = 0.3; b.vx = 0; G.Son.jouer('elan'); }
  function repos(b, t) { b.etat = 'repos'; b.t = t; b.elan = false; }
  function assomme(b, t) { b.etat = 'assomme'; b.t = t; b.epuise = t; b.elan = false; b.vx = 0; FX.texte('ÉTOURDI', b.x + b.w / 2, b.y - 8, '#ffd27a', 0.9); }
  // tirage pondéré : [['attaque', poids], ...]
  function tirer(liste) {
    let s = 0; for (const [, p] of liste) s += p;
    let r = Math.random() * s;
    for (const [a, p] of liste) { r -= p; if (r <= 0) return a; }
    return liste[0][0];
  }
  function marque(jeu, x, y, vie, r) {
    jeu.projectiles.push({ type: 'marque', x, y, vx: 0, vy: 0, r: r || 9, vie, vie0: vie, camp: 'n', deg: 0, touches: new Set() });
  }
  // projectile de gardien : touche le héros (camp 'e'), dessiné ici ; attente > 0 : pas encore actif
  function proj(jeu, o) {
    const p = Object.assign({ vx: 0, vy: 0, r: 4, vie: 3, camp: 'e', deg: 16, touches: new Set(), gardien: true }, o);
    p.vie0 = p.vie;
    if (p.attente > 0) p.actif = false;
    jeu.projectiles.push(p);
    return p;
  }
  // Physique et suivi des projectiles de gardiens (gravité, rebonds, délai d'activation)
  function majProjectiles(jeu, dt, A) {
    for (const p of jeu.projectiles) {
      if (!p.gardien || p.mort) continue;
      if (p.attente > 0) { p.attente -= dt; if (p.attente <= 0) { p.actif = true; if (p.alActif) p.alActif(p); } }
      if (p.grav) p.vy += p.grav * dt;
      if (p.rebonds !== undefined && p.y + p.r >= A.sol && p.vy > 0) {
        p.y = A.sol - p.r; p.vy = -p.vy * 0.55; p.vx *= 0.8;
        if (p.rebonds-- <= 0) p.mort = true; else G.Son.jouer('choc', 0.3);
      }
      if (p.suit && p.actif === false) { const [jx] = heros(jeu); p.x = U.lerp(p.x, jx, dt * 6); }
      if (p.chute && p.actif !== false && p.y >= A.sol - (p.h || 0) / 2) { p.mort = true; FX.poussiere(p.x, A.sol, 8, 0); }
    }
  }
  // gravité, sol et murs de l'arène pour les gardiens qui marchent ; renvoie le mur touché (-1, 1) ou 0
  function physique(b, dt) {
    const A = b.arene;
    if (!b.vole) b.vy += GRAV * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (!b.vole && b.y + b.h > A.sol) { b.y = A.sol - b.h; b.vy = 0; b.sol = true; }
    let mur = 0;
    if (b.x < A.x0 + 6) { b.x = A.x0 + 6; mur = -1; }
    if (b.x > A.x1 - b.w - 6) { b.x = A.x1 - b.w - 6; mur = 1; }
    // lot 25 : un vrai mur de pierre (il s'y assomme) ou seulement le bord de la fenêtre de combat (il s'arrête)
    const V = A.vraie || A;
    b.murVrai = mur < 0 ? A.x0 <= V.x0 + 1 : mur > 0 ? A.x1 >= V.x1 - 1 : false;
    return mur;
  }
  function contact(b, jeu, deg, marge) {
    const J = jeu.J, m = marge || 2;
    if (b.etat !== 'eveil' && U.chevauche(b.x + m, b.y + m, b.w - m * 2, b.h - m * 2, J.x, J.y, J.w, J.h)) G.Joueur.blesser(J, deg, b.x + b.w / 2, jeu);
  }
  function ondes(jeu, x, sol, deg) { G.Combat.onde(jeu, x, sol, 1, 'e', deg || 16); G.Combat.onde(jeu, x, sol, -1, 'e', deg || 16); }
  function choc(jeu, x, sol, force) { FX.poussiere(x, sol, 16, 0); FX.secouer(force || 8); G.Son.jouer('ecrase'); }
  // vole vers une cible, en douceur
  function voler(b, dt, tx, ty, k) { b.x = U.lerp(b.x, tx - b.w / 2, dt * k); b.y = U.lerp(b.y, ty - b.h / 2, dt * k); }

  // Tronc commun de chaque mise à jour : chronos, état « brisé » (tromblon pendant un élan) et « assommé »
  function debut(b, dt) {
    b.t -= dt * (b.vit || 1);
    if (b.epuise > 0) b.epuise -= dt;
    if (b.etat === 'brise' || b.etat === 'assomme') { b.vx *= 0.8; if (b.t <= 0) repos(b, 0.3); return true; }
    if (b.etat === 'eveil' && b.t <= 0) { repos(b, 0.6); G.Son.jouer('gong'); }
    return b.etat === 'eveil';
  }

  // ---------------------------------------------------------------- 1. Maître Ansel, le Bouc du Bûcher
  const bouc = {
    nom: 'Maître Ansel, le Bouc du Bûcher', vie: 460,
    creer(b) { b.w = 18; b.h = 30; b.x = b.arene.x1 - 100; b.y = b.arene.sol - b.h; },
    phase(b) { b.vit = 1.2; },
    maj(b, dt, jeu) {
      const A = b.arene, [jx] = heros(jeu), [bx] = centre(b), d = Math.abs(jx - bx);
      if (!debut(b, dt)) switch (b.etat) {
        case 'repos':
          b.face = jx > bx ? 1 : -1; b.vx = b.face * (b.phase >= 2 ? 55 : 40);
          if (b.t <= 0) {
            const att = b.phase >= 2 && Math.random() < 0.3 ? 'brasier'
              : tirer(d < 80 ? [['souffle', 4], ['bond', 3], ['charge', 3]] : [['charge', 4.5], ['souffle', 3.5], ['bond', 2]]);
            armer(b, att, { souffle: 0.55, bond: 0.45, charge: 0.6, brasier: 0.7 }[att]);
          }
          break;
        case 'souffleArmer': if (b.t <= 0) {
          const n = b.phase >= 2 ? 5 : 3;
          for (let k = 0; k < n; k++) proj(jeu, { type: 'bouleFeu', x: bx + b.face * 10 * b.E, y: b.y + 9 * b.E, vx: b.face * 160, vy: (k - (n - 1) / 2) * 35, r: 4, deg: 16 });
          G.Son.jouer('projectile'); FX.lumiere(bx + b.face * 10 * b.E, b.y + 9 * b.E, 40, 0.8, 0.2, '#ff8a2a');
          b.etat = 'souffle'; b.t = 0.35; b.elan = false;
        } break;
        case 'souffle': if (b.t <= 0) repos(b, 0.55); break;
        case 'bondArmer': if (b.t <= 0) {
          const tx = U.clamp(jx, A.x0 + 30, A.x1 - 30);
          b.etat = 'bond'; b.elan = false; b.vx = (tx - bx) / 0.7; b.vy = -430; b.sol = false; G.Son.jouer('cri', 0.5);
        } break;
        case 'bond':
          if (b.sol && b.vy === 0) {
            b.vx = 0; ondes(jeu, bx, A.sol, 16); choc(jeu, bx, A.sol, 8);
            if (Math.abs(jx - bx) < 26 && jeu.J.y + jeu.J.h > A.sol - 26) G.Joueur.blesser(jeu.J, 22, bx, jeu);
            repos(b, 0.7);
          }
          break;
        case 'chargeArmer': b.face = jx > bx ? 1 : -1; if (b.t <= 0) { b.etat = 'charge'; b.elan = false; b.t = 1.4; b.vx = b.face * 235; G.Son.jouer('cri', 0.6); } break;
        case 'charge':
          if (Math.random() < 0.5) FX.poussiere(bx - b.face * 8, A.sol, 1, -b.face);
          if (b.t <= 0) repos(b, 0.5);
          break;
        case 'brasierArmer': if (b.t <= 0) {
          b.etat = 'brasier'; b.t = 1.7; b.elan = false; G.Son.jouer('nova');
          const xs = [jx, jx - 72, jx + 72].map(x => U.clamp(x, A.x0 + 16, A.x1 - 16));
          xs.forEach((x, k) => {
            marque(jeu, x, A.sol - 2, 0.7 + k * 0.2, 10);
            proj(jeu, { type: 'colonneFeu', x, y: A.sol - 38, r: 9, h: 76, vie: 1.4 + k * 0.2, attente: 0.7 + k * 0.2, deg: 18, persiste: true, traverse: true,
              alActif: p => { FX.secouer(5); G.Son.jouer('tue'); FX.lumiere(p.x, A.sol - 40, 70, 0.9, 0.4, '#ff6a1a'); } });
          });
        } break;
        case 'brasier':
          if (Math.random() < 0.6) FX.particule(bx + (Math.random() - 0.5) * 16, b.y + Math.random() * b.h, 0, -60, 0.4, '#ff8a2a', 1, FX.EMIS);
          if (b.t <= 0) { b.etat = 'eteint'; b.t = 1.1; b.epuise = 1.1; FX.texte('ÉTEINT', bx, b.y - 8, '#ffd27a', 0.9); }
          break;
        case 'eteint': if (b.t <= 0) repos(b, 0.3); break;
      }
      const mur = physique(b, dt);
      if (b.etat === 'charge' && mur && !b.murVrai) { b.vx = 0; repos(b, 0.35); FX.poussiere(bx, A.sol, 8, -mur, '#8a7a6a'); } // il freine
      else if (b.etat === 'charge' && mur) { b.x -= mur * 4; assomme(b, 1.25); choc(jeu, bx, A.sol, 9); FX.etincelles(bx + mur * 9, b.y + 10, 10, '#ffd27a'); }
      contact(b, jeu, b.etat === 'charge' ? 22 : b.etat === 'brasier' ? 18 : 14, b.etat === 'brasier' ? -4 : 2);
    },
    dessiner(b, ctx, cx, cy, couche) {
      const x = b.x + b.w / 2 - cx, y = b.y + b.h - cy, t = b.anim;
      let img;
      if (b.etat === 'brasier' || b.etat === 'brasierArmer') img = image('bouc', 'brasier', t * 10 % 3);
      else if (b.etat === 'souffleArmer') img = image('bouc', 'souffle', b.t > 0.3 ? 0 : 1);
      else if (b.etat === 'souffle') img = image('bouc', 'souffle', 2 + (t * 10 % 2));
      else img = image('bouc', 'repos', t * (b.etat === 'charge' ? 18 : 8));
      const tr = b.etat === 'chargeArmer' || b.etat === 'assomme' ? (Math.random() - 0.5) * 2 : 0;
      dessinerImage(ctx, img, b, x + tr, y, couche);
      if (couche === 1 && b.phase >= 2) { const E = b.E || 1; ctx.globalAlpha = 0.25; ctx.fillStyle = '#ff6a1a'; ctx.fillRect(Math.round(x - 10 * E), Math.round(y - 34 * E), 20 * E, 34 * E); ctx.globalAlpha = 1; }
    }
  };

  // ---------------------------------------------------------------- 3. Le Trésorier des Ossuaires
  const avare = {
    nom: 'Le Trésorier des Ossuaires', vie: 720,
    creer(b) { b.w = 34; b.h = 44; b.vole = true; b.x = (b.arene.x0 + b.arene.x1) / 2 - 17; b.y = b.arene.sol - 220; b.cible = null; },
    phase(b) { b.vit = 1.15; },
    maj(b, dt, jeu) {
      const A = b.arene, [jx, jy] = heros(jeu), [bx, by] = centre(b), haut = A.sol - 120;
      if (b.etat === 'eveil') voler(b, dt, bx, haut, 1.2);
      if (!debut(b, dt)) switch (b.etat) {
        case 'repos': {
          b.face = jx > bx ? 1 : -1;
          if (!b.cible || Math.random() < dt * 0.6) b.cible = { x: A.x0 + 70 + Math.random() * (A.x1 - A.x0 - 140), y: haut + Math.random() * 30 };
          voler(b, dt, b.cible.x, b.cible.y + Math.sin(b.anim * 2) * 6, 1.3);
          if (b.t <= 0) {
            const att = tirer(b.phase >= 2 ? [['souffle', 3], ['oboles', 2.5], ['plongee', 3], ['chaines', 3]] : [['souffle', 3.5], ['oboles', 3], ['plongee', 3.5]]);
            armer(b, att, { souffle: 1.0, oboles: 0.5, plongee: 0.65, chaines: 0.6 }[att]);
            if (att === 'souffle') { b.bord = jx > (A.x0 + A.x1) / 2 ? -1 : 1; } // il va au bord opposé au héros
            if (att === 'plongee') { b.cible = { x: U.clamp(jx, A.x0 + 30, A.x1 - 30), y: haut }; // y : sert au retour en vol (sans lui, b.y devenait NaN)
 marque(jeu, b.cible.x, A.sol - 2, 0.65, 14); }
            if (b.phase >= 2 && Math.random() < 0.3 && jeu.ennemis.filter(e => !e.mort).length < 3) jeu.invoquer('corbeau', 1, bx, by);
          }
          break;
        }
        case 'souffleArmer': {
          const tx = b.bord < 0 ? A.x0 + 40 : A.x1 - 40;
          voler(b, dt, tx, A.sol - 40, 3); b.face = -b.bord;
          if (b.t <= 0) {
            b.etat = 'souffle'; b.t = 1.0; b.elan = false; G.Son.jouer('nova'); FX.secouer(4);
            const L = 190;
            b.jet = proj(jeu, { type: 'souffleDemon', x: bx + b.face * (14 + L / 2), y: A.sol - 16, r: L / 2, h: 26, vie: 1.0, deg: 16, persiste: true, traverse: true, face: b.face });
          }
          break;
        }
        case 'souffle': if (b.t <= 0) { b.jet = null; repos(b, 0.6); } break;
        case 'obolesArmer': voler(b, dt, bx, haut - 10, 2); if (b.t <= 0) {
          const n = b.phase >= 2 ? 7 : 5;
          for (let k = 0; k < n; k++) proj(jeu, { type: 'obole', x: bx, y: by + 8, vx: (Math.random() * 2 - 1) * 150, vy: -120 - Math.random() * 100, grav: 600, rebonds: 2, r: 3, vie: 3.2, deg: 14, traverse: true });
          G.Son.jouer('projectile'); FX.etincelles(bx, by + 8, 10, '#ffd27a');
          repos(b, 0.8);
        } break;
        case 'plongeeArmer': b.y -= dt * 25; if (b.t <= 0) { b.etat = 'plongee'; b.elan = false; b.vy = 120; } break;
        case 'plongee':
          b.vy += 1500 * dt; b.y += b.vy * dt; b.x = U.lerp(b.x, b.cible.x - b.w / 2, dt * 8);
          if (b.y + b.h >= A.sol) {
            b.y = A.sol - b.h; b.vy = 0; ondes(jeu, bx, A.sol, 18); choc(jeu, bx, A.sol, 12); G.Son.jouer('gong');
            if (Math.abs(jx - bx) < 34 && jy > A.sol - 40) G.Joueur.blesser(jeu.J, 24, bx, jeu);
            b.etat = 'aTerre'; b.t = 1.6; b.epuise = 1.6;
          }
          break;
        case 'aTerre': if (b.t <= 0) repos(b, 0.4); break;
        case 'chainesArmer': voler(b, dt, bx, haut, 2); if (b.t <= 0) {
          const dep = jx > bx ? A.x0 + 8 : A.x1 - 8, dir = jx > bx ? 1 : -1;
          proj(jeu, { type: 'chaineSol', x: dep, y: A.sol - 6, vx: dir * 230, r: 10, h: 12, vie: (A.x1 - A.x0) / 230, deg: 16, persiste: true, traverse: true });
          if (b.phase >= 2) jeu.retards.push({ t: 0.7, f: () => proj(jeu, { type: 'chaineSol', x: A.x0 + A.x1 - dep, y: A.sol - 6, vx: -dir * 230, r: 10, h: 12, vie: (A.x1 - A.x0) / 230, deg: 16, persiste: true, traverse: true }) });
          G.Son.jouer('lameLourde'); repos(b, 1.2);
        } break;
      }
      // le jet suit la bouche
      if (b.jet && !b.jet.mort) { b.jet.x = b.x + b.w / 2 + b.face * (14 + b.jet.r); }
      b.x = U.clamp(b.x, A.x0 + 4, A.x1 - b.w - 4);
      contact(b, jeu, b.etat === 'plongee' ? 22 : 14, 4);
    },
    dessiner(b, ctx, cx, cy, couche) {
      const x = b.x + b.w / 2 - cx, y = b.y + b.h - cy + 8 * (b.E || 1), t = b.anim;
      let img;
      if (b.etat === 'souffleArmer' || b.etat === 'souffle') img = image('avare', 'attaque', b.etat === 'souffle' ? 4 + t * 10 % 3 : Math.min(3, (1 - b.t) * 4));
      else if (b.etat === 'plongee' || b.etat === 'aTerre') img = image('avare', 'attaque', 2);
      else img = image('avare', 'repos', t * 8);
      dessinerImage(ctx, img, b, x, y, couche);
    }
  };

  // ---------------------------------------------------------------- 4. Le Destrier du Batelier
  const destrier = {
    nom: 'Le Destrier du Batelier', vie: 760,
    creer(b) { b.w = 44; b.h = 32; b.x = b.arene.x1 - 110; b.y = b.arene.sol - b.h; },
    phase(b) { b.vit = 1.15; },
    maj(b, dt, jeu) {
      const A = b.arene, [jx] = heros(jeu), [bx] = centre(b);
      if (!debut(b, dt)) switch (b.etat) {
        case 'repos':
          b.face = jx > bx ? 1 : -1; b.vx = b.face * 28;
          if (b.t <= 0) {
            const att = tirer([['charge', 4.5], ['cabre', 3], ['saut', 2.5]]);
            armer(b, att, { charge: 0.75, cabre: 0.55, saut: 0.4 }[att]);
            b.charges = b.phase >= 2 ? 2 : 1;
          }
          break;
        case 'chargeArmer':
          b.face = jx > bx ? 1 : -1; b.vx = -b.face * 12;
          if (Math.random() < 0.4) FX.poussiere(bx - b.face * 18, A.sol, 1, -b.face);
          if (b.t <= 0) { b.etat = 'charge'; b.elan = false; b.vx = b.face * 310; b.t = 3; b.trace = 0; G.Son.jouer('cri', 0.7); }
          break;
        case 'charge':
          if (Math.random() < 0.7) FX.poussiere(bx - b.face * 20, A.sol, 1, -b.face, '#7a1a2a');
          if (b.phase >= 2 && (b.trace += Math.abs(b.vx) * dt) > 46) {
            b.trace = 0;
            proj(jeu, { type: 'flamme', x: bx - b.face * 22, y: A.sol - 5, r: 6, h: 10, vie: 1.8, attente: 0.15, deg: 14, persiste: true, traverse: true });
          }
          break;
        case 'cabreArmer': if (b.t <= 0) {
          b.elan = false; ondes(jeu, bx + b.face * 16, A.sol, 18); choc(jeu, bx, A.sol, 9);
          if (b.phase >= 2) jeu.retards.push({ t: 0.35, f: () => { ondes(jeu, b.x + b.w / 2, A.sol, 18); choc(jeu, b.x + b.w / 2, A.sol, 6); } });
          repos(b, 0.7);
        } break;
        case 'sautArmer': if (b.t <= 0) {
          const tx = U.clamp(jx + b.face * 70, A.x0 + 40, A.x1 - 40);
          b.etat = 'saut'; b.elan = false; b.vx = (tx - bx) / 0.75; b.vy = -400; b.sol = false;
        } break;
        case 'saut':
          if (b.sol && b.vy === 0) { b.vx = 0; ondes(jeu, bx, A.sol, 16); choc(jeu, bx, A.sol, 9); repos(b, 0.6); }
          break;
      }
      const mur = physique(b, dt);
      if (b.etat === 'charge' && mur && !b.murVrai) { // lot 25 : au bord de la fenêtre, il pivote sans se cogner
        FX.poussiere(bx, A.sol, 10, -mur, '#8a7a6a');
        if (--b.charges > 0) { b.face = -mur; armer(b, 'charge', 0.35); } else { b.vx = 0; repos(b, 0.5); }
      } else if (b.etat === 'charge' && mur) {
        b.x -= mur * 4; choc(jeu, bx, A.sol, 12); FX.etincelles(bx + mur * 22, b.y + 10, 12, '#ffd27a'); G.Son.jouer('gong');
        if (--b.charges > 0) { b.face = -mur; armer(b, 'charge', 0.35); }
        else assomme(b, b.phase >= 2 ? 1.1 : 1.4);
      }
      contact(b, jeu, b.etat === 'charge' ? 24 : 14, 4);
    },
    dessiner(b, ctx, cx, cy, couche) {
      const x = b.x + b.w / 2 - cx, y = b.y + b.h - cy, t = b.anim;
      const img = b.etat === 'charge' || b.etat === 'saut' ? image('destrier', 'galop', t * 14)
        : image('destrier', 'repos', t * (b.etat === 'chargeArmer' || b.etat === 'cabreArmer' ? 16 : 6));
      const tr = b.etat === 'assomme' ? (Math.random() - 0.5) * 2 : 0;
      dessinerImage(ctx, img, b, x + tr, y + (b.etat === 'cabreArmer' ? -2 : 0), couche);
    }
  };

  // ---------------------------------------------------------------- 5. Sœur Ysolde, l'Hérésiarque
  const heresiarque = {
    nom: 'Sœur Ysolde, l’Hérésiarque', vie: 820,
    creer(b) { b.w = 22; b.h = 40; b.vole = true; b.x = (b.arene.x0 + b.arene.x1) / 2 - 11; b.y = b.arene.sol - 220; },
    phase(b) { b.vit = 1.15; },
    maj(b, dt, jeu) {
      const A = b.arene, [jx, jy] = heros(jeu), [bx, by] = centre(b), haut = A.sol - 110;
      if (b.etat === 'eveil') voler(b, dt, bx, haut, 1.2);
      if (!debut(b, dt)) switch (b.etat) {
        case 'repos':
          b.face = jx > bx ? 1 : -1;
          if (!b.cible || Math.random() < dt * 0.7) b.cible = { x: A.x0 + 60 + Math.random() * (A.x1 - A.x0 - 120), y: haut + Math.random() * 40 };
          voler(b, dt, b.cible.x, b.cible.y + Math.sin(b.anim * 2.4) * 8, 1.5);
          if (b.t <= 0) {
            if (b.phase >= 2 && Math.random() < 0.35) { // elle disparaît et reparaît de l'autre côté
              FX.etincelles(bx, by, 14, '#fff6d8'); FX.flash('#fff6d8', 0.12);
              b.x = (jx > (A.x0 + A.x1) / 2 ? A.x0 + 60 : A.x1 - 60) - b.w / 2; b.y = haut - b.h / 2; b.cible = null;
              FX.etincelles(b.x + b.w / 2, b.y + b.h / 2, 14, '#fff6d8'); G.Son.jouer('nova', 0.5);
            }
            const att = tirer(b.phase >= 2 ? [['plumes', 3], ['jugement', 2.5], ['plongee', 2.5], ['croix', 3]] : [['plumes', 4], ['jugement', 3], ['plongee', 3]]);
            armer(b, att, { plumes: 0.5, jugement: 0.5, plongee: 0.65, croix: 0.85 }[att]);
            if (att === 'croix') {
              const cxx = U.clamp(jx, A.x0 + 10, A.x1 - 10), cyy = U.clamp(jy, A.haut + 20, A.sol - 10);
              proj(jeu, { type: 'rayonCroix', x: (A.x0 + A.x1) / 2, y: cyy, r: (A.x1 - A.x0) / 2, h: 8, vie: 1.25, attente: 0.85, deg: 18, persiste: true, traverse: true, alActif: () => { FX.secouer(6); G.Son.jouer('nova'); } });
              proj(jeu, { type: 'rayonCroix', x: cxx, y: (A.haut + A.sol) / 2, r: 4, h: A.sol - A.haut, vie: 1.25, attente: 0.85, deg: 18, persiste: true, traverse: true, vertical: true });
            }
          }
          break;
        case 'plumesArmer': if (b.t <= 0) {
          const n = b.phase >= 2 ? 7 : 5, a0 = Math.atan2(jy - by, jx - bx);
          const vague = w => { for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * 0.2 + w * 0.1; proj(jeu, { type: 'plume', x: bx, y: by, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 3, vie: 3, deg: 16 }); } G.Son.jouer('projectile'); };
          vague(0); if (b.phase >= 2) jeu.retards.push({ t: 0.4, f: () => vague(1) });
          b.etat = 'chante'; b.t = 0.5; b.elan = false;
        } break;
        case 'chante': if (b.t <= 0) repos(b, 0.5); break;
        case 'jugementArmer': if (b.t <= 0) {
          const n = b.phase >= 2 ? 5 : 3;
          for (let k = 0; k < n; k++) {
            const x = U.clamp(jx + (k - (n - 1) / 2) * 52 + (Math.random() - 0.5) * 16, A.x0 + 12, A.x1 - 12), att = 0.8 + k * 0.12;
            marque(jeu, x, A.sol - 2, att, 10);
            proj(jeu, { type: 'colonneLumiere', x, y: A.sol - 60, r: 8, h: 120, vie: att + 0.45, attente: att, deg: 18, persiste: true, traverse: true, alActif: () => { FX.secouer(3); G.Son.jouer('choc', 0.5); } });
          }
          b.etat = 'chante'; b.t = 0.9; b.elan = false; G.Son.cloche(392, 0.15, 2);
        } break;
        case 'plongeeArmer': b.face = jx > bx ? 1 : -1; b.y -= dt * 20; if (b.t <= 0) {
          const a = Math.atan2(jy - by, jx - bx);
          b.etat = 'plongee'; b.elan = false; b.vx = Math.cos(a) * 330; b.vy = Math.max(120, Math.sin(a) * 330); b.t = 1.2;
        } break;
        case 'plongee':
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (Math.random() < 0.7) FX.particule(bx, by, 0, 0, 0.3, '#fff6d8', 1, FX.EMIS);
          if (b.y + b.h >= A.sol || b.t <= 0) {
            b.y = Math.min(b.y, A.sol - b.h); b.vx = b.vy = 0; ondes(jeu, bx, A.sol, 14); choc(jeu, bx, A.sol, 7);
            b.etat = 'aTerre'; b.t = 1.4; b.epuise = 1.4; FX.texte('À TERRE', bx, b.y - 8, '#ffd27a', 0.9);
          }
          break;
        case 'aTerre': if (b.t <= 0) repos(b, 0.3); break;
        case 'croixArmer': if (b.t <= 0) { b.etat = 'chante'; b.t = 0.6; b.elan = false; } break;
      }
      b.x = U.clamp(b.x, A.x0 + 4, A.x1 - b.w - 4);
      contact(b, jeu, b.etat === 'plongee' ? 22 : 14, 3);
    },
    dessiner(b, ctx, cx, cy, couche) {
      const x = b.x + b.w / 2 - cx, y = b.y + b.h - cy + 6 * (b.E || 1), t = b.anim;
      const img = b.etat === 'plongee' || b.etat === 'plongeeArmer' || b.etat === 'plumesArmer' || b.etat === 'aTerre'
        ? image('heresiarque', 'attaque', b.etat === 'plongee' ? 2 : b.etat === 'aTerre' ? 0 : 1)
        : image('heresiarque', 'repos', t * 9);
      dessinerImage(ctx, img, b, x, y, couche);
    }
  };

  // ---------------------------------------------------------------- 6. La Veuve à la Lanterne
  const veuve = {
    nom: 'La Veuve à la Lanterne', vie: 860,
    creer(b) {
      const A = b.arene;
      b.w = 22; b.h = 46;
      b.pivot = { x: (A.x0 + A.x1) / 2, y: A.haut };
      b.corde = Math.max(60, A.sol - 44 - A.haut - b.h * 2); // b.h sera doublé par le gigantisme (seigneurs.js)
      b.ang = 0; b.serie = 0; b.x = b.pivot.x - b.w / 2; b.y = b.pivot.y + b.corde; b.vole = true;
    },
    phase(b, p, jeu) {
      b.vit = 1.15; b.libre = true; b.corde = 0;
      FX.etincelles(b.x + b.w / 2, b.y, 12, '#c8bca4'); G.Son.jouer('lameLourde');
      jeu.invoquer('ombre', 2, b.x + b.w / 2, b.y);
    },
    maj(b, dt, jeu) {
      const A = b.arene, [jx, jy] = heros(jeu), [bx, by] = centre(b);
      // le balancement, tant qu'elle tient à sa corde (il s'arrête quand elle « respire »)
      if (!b.libre) {
        // lot 25 : sa corde glisse le long de la poutre pour suivre le héros
        b.pivot.x = U.lerp(b.pivot.x, U.clamp(jx, A.x0 + 90, A.x1 - 90), dt * 0.45);
        const amp = b.etat === 'souffle' ? 0 : 0.75;
        b.phi = (b.phi || 0) + dt * 1.1 * (b.etat === 'souffle' ? 0 : 1);
        b.ang = U.lerp(b.ang, Math.sin(b.phi) * amp, dt * 3);
        b.x = b.pivot.x + Math.sin(b.ang) * b.corde - b.w / 2;
        b.y = b.pivot.y + Math.cos(b.ang) * b.corde;
      }
      b.face = jx > bx ? 1 : -1;
      if (!debut(b, dt)) switch (b.etat) {
        case 'repos':
          if (b.libre) voler(b, dt, jx + (bx > jx ? 60 : -60), Math.min(jy - 60, A.sol - 90), 0.9);
          if (b.t <= 0) {
            if (!b.libre && b.serie >= 2) { b.serie = 0; b.etat = 'souffle'; b.t = 1.7; b.epuise = 1.7; FX.texte('ELLE RESPIRE', bx, b.y - 8, '#c8d8c0', 1); break; }
            const att = tirer(b.libre ? [['lanterne', 3], ['noeuds', 2], ['pendaison', 3.5]] : [['lanterne', 3.5], ['noeuds', 3.5]]);
            armer(b, att, { lanterne: 0.5, noeuds: 0.55, pendaison: 0.4 }[att]);
            b.serie++;
          }
          break;
        case 'souffle': if (b.t <= 0) repos(b, 0.3); break;
        case 'lanterneArmer': if (b.t <= 0) {
          const n = b.libre ? 5 : 3;
          for (let k = 0; k < n; k++) {
            const a = Math.atan2(jy - by, jx - bx) + (k - (n - 1) / 2) * 0.22;
            G.Combat.tirer(jeu, bx + b.face * 10, by, Math.cos(a) * 125, Math.sin(a) * 125, 'feu', 'e', 16, 3);
          }
          G.Son.jouer('projectile'); FX.lumiere(bx + b.face * 10, by, 50, 0.8, 0.25, '#7ae0ff');
          repos(b, 0.8);
        } break;
        case 'noeudsArmer': if (b.t <= 0) {
          const n = b.libre ? 5 : 4;
          for (let k = 0; k < n; k++) {
            const x = U.clamp(jx + (k - (n - 1) / 2) * 44 + (Math.random() - 0.5) * 20, A.x0 + 12, A.x1 - 12), att = 0.6 + k * 0.15;
            marque(jeu, x, A.sol - 2, att + 0.3, 8);
            proj(jeu, { type: 'noeud', x, y: A.haut + 10, vy: 0, r: 5, h: 16, vie: att + 1.2, attente: att, deg: 16, persiste: true, traverse: true, chute: true, alActif: p => { p.vy = 480; G.Son.jouer('lame', 0.4); } });
          }
          repos(b, 1.1);
        } break;
        case 'pendaisonArmer': if (b.t <= 0) {
          proj(jeu, { type: 'noeud', x: jx, y: Math.max(A.haut + 10, jy - 70), vy: 0, r: 6, h: 16, vie: 2.2, attente: 0.9, suit: true, deg: 22, persiste: true, traverse: true, chute: true, alActif: p => { p.vy = 560; G.Son.jouer('lameLourde', 0.6); } });
          repos(b, 1.3); b.elan = false;
        } break;
      }
      b.x = U.clamp(b.x, A.x0 + 4, A.x1 - b.w - 4);
      contact(b, jeu, 14, 4);
    },
    dessiner(b, ctx, cx, cy, couche) {
      const x = b.x + b.w / 2 - cx, y = b.y + b.h - cy + 8 * (b.E || 1), t = b.anim;
      if (couche === 0 && !b.libre) {
        // la corde, du plafond à la nuque
        const px = b.pivot.x - cx, py = b.pivot.y - cy, hx = x, hy = b.y - cy + 2;
        ctx.fillStyle = '#6a5038';
        const n = Math.ceil(Math.hypot(hx - px, hy - py)), E = b.E || 1;
        for (let k = 0; k <= n; k += 1) ctx.fillRect(Math.round(px + (hx - px) * k / n), Math.round(py + (hy - py) * k / n), E, 1);
      }
      const img = image('veuve', 'flotte', t * (b.etat === 'souffle' ? 3 : 7));
      if (b.libre) ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 6);
      dessinerImage(ctx, img, b, x, y, couche);
      ctx.globalAlpha = 1;
    }
  };

  // ---------------------------------------------------------------- dessin des projectiles des gardiens
  function dessinerProjectile(p, ctx, x, y) {
    const t = (p.vie0 - p.vie);
    switch (p.type) {
      case 'bouleFeu': {
        const img = image('bouc', 'boule', t * 12);
        if (img) G.Pixel.dessiner(ctx, img, x, y + 4, p.vx < 0 ? -1 : 1, 0);
        else { ctx.fillStyle = '#ff8a2a'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 1, y - 1, 3, 3); }
        if (Math.random() < 0.5) FX.particule(p.x, p.y, -p.vx * 0.1, -20, 0.25, '#ff8a2a', 1, FX.EMIS);
        break;
      }
      case 'colonneFeu': {
        if (p.actif === false) break;
        const img = image('bouc', 'brasier', 3 + (t * 12) % 3);
        const k = Math.min(1, p.vie / 0.25);
        ctx.globalAlpha = k;
        if (img) G.Pixel.dessiner(ctx, img, x, y + p.h / 2, 1, 0);
        else { ctx.fillStyle = '#ff6a1a'; ctx.fillRect(x - 8, y - p.h / 2, 16, p.h); ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 3, y - p.h / 2, 6, p.h); }
        ctx.globalAlpha = 1;
        break;
      }
      case 'souffleDemon': {
        const k = Math.min(1, t * 6, p.vie * 4), L = p.r * 2 * k, f = p.face || 1;
        const img = image('avare', 'souffle', 1 + (t * 12) % 4);
        ctx.globalAlpha = Math.min(1, p.vie * 4);
        if (img) for (let d = 0; d < L; d += img.w / img.hd * 0.6) G.Pixel.dessiner(ctx, img, x - f * p.r + f * d, y + p.h / 2 + 2, f, 0);
        else { ctx.fillStyle = '#ff8a2a'; ctx.fillRect(Math.round(f > 0 ? x - p.r : x + p.r - L), y - p.h / 2, Math.round(L), p.h); }
        ctx.globalAlpha = 1;
        break;
      }
      case 'obole':
        ctx.fillStyle = '#9a7430'; ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = '#e2b85c'; ctx.fillRect(x - 2, y - 3, 4, 5); ctx.fillStyle = '#fff6d8'; ctx.fillRect(x - 1, y - 2, 1, 2);
        break;
      case 'chaineSol': {
        ctx.fillStyle = '#5a6072';
        const dir = Math.sign(p.vx) || 1;
        for (let k = 0; k < 60; k += 4) { const cx = x - dir * k; ctx.fillRect(cx - 1, y - 2 + ((k / 4) % 2), 3, 2); }
        ctx.fillStyle = '#c8bca4'; ctx.fillRect(x - 4, y - 6, 8, 8); ctx.fillStyle = '#13120f'; ctx.fillRect(x - 2, y - 4, 1, 2); ctx.fillRect(x + 1, y - 4, 1, 2);
        break;
      }
      case 'flamme':
        if (p.actif === false) break;
        ctx.globalAlpha = Math.min(1, p.vie * 2);
        ctx.fillStyle = '#7a1a2a'; ctx.fillRect(x - 6, y + 1, 12, 4);
        ctx.fillStyle = '#ff4d58'; ctx.fillRect(x - 4, y - 3 + Math.round(Math.sin(t * 20) * 1), 8, 5);
        ctx.fillStyle = '#ffd0b0'; ctx.fillRect(x - 1, y - 1, 2, 3);
        ctx.globalAlpha = 1;
        if (Math.random() < 0.2) FX.particule(p.x, p.y - 4, 0, -30, 0.3, '#ff4d58', 1, FX.EMIS);
        break;
      case 'plume': {
        const a = Math.atan2(p.vy, p.vx), dx = Math.round(Math.cos(a) * 3), dy = Math.round(Math.sin(a) * 3);
        ctx.fillStyle = '#c8c8d8'; ctx.fillRect(x - dx - 1, y - dy - 1, 2, 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillRect(x + dx - 1, y + dy - 1, 2, 2);
        break;
      }
      case 'colonneLumiere': {
        if (p.actif === false) break;
        const k = Math.min(1, p.vie / 0.2);
        ctx.globalAlpha = k;
        ctx.fillStyle = '#e2b85c'; ctx.fillRect(x - 7, y - p.h / 2, 14, p.h);
        ctx.fillStyle = '#fff6d8'; ctx.fillRect(x - 3, y - p.h / 2, 6, p.h);
        ctx.globalAlpha = 1;
        break;
      }
      case 'rayonCroix': {
        const v = p.vertical, w = v ? p.r * 2 : p.r * 2, h = p.h;
        if (p.actif === false) {
          ctx.fillStyle = '#ff4d58'; ctx.globalAlpha = 0.35 + 0.35 * Math.abs(Math.sin(t * 18));
          if (v) ctx.fillRect(x, y - h / 2, 1, h); else ctx.fillRect(x - w / 2, y, w, 1);
        } else {
          ctx.globalAlpha = Math.min(1, p.vie * 4);
          ctx.fillStyle = '#e2b85c'; if (v) ctx.fillRect(x - 4, y - h / 2, 8, h); else ctx.fillRect(x - w / 2, y - 4, w, 8);
          ctx.fillStyle = '#fff6d8'; if (v) ctx.fillRect(x - 1, y - h / 2, 3, h); else ctx.fillRect(x - w / 2, y - 1, w, 3);
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'noeud': {
        // corde depuis le plafond (hors champ), boucle du nœud coulant
        ctx.fillStyle = p.actif === false ? '#8a6a48' : '#6a5038';
        ctx.fillRect(x, y - 300, 1, 300 - 4);
        ctx.fillRect(x - 3, y - 4, 7, 1); ctx.fillRect(x - 4, y - 3, 1, 8); ctx.fillRect(x + 4, y - 3, 1, 8); ctx.fillRect(x - 3, y + 5, 7, 1);
        if (p.actif === false && p.suit) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 20); ctx.fillStyle = '#ff4d58'; ctx.fillRect(x - 5, y + 8, 11, 1); ctx.globalAlpha = 1; }
        break;
      }
    }
  }

  const TYPES = { bouc, avare, destrier, heresiarque, veuve };
  // les seuils de phase, les cris et les répliques sont dans seigneurs.js (lot 24)
  for (const k in TYPES) G.Boss.TYPES[k] = TYPES[k];
  // le gardien de chaque cercle est désigné dans niveaux.js (G.Niveaux.GARDIENS)
  G.Gardiens = { TYPES, dessinerProjectile, majProjectiles };
})(window.G);
