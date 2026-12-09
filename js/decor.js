/*
 * Le Dernier Glas : décors des quatre cercles.
 *  - fonds : un ciel fixe et trois couches de silhouettes qui défilent plus lentement que le jeu (parallaxe) ;
 *  - tuiles : la pierre, les plateformes et les pics, peints pixel par pixel dans l'image de chaque morceau de niveau ;
 *  - ambiance : couleur de l'obscurité, brume, particules (pluie, cendre, spores, gouttes de sang).
 * Tout est généré par le code, avec une graine : le même cercle a toujours le même visage.
 */
(function (G) {
  'use strict';
  const U = G.util, Px = G.Pixel, T = G.T;

  const AMBIANCES = {
    1: { obscur: 'rgba(8,3,10,0.5)', brume: '#5a1a24', particules: 'pluie', lumiere: '#ffb060', ciel: ['#07030a', '#1d0812', '#3b0e18', '#5c1a1c'],
      pierre: { fond: '#2e2a3a', joint: '#17141c', clair: '#4a4258', cap: '#6e6280', accent: '#5a1820', plat: ['#6a4a34', '#3e2a1e'] } },
    2: { obscur: 'rgba(6,3,12,0.56)', brume: '#2a1640', particules: 'cendre', lumiere: '#ffcf80', ciel: ['#040208', '#0e0716', '#1a0e26', '#24132f'],
      pierre: { fond: '#33283f', joint: '#150e1b', clair: '#534262', cap: '#7a6288', accent: '#7a5a2a', plat: ['#5a4a66', '#2e2438'] } },
    3: { obscur: 'rgba(3,6,5,0.56)', brume: '#1c3226', particules: 'spores', lumiere: '#9dff9a', ciel: ['#020403', '#06100b', '#0b1a12', '#10241a'],
      pierre: { fond: '#35322c', joint: '#161411', clair: '#5c5646', cap: '#a09478', accent: '#2e4a30', plat: ['#b5aa8c', '#6e664f'] } },
    4: { obscur: 'rgba(12,2,4,0.5)', brume: '#5c0f1c', particules: 'sang', lumiere: '#ff7a6a', ciel: ['#060102', '#1a0408', '#32070e', '#4a0c14'],
      pierre: { fond: '#4a1820', joint: '#20070c', clair: '#7e2e3c', cap: '#bc5668', accent: '#d8c27e', plat: ['#c9b47a', '#7a6640'] } }
  };

  // ---------------------------------------------------------------- bruit 1D lissé
  function bruit1(rng, n) {
    const p = []; for (let i = 0; i <= n; i++) p.push(rng());
    return x => { const i = Math.floor(x) % n, f = x - Math.floor(x), s = f * f * (3 - 2 * f); return p[i] + (p[(i + 1) % n] - p[i]) * s; };
  }

  // ---------------------------------------------------------------- ciel
  function ciel(zone, w, h) {
    const A = AMBIANCES[zone], P = Px.Peinture(w, h);
    const cols = A.ciel;
    for (let y = 0; y < h; y++) {
      const t = y / (h - 1) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(t)), f = t - i;
      for (let x = 0; x < w; x++) P.px(x, y, U.trame(x, y) < f ? cols[i + 1] : cols[i]);
    }
    if (zone === 1) {
      // lune de sang
      const mx = Math.round(w * 0.72), my = Math.round(h * 0.3), r = Math.round(h * 0.17);
      for (let y = -r * 3; y <= r * 3; y++) for (let x = -r * 3; x <= r * 3; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (d > r && d < r * 3 && U.trame(mx + x, my + y) < 0.5 * Math.pow(1 - (d - r) / (r * 2), 2.2)) P.px(mx + x, my + y, '#6a1a1e');
      }
      const rng = U.alea(77);
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (d > r) continue;
        const ombre = (x + y * 0.4) / r;
        let col = ombre > 0.5 ? '#8a1e24' : ombre > -0.2 ? '#c2343a' : '#e0584a';
        if (d > r - 1.2) col = '#f07a5a';
        P.px(mx + x, my + y, col);
      }
      for (let k = 0; k < 9; k++) { const cx = mx + Math.round((rng() - 0.5) * r * 1.3), cy = my + Math.round((rng() - 0.5) * r * 1.3), cr = 1 + Math.floor(rng() * 3); P.disque(cx, cy, cr, '#9a2228', 0.7); }
      // nuages qui barrent la lune
      for (let b = 0; b < 4; b++) {
        const by = Math.round(h * (0.22 + b * 0.09)), ep = 2 + b;
        for (let x = 0; x < w; x++) {
          const o = Math.sin(x * 0.05 + b * 2) * 2 + Math.sin(x * 0.013 + b) * 3;
          for (let k = 0; k < ep; k++) if (U.trame(x, by + k) < 0.75) P.px(x, Math.round(by + o + k), b % 2 ? '#14060c' : '#1e0a10');
        }
      }
    } else if (zone === 2) {
      // grande rosace
      const mx = Math.round(w * 0.5), my = Math.round(h * 0.38), r = Math.round(h * 0.26);
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (d > r) continue;
        const a = Math.atan2(y, x), sect = Math.floor((a + Math.PI) / (Math.PI / 6));
        const anneau = d > r - 3 || Math.abs(d - r * 0.55) < 1.2 || d < 4;
        const rayon = Math.abs(Math.sin((a + Math.PI) * 6)) < 0.12;
        let col;
        if (anneau || rayon) col = '#1a1020';
        else col = (sect + (d > r * 0.55 ? 1 : 0)) % 3 === 0 ? '#5a1424' : (sect % 3 === 1 ? '#1e2a5a' : '#3a1a4a');
        if (!anneau && !rayon && U.trame(mx + x, my + y) < 0.15) col = '#8a2a3a';
        P.px(mx + x, my + y, col);
      }
    } else if (zone === 4) {
      // un cœur qui bat au loin (la pulsation est ajoutée au rendu)
      const mx = Math.round(w * 0.5), my = Math.round(h * 0.42);
      for (let y = -40; y <= 40; y++) for (let x = -50; x <= 50; x++) {
        const d = Math.sqrt(x * x / 2500 + y * y / 1600);
        if (d < 1 && U.trame(mx + x, my + y) < (1 - d) * 0.6) P.px(mx + x, my + y, '#5a0c16');
      }
    } else if (zone === 3) {
      for (let k = 0; k < 40; k++) { const rng = U.alea(k + 3); P.px(Math.floor(rng() * w), Math.floor(rng() * h * 0.6), '#1e3a28'); }
    }
    return P.fin();
  }

  // ---------------------------------------------------------------- couches de silhouettes
  const LARG = 640, HAUT = 330;
  function couche(zone, rang, graine) {
    const P = Px.Peinture(LARG, HAUT), rng = U.alea(graine);
    const col = [['#1a0a14', '#12070e', '#080409'], ['#140b1c', '#0d0714', '#06030a'], ['#0e1611', '#08100b', '#040806'], ['#2a070e', '#1a0408', '#0c0204']][zone - 1][rang];
    const fen = ['#c88a3a', '#7a2a3a', '#4a8a4a', '#c8404a'][zone - 1];
    const sol = HAUT - [120, 70, 20][rang];
    if (zone === 1) {
      if (rang === 0) { // ville lointaine : flèches et cathédrale
        let x = 0;
        while (x < LARG) {
          const bw = 10 + Math.floor(rng() * 22), bh = 30 + Math.floor(rng() * 50);
          P.rect(x, sol - bh, bw, bh + 200, col);
          if (rng() < 0.6) { const sh = 10 + Math.floor(rng() * 40); for (let k = 0; k < sh; k++) P.rect(x + Math.floor(bw / 2) - Math.floor((sh - k) / sh * bw / 3), sol - bh - k, Math.max(1, Math.floor((sh - k) / sh * bw / 1.5)), 1, col); }
          for (let k = 0; k < bw * bh / 140; k++) if (rng() < 0.4) P.px(x + 1 + Math.floor(rng() * (bw - 2)), sol - bh + 4 + Math.floor(rng() * (bh - 4)), '#5a2a20');
          x += bw + Math.floor(rng() * 6);
        }
        // la cathédrale
        const cx = 420, cb = sol - 20;
        P.rect(cx - 30, cb - 70, 60, 300, col);
        for (const tx of [cx - 26, cx + 18]) { P.rect(tx, cb - 120, 9, 60, col); for (let k = 0; k < 40; k++) P.rect(tx + 4 - Math.floor((40 - k) / 10), cb - 120 - k, Math.max(1, Math.floor((40 - k) / 5)), 1, col); }
        for (let k = 0; k < 60; k++) P.rect(cx - Math.floor((60 - k) / 3), cb - 70 - k, Math.max(1, Math.floor((60 - k) / 1.5)), 1, col);
        P.disque(cx, cb - 50, 6, '#3a0c12'); P.disque(cx, cb - 50, 4, '#7a1a20');
      } else if (rang === 1) { // maisons à pignons
        let x = 0;
        while (x < LARG) {
          const bw = 22 + Math.floor(rng() * 26), bh = 28 + Math.floor(rng() * 36);
          P.rect(x, sol - bh, bw, bh + 200, col);
          const pign = Math.floor(bw / 2);
          for (let k = 0; k < pign; k++) P.rect(x + k, sol - bh - k, bw - k * 2, 1, col);
          if (rng() < 0.7) P.rect(x + Math.floor(bw * 0.7), sol - bh - pign, 4, pign + 2, col);
          for (let fy = sol - bh + 6; fy < sol - 6; fy += 10) for (let fx = x + 4; fx < x + bw - 5; fx += 8) {
            if (rng() < 0.18) { P.rect(fx, fy, 3, 5, fen); P.px(fx + 1, fy, '#ffd27a'); } else P.rect(fx, fy, 3, 5, '#0a0408');
          }
          x += bw + 2 + Math.floor(rng() * 10);
        }
      } else { // premier plan : grilles, gibets, arbres morts
        let x = 0;
        while (x < LARG) {
          const t = rng();
          if (t < 0.35) { for (let k = 0; k < 30; k += 4) P.rect(x + k, sol - 18, 1, 220, col); P.rect(x, sol - 14, 30, 1, col); x += 34; }
          else if (t < 0.55) { P.rect(x + 8, sol - 70, 3, 300, col); P.rect(x - 4, sol - 70, 30, 3, col); P.rect(x + 20, sol - 67, 1, 14, col); P.rect(x + 18, sol - 53, 5, 9, col); x += 40; }
          else if (t < 0.8) {
            const tw = 4; P.rect(x + 10, sol - 60, tw, 300, col);
            const branche = (bx, by, a, l, n) => { for (let k = 0; k < l; k++) P.px(Math.round(bx + Math.cos(a) * k), Math.round(by + Math.sin(a) * k), col); if (n > 0) { const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; branche(ex, ey, a - 0.5, l * 0.65, n - 1); branche(ex, ey, a + 0.45, l * 0.6, n - 1); } };
            branche(x + 12, sol - 58, -1.3, 18, 3); branche(x + 12, sol - 40, -2.4, 14, 2);
            x += 46;
          } else x += 20 + Math.floor(rng() * 30);
        }
      }
    } else if (zone === 2) {
      if (rang === 0) { // grands piliers et ogives
        for (let x = 0; x < LARG; x += 80) {
          P.rect(x, 0, 14, HAUT, col);
          for (let y = 0; y < 60; y++) { const k = Math.round(40 - Math.sqrt(Math.max(0, 1600 - y * y * 0.45))); P.rect(x + 14 + k, 140 - y, 2, 1, col); P.rect(x + 78 - k, 140 - y, 2, 1, col); }
        }
      } else if (rang === 1) { // fenêtres en lancette et piliers
        for (let x = 10; x < LARG; x += 64) {
          P.rect(x, 0, 18, HAUT, col);
          const fx = x + 34, fy = sol - 120;
          for (let y = 0; y < 90; y++) { const larg = y < 10 ? Math.round(Math.sqrt(y * 10) / 1.2) : 7; for (let k = -larg; k <= larg; k++) P.px(fx + k, fy + y, U.trame(fx + k, fy + y) < 0.35 ? '#3a1630' : '#1e0d22'); }
          P.rect(fx, fy + 4, 1, 86, col); P.rect(fx - 7, fy + 40, 15, 1, col);
        }
        P.rect(0, sol, LARG, 200, col);
      } else { // chaînes et cloches pendues, bancs
        for (let x = 0; x < LARG; x += 50 + Math.floor(rng() * 70)) {
          const l = 30 + Math.floor(rng() * 90);
          for (let y = 0; y < l; y++) if (y % 3 !== 2) P.px(x + (y % 6 < 3 ? 0 : 1), y, col);
          if (rng() < 0.5) { for (let k = 0; k < 10; k++) P.rect(x - Math.floor(k / 2), l + k, k + 2, 1, col); }
        }
        for (let x = 0; x < LARG; x += 40) { P.rect(x, sol - 10, 26, 3, col); P.rect(x + 2, sol - 7, 2, 210, col); P.rect(x + 22, sol - 7, 2, 210, col); P.rect(x, sol - 22, 2, 12, col); }
      }
    } else if (zone === 3) {
      if (rang === 0) { // murs de crânes
        for (let y = 0; y < HAUT; y += 9) for (let x = (y / 9 % 2) * 5; x < LARG; x += 10) {
          P.disque(x + 4, y + 4, 3, col);
          P.px(x + 3, y + 4, '#020302'); P.px(x + 5, y + 4, '#020302');
        }
      } else if (rang === 1) { // colonnes d'os, arcs
        for (let x = 0; x < LARG; x += 90) {
          for (let y = 0; y < HAUT; y += 4) { P.rect(x, y, 12, 3, col); P.px(x - 1, y + 1, col); P.px(x + 12, y + 1, col); }
          for (let a = 0; a <= 40; a++) { const ang = Math.PI * a / 40; P.rect(Math.round(x + 51 + Math.cos(ang) * 39), Math.round(90 - Math.sin(ang) * 30), 3, 3, col); }
        }
        P.rect(0, sol, LARG, 200, col);
      } else { // os pendus, cages thoraciques
        for (let x = 0; x < LARG; x += 40 + Math.floor(rng() * 60)) {
          const l = 20 + Math.floor(rng() * 60);
          for (let y = 0; y < l; y++) P.px(x, y, col);
          if (rng() < 0.6) for (let k = 0; k < 5; k++) { for (let q = -6; q <= 6; q++) P.px(x + q, l + k * 3 + Math.round(Math.abs(q) * 0.4), col); }
        }
      }
    } else {
      if (rang === 0) { // côtes géantes
        for (let x = 0; x < LARG; x += 70) {
          for (let a = 0; a <= 60; a++) { const ang = Math.PI * (0.1 + a / 75); P.rect(Math.round(x + 35 - Math.cos(ang) * 50), Math.round(170 - Math.sin(ang) * 140), 6, 6, col); }
        }
      } else if (rang === 1) { // piliers de chair et veines
        for (let x = 0; x < LARG; x += 56 + Math.floor(rng() * 40)) {
          const ww = 12 + Math.floor(rng() * 10);
          for (let y = 0; y < HAUT; y++) { const o = Math.round(Math.sin(y * 0.05 + x) * 3); P.rect(x + o, y, ww, 1, col); if (y % 17 === 0) P.px(x + o + Math.floor(ww / 2), y, '#5a0c18'); }
          for (let y = 0; y < HAUT; y += 2) P.px(x + Math.round(Math.sin(y * 0.12) * 4) + 3, y, '#4a0a14');
        }
        P.rect(0, sol, LARG, 200, col);
      } else { // vrilles
        for (let x = 0; x < LARG; x += 30 + Math.floor(rng() * 50)) {
          const l = 30 + Math.floor(rng() * 80);
          for (let y = 0; y < l; y++) P.rect(x + Math.round(Math.sin(y * 0.15 + x) * 3), y, Math.max(1, 3 - Math.floor(y / 30)), 1, col);
        }
      }
    }
    return P.fin();
  }

  // Brume : bande de bruit transparente
  function brume(zone) {
    const w = 256, h = 64, P = Px.Peinture(w, h), col = AMBIANCES[zone].brume;
    const n1 = bruit1(U.alea(zone * 7), 16), n2 = bruit1(U.alea(zone * 13), 9);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = n1(x / 16) * 0.6 + n2(x / 28 + y * 0.02) * 0.4;
      const bord = Math.sin(Math.PI * y / h);
      const a = v * bord * 0.9;
      if (U.trame(x, y) < a * 0.55) P.px(x, y, col);
    }
    return P.fin();
  }

  // ---------------------------------------------------------------- tuiles
  function peindreMorceau(niv, m) {
    const A = AMBIANCES[niv.zone], K = A.pierre, z = niv.zone;
    // l'image couvre les rangées du morceau (plus une au-dessus, deux en dessous) ; la roche plus bas est un aplat
    const y0 = m.oy - 1, y1 = m.oy + m.h + 2;
    m.imgY = y0 * T;
    const w = m.w * T, h = (y1 - y0) * T, P = Px.Peinture(w, h);
    const rng = U.alea(m.graine);
    const tu = (x, y) => niv.tuile(m.x0 + x, y + y0);
    const plein = (x, y) => { const t = tu(x, y); return t === 1; };
    // profondeur : distance (0..3) au vide le plus proche
    const prof = (x, y) => { for (let d = 0; d < 3; d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if ((Math.abs(i) === d || Math.abs(j) === d) && !plein(x + i, y + j) && y + j + y0 < niv.h) return d; return 3; };
    for (let ty = 0; ty < y1 - y0; ty++) for (let tx = 0; tx < m.w; tx++) {
      const t = tu(tx, ty), X = tx * T, Y = ty * T;
      if (t === 1) {
        const d = prof(tx, ty);
        const fond = d >= 2 ? U.melange(K.fond, '#000000', 0.55 + d * 0.1) : d === 1 ? U.melange(K.fond, '#000000', 0.25) : K.fond;
        P.rect(X, Y, T, T, fond);
        if (d < 2) {
          // briques / os / chair selon le cercle
          const decal = (ty % 2) * 8;
          for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
            const gx = X + x, gy = Y + y;
            let joint;
            if (z === 3) joint = ((x + decal) % 8 === 0 && y % 4 !== 0) || y % 4 === 0 ? (rng() < 0.7) : false;
            else if (z === 4) joint = Math.abs(Math.sin((gx + gy * 0.6) * 0.3) + Math.sin(gy * 0.21 - gx * 0.07)) < 0.12;
            else joint = y % 8 === 0 || (x + decal + (y >= 8 ? 4 : 0)) % 16 === 0;
            if (joint) P.px(gx, gy, K.joint);
            else if (U.trame(gx, gy) < 0.08) P.px(gx, gy, K.clair);
          }
          if (z === 3 && rng() < 0.18) { const cx = X + 4 + Math.floor(rng() * 8), cy = Y + 4 + Math.floor(rng() * 7); P.disque(cx, cy, 3, K.plat[1]); P.px(cx - 1, cy, K.joint); P.px(cx + 1, cy, K.joint); }
          if (z === 4 && rng() < 0.25) { const vx = X + Math.floor(rng() * T); for (let y = 0; y < T; y++) P.px(vx + Math.round(Math.sin(y * 0.6) * 1.5), Y + y, '#7a1a28'); }
        }
        // bords exposés
        const hautV = !plein(tx, ty - 1) && ty + y0 > 0, basV = !plein(tx, ty + 1) && ty + y0 < niv.h - 1, gV = !plein(tx - 1, ty), dV = !plein(tx + 1, ty);
        if (hautV) {
          P.rect(X, Y, T, 1, '#0b0810');
          P.rect(X, Y + 1, T, 2, K.cap);
          P.rect(X, Y + 3, T, 1, K.clair);
          for (let x = 0; x < T; x++) if (rng() < 0.25) P.px(X + x, Y + 4, K.clair);
          if (z === 1 && rng() < 0.2) for (let x = 0; x < T; x++) if (rng() < 0.5) P.px(X + x, Y + 1, '#6a7a5a');
          if (z === 4) for (let x = 0; x < T; x += 4) if (rng() < 0.5) { P.px(X + x + 1, Y, K.accent); P.px(X + x + 1, Y - 1, K.accent); }
        }
        if (basV) { P.rect(X, Y + T - 1, T, 1, '#0b0810'); for (let x = 0; x < T; x++) if (rng() < 0.15) { const l = 1 + Math.floor(rng() * 4); for (let k = 0; k < l; k++) P.px(X + x, Y + T + k, k === l - 1 ? K.accent : K.joint); } }
        if (gV) { P.rect(X, Y, 1, T, '#0b0810'); P.rect(X + 1, Y + (hautV ? 3 : 0), 1, T - (hautV ? 3 : 0), K.clair); }
        if (dV) P.rect(X + T - 1, Y, 1, T, '#0b0810');
      } else if (t === 2) {
        const [c1, c2] = K.plat;
        if (z === 1) { P.rect(X, Y, T, 4, c1); P.rect(X, Y + 3, T, 1, c2); for (let x = 0; x < T; x += 5) P.px(X + x, Y + 1, c2); P.rect(X + 2, Y + 4, 2, 3, c2); P.rect(X + 12, Y + 4, 2, 3, c2); }
        else if (z === 2) { P.rect(X, Y, T, 3, c1); P.rect(X, Y + 3, T, 1, c2); P.rect(X + 6, Y + 4, 4, 2, c2); }
        else if (z === 3) { for (let x = 0; x < T; x += 4) { P.rect(X + x, Y, 4, 3, c1); P.px(X + x, Y + 1, c2); } P.rect(X, Y + 3, T, 1, c2); }
        else { P.rect(X, Y, T, 3, c1); for (let x = 0; x < T; x += 3) P.px(X + x + 1, Y + 3, c1); P.rect(X, Y + 2, T, 1, c2); }
        P.rect(X, Y - 1, T, 1, '#0b0810');
      } else if (t === 3 || t === 4) {
        const bas = t === 3;
        const c1 = z === 3 || z === 4 ? K.plat[0] : '#9aa1b2', c2 = z === 3 || z === 4 ? K.plat[1] : '#4a4f5e';
        for (let k = 0; k < 4; k++) {
          const sx = X + k * 4;
          for (let j = 0; j < 7; j++) {
            const y = bas ? Y + T - 1 - j : Y + j, larg = Math.max(0, 1 - Math.floor(j / 3));
            for (let i = -larg; i <= larg; i++) P.px(sx + 2 + i, y, i < 0 ? c1 : c2);
            if (j === 6) P.px(sx + 2, y, '#e0dccf');
          }
          if (rng() < 0.4) P.px(sx + 2, bas ? Y + T - 6 : Y + 5, '#8a1020');
        }
      }
    }
    // décorations posées sur les sols et sous les plafonds
    for (let ty = 1; ty < y1 - y0; ty++) for (let tx = 0; tx < m.w; tx++) {
      const t = tu(tx, ty), dessus = tu(tx, ty - 1);
      const X = tx * T, Y = ty * T;
      if (t === 1 && dessus === 0 && rng() < 0.22) {
        const r = rng(), bx = X + Math.floor(rng() * 10);
        if (z === 1) { if (r < 0.5) for (let k = 0; k < 4; k++) P.px(bx + k * 2, Y - 1 - Math.floor(rng() * 3), '#3a3a2a'); else { P.rect(bx, Y - 3, 5, 1, '#5a0d18', 0.8); P.rect(bx - 1, Y - 2, 7, 1, '#4a0a14', 0.8); } }
        else if (z === 2) { if (r < 0.6) { const n = 1 + Math.floor(rng() * 3); for (let k = 0; k < n; k++) { const hh = 3 + Math.floor(rng() * 5); P.rect(bx + k * 3, Y - hh, 2, hh, '#d8ccb0'); P.px(bx + k * 3, Y - hh - 1, '#ffcf6a'); } } }
        else if (z === 3) { if (r < 0.7) { P.disque(bx + 2, Y - 3, 2, '#b5aa8c'); P.px(bx + 1, Y - 3, '#13120f'); P.px(bx + 3, Y - 3, '#13120f'); P.rect(bx + 5, Y - 1, 6, 1, '#8a806a'); } }
        else { if (r < 0.6) { for (let k = 0; k < 3; k++) P.px(bx + k * 3, Y - 1 - (k % 2), '#c9b47a'); } else P.disque(bx + 2, Y - 2, 2, '#8a2a3a'); }
      }
      if (t === 0 && dessus === 1 && rng() < 0.12) {
        const bx = X + Math.floor(rng() * 14), l = 6 + Math.floor(rng() * 26);
        const col = z === 3 ? '#4c473a' : z === 4 ? '#6a1a28' : '#2a2430';
        for (let y = 0; y < l; y++) if (z !== 2 || y % 3 !== 2) P.px(bx + (z === 4 ? Math.round(Math.sin(y * 0.3) * 1.5) : 0), Y + y, col);
      }
    }
    P.fin();
    m.fondBas = U.melange(K.fond, '#000000', 0.85);
    return P.c;
  }

  G.Decor = {
    AMBIANCES,
    fonds(zone, vw, vh) {
      return {
        ciel: ciel(zone, vw, vh),
        couches: [
          { c: couche(zone, 0, zone * 101 + 1), f: 0.15, fy: 0.12 },
          { c: couche(zone, 1, zone * 101 + 2), f: 0.35, fy: 0.3 },
          { c: couche(zone, 2, zone * 101 + 3), f: 0.6, fy: 0.55 }
        ],
        brume: brume(zone)
      };
    },
    peindreMorceau
  };
})(window.G);
