/*
 * Le Dernier Glas : le monde d'un cercle. Place les morceaux du plan (niveaux.js) dans une grille de tuiles, répond
 * aux questions de collision et déplace les corps (axe par axe, à pas courts).
 *
 * Tuiles : 0 vide, 1 pierre, 2 plateforme, 3 pics, 4 pics au plafond, 5 sol qui s'effondre,
 *          6 pics rétractables (dangereux seulement quand ils sont sortis).
 * Ex-voto (v3) : trois objets à ramasser par cercle, posés ici sur les hauteurs des morceaux (voir poserExvoto).
 * Placement (v5) : la grille est pleine de roche par défaut ; chaque morceau de la route y creuse sa forme, le
 * suivant raccordé au sol de sortie du précédent. Au-dessus des premiers morceaux, le ciel est ouvert.
 * Chaque morceau est peint dans sa propre image (decor.js), à l'approche ; le sang qui gicle y reste collé.
 */
(function (G) {
  'use strict';
  const T = G.T, U = G.util;
  const MARGE = 10;    // ciel ouvert au-dessus de la première rangée

  // Dispose une rangée en coordonnées relatives : x vers son sens de marche, y relatif au sol d'entrée (0).
  // Renvoie les morceaux posés et les bornes verticales de la rangée.
  function disposerRangee(rangee) {
    const N = G.Niveaux, dir = rangee.dir, poses = [];
    let x = 0, sol = 0, haut = Infinity, bas = -Infinity;
    for (const p of rangee.morceaux) {
      const cw = p.rows[0].length, ch = p.rows.length;
      // bord d'entrée : à gauche si l'on marche vers la droite, à droite sinon
      const solEntree = N.premierSol(p.rows, dir > 0 ? 0 : cw - 1), solSortie = N.premierSol(p.rows, dir > 0 ? cw - 1 : 0);
      const oy = sol - solEntree;
      const x0 = dir > 0 ? x : x - cw;
      poses.push({ p, x0, oy, w: cw, h: ch, sg: N.premierSol(p.rows, 0), sd: N.premierSol(p.rows, cw - 1) });
      haut = Math.min(haut, oy); bas = Math.max(bas, oy + ch);
      sol = oy + solSortie;
      x += dir * cw;
    }
    return { poses, solFin: sol, xFin: x, haut, bas };
  }

  function construire(zone, graine) {
    const N = G.Niveaux, plan = N.plan(zone, graine);
    // 1. placement absolu des morceaux (coordonnées en tuiles, origine provisoire). v5 : une seule route, plus de
    // puits ; le ciel n'est ouvert qu'au-dessus des premiers morceaux (on s'enfonce ensuite sous la terre).
    const blocs = [];
    let xEntree = 0, solEntree = 0, rang = 0;
    plan.rangees.forEach((rg, k) => {
      const d = disposerRangee(rg);
      for (const q of d.poses) blocs.push(Object.assign({}, q.p, { rows: q.p.rows, x0: xEntree + q.x0, oy: solEntree + q.oy, rangee: k, ciel: rang++ < 3 }));
      xEntree += d.xFin; solEntree += d.solFin;
    });
    // 2. normalisation : tout en coordonnées positives, avec le ciel au-dessus
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const b of blocs) { minX = Math.min(minX, b.x0); maxX = Math.max(maxX, b.x0 + b.rows[0].length); minY = Math.min(minY, b.oy); maxY = Math.max(maxY, b.oy + b.rows.length); }
    const w = maxX - minX, h = maxY - minY + MARGE + 2;
    const tuiles = new Uint8Array(w * h).fill(1);
    const friables = new Map(), retractables = [];
    const objets = [];
    const morceaux = blocs.map((b, i) => ({
      x0: b.x0 - minX, oy: b.oy - minY + MARGE, w: b.rows[0].length, h: b.rows.length, rows: b.rows,
      sg: N.premierSol(b.rows, 0), sd: N.premierSol(b.rows, b.rows[0].length - 1),
      arene: !!b.arene, boss: b.boss || null, id: b.id, calme: !!b.calme, piege: !!b.piege, recit: !!b.recit,
      pente: !!b.pente, annexe: b.annexe || null, ciel: !!b.ciel, rangee: b.rangee, graine: graine + i * 977, image: null
    }));
    // profondeur de chaque morceau (0 au seuil, 1 au plus bas) : le lointain s'assombrit en descendant
    const oys = morceaux.map(m => m.oy + Math.max(m.sg, m.sd));
    const o0 = Math.min.apply(null, oys), o1 = Math.max.apply(null, oys);
    morceaux.forEach((m, i) => { m.profondeur = o1 > o0 ? (oys[i] - o0) / (o1 - o0) : 0; });
    const niv = {
      zone, w, h, tuiles, morceaux, friables, retractables, objets, graine, t: 0,
      pxW: w * T, pxH: h * T,
      tuile(tx, ty) {
        if (tx < 0 || tx >= w) return 1;
        if (ty < 0 || ty >= h) return ty < 0 ? 0 : 1;
        const t = tuiles[ty * w + tx];
        if (t === 5) { const f = friables.get(ty * w + tx); return f && f.etat === 2 ? 0 : 1; }
        if (t === 6) return 0;                 // pics rétractables : on passe au travers (le danger est à part)
        return t;
      },
      brut(tx, ty) { return tx < 0 || tx >= w ? 1 : ty < 0 ? 0 : ty >= h ? 1 : tuiles[ty * w + tx]; },
      // Morceau contenant le point (px, py) en pixels ; à défaut (dans la roche), le plus proche en x de la même hauteur.
      morceauA(px, py) {
        const tx = Math.floor(px / T), ty = py === undefined ? null : Math.floor(py / T);
        let proche = null, dmin = Infinity;
        for (const m of morceaux) {
          if (tx < m.x0 || tx >= m.x0 + m.w) continue;
          if (ty === null || (ty >= m.oy - 1 && ty < m.oy + m.h + 2)) return m;
          const d = Math.min(Math.abs(ty - m.oy), Math.abs(ty - m.oy - m.h));
          if (d < dmin) { dmin = d; proche = m; }
        }
        return proche;
      }
    };
    // 3. creusement : chaque morceau grave sa forme ; au-dessus de la première rangée, le ciel
    for (const m of morceaux) {
      if (m.ciel) for (let y = 0; y < m.oy; y++) for (let x = 0; x < m.w; x++) tuiles[y * w + m.x0 + x] = 0;
      for (let y0 = 0; y0 < m.h; y0++) for (let x = 0; x < m.w; x++) {
        const y = y0 + m.oy;
        const ch = m.rows[y0][x], gx = m.x0 + x, i = y * w + gx;
        const cx = gx * T + T / 2, cy = y * T + T; // pied de la case
        tuiles[i] = 0;
        switch (ch) {
          case '#': tuiles[i] = 1; break;
          case '=': tuiles[i] = 2; break;
          case '^': tuiles[i] = 3; break;
          case 'v': tuiles[i] = 4; break;
          case '~': tuiles[i] = 5; friables.set(i, { etat: 0, t: 0, x: gx, y }); break;
          case 'R': tuiles[i] = 6; retractables.push({ x: gx, y, i }); break;
          case '|': objets.push({ type: '|', x: cx, y: y * T, m }); break;
          case 'G': objets.push({ type: 'G', x: cx, y: cy - T / 2, m, gx, gy: y }); break;
          case 'X': objets.push({ type: 'X', x: cx, y: y * T, m }); break;
          case '.': break;
          default: objets.push({ type: ch, x: cx, y: cy, m, gx, gy: y }); break; // E F P L B S D a A N V J c $
        }
      }
    }
    // une gargouille regarde du côté ouvert
    for (const o of objets) if (o.type === 'G') o.face = niv.brut(o.gx - 1, o.gy) === 1 ? 1 : -1;
    poserExvoto(niv, U.alea(graine ^ 0x2545f491));
    // v5 : le monde est trop grand pour tout peindre d'un coup ; les morceaux se peignent à l'approche (preparer)
    niv.peintes = [];
    for (const m of morceaux.slice(0, 4)) peindre(niv, m);
    return niv;
  }

  // Peinture à la demande (lot 23) : chaque morceau a son image (et le sang qui y colle) ; au-delà de PEINTES_MAX,
  // la plus éloignée de la caméra est oubliée (elle sera repeinte, propre, si l'on y revient).
  const PEINTES_MAX = 26;
  function peindre(niv, m) {
    m.image = G.Decor.peindreMorceau(niv, m);
    m.ctx = null;
    niv.peintes.push(m);
  }
  // Appelé à chaque image : peint ce qui est à l'écran (tout de suite) et ce qui approche (un morceau par image).
  function preparer(niv, cx, largeur) {
    const T = G.T;
    let fait = false;
    for (const m of niv.morceaux) {
      if (m.image) continue;
      const x0 = m.x0 * T, x1 = x0 + m.w * T;
      const visible = x1 > cx - 8 && x0 < cx + largeur + 8;
      const proche = x1 > cx - largeur * 1.5 && x0 < cx + largeur * 2.5;
      if (visible || (proche && !fait)) { peindre(niv, m); if (!visible) fait = true; }
    }
    if (niv.peintes.length > PEINTES_MAX) {
      const milieu = cx + largeur / 2;
      niv.peintes.sort((a, b) => Math.abs((b.x0 + b.w / 2) * T - milieu) - Math.abs((a.x0 + a.w / 2) * T - milieu));
      while (niv.peintes.length > PEINTES_MAX) { const m = niv.peintes.shift(); m.image = null; m.ctx = null; }
    }
  }
  function oublierImages(niv) { for (const m of niv.morceaux) { m.image = null; m.ctx = null; } niv.peintes = []; }

  // Ex-voto : trois par cercle, dans trois morceaux ordinaires différents, à l'endroit atteignable le plus haut de
  // chacun (au moins 4 tuiles au-dessus de son sol) : il faut grimper, viser une ruée ou un double saut pour l'avoir.
  // Un endroit praticable : une case vide, une autre au-dessus, et un appui dessous (pierre ou plateforme).
  function poserExvoto(niv, rng) {
    const appui = t => t === 1 || t === 2 || t === 5;
    // l'explorateur (explorateur.js) dit où le héros peut aller : on ne pose rien dans une poche murée
    const atteints = G.Explorateur ? G.Explorateur.analyser(niv).atteints : null;
    const candidats = [];
    for (const m of niv.morceaux) {
      if (m.calme || m.arene || m.id === 'fin') continue;
      const sol = m.oy + Math.min(m.sg, m.sd);
      let best = null;
      for (let y = m.oy + 2; y < sol - 3; y++) for (let x = m.x0 + 1; x < m.x0 + m.w - 1; x++) {
        if (niv.brut(x, y) !== 0 || niv.brut(x, y - 1) !== 0 || !appui(niv.brut(x, y + 1))) continue;
        if (atteints && !atteints.has(y * niv.w + x)) continue;
        if (niv.objets.some(o => Math.abs(o.x - (x * T + 8)) < 24 && Math.abs(o.y - (y + 1) * T) < 24)) continue;
        if (!best || y < best.y || (y === best.y && rng() < 0.3)) best = { x, y, m };
      }
      if (best) candidats.push(best);
    }
    U.melanger(rng, candidats);
    candidats.sort((a, b) => (a.y - a.m.oy) - (b.y - b.m.oy)); // les plus perchés d'abord
    candidats.slice(0, 3).forEach((c, i) => niv.objets.push({ type: 'O', x: c.x * T + 8, y: (c.y + 1) * T, m: c.m, gx: c.x, gy: c.y, i }));
  }

  // Pics rétractables : sortis ou rentrés selon le temps, en vague (chaque colonne décalée) ; prévenus 0,35 s avant.
  const CYCLE_PICS = 2.4, SORTIS = 1.0;
  function etatRetractable(niv, r) {
    const ph = (niv.t + r.x * 0.12) % CYCLE_PICS;
    return ph < SORTIS ? 'sortis' : ph > CYCLE_PICS - 0.35 ? 'alerte' : 'rentres';
  }

  // ---------------------------------------------------------------- collisions
  function solide(niv, tx, ty) { return niv.tuile(tx, ty) === 1; }

  // Déplace e (x, y en haut à gauche, w, h) de (dx, dy). Met à jour e.sol, e.murG, e.murD, e.plafond.
  // descendre : traverse les plateformes (bas + saut)
  function deplacer(niv, e, dx, dy, descendre) {
    e.murG = e.murD = false;
    if (dx !== 0) {
      e.x += dx;
      const y0 = Math.floor((e.y + 0.5) / T), y1 = Math.floor((e.y + e.h - 0.5) / T);
      if (dx > 0) {
        const tx = Math.floor((e.x + e.w) / T);
        for (let ty = y0; ty <= y1; ty++) if (solide(niv, tx, ty)) { e.x = tx * T - e.w; e.murD = true; break; }
      } else {
        const tx = Math.floor(e.x / T);
        for (let ty = y0; ty <= y1; ty++) if (solide(niv, tx, ty)) { e.x = (tx + 1) * T; e.murG = true; break; }
      }
    }
    e.sol = false; e.plafond = false;
    if (dy !== 0) {
      const basAvant = e.y + e.h;
      e.y += dy;
      const x0 = Math.floor((e.x + 0.5) / T), x1 = Math.floor((e.x + e.w - 0.5) / T);
      if (dy > 0) {
        const ty = Math.floor((e.y + e.h) / T);
        for (let tx = x0; tx <= x1; tx++) {
          const t = niv.tuile(tx, ty);
          if (t === 1 || (t === 2 && !descendre && basAvant <= ty * T + 0.01)) { e.y = ty * T - e.h; e.sol = true; e.solTuile = t; e.solX = tx; e.solY = ty; break; }
        }
      } else {
        const ty = Math.floor(e.y / T);
        for (let tx = x0; tx <= x1; tx++) if (solide(niv, tx, ty)) { e.y = (ty + 1) * T; e.plafond = true; break; }
      }
    } else {
      // posé ? (un pixel sous les pieds)
      const ty = Math.floor((e.y + e.h + 0.5) / T), x0 = Math.floor((e.x + 0.5) / T), x1 = Math.floor((e.x + e.w - 0.5) / T);
      if (Math.abs(e.y + e.h - ty * T) < 0.6) for (let tx = x0; tx <= x1; tx++) { const t = niv.tuile(tx, ty); if (t === 1 || (t === 2 && !descendre)) { e.sol = true; e.solTuile = t; e.solX = tx; e.solY = ty; break; } }
    }
  }

  // Le corps touche-t-il des pics ? (la moitié pointue de la case)
  function pics(niv, e) {
    const x0 = Math.floor((e.x + 2) / T), x1 = Math.floor((e.x + e.w - 2) / T), y0 = Math.floor(e.y / T), y1 = Math.floor((e.y + e.h - 0.5) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = niv.brut(tx, ty);
      if (t === 3 && e.y + e.h > ty * T + 9) return true;
      if (t === 6 && e.y + e.h > ty * T + 9 && niv.retractablesSortis && niv.retractablesSortis.has(ty * niv.w + tx)) return true;
      if (t === 4 && e.y < ty * T + 7) return true;
    }
    return false;
  }

  // Un rectangle touche-t-il de la pierre ? (projectiles)
  function dansPierre(niv, x, y) { return solide(niv, Math.floor(x / T), Math.floor(y / T)); }

  // Y a-t-il du sol devant ? (patrouilles)
  function solDevant(niv, e, dir) {
    const tx = Math.floor((dir > 0 ? e.x + e.w + 2 : e.x - 2) / T), ty = Math.floor((e.y + e.h + 2) / T);
    const t = niv.tuile(tx, ty);
    return (t === 1 || t === 2) && niv.brut(tx, ty) !== 3 && niv.brut(tx, ty - 1) !== 6;
  }
  function murDevant(niv, e, dir) {
    const tx = Math.floor((dir > 0 ? e.x + e.w + 1 : e.x - 1) / T);
    return solide(niv, tx, Math.floor((e.y + e.h - 2) / T)) || solide(niv, tx, Math.floor((e.y + 2) / T));
  }

  // Ligne de vue grossière (pas de pierre entre deux points)
  function voit(niv, ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 8);
    for (let i = 1; i < n; i++) { const t = i / n; if (dansPierre(niv, ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
    return true;
  }

  // Les sols qui s'effondrent
  // Avance l'horloge du monde : pics rétractables (ensemble des cases sorties, relu par pics()).
  function majPieges(niv, dt) {
    niv.t += dt;
    if (!niv.retractables.length) return;
    const s = niv.retractablesSortis || (niv.retractablesSortis = new Set());
    s.clear();
    for (const r of niv.retractables) { r.etat = etatRetractable(niv, r); if (r.etat === 'sortis') s.add(r.i); }
  }

  function majFriables(niv, dt, corps) {
    niv.friables.forEach((f, i) => {
      if (f.etat === 1) { f.t -= dt; if (f.t <= 0) { f.etat = 2; f.t = 2.6; G.Effets.debris(f.x * T + 8, f.y * T + 8, niv.zone); G.Son.jouer('atterrit', 0.6); } }
      else if (f.etat === 2) {
        f.t -= dt;
        if (f.t <= 0) {
          const occupe = corps && U.chevauche(corps.x, corps.y, corps.w, corps.h, f.x * T, f.y * T, T, T);
          if (!occupe) { f.etat = 0; }
        }
      }
    });
  }
  function marcherSur(niv, tx, ty) {
    if (niv.brut(tx, ty) !== 5) return;
    const f = niv.friables.get(ty * niv.w + tx);
    if (f && f.etat === 0) { f.etat = 1; f.t = 0.32; }
  }

  G.Monde = { construire, preparer, oublierImages, deplacer, pics, dansPierre, solDevant, murDevant, voit, majFriables, majPieges, marcherSur, solide, etatRetractable };
})(window.G);
