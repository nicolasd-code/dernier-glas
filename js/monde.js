/*
 * Le Dernier Glas : le monde d'un cercle. Assemble les morceaux (niveaux.js), garde la grille de tuiles, répond aux
 * questions de collision et déplace les corps (axe par axe, à pas courts, sans traverser les murs).
 * Tuiles : 0 vide, 1 pierre, 2 plateforme, 3 pics, 4 pics au plafond, 5 sol qui s'effondre.
 * Chaque morceau est peint une fois dans sa propre image (decor.js) ; le sang qui gicle y reste collé.
 */
(function (G) {
  'use strict';
  const T = G.T, U = G.util;

  function construire(zone, graine) {
    const plan = G.Niveaux.plan(zone, graine);
    const N = G.Niveaux;
    // placement : chaque morceau est posé pour que son sol d'entrée prolonge le sol de sortie du précédent
    const morceaux = [];
    let w = 0, sol = 0, minY = 0, maxY = 0;
    plan.forEach((p, i) => {
      const cw = p.rows[0].length, ch = p.rows.length;
      const sg = N.premierSol(p.rows, 0), sd = N.premierSol(p.rows, cw - 1);
      const oy = sol - sg;
      sol = oy + sd;
      minY = Math.min(minY, oy); maxY = Math.max(maxY, oy + ch);
      morceaux.push({ x0: w, w: cw, h: ch, oy, sg, sd, rows: p.rows, arene: !!p.arene, boss: p.boss || null, id: p.id, graine: graine + i * 977, image: null });
      w += cw;
    });
    const MARGE = 10;
    for (const m of morceaux) m.oy += MARGE - minY;
    const h = maxY - minY + MARGE + 2;
    const tuiles = new Uint8Array(w * h);
    const friables = new Map();
    const objets = [];
    const niv = {
      zone, w, h, tuiles, morceaux, friables, objets, graine,
      pxW: w * T, pxH: h * T,
      tuile(tx, ty) {
        if (tx < 0 || tx >= w) return 1;
        if (ty < 0 || ty >= h) return ty < 0 ? 0 : 1;
        const t = tuiles[ty * w + tx];
        if (t === 5) { const f = friables.get(ty * w + tx); return f && f.etat === 2 ? 0 : 1; }
        return t;
      },
      brut(tx, ty) { return tx < 0 || tx >= w ? 1 : ty < 0 ? 0 : ty >= h ? 1 : tuiles[ty * w + tx]; },
      morceauA(px) { const tx = Math.floor(px / T); for (const m of morceaux) if (tx >= m.x0 && tx < m.x0 + m.w) return m; return null; }
    };
    for (const m of morceaux) {
      // sous le morceau : la roche continue
      for (let y = m.oy + m.h; y < h; y++) for (let x = 0; x < m.w; x++) tuiles[y * w + m.x0 + x] = 1;
      for (let y0 = 0; y0 < m.h; y0++) for (let x = 0; x < m.w; x++) {
        const y = y0 + m.oy;
        const ch = m.rows[y0][x], gx = m.x0 + x, i = y * w + gx;
        const cx = gx * T + T / 2, cy = y * T + T; // pied de la case
        switch (ch) {
          case '#': tuiles[i] = 1; break;
          case '=': tuiles[i] = 2; break;
          case '^': tuiles[i] = 3; break;
          case 'v': tuiles[i] = 4; break;
          case '~': tuiles[i] = 5; friables.set(i, { etat: 0, t: 0, x: gx, y }); break;
          case 'E': objets.push({ type: 'E', x: cx, y: cy, m }); break;
          case 'F': objets.push({ type: 'F', x: cx, y: cy, m }); break;
          case 'G': objets.push({ type: 'G', x: cx, y: cy - T / 2, m, gx, gy: y }); break;
          case 'P': objets.push({ type: 'P', x: cx, y: cy, m }); break;
          case 'L': objets.push({ type: 'L', x: cx, y: cy, m }); break;
          case '|': objets.push({ type: '|', x: cx, y: y * T, m }); break;
          case 'B': objets.push({ type: 'B', x: cx, y: cy, m }); break;
          case 'S': objets.push({ type: 'S', x: cx, y: cy, m }); break;
          case 'D': objets.push({ type: 'D', x: cx, y: cy, m }); break;
          case 'a': objets.push({ type: 'a', x: cx, y: cy, m }); break;
          default: break;
        }
      }
    }
    // une gargouille regarde du côté ouvert
    for (const o of objets) if (o.type === 'G') o.face = niv.brut(o.gx - 1, o.gy) === 1 ? 1 : -1;
    for (const m of morceaux) m.image = G.Decor.peindreMorceau(niv, m);
    return niv;
  }

  // ---------------------------------------------------------------- collisions
  function solide(niv, tx, ty) { const t = niv.tuile(tx, ty); return t === 1; }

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
    return (t === 1 || t === 2) && niv.brut(tx, ty) !== 3;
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

  G.Monde = { construire, deplacer, pics, dansPierre, solDevant, murDevant, voit, majFriables, marcherSur, solide };
})(window.G);
