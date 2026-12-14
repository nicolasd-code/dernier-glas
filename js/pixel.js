/*
 * Le Dernier Glas : outils du pixel art (même principe que le Grimoire Instable).
 * Un sprite est une grille de lettres, une lettre = une matière (RAMPES : clair, moyen, sombre). Le code ajoute
 * l'ombrage (clair en haut à gauche, sombre en bas à droite) et le contour sombre. Les lettres minuscules de FIXES
 * sont des couleurs fixes ; celles d'EMISSIFS brillent dans le noir : elles sont aussi copiées dans une image à part,
 * dessinée après l'obscurité (yeux, flammes, lanternes).
 * Chaque sprite est construit une fois, tourné vers la droite et vers la gauche, avec sa silhouette blanche (coup reçu).
 */
(function (G) {
  'use strict';
  const U = G.util;

  const CONTOUR = '#0b0810';
  const RAMPES = {
    H: ['#463d50', '#2a2331', '#17121b'], // chapeau, tissu noir
    C: ['#514760', '#332b3d', '#1d1724'], // manteau
    L: ['#77513f', '#4d3329', '#2c1c17'], // cuir
    F: ['#ecdccb', '#c2a593', '#806659'], // peau pâle
    R: ['#c43c47', '#86212e', '#4a1019'], // tissu rouge
    S: ['#e4e8ef', '#9aa1b2', '#5a6072'], // acier
    K: ['#8f6843', '#5e422b', '#3a2719'], // bois
    G: ['#f3d48e', '#e2b85c', '#9a7430'], // or (celui du Grimoire)
    W: ['#f3ead8', '#c8bca4', '#887c68'], // os, linge
    N: ['#433648', '#2a202f', '#170f1b'], // robe sombre
    V: ['#b0a1bb', '#766886', '#463b52'], // voile
    A: ['#7f7884', '#534c5a', '#302a35'], // fourrure, cendre
    M: ['#aab0bc', '#6f7584', '#3f4451'], // armure
    O: ['#c29a5e', '#86643a', '#4f3a1f'], // bronze
    T: ['#827c8c', '#58525f', '#36313d'], // pierre
    P: ['#d6c8f0', '#9583c2', '#5a4a80'], // spectre
    Q: ['#ccf2ec', '#7ebabb', '#447276'], // envers
    E: ['#ffd27a', '#ff8a2a', '#c2401a'], // feu
    X: ['#dc908c', '#a8525b', '#692b37'], // chair
    Y: ['#f1e3b0', '#c9b478', '#8a7746'], // dents, os jaunis
    B: ['#ff5a5a', '#b5182d', '#5e0a1a'], // sang
    D: ['#3c3548', '#272130', '#16111d'], // noir
    U: ['#9a7a62', '#6a503f', '#3f2e24']  // terre, haillons
  };
  const FIXES = {
    e: '#ff2b3c', y: '#ffd860', c: '#9ff6ff', g: '#8dff9c', f: '#ffae3d', r: '#ff4d58', p: '#e4b4ff',
    w: '#ffffff', k: '#07050a', o: CONTOUR, z: '#1a0c12', b: '#7a0d1c'
  };
  const EMISSIFS = 'eycgfrp';

  function remplir(d, i, k, a) { d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; d[i + 3] = a === undefined ? 255 : a; }

  // Retourne une image en miroir horizontal.
  function miroir(src) {
    const c = U.toile(src.width, src.height), g = c.getContext('2d');
    g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
    return c;
  }

  /*
   * construire(lignes, opts) -> sprite
   *   opts.rampes : rampes de remplacement pour cette image (recolorer une silhouette)
   *   opts.contour : couleur du contour (élites)
   *   opts.ax : colonne du pied (par défaut : milieu) ; le pied est sur la dernière ligne.
   * sprite = { d, g (gauche), bd, bg (blanc), ed, eg (émissif ou null), w, h, ax }
   */
  function construire(lignes, opts) {
    opts = opts || {};
    const h = lignes.length;
    let w = 0;
    for (const l of lignes) if (l.length > w) w = l.length;
    const R = opts.rampes ? Object.assign({}, RAMPES, opts.rampes) : RAMPES;
    const cell = (x, y) => (y >= 0 && y < h && x >= 0 && x < lignes[y].length ? lignes[y][x] : '.');
    const vide = (x, y) => { const k = cell(x, y); return k === '.' || k === ' '; };
    const W = w + 2, H = h + 2;
    const cn = U.toile(W, H), gc = cn.getContext('2d');
    const img = gc.createImageData(W, H), d = img.data;
    const cb = U.toile(W, H), gb = cb.getContext('2d');
    const imb = gb.createImageData(W, H), db = imb.data;
    let ce = null, ge = null, ime = null, de = null;
    const blanc = [255, 255, 255];
    const kc = U.hex(opts.contour || CONTOUR);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = cell(x, y);
      if (ch === '.' || ch === ' ') continue;
      let col;
      if (FIXES[ch] && !(opts.rampes && opts.rampes[ch])) col = FIXES[ch];
      else {
        const rampe = R[ch] || RAMPES.D;
        const k = cell(x, y - 1);
        const sousAutre = k !== '.' && k !== ' ' && k !== ch && R[k] && !FIXES[k];
        const clair = (vide(x - 1, y) ? 1 : 0) + (vide(x, y - 1) ? 1 : 0);
        const sombre = (vide(x + 1, y) ? 1 : 0) + (vide(x, y + 1) ? 1 : 0);
        let n = clair > sombre ? 0 : sombre > clair ? 2 : 1;
        if (sousAutre && n !== 2) n = 2;
        col = rampe[n];
      }
      const i = ((y + 1) * W + x + 1) * 4;
      remplir(d, i, U.hex(col));
      remplir(db, i, blanc);
      if (EMISSIFS.indexOf(ch) >= 0) {
        if (!ce) { ce = U.toile(W, H); ge = ce.getContext('2d'); ime = ge.createImageData(W, H); de = ime.data; }
        remplir(de, i, U.hex(col));
      }
    }
    // Contour : chaque case vide qui touche une case pleine (4 voisins)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!vide(x - 1, y - 1)) continue;
      if (!vide(x - 2, y - 1) || !vide(x, y - 1) || !vide(x - 1, y - 2) || !vide(x - 1, y)) {
        const i = (y * W + x) * 4;
        remplir(d, i, kc);
        remplir(db, i, blanc);
      }
    }
    gc.putImageData(img, 0, 0);
    gb.putImageData(imb, 0, 0);
    if (ce) ge.putImageData(ime, 0, 0);
    const ax = (opts.ax !== undefined ? opts.ax : Math.floor(w / 2)) + 1;
    return {
      d: cn, g: miroir(cn), bd: cb, bg: miroir(cb), ed: ce, eg: ce ? miroir(ce) : null,
      w: W, h: H, ax, axg: W - 1 - ax,
      lignes, opts // gardés pour reconstruire une variante recolorée (G.Pixel.variante)
    };
  }

  // Dessine un sprite, pied en (x, y) (coordonnées de la vue). face : 1 droite, -1 gauche.
  // mode : 0 normal, 1 blanc, 2 émissif seul.
  function dessiner(ctx, s, x, y, face, mode) {
    if (s.hd) return dessinerHD(ctx, s, x, y, face, mode);
    let img;
    if (mode === 2) { img = face < 0 ? s.eg : s.ed; if (!img) return; }
    else if (mode === 1) img = face < 0 ? s.bg : s.bd;
    else img = face < 0 ? s.g : s.d;
    const ax = face < 0 ? s.axg : s.ax;
    ctx.drawImage(img, Math.round(x) - ax, Math.round(y) - s.h + 1);
  }

  // ---- Sprites dessinés (lot 12) : une image de l'atlas, plus fine que le jeu (s.hd pixels d'image par pixel de jeu).
  // ax : point d'appui horizontal, ay : ligne des pieds, en pixels de l'image. Le tampon du jeu est à l'échelle 2 :
  // la position est arrondie au pixel de ce tampon, pas au pixel de jeu, pour un mouvement aussi fin que le dessin.
  function depuisImage(c, ax, ay, hd) {
    const blanc = src => { const b = U.toile(src.width, src.height), g = b.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, b.width, b.height); return b; };
    const g = miroir(c);
    return { d: c, g, bd: blanc(c), bg: blanc(g), ed: null, eg: null, w: c.width, h: c.height, ax, axg: c.width - ax, ay, hd };
  }
  function dessinerHD(ctx, s, x, y, face, mode) {
    if (mode === 2) return; // pas de partie lumineuse séparée
    const img = mode === 1 ? (face < 0 ? s.bg : s.bd) : (face < 0 ? s.g : s.d);
    const ax = face < 0 ? s.axg : s.ax, k = s.hd;
    ctx.drawImage(img, Math.round(x * 2 - ax * 2 / k) / 2, Math.round((y + 1) * 2 - s.ay * 2 / k) / 2, s.w / k, s.h / k);
  }

  // Une image peinte pixel par pixel (décor) : renvoie une petite API de dessin sur ImageData.
  function Peinture(w, h) {
    const c = U.toile(w, h), g = c.getContext('2d');
    const img = g.createImageData(w, h), d = img.data;
    const cache = new Map();
    const rgb = col => { let k = cache.get(col); if (!k) { k = U.hex(col); cache.set(col, k); } return k; };
    const P = {
      w, h, c, d,
      px(x, y, col, a) {
        x |= 0; y |= 0;
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const i = (y * w + x) * 4, k = rgb(col);
        if (a === undefined || a >= 1 || d[i + 3] === 0) {
          d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2];
          d[i + 3] = a === undefined || a >= 1 ? 255 : Math.max(d[i + 3], Math.round(255 * a));
          return;
        }
        d[i] += (k[0] - d[i]) * a; d[i + 1] += (k[1] - d[i + 1]) * a; d[i + 2] += (k[2] - d[i + 2]) * a;
      },
      rect(x, y, rw, rh, col, a) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) P.px(x + i, y + j, col, a); },
      disque(cx, cy, r, col, a) {
        for (let y = -r; y <= r; y++) { const q = Math.floor(Math.sqrt(Math.max(0, r * r - y * y + r * 0.6))); for (let x = -q; x <= q; x++) P.px(cx + x, cy + y, col, a); }
      },
      alpha(x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]; },
      teinter(x, y, k) {
        x |= 0; y |= 0;
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const i = (y * w + x) * 4;
        if (!d[i + 3]) return;
        for (let q = 0; q < 3; q++) d[i + q] = k > 0 ? d[i + q] * (1 - k) : d[i + q] + (255 - d[i + q]) * -k;
      },
      // Contour sombre autour de tout ce qui est peint
      cerner(col) {
        const k = rgb(col || CONTOUR), plein = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) plein[i] = d[i * 4 + 3] > 0 ? 1 : 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (plein[y * w + x]) continue;
          const v = (a, b) => a >= 0 && b >= 0 && a < w && b < h && plein[b * w + a];
          if (v(x - 1, y) || v(x + 1, y) || v(x, y - 1) || v(x, y + 1)) { const i = (y * w + x) * 4; d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; d[i + 3] = 255; }
        }
      },
      fin() { g.putImageData(img, 0, 0); return c; }
    };
    return P;
  }

  // ---------------------------------------------------------------- Police pixel (5 de haut, cernée)
  const GLYPHES = {
    '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#', '##', '.#', '.#', '.#'], '2': ['###', '..#', '###', '#..', '###'],
    '3': ['###', '..#', '.##', '..#', '###'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
    '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'],
    '9': ['###', '#.#', '###', '..#', '###'], ',': ['.', '.', '.', '#', '#'], '.': ['.', '.', '.', '.', '#'], '-': ['...', '...', '###', '...', '...'],
    '+': ['...', '.#.', '###', '.#.', '...'], '%': ['#.#', '..#', '.#.', '#..', '#.#'], '!': ['#', '#', '#', '.', '#'], ':': ['.', '#', '.', '#', '.'],
    '×': ['...', '#.#', '.#.', '#.#', '...'], '/': ['..#', '..#', '.#.', '#..', '#..'], ' ': ['..', '..', '..', '..', '..'], "'": ['#', '#', '.', '.', '.'],
    A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['###', '#..', '#..', '#..', '###'],
    D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
    G: ['###', '#..', '#.#', '#.#', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
    J: ['..#', '..#', '..#', '#.#', '###'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'], O: ['###', '#.#', '#.#', '#.#', '###'],
    P: ['###', '#.#', '###', '#..', '#..'], Q: ['###', '#.#', '#.#', '###', '..#'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
    S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
    V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
    Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'], 'É': ['..#', '###', '##.', '#..', '###']
  };
  // Lettres accentuées ramenées aux glyphes existants (minuscules ET majuscules : « ÂMES » s'écrit avec un A)
  const NORM = { 'é': 'É', 'è': 'E', 'ê': 'E', 'ë': 'E', 'à': 'A', 'â': 'A', 'ù': 'U', 'û': 'U', 'ô': 'O', 'î': 'I', 'ï': 'I', 'ç': 'C', 'x': '×',
    'È': 'E', 'Ê': 'E', 'Ë': 'E', 'À': 'A', 'Â': 'A', 'Ù': 'U', 'Û': 'U', 'Ô': 'O', 'Î': 'I', 'Ï': 'I', 'Ç': 'C', '’': "'" };
  const ATLAS = {};
  function atlas(coul) {
    if (ATLAS[coul]) return ATLAS[coul];
    const cles = Object.keys(GLYPHES), pos = {};
    let x = 0;
    cles.forEach(k => { const w = GLYPHES[k][0].length; pos[k] = { x, w }; x += w + 3; });
    const c = U.toile(x, 7), g = c.getContext('2d');
    g.fillStyle = CONTOUR;
    cles.forEach(k => GLYPHES[k].forEach((l, r) => { for (let q = 0; q < l.length; q++) if (l[q] === '#') g.fillRect(pos[k].x + q, r, 3, 3); }));
    g.fillStyle = coul;
    cles.forEach(k => GLYPHES[k].forEach((l, r) => { for (let q = 0; q < l.length; q++) if (l[q] === '#') g.fillRect(pos[k].x + q + 1, r + 1, 1, 1); }));
    return (ATLAS[coul] = { c, pos });
  }
  function cle(ch) { const k = NORM[ch] || ch.toUpperCase(); return GLYPHES[k] ? k : ' '; }
  function largeur(s) {
    let w = 0;
    for (const ch of s) w += GLYPHES[cle(ch)][0].length + 1;
    return Math.max(0, w - 1) + 2;
  }
  // Écrit s ; ancre : 'g' (gauche), 'c' (centre), 'd' (droite) ; y = haut du texte.
  function texte(ctx, s, x, y, coul, ancre, e) {
    e = e || 1;
    const A = atlas(coul);
    const w = largeur(s) * e;
    let cx = Math.round(ancre === 'c' ? x - w / 2 : ancre === 'd' ? x - w : x);
    const cy = Math.round(y);
    for (const ch of s) {
      const p = A.pos[cle(ch)];
      ctx.drawImage(A.c, p.x, 0, p.w + 2, 7, cx, cy, (p.w + 2) * e, 7 * e);
      cx += (p.w + 1) * e;
    }
    return w;
  }

  // Silhouette teintée d'un sprite (traînées de ruée), gardée en cache
  const TEINTES = new WeakMap();
  function teinte(s, col) {
    let m = TEINTES.get(s);
    if (!m) { m = {}; TEINTES.set(s, m); }
    if (m[col]) return m[col];
    const f = src => { const c = U.toile(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };
    return (m[col] = { d: f(s.bd), g: f(s.bg), ax: s.ax, axg: s.axg, h: s.h, w: s.w, ay: s.ay, hd: s.hd });
  }

  // Souillure (lot 15) : des éclaboussures de sang posées sur un sprite (seulement sur ses pixels), gardées en cache.
  // Le motif dépend de la position dans l'image, pas du hasard : il ne clignote pas d'une image à l'autre.
  const SOUILLURES = new WeakMap(), ROUGES = [[122, 10, 22], [163, 18, 31], [90, 6, 16]];
  function souillure(s) {
    if (!s || !s.d) return null;
    let m = SOUILLURES.get(s);
    if (m) return m;
    const b = Math.max(1, Math.round(s.hd || 1));
    const f = src => {
      if (!src) return src;
      const c = U.toile(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
      const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4; if (!d[i + 3]) continue;
        const qx = Math.floor(x / b / 2), qy = Math.floor(y / b / 2);
        const h = Math.sin(qx * 12.9898 + qy * 78.233) * 43758.5453, r = h - Math.floor(h);
        const bas = y / c.height; // plus de sang vers le bas (on marche dedans) et sur les mains
        if (r < 0.18 + bas * 0.42) { const k = ROUGES[Math.floor(r * 30) % 3]; d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; }
        else d[i + 3] = 0;
      }
      g.putImageData(im, 0, 0); return c;
    };
    const dd = f(s.d);
    m = Object.assign({}, s, { d: dd, g: miroir(dd) }); // même motif dans les deux sens
    SOUILLURES.set(s, m);
    return m;
  }

  // Variante recolorée d'un sprite, ou d'un jeu de sprites (objet ou tableau, en profondeur) : nouvelles rampes de
  // matières, mêmes formes. Sert aux ennemis des cercles 4 à 7 (Noyé, Damné, Harpie) sans redessiner de pixels.
  function variante(src, rampes, contour) {
    if (!src) return src;
    if (src.hd) { // sprite dessiné : pas de rampes, on le voile de la couleur moyenne des nouvelles matières
      const r = Object.values(rampes || {})[0], col = r ? r[1] : '#ffffff';
      const c = U.toile(src.w, src.h), g = c.getContext('2d');
      g.drawImage(src.d, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.32; g.fillStyle = col; g.fillRect(0, 0, src.w, src.h);
      return depuisImage(c, src.ax, src.ay, src.hd);
    }
    if (Array.isArray(src)) return src.map(s => variante(s, rampes, contour));
    if (src.lignes) return construire(src.lignes, Object.assign({}, src.opts, { rampes: Object.assign({}, src.opts && src.opts.rampes, rampes), contour: contour || (src.opts && src.opts.contour) }));
    const out = {};
    for (const k in src) out[k] = typeof src[k] === 'object' ? variante(src[k], rampes, contour) : src[k];
    return out;
  }

  // 4.5.0 : la livrée d'une partie. Même sprite, autres couleurs : les teintes vives tournent de L.rot degrés (rpg.js
  // le calcule pour que la teinte dominante de la classe tombe sur L.h), les gris (armure, cape, cuir) prennent un peu
  // de la teinte L.h (force L.f), L.s règle la saturation, L.l la lumière.
  // Marche sur un sprite fait en code comme sur un sprite dessiné, et en profondeur sur un jeu de sprites (gardé en cache).
  const LIVREES = new WeakMap();
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
    if (!d) return [0, 0, l];
    const s = l > 0.5 ? d / (2 - M - m) : d / (M + m);
    const h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function rgb(h, s, l) {
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
  }
  function recolorer(src, L) {
    if (!src) return src;
    const c = U.toile(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]);
      if (s > 0.18) {
        h = (h + (L.rot || 0) + 360) % 360;
        // les classes aux couleurs mêlées se resserrent vers la teinte visée (sinon « Azur » resterait bariolé)
        if (L.h !== undefined) { const e = ((L.h - h + 540) % 360) - 180; h = (h + e * 0.8 + 360) % 360; }
      }
      else if (L.f) { h = L.h; s = s + (L.f * (1 - Math.abs(2 * l - 1))); }
      s = Math.min(1, s * (L.s === undefined ? 1 : L.s)); l = Math.max(0, Math.min(1, l + (L.l || 0)));
      const q = rgb(h, s, l); d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2];
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  // La teinte dominante d'un sprite (moyenne circulaire des teintes vives) : la livrée vise une teinte, pas un décalage
  function teinteDominante(spr) {
    if (!spr || !spr.d) return 0;
    const d = spr.d.getContext('2d').getImageData(0, 0, spr.d.width, spr.d.height).data;
    let x = 0, y = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]);
      if (s < 0.25 || l < 0.12 || l > 0.88) continue;
      const w = s * (1 - Math.abs(2 * l - 1));
      x += Math.cos(h * Math.PI / 180) * w; y += Math.sin(h * Math.PI / 180) * w;
    }
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function livree(src, L, vus) {
    if (!src || !L || typeof src !== 'object') return src;
    vus = vus || new Map();
    if (vus.has(src)) return vus.get(src);
    let m = LIVREES.get(src);
    if (m && m[L.id]) return m[L.id];
    let out;
    if (Array.isArray(src)) out = src.map(s => livree(s, L, vus));
    else if (src.d && src.d.getContext) {
      const dd = recolorer(src.d, L);
      out = Object.assign({}, src, { d: dd, g: miroir(dd), ed: src.ed && recolorer(src.ed, L) });
      if (out.ed) out.eg = miroir(out.ed);
      delete out.lignes; // une variante (évolution) se fait avant la livrée, pas après
    } else { out = {}; for (const k in src) out[k] = typeof src[k] === 'object' ? livree(src[k], L, vus) : src[k]; }
    vus.set(src, out);
    if (!m) { m = {}; LIVREES.set(src, m); }
    m[L.id] = out;
    return out;
  }

  G.Pixel = { variante, livree, teinteDominante, teinte, souillure, depuisImage, CONTOUR, RAMPES, FIXES, EMISSIFS, construire, dessiner, miroir, Peinture, texte, largeur };
})(window.G);
