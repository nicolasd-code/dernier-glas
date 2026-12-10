/*
 * Le Dernier Glas : décors des sept cercles.
 * Chaque cercle a un style (A.style) : le code de dessin teste le style, jamais le numéro du cercle, pour qu'on puisse
 * réordonner les cercles ou en ajouter sans toucher aux pinceaux.
 *  - fonds : un ciel fixe et trois couches de silhouettes qui défilent plus lentement que le jeu (parallaxe) ;
 *    depuis la 3.2, les cercles 1 à 6 peuvent prendre des fonds dessinés (GothicVania, outils/decors.py) à la place
 *    des deux couches lointaines, si les images sont là et si le réglage « Décors dessinés » est sur oui ;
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
    // v2 : le Fleuve Pourpre (colère), la Cité de Dis (hérésie), le Bois des Pendus (violence contre soi)
    4: { style: 'fleuve', obscur: 'rgba(6,2,8,0.55)', brume: '#4a1030', particules: 'bulles', lumiere: '#ff9a7a', ciel: ['#050206', '#14061a', '#2a0a24', '#46102a'],
      pierre: { fond: '#2a2632', joint: '#110e16', clair: '#4a4458', cap: '#5e6a72', accent: '#6a1424', plat: ['#5a4030', '#2e2018'] } },
    5: { style: 'dis', obscur: 'rgba(10,3,2,0.5)', brume: '#5a2410', particules: 'braises', lumiere: '#ffa040', ciel: ['#050202', '#160604', '#3a1206', '#7a2a0a'],
      pierre: { fond: '#2e2a2a', joint: '#120f0f', clair: '#4e4646', cap: '#7a6a62', accent: '#c2501a', plat: ['#6a6a72', '#34343c'] } },
    6: { style: 'bois', obscur: 'rgba(4,6,6,0.58)', brume: '#3a4a44', particules: 'feuilles', lumiere: '#d8e8c8', ciel: ['#040606', '#0c1212', '#1a2422', '#2e3a36'],
      pierre: { fond: '#2c2620', joint: '#120f0c', clair: '#4a4034', cap: '#5a5a3e', accent: '#3a2a1a', plat: ['#5e4430', '#30221a'] } },
    7: { obscur: 'rgba(12,2,4,0.5)', brume: '#5c0f1c', particules: 'sang', lumiere: '#ff7a6a', ciel: ['#060102', '#1a0408', '#32070e', '#4a0c14'],
      pierre: { fond: '#4a1820', joint: '#20070c', clair: '#7e2e3c', cap: '#bc5668', accent: '#d8c27e', plat: ['#c9b47a', '#7a6640'] } }
  };
  // styles des quatre cercles d'origine (le Bourg, la Cathédrale, les Ossuaires, la Gorge du Dieu)
  AMBIANCES[1].style = 'bourg'; AMBIANCES[2].style = 'cathedrale'; AMBIANCES[3].style = 'ossuaire'; AMBIANCES[7].style = 'gorge';

  // ---------------------------------------------------------------- bruit 1D lissé
  function bruit1(rng, n) {
    const p = []; for (let i = 0; i <= n; i++) p.push(rng());
    return x => { const i = Math.floor(x) % n, f = x - Math.floor(x), s = f * f * (3 - 2 * f); return p[i] + (p[(i + 1) % n] - p[i]) * s; };
  }

  // ---------------------------------------------------------------- ciel
  function ciel(zone, w, h) {
    const A = AMBIANCES[zone], P = Px.Peinture(w, h), st = A.style;
    const cols = A.ciel;
    for (let y = 0; y < h; y++) {
      const t = y / (h - 1) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(t)), f = t - i;
      for (let x = 0; x < w; x++) P.px(x, y, U.trame(x, y) < f ? cols[i + 1] : cols[i]);
    }
    if (st === 'bourg') {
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
    } else if (st === 'cathedrale') {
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
    } else if (st === 'gorge') {
      // un cœur qui bat au loin (la pulsation est ajoutée au rendu)
      const mx = Math.round(w * 0.5), my = Math.round(h * 0.42);
      for (let y = -40; y <= 40; y++) for (let x = -50; x <= 50; x++) {
        const d = Math.sqrt(x * x / 2500 + y * y / 1600);
        if (d < 1 && U.trame(mx + x, my + y) < (1 - d) * 0.6) P.px(mx + x, my + y, '#5a0c16');
      }
    } else if (st === 'ossuaire') {
      for (let k = 0; k < 40; k++) { const rng = U.alea(k + 3); P.px(Math.floor(rng() * w), Math.floor(rng() * h * 0.6), '#1e3a28'); }
    } else if (st === 'fleuve') {
      // le fleuve de sang à l'horizon, et ses reflets tramés
      const hz = Math.round(h * 0.62);
      for (let y = hz; y < h; y++) for (let x = 0; x < w; x++) {
        const v = Math.sin(x * 0.09 + y * 0.7) * 0.5 + 0.5;
        P.px(x, y, U.trame(x, y) < v * 0.35 ? '#7a1a2a' : (y - hz) % 5 === 0 && U.trame(x, y) < 0.5 ? '#3a0a18' : '#24061a');
      }
      for (let x = 0; x < w; x++) if (U.trame(x, hz) < 0.6) P.px(x, hz, '#a83040');
    } else if (st === 'dis') {
      // lueur d'incendie qui monte de la ville, colonnes de fumée
      const rng = U.alea(55);
      for (let y = Math.round(h * 0.55); y < h; y++) for (let x = 0; x < w; x++) if (U.trame(x, y) < (y / h - 0.55) * 1.6) P.px(x, y, '#a2400e');
      for (let k = 0; k < 5; k++) {
        const fx = Math.floor(rng() * w);
        for (let y = 0; y < h * 0.7; y++) { const l = 3 + Math.round(y * 0.06); for (let i = -l; i <= l; i++) if (U.trame(fx + i, y) < 0.35) P.px(fx + i + Math.round(Math.sin(y * 0.05 + k) * 6), y, '#0a0404'); }
      }
    } else if (st === 'bois') {
      // petite lune pâle dans le brouillard
      const mx = Math.round(w * 0.3), my = Math.round(h * 0.22), r = Math.round(h * 0.06);
      for (let y = -r * 4; y <= r * 4; y++) for (let x = -r * 4; x <= r * 4; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (d <= r) P.px(mx + x, my + y, d > r - 1 ? '#e8f0e0' : '#c8d4c0');
        else if (d < r * 4 && U.trame(mx + x, my + y) < 0.3 * (1 - d / (r * 4))) P.px(mx + x, my + y, '#4a5a54');
      }
    }
    return P.fin();
  }

  // ---------------------------------------------------------------- couches de silhouettes
  const LARG = 640, HAUT = 330;
  function couche(zone, rang, graine) {
    const P = Px.Peinture(LARG, HAUT), rng = U.alea(graine);
    const st = AMBIANCES[zone].style;
    const COUL = {
      bourg: ['#1a0a14', '#12070e', '#080409'], cathedrale: ['#140b1c', '#0d0714', '#06030a'], ossuaire: ['#0e1611', '#08100b', '#040806'],
      fleuve: ['#1a0a1c', '#110614', '#08030a'], dis: ['#1e0a06', '#140604', '#0a0302'], bois: ['#141a18', '#0c1110', '#060908'],
      gorge: ['#2a070e', '#1a0408', '#0c0204']
    };
    const FEN = { bourg: '#c88a3a', cathedrale: '#7a2a3a', ossuaire: '#4a8a4a', fleuve: '#a83040', dis: '#ff8a2a', bois: '#8aa890', gorge: '#c8404a' };
    const col = COUL[st][rang], fen = FEN[st];
    const sol = HAUT - [120, 70, 20][rang];
    if (st === 'bourg') {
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
    } else if (st === 'cathedrale') {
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
    } else if (st === 'ossuaire') {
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
    } else if (st === 'fleuve') {
      if (rang === 0) { // barques des passeurs sur le fleuve, au loin
        for (let x = 0; x < LARG; x += 90 + Math.floor(rng() * 80)) {
          const by = sol - 10;
          for (let k = 0; k < 22; k++) P.rect(x + Math.round(Math.abs(k - 11) * 0.3), by + (k < 3 || k > 19 ? -1 : 0), 1, 4, col);
          P.rect(x, by + 3, 24, 1, col); P.rect(x + 11, by - 14, 1, 14, col); P.rect(x + 9, by - 16, 4, 3, col);
        }
        P.rect(0, sol, LARG, 200, col);
      } else if (rang === 1) { // pontons sur pilotis, cordes
        for (let x = 0; x < LARG; x += 70) {
          for (const px of [x, x + 30]) P.rect(px, sol - 40, 3, 240, col);
          P.rect(x - 4, sol - 42, 42, 3, col);
          for (let k = 0; k < 30; k++) P.px(x + 3 + k, sol - 38 + Math.round(Math.sin(k / 30 * Math.PI) * 6), col);
        }
        P.rect(0, sol + 6, LARG, 200, col);
      } else { // mains qui sortent des eaux, roseaux
        for (let x = 0; x < LARG; x += 18 + Math.floor(rng() * 40)) {
          if (rng() < 0.4) { P.rect(x, sol - 14, 3, 220, col); for (let k = 0; k < 4; k++) P.rect(x - 1 + k, sol - 18 - (k % 2) * 2, 1, 5, col); }
          else for (let k = 0; k < 3; k++) P.rect(x + k * 3, sol - 10 - Math.floor(rng() * 16), 1, 220, col);
        }
      }
    } else if (st === 'dis') {
      if (rang === 0) { // tours de fer de la cité, fenêtres en feu
        let x = 0;
        while (x < LARG) {
          const bw = 14 + Math.floor(rng() * 20), bh = 50 + Math.floor(rng() * 90);
          P.rect(x, sol - bh, bw, bh + 200, col);
          for (let k = 0; k < 8; k++) P.rect(x + Math.floor(bw / 2) - (8 - k), sol - bh - k, (8 - k) * 2, 1, col);
          for (let fy = sol - bh + 8; fy < sol - 4; fy += 9) if (rng() < 0.35) P.rect(x + 3 + Math.floor(rng() * (bw - 6)), fy, 2, 4, fen);
          x += bw + Math.floor(rng() * 8);
        }
      } else if (rang === 1) { // tombeaux ouverts d'où montent les flammes
        for (let x = 0; x < LARG; x += 46 + Math.floor(rng() * 30)) {
          P.rect(x, sol - 16, 30, 216, col); P.rect(x - 2, sol - 18, 34, 2, col);
          for (let k = 0; k < 10; k++) P.px(x + 4 + Math.floor(rng() * 22), sol - 19 - Math.floor(rng() * 8), '#7a2a0a');
        }
        P.rect(0, sol, LARG, 200, col);
      } else { // grilles, chaînes et crochets
        for (let x = 0; x < LARG; x += 60 + Math.floor(rng() * 60)) {
          const l = 30 + Math.floor(rng() * 70);
          for (let y = 0; y < l; y++) if (y % 3 !== 2) P.px(x, y, col);
          P.rect(x - 2, l, 5, 2, col); P.rect(x + 2, l - 4, 1, 5, col);
        }
        for (let x = 0; x < LARG; x += 6) P.rect(x, sol - 26, 1, 226, col);
        P.rect(0, sol - 26, LARG, 2, col);
      }
    } else if (st === 'bois') {
      const arbre = (x, base, haut, ep, pendu) => {
        for (let y = 0; y < haut + 200; y++) P.rect(x + Math.round(Math.sin(y * 0.04 + x) * 3), base - haut + y, ep, 1, col);
        const branche = (bx, by, a, l, n) => { for (let k = 0; k < l; k++) P.px(Math.round(bx + Math.cos(a) * k), Math.round(by + Math.sin(a) * k), col); if (n > 0) { const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; branche(ex, ey, a - 0.6, l * 0.6, n - 1); branche(ex, ey, a + 0.5, l * 0.65, n - 1); } };
        branche(x + ep / 2, base - haut, -1.9, haut * 0.35, 3); branche(x + ep / 2, base - haut * 0.7, -0.6, haut * 0.3, 3);
        if (pendu) { // une corde, un corps : le Bois se souvient de chaque sonneur
          const px = x + ep + Math.round(haut * 0.2), py = base - haut * 0.68;
          P.rect(px, py, 1, 14, col); P.disque(px, py + 16, 2, col); P.rect(px - 2, py + 18, 5, 9, col); P.rect(px - 1, py + 27, 1, 6, col); P.rect(px + 1, py + 27, 1, 6, col);
        }
      };
      if (rang === 0) { for (let x = 0; x < LARG; x += 22 + Math.floor(rng() * 20)) arbre(x, sol + 40, 90 + Math.floor(rng() * 60), 3, false); }
      else if (rang === 1) { for (let x = 0; x < LARG; x += 60 + Math.floor(rng() * 50)) arbre(x, sol + 10, 80 + Math.floor(rng() * 40), 6, rng() < 0.6); P.rect(0, sol, LARG, 200, col); }
      else { // ronces et branches basses
        for (let x = 0; x < LARG; x += 30 + Math.floor(rng() * 50)) { const l = 20 + Math.floor(rng() * 60); for (let y = 0; y < l; y++) P.px(x + Math.round(Math.sin(y * 0.25) * 4), y, col); }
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

  // ---------------------------------------------------------------- sols (v3)
  // Playtest : « on marche toujours sur la même tuile grise ». Le dessus des blocs, là où l'œil se pose, a désormais
  // une matière par cercle, et une variante sur quatre environ (fissure, tache de sang, ornement).
  //  bourg : pavés ronds et mousse ; cathédrale : damier de marbre bordé d'or ; ossuaire : crânes et os pris dans la
  //  terre ; fleuve : planches mouillées de sang ; dis : plaques de fer rivetées, joints rougeoyants ;
  //  bois : mousse, herbe et racines ; gorge : chair, veines et dents. gx : colonne absolue (motifs continus).
  function surface(P, X, Y, gx, st, K, rng) {
    P.rect(X, Y, T, 1, '#0b0810');
    const v = rng();
    if (st === 'bourg') {
      P.rect(X, Y + 1, T, 5, K.joint);
      for (let k = 0; k < 4; k++) { const cx = X + k * 4 + ((gx & 1) ? 2 : 0) % 4; P.rect(cx, Y + 1, 3, 2, k % 2 ? K.cap : K.clair); P.rect(cx, Y + 4, 3, 2, k % 2 ? K.clair : K.cap); P.px(cx, Y + 1, '#8a7e98'); }
      if (v < 0.35) for (let x = 0; x < T; x++) if (rng() < 0.4) P.px(X + x, Y + (rng() < 0.5 ? 1 : 0), '#5a6a3a');
      if (v > 0.85) { P.rect(X + 3, Y + 2, 6, 2, '#5a0d18'); P.px(X + 9, Y + 3, '#5a0d18'); }
    } else if (st === 'cathedrale') {
      const pair = (Math.floor(gx / 1) % 2) === 0;
      P.rect(X, Y + 1, T, 1, '#c8a050');
      P.rect(X, Y + 2, 8, 4, pair ? '#a49cb4' : '#2e2438'); P.rect(X + 8, Y + 2, 8, 4, pair ? '#2e2438' : '#a49cb4');
      P.rect(X, Y + 6, T, 1, '#7a5a2a');
      for (let x = 0; x < T; x++) if (rng() < 0.15) P.px(X + x, Y + 3 + Math.floor(rng() * 2), '#8a8298');
      if (v > 0.8) for (let k = 0; k < 5; k++) P.px(X + 4 + k, Y + 2 + (k % 3), '#0b0810'); // marbre fêlé
    } else if (st === 'ossuaire') {
      P.rect(X, Y + 1, T, 5, '#4a4436');
      for (let k = 0; k < 2; k++) {
        const cx = X + 2 + k * 8 + Math.floor(rng() * 2);
        if (rng() < 0.6) { P.rect(cx, Y + 1, 5, 3, '#c8bca0'); P.px(cx + 1, Y + 2, '#13120f'); P.px(cx + 3, Y + 2, '#13120f'); P.rect(cx + 1, Y + 4, 3, 1, '#a09478'); }
        else { P.rect(cx, Y + 2, 6, 1, '#b5aa8c'); P.px(cx - 1, Y + 1, '#b5aa8c'); P.px(cx - 1, Y + 3, '#b5aa8c'); P.px(cx + 6, Y + 1, '#b5aa8c'); P.px(cx + 6, Y + 3, '#b5aa8c'); }
      }
      if (v > 0.8) P.rect(X + 6, Y + 1, 2, 1, '#2e4a30');
    } else if (st === 'fleuve') {
      P.rect(X, Y + 1, T, 4, '#5a4030'); P.rect(X, Y + 1, T, 1, '#8a3040');
      for (let x = 0; x < T; x += 5) P.rect(X + x + (gx % 2), Y + 1, 1, 4, '#2e2018');
      P.rect(X, Y + 5, T, 1, '#2e2018');
      for (let x = 0; x < T; x++) if (rng() < 0.12) P.px(X + x, Y + 2, '#c04050');
      if (v > 0.7) { const dx = X + 3 + Math.floor(rng() * 10); for (let k = 0; k < 4; k++) P.px(dx, Y + 6 + k, '#7a1a2a'); }
    } else if (st === 'dis') {
      P.rect(X, Y + 1, T, 5, '#5a5a62'); P.rect(X, Y + 1, T, 1, '#8a8a94'); P.rect(X, Y + 5, T, 1, '#34343c');
      P.px(X + 2, Y + 3, '#b0b0ba'); P.px(X + 13, Y + 3, '#b0b0ba');
      P.rect(X + T - 1, Y + 1, 1, 5, gx % 3 === 0 ? '#ff6a1a' : '#2a2a30');
      if (v > 0.75) { P.rect(X + 5, Y + 2, 6, 2, '#2a2a30'); P.rect(X + 6, Y + 2, 4, 1, '#c2501a'); } // grille et braises
    } else if (st === 'bois') {
      P.rect(X, Y + 1, T, 3, '#3e4a28'); P.rect(X, Y + 4, T, 2, '#2c2a1a');
      for (let x = 0; x < T; x++) { if (rng() < 0.45) P.px(X + x, Y, '#5a6a34'); if (rng() < 0.15) P.px(X + x, Y - 1, '#7a8a44'); }
      if (v > 0.7) for (let k = 0; k < 6; k++) P.px(X + 4 + k, Y + 3 + Math.round(Math.sin(k) * 1), '#5a4430'); // racine
    } else if (st === 'gorge') {
      P.rect(X, Y + 1, T, 5, '#8a2a3a'); P.rect(X, Y + 1, T, 2, K.cap);
      for (let x = 0; x < T; x++) if (Math.abs(Math.sin((gx * T + x) * 0.4)) < 0.2) P.px(X + x, Y + 3, '#5a0c16');
      if (v > 0.6) for (let x = 2; x < T; x += 5) { P.px(X + x, Y, '#e8dcc0'); P.px(X + x, Y - 1, '#e8dcc0'); } // dents
      if (v < 0.2) P.rect(X + 4, Y + 2, 5, 1, '#ff7a8a');
    } else {
      P.rect(X, Y + 1, T, 2, K.cap); P.rect(X, Y + 3, T, 1, K.clair);
    }
  }

  // ---------------------------------------------------------------- tuiles dessinées (GothicVania, outils/decors.py)
  // assets/tuiles.png : une rangée de quatre tuiles par cercle [haut, haut, plein, plein]. On en garde les pixels
  // (ImageData) pour les recopier dans la peinture des morceaux ; un pixel transparent laisse voir la pierre faite en code.
  let tuilesImg = null;
  function chargerTuiles() {
    const img = new Image();
    img.onload = () => {
      const c = U.toile(img.width, img.height), g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      const tuile = (i, r) => { const t = new Uint8ClampedArray(16 * 16 * 4); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) for (let q = 0; q < 4; q++) t[(y * 16 + x) * 4 + q] = d[((r * 16 + y) * img.width + i * 16 + x) * 4 + q]; return t; };
      tuilesImg = {};
      for (let r = 0; r < img.height / 16; r++) tuilesImg[r] = { haut: [tuile(0, r), tuile(1, r)], plein: [tuile(2, r), tuile(3, r)] };
      versionDessins++;
    };
    img.onerror = () => console.warn('décor : assets/tuiles.png introuvable, les sols faits en code restent');
    img.src = 'assets/tuiles.png';
  }
  function tuilesPour(zone) {
    const D = G.DECORS_DONNEES;
    if (!tuilesImg || !D || !D[zone] || D[zone].tuiles === undefined) return null;
    if (G.Reglages && G.Reglages.lire('decorsDessines') === false) return null;
    return tuilesImg[D[zone].tuiles] || null;
  }
  // recopie une tuile dans la peinture ; ombre : 0 (telle quelle) à 1 (noire)
  function poser(P, X, Y, t, ombre) {
    const d = P.d, k = 1 - (ombre || 0);
    for (let y = 0; y < 16; y++) {
      if (Y + y < 0 || Y + y >= P.h) continue;
      for (let x = 0; x < 16; x++) {
        const s = (y * 16 + x) * 4;
        if (!t[s + 3]) continue;
        const i = ((Y + y) * P.w + X + x) * 4;
        d[i] = t[s] * k; d[i + 1] = t[s + 1] * k; d[i + 2] = t[s + 2] * k; d[i + 3] = 255;
      }
    }
  }

  // ---------------------------------------------------------------- tuiles
  function peindreMorceau(niv, m) {
    const A = AMBIANCES[niv.zone], K = A.pierre, st = A.style, TU = tuilesPour(niv.zone);
    // anciens numéros de style, pour le code de tuiles historique : 1 bourg, 2 cathédrale, 3 os, 4 chair
    const z = { bourg: 1, cathedrale: 2, ossuaire: 3, gorge: 4 }[st] || 0;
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
        if (d < 2 && TU) poser(P, X, Y, TU.plein[rng() < 0.5 ? 0 : 1], d === 1 ? 0.35 : 0);
        else if (d < 2) {
          // briques / os / chair selon le cercle
          const decal = (ty % 2) * 8;
          for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
            const gx = X + x, gy = Y + y;
            let joint;
            if (z === 3) joint = ((x + decal) % 8 === 0 && y % 4 !== 0) || y % 4 === 0 ? (rng() < 0.7) : false;
            else if (z === 4) joint = Math.abs(Math.sin((gx + gy * 0.6) * 0.3) + Math.sin(gy * 0.21 - gx * 0.07)) < 0.12;
            else if (st === 'dis') joint = x === 0 || y === 0 || ((x === 2 || x === 13) && (y === 2 || y === 13)); // plaques rivetées
            else if (st === 'bois') joint = Math.abs(Math.sin(gx * 0.45 + Math.sin(gy * 0.3) * 2)) < 0.08 || (gy * 7 + gx * 3) % 23 === 0; // terre et racines
            else joint = y % 8 === 0 || (x + decal + (y >= 8 ? 4 : 0)) % 16 === 0;
            if (joint) P.px(gx, gy, K.joint);
            else if (U.trame(gx, gy) < 0.08) P.px(gx, gy, K.clair);
          }
          if (z === 3 && rng() < 0.18) { const cx = X + 4 + Math.floor(rng() * 8), cy = Y + 4 + Math.floor(rng() * 7); P.disque(cx, cy, 3, K.plat[1]); P.px(cx - 1, cy, K.joint); P.px(cx + 1, cy, K.joint); }
          if (z === 4 && rng() < 0.25) { const vx = X + Math.floor(rng() * T); for (let y = 0; y < T; y++) P.px(vx + Math.round(Math.sin(y * 0.6) * 1.5), Y + y, '#7a1a28'); }
          // v2 : plus de variété dans la pierre (fissures, coulures, braises, racines), une tuile sur cinq environ
          if (rng() < 0.2) {
            const fx = X + 2 + Math.floor(rng() * 11), fy = Y + 2 + Math.floor(rng() * 6);
            if (st === 'fleuve') for (let k = 0; k < 6; k++) P.px(fx, fy + k, k > 3 ? '#7a1a2a' : K.joint);       // coulure de sang
            else if (st === 'dis') { P.px(fx, fy, '#c2501a'); P.px(fx + 1, fy, '#7a2a0a'); }                      // braise prise dans le fer
            else if (st === 'bois') for (let k = 0; k < 7; k++) P.px(fx + Math.round(Math.sin(k) * 1.5), fy + k, '#4a3420'); // racine
            else for (let k = 0; k < 5; k++) P.px(fx + (k % 2), fy + k, K.joint);                                        // fissure
          }
        }
        // bords exposés
        const hautV = !plein(tx, ty - 1) && ty + y0 > 0, basV = !plein(tx, ty + 1) && ty + y0 < niv.h - 1, gV = !plein(tx - 1, ty), dV = !plein(tx + 1, ty);
        if (hautV && TU) { poser(P, X, Y, TU.haut[(tx + m.x0) % 2], 0); P.rect(X, Y - 1, T, 1, '#0b0810', 0.5); }
        else if (hautV) surface(P, X, Y, tx + m.x0, st, K, rng);
        if (basV) { P.rect(X, Y + T - 1, T, 1, '#0b0810'); for (let x = 0; x < T; x++) if (rng() < 0.15) { const l = 1 + Math.floor(rng() * 4); for (let k = 0; k < l; k++) P.px(X + x, Y + T + k, k === l - 1 ? K.accent : K.joint); } }
        if (gV) { P.rect(X, Y, 1, T, '#0b0810'); P.rect(X + 1, Y + (hautV ? 3 : 0), 1, T - (hautV ? 3 : 0), K.clair); }
        if (dV) P.rect(X + T - 1, Y, 1, T, '#0b0810');
      } else if (t === 2) {
        const [c1, c2] = K.plat;
        if (z === 1) { P.rect(X, Y, T, 4, c1); P.rect(X, Y + 3, T, 1, c2); for (let x = 0; x < T; x += 5) P.px(X + x, Y + 1, c2); P.rect(X + 2, Y + 4, 2, 3, c2); P.rect(X + 12, Y + 4, 2, 3, c2); }
        else if (z === 2) { P.rect(X, Y, T, 3, c1); P.rect(X, Y + 3, T, 1, c2); P.rect(X + 6, Y + 4, 4, 2, c2); }
        else if (z === 3) { for (let x = 0; x < T; x += 4) { P.rect(X + x, Y, 4, 3, c1); P.px(X + x, Y + 1, c2); } P.rect(X, Y + 3, T, 1, c2); }
        else if (st === 'fleuve') { P.rect(X, Y, T, 3, c1); P.rect(X, Y + 3, T, 1, c2); P.px(X + 3, Y + 1, c2); P.px(X + 11, Y + 1, c2); P.rect(X + 7, Y + 4, 2, 5, c2); } // ponton
        else if (st === 'dis') { P.rect(X, Y, T, 1, c1); P.rect(X, Y + 3, T, 1, c2); for (let x = 0; x < T; x += 3) P.rect(X + x, Y, 1, 4, c1); }                     // caillebotis
        else if (st === 'bois') { P.rect(X, Y + 1, T, 2, c1); P.px(X + Math.floor(rng() * T), Y, c1); P.rect(X, Y + 3, T, 1, c2); }                                     // branche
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
        else if (z === 4) { if (r < 0.6) { for (let k = 0; k < 3; k++) P.px(bx + k * 3, Y - 1 - (k % 2), '#c9b47a'); } else P.disque(bx + 2, Y - 2, 2, '#8a2a3a'); }
        else if (st === 'fleuve') { if (r < 0.5) { P.rect(bx, Y - 1, 8, 1, '#6a1424', 0.9); P.rect(bx + 2, Y - 2, 4, 1, '#8a2030', 0.8); } else for (let k = 0; k < 3; k++) P.rect(bx + k * 2, Y - 3 - k, 1, 3 + k, '#3a4a40'); }
        else if (st === 'dis') { if (r < 0.5) { P.rect(bx, Y - 2, 6, 2, '#3a3434'); P.px(bx + 2, Y - 3, '#ff8a2a'); } else { P.rect(bx + 1, Y - 6, 1, 6, '#4a4044'); P.rect(bx, Y - 6, 3, 1, '#4a4044'); } }
        else if (st === 'bois') { if (r < 0.6) for (let k = 0; k < 4; k++) P.px(bx + k * 2, Y - 1 - Math.floor(rng() * 2), '#4a3a26'); else { P.disque(bx + 2, Y - 2, 2, '#5a5a3a'); P.px(bx + 2, Y - 4, '#8aa060'); } }
      }
      if (t === 0 && dessus === 1 && rng() < 0.12) {
        const bx = X + Math.floor(rng() * 14), l = 6 + Math.floor(rng() * 26);
        const col = z === 3 ? '#4c473a' : z === 4 ? '#6a1a28' : st === 'bois' ? '#3a3020' : st === 'dis' ? '#3a3036' : '#2a2430';
        for (let y = 0; y < l; y++) if (z !== 2 || y % 3 !== 2) P.px(bx + (z === 4 ? Math.round(Math.sin(y * 0.3) * 1.5) : 0), Y + y, col);
      }
    }
    P.fin();
    return P.c;
  }

  // ---------------------------------------------------------------- fonds dessinés (GothicVania)
  const dessines = {};
  let versionDessins = 0;
  function chargerDessines() {
    const D = G.DECORS_DONNEES;
    if (!D) return;
    for (const z in D) {
      const e = { calques: [], garder: D[z].garder || [] };
      let n = 0;
      D[z].calques.forEach((c, i) => {
        const img = new Image();
        img.onload = () => { if (++n === D[z].calques.length) { dessines[z] = e; versionDessins++; } };
        img.onerror = () => console.warn('décor : ' + c.src + ' introuvable, le fond fait en code reste');
        img.src = c.src;
        e.calques[i] = { c: img, f: c.f, fy: c.fy };
      });
    }
  }
  const dessinsActifs = zone => !!dessines[zone] && (!G.Reglages || G.Reglages.lire('decorsDessines') !== false);

  G.Decor = {
    AMBIANCES,
    chargerDessines() { chargerDessines(); chargerTuiles(); },
    // clé de cache des fonds : change quand des images arrivent ou quand le réglage change
    cle: zone => (dessinsActifs(zone) ? 'd' : 'p') + versionDessins,
    fonds(zone, vw, vh) {
      const proc = k => ({ c: couche(zone, k, zone * 101 + 1 + k), f: [0.15, 0.35, 0.6][k], fy: [0.12, 0.3, 0.55][k] });
      const couches = dessinsActifs(zone)
        ? dessines[zone].calques.concat(dessines[zone].garder.map(proc))
        : [proc(0), proc(1), proc(2)];
      return {
        ciel: ciel(zone, vw, vh),
        couches,
        brume: brume(zone),
        roche: U.melange(AMBIANCES[zone].pierre.fond, '#000000', 0.82) // la masse rocheuse hors des morceaux
      };
    },
    peindreMorceau
  };
})(window.G);
