/*
 * Le Dernier Glas : tous les sprites, en grilles de lettres (voir pixel.js pour les matières).
 * Les héros sont assemblés pièce par pièce pour chaque pose : un buste dessiné à la main (tête, manteau), des jambes
 * tracées d'après une table de poses (hanche, genou, pied), un bras et une arme orientés. Le buste peut descendre
 * (respiration, foulée), se pencher (course, ruée) et ses pans de manteau flotter au vent.
 * Les ennemis ont deux à quatre images chacun, les boss quelques poses. Tout est tourné vers la droite.
 * Choix : pas de fichiers image, tout est construit au chargement (≈ 60 ms) puis gardé en mémoire.
 */
(function (G) {
  'use strict';
  const U = G.util, Px = G.Pixel;

  // ---------------------------------------------------------------- Grille de travail
  function Grille(w, h) {
    const g = [];
    for (let y = 0; y < h; y++) g.push(new Array(w).fill('.'));
    const Q = {
      w, h, g,
      px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      lit(x, y) { return x >= 0 && y >= 0 && x < w && y < h ? g[y][x] : '.'; },
      poser(x, y, rows, map) {
        rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = r[i]; if (c !== '.' && c !== ' ') Q.px(x + i, y + j, map && map[c] ? map[c] : c); } });
      },
      trait(x0, y0, x1, y1, c, ep) {
        x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy, x = x0, y = y0;
        for (let n = 0; n < 200; n++) {
          Q.px(x, y, c);
          if (ep >= 2) Q.px(x + (dx > -dy ? 0 : 1), y + (dx > -dy ? 1 : 0), c);
          if (ep >= 3) Q.px(x + (dx > -dy ? 0 : -1), y + (dx > -dy ? -1 : 0), c);
          if (x === x1 && y === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x += sx; }
          if (e2 <= dx) { err += dx; y += sy; }
        }
      },
      // Décale une rangée (seulement les lettres de `filtre` si donné)
      decaler(y, dx, filtre) {
        if (!dx || y < 0 || y >= h) return;
        const src = g[y].slice(), dst = g[y];
        if (filtre) {
          for (let x = 0; x < w; x++) if (filtre.indexOf(src[x]) >= 0) dst[x] = '.';
          for (let x = 0; x < w; x++) if (filtre.indexOf(src[x]) >= 0) { const nx = x + dx; if (nx >= 0 && nx < w) dst[nx] = src[x]; }
        } else {
          for (let x = 0; x < w; x++) dst[x] = '.';
          for (let x = 0; x < w; x++) { const nx = x + dx; if (nx >= 0 && nx < w) dst[nx] = src[x]; }
        }
      },
      descendre(n) { for (let k = 0; k < n; k++) { g.pop(); g.unshift(new Array(w).fill('.')); } },
      calquer(o) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (o.g[y][x] !== '.') g[y][x] = o.g[y][x]; },
      lignes() { return g.map(r => r.join('')); }
    };
    return Q;
  }

  // ---------------------------------------------------------------- Héros
  // Jambes : [genouDx, genouDy, piedDx, piedLevé] pour la jambe avant (F) et arrière (B)
  const JAMBES = {
    debout: { F: [0, 4, 0, 0], B: [0, 4, 0, 0] },
    c0: { F: [2, 4, 4, 0], B: [-1, 4, -3, 1] },
    c1: { F: [1, 4, 0, 0], B: [2, 3, -1, 3] },
    c2: { F: [-1, 4, -3, 1], B: [2, 4, 4, 0] },
    c3: { F: [2, 3, -1, 3], B: [1, 4, 0, 0] },
    saut: { F: [3, 3, 2, 2], B: [0, 4, -2, 1] },
    chute: { F: [2, 4, 3, 0], B: [-1, 4, -2, 0] },
    mur: { F: [2, 3, 2, 1], B: [1, 4, -1, 1] },
    ruee: { F: [1, 3, -2, 2], B: [-2, 3, -5, 3] },
    fente: { F: [3, 4, 5, 0], B: [-2, 4, -4, 0] },
    accroupi: { F: [3, 3, 2, 0], B: [1, 3, -1, 0] },
    blesse: { F: [1, 4, 2, 1], B: [-1, 4, -2, 0] }
  };
  // Bras : main relative à l'épaule, angle de l'arme (degrés, 0 = devant, 90 = bas)
  const BRAS = {
    repos: { m: [1, 5], a: 100 }, course0: { m: [3, 4], a: 125 }, course1: { m: [0, 5], a: 80 },
    saut: { m: [3, 2], a: -40 }, chute: { m: [3, 1], a: -70 }, mur: { m: [-2, 3], a: 110 },
    arriere: { m: [-3, 3], a: 160 }, armer: { m: [-2, -1], a: -140 }, avant: { m: [5, 1], a: 0 },
    haut: { m: [1, -5], a: -90 }, bas: { m: [2, 5], a: 90 }, boire: { m: [0, -3], a: -100 }, tir: { m: [5, 0], a: 0 }
  };
  const POSES = {
    repos0: { j: 'debout', bob: 0, pen: 0, vent: 0, b: 'repos' },
    repos1: { j: 'debout', bob: 1, pen: 0, vent: 0, b: 'repos' },
    course0: { j: 'c0', bob: 1, pen: 1, vent: 1, b: 'course0' },
    course1: { j: 'c1', bob: 0, pen: 1, vent: 2, b: 'course1' },
    course2: { j: 'c2', bob: 1, pen: 1, vent: 1, b: 'course0' },
    course3: { j: 'c3', bob: 0, pen: 1, vent: 2, b: 'course1' },
    saut: { j: 'saut', bob: 0, pen: 0, vent: 0, b: 'saut' },
    chute: { j: 'chute', bob: 0, pen: 0, vent: 2, b: 'chute' },
    mur: { j: 'mur', bob: 1, pen: 0, vent: 0, b: 'mur' },
    ruee: { j: 'ruee', bob: 1, pen: 2, vent: 3, b: 'arriere' },
    armer: { j: 'fente', bob: 1, pen: 0, vent: 1, b: 'armer' },
    frappe: { j: 'fente', bob: 1, pen: 2, vent: 1, b: 'avant' },
    frappeHaut: { j: 'debout', bob: 0, pen: 0, vent: 0, b: 'haut' },
    frappeBas: { j: 'saut', bob: 0, pen: 0, vent: 0, b: 'bas' },
    blesse: { j: 'blesse', bob: 0, pen: -1, vent: 1, b: 'arriere' },
    boire: { j: 'debout', bob: 1, pen: 0, vent: 0, b: 'boire' },
    atterrit: { j: 'accroupi', bob: 2, pen: 0, vent: 0, b: 'repos' },
    tir: { j: 'fente', bob: 1, pen: -1, vent: 1, b: 'tir' },
    traversee: { j: 'ruee', bob: 2, pen: 3, vent: 4, b: 'avant' }
  };

  const CLASSES = {
    chasseur: {
      W: 24, H: 26, yH: 16, hanches: [9, 12], jF: 'L', jB: 'D', botte: 'D', ep: 2,
      epaule: [13, 9], manche: 'C', main: 'L', queue: 'C', yQueue: 14,
      buste: [
        '..........HHH...........',
        '........HHHHHH..........',
        '......HHHHHHHHHH........',
        '.....HHHHHHHHHHHHH......',
        '........HHFFFF..........',
        '........HFFwkF..........',
        '........Hkkkkk..........',
        '.......RRRRRRR..........',
        '......CCRRRRRCC.........',
        '.....CCCCRRRCCCC........',
        '.....CCCCCCRCCCC........',
        '.....CCCCCCCCCCC........',
        '.....CCCCCCCCCCC........',
        '.....CCLLLGLLLCC........',
        '.....CCCCCCCCCCC........',
        '....CCCCCCCCCCCCC.......',
        '....CCCCCC..CCCCC.......',
        '...CCCCCC....CCCCC......',
        '...CCCCC......CCCC......',
        '..CCCC.........CCC......'
      ],
      arme(Q, hx, hy, a, pose) {
        const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        if (pose === 'tir') { // tromblon
          Q.trait(hx - 2, hy + 1, hx, hy, 'K', 2);
          Q.trait(hx, hy, hx + 7, hy, 'S', 2);
          Q.px(hx + 8, hy - 1, 'S'); Q.px(hx + 8, hy + 2, 'S'); Q.px(hx + 8, hy, 'S'); Q.px(hx + 8, hy + 1, 'S');
          return;
        }
        // scie-crochet : manche de bois, lame dentée
        Q.trait(hx, hy, hx + c * 2, hy + s * 2, 'K', 1);
        const bx = hx + c * 2, by = hy + s * 2;
        Q.trait(bx, by, bx + c * 9, by + s * 9, 'S', 2);
        for (let k = 2; k <= 9; k += 2) Q.px(bx + c * k - s * 2, by + s * k + c * 2, 'W');
      }
    },
    saignee: {
      W: 24, H: 26, yH: 20, hanches: [10, 12], jF: 'D', jB: 'D', botte: 'D', ep: 2,
      epaule: [13, 9], manche: 'N', main: 'F', queue: 'NB', yQueue: 15,
      buste: [
        '..........VVVV..........',
        '.........VVVVVV.........',
        '........VVVVVVVV........',
        '........VVVWWWWV........',
        '........VVWFFFFW........',
        '........VVWFFeFW........',
        '........VVWFFFF.........',
        '.......VVVVWWW..........',
        '......VVVNNNNNN.........',
        '......VVNNNRRNNN........',
        '.....VVVNNNNRNNN........',
        '.....VVNNNNNNNNN........',
        '......VNRRRRRRRN........',
        '......NNNNNNNNNN........',
        '......NNNNNNNNNNN.......',
        '.....NNNNNNNNNNNN.......',
        '.....NNNNNNNNNNNNN......',
        '.....NNNNNNNNNNNNN......',
        '....NNNNNNNNNNNNNN......',
        '....NNNNNNNNNNNNNNN.....',
        '....NNNNNNNNNNNNNNN.....',
        '...NNNNNNNNNNNNNNNN.....',
        '...NNBNNNBNNNNBNNNN.....'
      ],
      arme(Q, hx, hy, a, pose) {
        // pas d'arme : des griffes, et une boule de sang quand elle frappe ou lance
        Q.px(hx + 1, hy, 'F');
        if (pose === 'avant' || pose === 'haut' || pose === 'bas' || pose === 'tir' || pose === 'armer') {
          const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
          const ox = hx + c * 2, oy = hy + s * 2;
          Q.poser(Math.round(ox) - 1, Math.round(oy) - 1, ['.r.', 'rrr', '.r.']);
        }
        if (pose === 'boire') Q.poser(hx, hy - 3, ['S', 'r', 'r']);
      }
    },
    penitent: {
      W: 26, H: 27, yH: 17, hanches: [9, 13], jF: 'M', jB: 'D', botte: 'D', ep: 3,
      epaule: [15, 9], manche: 'M', main: 'M', queue: 'RD', yQueue: 15,
      buste: [
        '...........M..............',
        '..........MMM.............',
        '..........MMM.............',
        '.........MMMMM............',
        '.........MMMMM............',
        '........MMMMMMM...........',
        '........MMMMyyy...........',
        '........MMMMMMM...........',
        '.....MMMMMMMMMMMMM........',
        '...DMMMMMRRRRRMMMMM.......',
        '...DMMMMRRRGRRRMMMM.......',
        '...DDMMRRRGGGRRRMM........',
        '...DD.RRRRRGRRRRR.........',
        '...DD.LLLLLLLLLLL.........',
        '...DD.RRRRRRRRRRR.........',
        '...DD.RRRRRRRRRRRR........',
        '..DDDRRRRRR.RRRRRR........',
        '..DDDRRRRR...RRRRRR.......',
        '..DD.RRRR.....RRRRR.......',
        '..DD......................',
        '.DD.......................'
      ],
      arme(Q, hx, hy, a, pose) {
        const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        if (pose === 'boire') { Q.poser(hx, hy - 3, ['S', 'r', 'r']); return; }
        // masse d'airain : manche, tête à ailettes
        Q.trait(hx, hy, hx + c * 6, hy + s * 6, 'K', 1);
        const tx = hx + c * 8, ty = hy + s * 8;
        Q.poser(Math.round(tx) - 2, Math.round(ty) - 2, ['.OOO.', 'OOOOO', 'OOOOO', 'OOOOO', '.OOO.']);
        Q.px(tx - s * 3, ty + c * 3, 'O'); Q.px(tx + s * 3, ty - c * 3, 'O');
        // lanterne à la ceinture
      }
    },
    // La Fossoyeuse (v2) : capuche de cendre, yeux verts de feu follet, tablier de cuir, pelle de fossoyeur
    fossoyeuse: {
      W: 24, H: 26, yH: 17, hanches: [9, 12], jF: 'U', jB: 'D', botte: 'D', ep: 2,
      epaule: [13, 9], manche: 'A', main: 'F', queue: 'A', yQueue: 14,
      buste: [
        '.........AAAA...........',
        '........AAAAAA..........',
        '.......AAAAAAAA.........',
        '.......AAADDDDA.........',
        '.......AADFFFFD.........',
        '.......AADFgFgD.........',
        '.......AAAFFFF..........',
        '......AAAAUUU...........',
        '.....AAAUUUUUAA.........',
        '.....AAUUULLUUAA........',
        '.....AAUULLLLUUA........',
        '.....AAUULLLLUUA........',
        '.....AAUULLLLUUA........',
        '.....AAUULKLLUUA........',
        '.....AAUULLLLUUA........',
        '....AAAUUULLUUUAA.......',
        '....AAAUUU..UUUAA.......',
        '...AAAUUU....UUAAA......',
        '...AAAAU......AAAA......',
        '..AAA..........AAA......'
      ],
      arme(Q, hx, hy, a, pose) {
        const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        if (pose === 'boire') { Q.poser(hx, hy - 3, ['S', 'r', 'r']); return; }
        // pelle : long manche de bois, fer large et un peu courbe
        Q.trait(hx - c * 3, hy - s * 3, hx + c * 8, hy + s * 8, 'K', 1);
        const tx = hx + c * 9, ty = hy + s * 9;
        for (let k = 0; k < 5; k++) Q.trait(tx + c * k - s * 2, ty + s * k + c * 2, tx + c * k + s * 2, ty + s * k - c * 2, k === 4 ? 'W' : 'S', 1);
      }
    }
  };

  function construireHeros(id) {
    const def = CLASSES[id];
    const frames = {};
    for (const nom in POSES) {
      const P = POSES[nom];
      const haut = Grille(def.W, def.H);
      haut.poser(0, 0, def.buste);
      // bras et arme (dans le buste, pour se pencher avec lui)
      const B = BRAS[P.b];
      const sx = def.epaule[0], sy = def.epaule[1];
      const mx = sx + B.m[0], my = sy + B.m[1];
      haut.trait(sx, sy, mx, my, def.manche, 2);
      def.arme(haut, mx, my, B.a, P.b);
      haut.px(mx, my, def.main);
      if (id === 'penitent') haut.poser(14, 14, ['D', 'y', 'D']);
      // pans au vent : les lettres du manteau, vers l'arrière, d'autant plus bas
      if (P.vent) for (let y = def.yQueue; y < def.H; y++) haut.decaler(y, -Math.min(4, Math.round((y - def.yQueue + 1) * P.vent * 0.35)), def.queue);
      // penché : le haut du buste avance
      if (P.pen) for (let y = 0; y < def.yQueue; y++) haut.decaler(y, y < def.yQueue * 0.5 ? P.pen : Math.round(P.pen / 2));
      haut.descendre(P.bob);
      // jambes
      const Q = Grille(def.W, def.H);
      const J = JAMBES[P.j], sol = def.H - 1, yh = def.yH + P.bob;
      const jambe = (hx, t, lettre) => {
        const kx = hx + t[0], ky = yh + t[1], fx = hx + t[2], fy = sol - t[3];
        Q.trait(hx, yh, kx, ky, lettre, def.ep);
        Q.trait(kx, ky, fx, fy, lettre, Math.min(2, def.ep));
        Q.px(fx, fy, def.botte); Q.px(fx + 1, fy, def.botte); Q.px(fx + 2, fy, def.botte); Q.px(fx, fy - 1, def.botte); Q.px(fx + 1, fy - 1, def.botte);
      };
      jambe(def.hanches[0], J.B, def.jB);
      jambe(def.hanches[1], J.F, def.jF);
      Q.calquer(haut);
      frames[nom] = Px.construire(Q.lignes(), { ax: def.hanches[0] + 1 });
    }
    return frames;
  }

  // ---------------------------------------------------------------- Ennemis
  // Jambes simples (deux images de marche) pour les silhouettes humaines
  function jambesSimples(Q, x0, x1, yh, sol, phase, lettre) {
    const pas = [[0, 0], [2, -2], [-2, 2]][phase] || [0, 0];
    Q.trait(x0, yh, x0 + pas[1], sol, lettre, 2);
    Q.trait(x1, yh, x1 + pas[0] + (phase === 1 ? 1 : 0), sol, lettre, 2);
    Q.px(x0 + pas[1] + 1, sol, lettre); Q.px(x1 + pas[0] + 1 + (phase === 1 ? 1 : 0), sol, lettre);
  }

  function fievreux() {
    const buste = [
      '......UUUU.......',
      '.....UUUUUU......',
      '......FFFFU......',
      '......FeFFF......',
      '.......FFk.......',
      '.....UUUUUU......',
      '....UUUUUUUU.....',
      '....UUUUUUUU.....',
      '...UUUUUUUUU.....',
      '...UUUUUUUUU.....',
      '...UUULLLUUU.....',
      '....UUUUUUU......',
      '....UUUUUUU......',
      '....UUU.UUU......'
    ];
    const img = (phase, fourche) => {
      const Q = Grille(20, 21);
      jambesSimples(Q, 5, 8, 13, 20, phase, 'D');
      Q.poser(0, 1, buste);
      if (fourche === 'repos') { Q.trait(2, 16, 15, 3, 'K', 1); Q.poser(14, 0, ['S.S', 'SSS', '.S.']); Q.px(11, 8, 'F'); }
      else if (fourche === 'armer') { Q.trait(0, 9, 12, 7, 'K', 1); Q.poser(12, 5, ['SS..', '.SSS', 'SS..']); Q.px(7, 8, 'F'); }
      else { Q.trait(4, 9, 16, 9, 'K', 1); Q.poser(16, 7, ['SS.', '.SS', 'SSS', '.SS', 'SS.']); Q.px(11, 9, 'F'); }
      return Px.construire(Q.lignes(), { ax: 7 });
    };
    return { marche: [img(1, 'repos'), img(2, 'repos')], repos: img(0, 'repos'), armer: img(0, 'armer'), frappe: img(1, 'frappe') };
  }

  function torche() { // variante : fiévreux à la torche (bourg)
    const buste = [
      '......UUUU.......',
      '.....UUUUUU......',
      '......FFFFU......',
      '......FeFFF......',
      '.......FFk.......',
      '.....UUUUUU......',
      '....UUUUUUUU.....',
      '....UUUUUUUU.....',
      '...UUUUUUUUU.....',
      '...UUUUUUUUU.....',
      '...UUULLLUUU.....',
      '....UUUUUUU......',
      '....UUUUUUU......',
      '....UUU.UUU......'
    ];
    const img = (phase, pose) => {
      const Q = Grille(20, 22);
      jambesSimples(Q, 5, 8, 14, 21, phase, 'D');
      Q.poser(0, 2, buste);
      if (pose === 'armer') { Q.trait(9, 9, 4, 3, 'K', 1); Q.poser(2, 0, ['.f.', 'fyf', 'fff']); }
      else if (pose === 'frappe') { Q.trait(9, 10, 16, 8, 'K', 1); Q.poser(16, 6, ['.f.', 'fyf', 'fff']); }
      else { Q.trait(11, 11, 13, 4, 'K', 1); Q.poser(12, 1, ['.f.', 'fyf', 'fff']); }
      return Px.construire(Q.lignes(), { ax: 7 });
    };
    return { marche: [img(1), img(2)], repos: img(0), armer: img(0, 'armer'), frappe: img(1, 'frappe') };
  }

  function bete() {
    const corps = [
      '.......AAAAA...............',
      '.....AAAAAAAAA.............',
      '...AAAAAAAAAAAAA...AAA.....',
      '..AAAAAAAAAAAAAAAAAAAAAA...',
      '.AAAAAAAAAAAAAAAAAAAAeAAA..',
      'AAA..AAAAAAAAAAAAAAAAAAAYY.',
      'AA....AAAAAAAAAAAAAAAAkYkY.',
      'A......AAAAAA....AAAAA.....'
    ];
    const pattes = [
      ['.......AA........AA.......', '......AA..........AA......', '.....AA............AA.....', '....WW..............WW....'],
      ['.........AA.....AA........', '.........AA.....AA........', '........AA.......AA.......', '........WW.......WW.......'],
      ['......AAA..........AAA....', '....AAA...............AAW.', '..WW......................', '..........................']
    ];
    const img = (k, dy) => {
      const Q = Grille(28, 13);
      Q.poser(0, 1 + (dy || 0), corps);
      Q.poser(0, 9, pattes[k]);
      return Px.construire(Q.lignes(), { ax: 13 });
    };
    const accroupi = (() => {
      const Q = Grille(28, 13);
      Q.poser(0, 3, corps);
      Q.poser(0, 10, ['......AAAA.......AAAA.....', '.....WW.............WW....', '..........................']);
      return Px.construire(Q.lignes(), { ax: 13 });
    })();
    return { course: [img(0), img(1)], saut: img(2, -1), armer: accroupi };
  }

  function corbeau() {
    const a = [
      'DD..........DD',
      '.DDD......DDD.',
      '..DDDD..DDDD..',
      '...DDDDDDDDe..',
      '....DDDDDDDYY.',
      '.....DDDD.....',
      '......D.D.....'
    ];
    const b = [
      '..............',
      '......DDDD....',
      '...DDDDDDDe...',
      '.DDDDDDDDDDYY.',
      'DDD..DDDD..DDD',
      'D.....D.D....D',
      '..............'
    ];
    const pique = [
      '..............',
      '..DDDD........',
      '...DDDDDDDD...',
      '....DDDDDDDeYY',
      '...DDDDDDD....',
      '..DD..........',
      '..............'
    ];
    return { vol: [Px.construire(a, { ax: 7 }), Px.construire(b, { ax: 7 })], pique: Px.construire(pique, { ax: 7 }) };
  }

  function pleureuse() {
    const haut = [
      '.....VVVVV......',
      '....VVVVVVV.....',
      '...VVVWWWWV.....',
      '...VVWkWWkW.....',
      '...VVWrWWrW.....',
      '...VVWrWWWW.....',
      '...VVVWrWW......',
      '..VVPPPPPPP.....',
      '..VPPPPPPPPP....',
      '..VPPPPPPPPP....',
      '.VVPPPPPPPPPP...',
      '.VPPPPPPPPPPP...',
      '.VPPPPPPPPPPP...',
      '.PPPPPPPPPPPPP..'
    ];
    const bas = [
      ['.PPPPPPPPPPPP...', '..PPP.PPPP.PP...', '..PP...PP...P...', '...P....P.......'],
      ['.PPPPPPPPPPPPP..', '.PP.PPPP.PPPP...', '.P...PP...PP....', '......P....P....']
    ];
    const img = (k, bras) => {
      const Q = Grille(17, 19);
      Q.poser(0, 0, haut); Q.poser(0, 14, bas[k]);
      if (bras) { Q.trait(10, 8, 14, 4, 'W', 1); Q.trait(4, 8, 1, 4, 'W', 1); Q.px(14, 3, 'p'); Q.px(1, 3, 'p'); }
      else { Q.trait(10, 9, 12, 12, 'W', 1); }
      return Px.construire(Q.lignes(), { ax: 7 });
    };
    return { flotte: [img(0), img(1)], lance: img(0, true) };
  }

  function porteCloche() {
    const buste = [
      '.......NNNN.........',
      '......NNNNNN........',
      '......NNkkkN........',
      '......NNkekN........',
      '......NNNkkN........',
      '.....NNNNNNNN.......',
      '....NNNNNNNNNN......',
      '....NNNNNNNNNN......',
      '....NNNNNNNNNN......',
      '....NNNGNNNNNN......',
      '....NNNNNNNNNN......',
      '....NNNNNNNNNN......',
      '...NNNNNNNNNNNN.....',
      '...NNNNNNNNNNNN.....',
      '...NNNN...NNNN......'
    ];
    const cloche = ['...OO...', '..OOOO..', '.OOOOOO.', '.OOOOOO.', '.OOGOOO.', 'OOOOOOOO', 'OOOOOOOO', 'GGGGGGGG', '...OO...'];
    const img = (phase, pose) => {
      const Q = Grille(24, 22);
      jambesSimples(Q, 6, 10, 15, 21, phase, 'D');
      Q.poser(1, 1, buste);
      if (pose === 'armer') { Q.poser(5, 0, ['....NN..', '...NNNN.']); Q.poser(4, -2 + 0, cloche.slice(0, 6)); }
      else if (pose === 'frappe') Q.poser(14, 12, cloche);
      else Q.poser(12, 6, cloche);
      return Px.construire(Q.lignes(), { ax: 8 });
    };
    return { marche: [img(1), img(2)], repos: img(0), armer: img(0, 'armer'), frappe: img(0, 'frappe') };
  }

  function pelerin() {
    const corps = [
      '.....f.f......',
      '....fffff.....',
      '...ffyyyff....',
      '...fyyyyyf....',
      '....UUUUU.....',
      '...UUkkkUU....',
      '...UUkekUU....',
      '...UUUkUUU....',
      '..UUUUUUUUU...',
      '..UUUUUUUUU...',
      '..UUUUUUUUU...',
      '.UUUUUUUUUUU..',
      '.UUUUUUUUUUU..',
      '.UUUUUUUUUUU..',
      '..UUUU.UUUU...'
    ];
    const img = (phase, flamme) => {
      const Q = Grille(15, 21);
      jambesSimples(Q, 4, 8, 15, 20, phase, 'D');
      Q.poser(0, 0 + (flamme ? -0 : 0), corps);
      if (flamme === 2) Q.poser(1, 0, ['.f..f..f..', 'ffffffffff', 'fyyyyyyyyf']);
      Q.trait(10, 10, 13, 13, 'F', 1);
      return Px.construire(Q.lignes(), { ax: 6 });
    };
    return { course: [img(1, 1), img(2, 1)], meche: img(0, 2) };
  }

  function gargouille() {
    const a = [
      '.T...........',
      'TT.......T...',
      'TTT....TTT...',
      'TTTTTTTTTT...',
      'TTTTTTTTTTT..',
      'TTTTTTeTTTTT.',
      'TTTTTTTTTTTTT',
      'TTTTTTTTkkkkT',
      'TTTTTTTTk...k',
      'TTTTTTTTTTTTT',
      'TTTTTTTTTTTT.',
      'TTTTTTTTT....'
    ];
    const b = a.map((l, i) => (i === 7 ? 'TTTTTTTTkfffT' : i === 8 ? 'TTTTTTTTkfyf.' : i === 9 ? 'TTTTTTTTTkfk.' : l));
    return { repos: Px.construire(a, { ax: 6 }), crache: Px.construire(b, { ax: 6 }) };
  }

  function ombre() {
    const haut = [
      '....DDDD......',
      '...DDDDDD.....',
      '..DDDcDDcD....',
      '..DDDDDDDD....',
      '..DDDDDDDD....',
      '.DDDDDDDDDD...',
      'DDDDDDDDDDDD..',
      'D.DDDDDDDDDD..',
      '..DDDDDDDDD.D.',
      '..DDDDDDDDD...'
    ];
    const bas = [['..DDD.DDD.D...', '..DD...D...D..', '...D....D.....'], ['..DD.DDD.DD...', '.D...DD...D...', '.....D.....D..']];
    const img = k => { const Q = Grille(14, 13); Q.poser(0, 0, haut); Q.poser(0, 10, bas[k]); return Px.construire(Q.lignes(), { ax: 6, rampes: { D: ['#20303a', '#121b22', '#080c10'] } }); };
    return { flotte: [img(0), img(1)] };
  }

  // ---------------------------------------------------------------- Boss
  function sonneur() {
    const buste = [
      '..........K.........',
      '..........K.........',
      '..........K.........',
      '.........KK.........',
      '.......KKK..........',
      '.....NNNN...........',
      '....NNNNNN..........',
      '....NFFFFNN.........',
      '....FFeFFFN.........',
      '....FFFFFkN.........',
      '....NFFFkkN.........',
      '.....NNNNNN.........',
      '....NNNNNNNN........',
      '...NNNNNNNNNN.......',
      '..NNNNNNNNNNNN......',
      '..NNNNNNNNNNNNN.....',
      '..NNNNNNNNNNNNN.....',
      '..NNNNNNNNNNNNN.....',
      '..NNNNKKKKNNNNN.....',
      '..NNNNNNNNNNNNN.....',
      '...NNNNNNNNNNNN.....',
      '...NNNNNNNNNNNN.....',
      '..NNNNNNNNNNNNNN....',
      '..NNNNNNNNNNNNNN....',
      '.NNNNNNNNNNNNNNNN...',
      '.NNNNNNNNNNNNNNNN...',
      '.NNNN.NNNNN.NNNNN...',
      'NNN....NNN....NNN...'
    ];
    const img = (pose) => {
      const Q = Grille(32, 40);
      // jambes maigres
      const ph = pose === 'marche1' ? 2 : pose === 'marche2' ? -2 : 0;
      Q.trait(9, 30, 9 + ph, 39, 'F', 1); Q.trait(13, 30, 13 - ph, 39, 'F', 1);
      Q.px(10 + ph, 39, 'F'); Q.px(14 - ph, 39, 'F');
      const dy = pose === 'accroupi' ? 3 : 0;
      Q.poser(3, 3 + dy, buste);
      // bras longs
      if (pose === 'armer') { Q.trait(14, 16 + dy, 6, 6, 'F', 1); Q.trait(6, 6, 3, 2, 'F', 1); }
      else if (pose === 'frappe') { Q.trait(14, 16 + dy, 24, 18, 'F', 1); Q.trait(24, 18, 29, 17, 'F', 1); }
      else if (pose === 'glas') { Q.trait(14, 16 + dy, 20, 8, 'F', 1); Q.trait(6, 16 + dy, 2, 8, 'F', 1); }
      else { Q.trait(14, 16 + dy, 17, 27 + dy, 'F', 1); Q.px(18, 28 + dy, 'F'); }
      return Px.construire(Q.lignes(), { ax: 11 });
    };
    const cloche = Px.construire([
      '.......KK.......',
      '......KKKK......',
      '.....OOOOOO.....',
      '....OOOOOOOO....',
      '...OOOOOOOOOO...',
      '...OOOOOOOOOO...',
      '...OOOGGGOOOO...',
      '...OOOOOOOOOO...',
      '..OOOOOOOOOOOO..',
      '..OOOOOOOOOOOO..',
      '.OOOOOOOOOOOOOO.',
      'OOOOOOOOOOOOOOOO',
      'GGGGGGGGGGGGGGGG',
      '......OOOO......',
      '.......OO.......'
    ], { ax: 8 });
    return { repos: img('repos'), marche: [img('marche1'), img('marche2')], armer: img('armer'), frappe: img('frappe'), accroupi: img('accroupi'), glas: img('glas'), cloche };
  }

  function agonisant() {
    const tete = [
      '..........Y...Y...Y...Y..........',
      '.........YY..YY..YY..YY..........',
      '.......XXXXXXXXXXXXXXXXXXX.......',
      '.....XXXXXXXXXXXXXXXXXXXXXXX.....',
      '....XXXXXXXXXXXeXXXXXXXXXXXXX....',
      '...XXXXXXXXXXXXXXXXXXXXXXXXXXX...',
      '..XXXXXXkkkkXXXXXXXkkkkXXXXXXXX..',
      '..XXXXXkkeekkXXXXXkkeekkXXXXXXX..',
      '.XXXXXXkkeekkXXXXXkkeekkXXXXXXXX.',
      '.XXXXXXXkkkkXXXXXXXkkkkXXXXXXXXX.',
      '.XXXXXXXXrXXXXXXXXXXrXXXXXXXXXXX.',
      'XXXXXXXXXrXXXXXkXXXXrXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXkkkXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXkkkkkXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      '.XXXXXXkkkkkkkkkkkkkkkkkkXXXXXXX.',
      '.XXXXXkYkYkYkYkYkYkYkYkYkkXXXXXX.',
      '.XXXXXkkkkkkkkkkkkkkkkkkkkXXXXXX.',
      '..XXXXkYkYkYkYkYkYkYkYkYkXXXXXX..',
      '..XXXXXkkkkkkkkkkkkkkkkkXXXXXXX..',
      '...XXXXXXXXXXXXXXXXXXXXXXXXXXX...',
      '....XXXXXXXXXXXXXXXXXXXXXXXXX....',
      '.....XXXXXXXXXXXXXXXXXXXXXXX.....',
      '.......XXXXXXXXXXXXXXXXXXX.......',
      '.........XXXXXXXXXXXXXXX.........',
      '...........XXXXXXXXXXX...........'
    ];
    const ouvert = tete.map((l, i) => {
      if (i >= 15 && i <= 19) return ['.XXXXXXkkkkkkkkkkkkkkkkkkXXXXXXX.', '.XXXXXkYkYkYkYkYkYkYkYkYkkXXXXXX.', '.XXXXkkrrrrrrrrrrrrrrrrrkkXXXXXX.', '..XXXkkrrrrrrrrrrrrrrrrkkXXXXXX..', '..XXXXkYkYkYkYkYkYkYkYkYkXXXXXX..'][i - 15];
      return l;
    });
    const regard = tete.map(l => l.replace(/ee/g, 'yy'));
    const main = Px.construire([
      '..X..X..X.....',
      '..X..X..X..X..',
      '..XX.XX.XX.X..',
      '..XXXXXXXXXX..',
      '.XXXXXXXXXXXX.',
      '.XXXXXXXXXXXX.',
      '..XXXXXXXXXX..',
      '...XXXXXXXX...',
      '....XXXXXX....',
      '....XXXXXX....',
      '....XXXXXX....',
      '....XXXXXX....',
      '....XXXXXX....',
      '...XXXXXXXX...',
      '...XXXXXXXX...',
      '..XXXXXXXXXX..'
    ], { ax: 7 });
    return { repos: Px.construire(tete, { ax: 16 }), ouvert: Px.construire(ouvert, { ax: 16 }), regard: Px.construire(regard, { ax: 16 }), main };
  }

  // ---------------------------------------------------------------- Objets et décor animé
  function objets() {
    const fiole = Px.construire(['.S.', 'WWW', 'WrW', 'rrr', 'rrr'], { ax: 1 });
    const clocheEteinte = Px.construire([
      'KKKKKKKKKKKKKKKK',
      'KK.....KK.....KK',
      'KK.....OO.....KK',
      'KK....OOOO....KK',
      'KK...OOOOOO...KK',
      'KK...OOOOOO...KK',
      'KK...OOOOOO...KK',
      'KK..OOOOOOOO..KK',
      'KK..GGGGGGGG..KK',
      'KK.....OO.....KK',
      'KK............KK',
      'KK............KK',
      'KK............KK',
      'KK............KK',
      'KK............KK',
      'KK............KK',
      'KK............KK',
      'KK....DDDD....KK',
      'KK...DDDDDD...KK',
      'KKKKKKKKKKKKKKKK'
    ], { ax: 8 });
    const clocheAllumee = Px.construire([
      'KKKKKKKKKKKKKKKK',
      'KK.....KK.....KK',
      'KK.....OO.....KK',
      'KK....OOOO....KK',
      'KK...OOOOOO...KK',
      'KK...OOOOOO...KK',
      'KK...OOOOOO...KK',
      'KK..OOOOOOOO..KK',
      'KK..GGGGGGGG..KK',
      'KK.....OO.....KK',
      'KK............KK',
      'KK............KK',
      'KK............KK',
      'KK.....ff.....KK',
      'KK....fyyf....KK',
      'KK....fyyf....KK',
      'KK.....WW.....KK',
      'KK....DDDD....KK',
      'KK...DDDDDD...KK',
      'KKKKKKKKKKKKKKKK'
    ], { ax: 8 });
    const lampe = Px.construire([
      '.DDD.', 'DyyyD', 'DyyyD', 'DyyyD', '.DDD.', '..D..', '..D..', '..D..', '..D..', '..D..', '..D..', '..D..', '..D..',
      '..D..', '..D..', '..D..', '..D..', '..D..', '..D..', '..D..', '..D..', '..D..', '.DDD.', 'DDDDD'
    ], { ax: 2 });
    const bougies = Px.construire(['.f...f.', '.y...y.f', '.W.f.W.y', '.W.y.W.W', 'WW.W.WWW', 'WWWWWWWW'], { ax: 3 });
    const brasero = Px.construire(['.f.f.f.', 'ffyfyff', 'fyyyyyf', 'OOOOOOO', '.OOOOO.', '..OOO..', '..OOO..', '.OOOOO.'], { ax: 3 });
    const porte = (() => {
      const lignes = [];
      for (let y = 0; y < 44; y++) {
        let l = '';
        for (let x = 0; x < 30; x++) {
          const cx = x - 14.5, r = 14.5;
          const arche = y < 15 ? (cx * cx + (y - 15) * (y - 15) * 1.0 < r * r) : true;
          const inter = y < 15 ? (cx * cx + (y - 15) * (y - 15) * 1.0 < (r - 4) * (r - 4)) : Math.abs(cx) < r - 4;
          if (!arche) l += '.';
          else if (inter) l += (y > 6 && (x + y) % 9 === 0) ? 'r' : 'z';
          else l += 'T';
        }
        lignes.push(l);
      }
      return Px.construire(lignes, { ax: 15 });
    })();
    const barreaux = Px.construire(Array.from({ length: 48 }, (_, y) => (y % 12 === 0 ? 'SSSSSSSS' : 'S.S..S.S')), { ax: 4 });
    const pendule = Px.construire([
      '....SSSSS....',
      '..SSSSSSSSS..',
      '.SSSSSSSSSSS.',
      'SSSSSKKKSSSSS',
      'SSSS..K..SSSS',
      'WS....K....SW',
      'W.....K.....W'
    ].reverse(), { ax: 6 });
    return { fiole, clocheEteinte, clocheAllumee, lampe, bougies, brasero, porte, barreaux, pendule };
  }

  // ---------------------------------------------------------------- Effets lumineux (dessinés après l'obscurité)
  // Arc de taille : r1..r2, de l'angle a0 à a1 (degrés), parcouru jusqu'à prog (0..1)
  function arc(r1, r2, a0, a1, prog, cols) {
    const R = Math.ceil(r2) + 1, w = R * 2 + 1;
    const P = Px.Peinture(w, w);
    const A0 = a0 * Math.PI / 180, A1 = a1 * Math.PI / 180, sens = A1 > A0 ? 1 : -1, tot = Math.abs(A1 - A0);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const dx = x - R, dy = y - R, d = Math.sqrt(dx * dx + dy * dy);
      if (d < r1 || d > r2) continue;
      let a = Math.atan2(dy, dx);
      // position le long du balayage
      let t = (a - A0) * sens;
      while (t < 0) t += Math.PI * 2;
      while (t > Math.PI * 2) t -= Math.PI * 2;
      t /= tot;
      if (t > prog) continue;
      const tete = t / Math.max(0.01, prog);             // 1 = la pointe
      const rad = (d - r1) / Math.max(1, r2 - r1);       // 1 = le bord extérieur
      const v = tete * 0.75 + rad * 0.45 - (1 - prog) * 0.2;
      if (v < 0.25 && U.trame(x, y) > v * 3) continue;
      const col = v > 0.95 ? cols[0] : v > 0.7 ? cols[1] : v > 0.45 ? cols[2] : cols[3];
      P.px(x, y, col);
    }
    const c = P.fin();
    return { d: c, g: Px.miroir(c), w, h: w, R };
  }
  const COULEURS_LAME = {
    chasseur: ['#ffffff', '#e8e2f0', '#b9a9c8', '#7a3348'],
    saignee: ['#ffe0e0', '#ff5a64', '#c01830', '#5e0a1a'],
    penitent: ['#fff6d8', '#f3d48e', '#e2b85c', '#8a5a20'],
    fossoyeuse: ['#eafff4', '#8dffc8', '#4fa884', '#2a4a3c']
  };
  function lames(id, r1, r2) {
    const cols = COULEURS_LAME[id];
    const jeu = (a0, a1) => [arc(r1, r2, a0, a1, 0.55, cols), arc(r1, r2, a0, a1, 1, cols), arc(r1 + 2, r2, a0, a1, 1, [cols[2], cols[2], cols[3], cols[3]])];
    return { cote: jeu(-115, 75), haut: jeu(10, -190), bas: jeu(170, 10) };
  }
  function etoile(r, cols) {
    const w = r * 2 + 1, P = Px.Peinture(w, w);
    for (let k = -r; k <= r; k++) { P.px(r + k, r, Math.abs(k) < r / 2 ? cols[0] : cols[1]); P.px(r, r + k, Math.abs(k) < r / 2 ? cols[0] : cols[1]); }
    for (let k = -Math.floor(r / 2); k <= Math.floor(r / 2); k++) { P.px(r + k, r + k, cols[1]); P.px(r + k, r - k, cols[1]); }
    P.px(r, r, '#ffffff');
    return P.fin();
  }

  // Halo lumineux : disque blanc à bords doux (sert à percer l'obscurité)
  function halo(r) {
    const c = U.toile(r * 2, r * 2), g = c.getContext('2d');
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.75)');
    gr.addColorStop(0.75, 'rgba(255,255,255,0.28)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    return c;
  }
  function lueur(r, col) {
    const c = U.toile(r * 2, r * 2), g = c.getContext('2d');
    const k = U.hex(col);
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, `rgba(${k[0]},${k[1]},${k[2]},0.55)`);
    gr.addColorStop(0.5, `rgba(${k[0]},${k[1]},${k[2]},0.18)`);
    gr.addColorStop(1, `rgba(${k[0]},${k[1]},${k[2]},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    return c;
  }

  G.Sprites = {
    Grille,
    charger() {
      const t0 = performance.now();
      const S = this;
      S.heros = { chasseur: construireHeros('chasseur'), saignee: construireHeros('saignee'), penitent: construireHeros('penitent'), fossoyeuse: construireHeros('fossoyeuse') };
      S.lames = { chasseur: lames('chasseur', 9, 22), saignee: lames('saignee', 8, 18), penitent: lames('penitent', 12, 30), fossoyeuse: lames('fossoyeuse', 11, 27) };
      S.fievreux = fievreux();
      S.torche = torche();
      S.bete = bete();
      S.corbeau = corbeau();
      S.pleureuse = pleureuse();
      S.porteCloche = porteCloche();
      S.pelerin = pelerin();
      S.gargouille = gargouille();
      S.ombre = ombre();
      // variantes recolorées (cercles 4 à 6) : mêmes formes, autres matières
      S.noye = Px.variante(S.fievreux, { U: ['#5f7a80', '#3a5258', '#1f2f34'], F: ['#b9c9c6', '#7f9895', '#4a5e5c'], D: ['#2a3a40', '#1a262b', '#0e1518'] });
      S.damne = Px.variante(S.torche, { U: ['#3a2a22', '#24170f', '#120a06'], F: ['#ffb070', '#e0602a', '#8a2a10'] }, '#2a0800');
      S.harpie = Px.variante(S.corbeau, { D: ['#c8b8a8', '#8a7464', '#4a3a30'], Y: ['#ff8a8a', '#c43c47', '#6a1019'] });
      S.sonneur = sonneur();
      S.agonisant = agonisant();
      S.objets = objets();
      S.etoile = etoile(5, ['#ffffff', '#ffd27a']);
      S.etoileRouge = etoile(4, ['#ffffff', '#ff4d58']);
      S.halos = {};
      for (const r of [16, 24, 32, 48, 64, 80, 96, 128]) S.halos[r] = halo(r);
      S.lueurs = {};
      S.lueur = (r, col) => { const k = r + col; return S.lueurs[k] || (S.lueurs[k] = lueur(r, col)); };
      S.ms = Math.round(performance.now() - t0);
      return S;
    },
    halo(r) {
      // halo le plus proche au-dessus de r
      const t = [16, 24, 32, 48, 64, 80, 96, 128];
      for (const k of t) if (k >= r) return this.halos[k];
      return this.halos[128];
    }
  };
})(window.G);
