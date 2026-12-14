/*
 * Le Dernier Glas : les morceaux de niveaux, dessinés à la main, et le plan de chaque cercle.
 *
 * STRUCTURE D'UN CERCLE (v5, lot 23) : une seule longue route, dans un sens, qui plonge vers le gardien.
 *   seuil →→ pente ↘ plat →→ pente ↘↘ montée ↗ … sanctuaire →→ pente ↘ … ↘ arène du gardien → porte
 * Plus de puits ni de descente verticale (playtest de la 3.7) : on dévale des pentes générées (pente() ci-dessous),
 * qui portent souvent un chemin annexe (route haute ou grotte). Les montées restent. Environ 35 à 45 morceaux.
 * plan() décrit la route ; monde.js la place dans la grille.
 *
 * MORCEAUX : 20 rangées (complétées à 26 par le haut) ; le sol est aux 3 dernières rangées et les bords (colonnes 0
 * et dernière) sont libres sur les 5 rangées au-dessus du sol : tout morceau se raccorde à tout autre, même en miroir.
 * Légende :
 *   # pierre   = plateforme (on passe dessous)   ^ pics   v pics au plafond   ~ sol qui s'effondre   R pics rétractables
 *   E ennemi au sol   F ennemi volant   G gargouille (contre un mur)   P fiole possible   L lumière   | pendule
 *   B cloche (point de repos)   S départ   D porte de sortie   a apparition d'arène
 *   A autel de communion (montée en niveau)   N stèle (récit)   V témoin (personnage qui parle)
 *   J jet de flammes (dans le sol)   X broyeur (sous le plafond)
 *   (v3 : les ex-voto, objets à ramasser, sont posés par monde.js sur les hauteurs : pas de lettre)
 * Accessibilité (v3, mesuré) : un saut monte de 4,8 tuiles ; saut puis ruée vers le haut, 9 tuiles ; saut puis ruée
 * de côté, 9 tuiles de long. outils/verifier-niveaux.js vérifie qu'on peut aller du départ à la porte.
 */
(function (G) {
  'use strict';
  const V = '................................';
  const SOL = '################################';
  const vide = n => Array(n).fill(V);
  const TOUS = [1, 2, 3, 4, 5, 6, 7];
  const NB_CERCLES = 7;

  const GENERIQUES = [
    { id: 'rue', zones: TOUS, rows: [
      ...vide(10),
      '................................',
      '..................F.............',
      '................................',
      '............=====...............',
      '................................',
      '................................',
      '.....L....E.....##.....E....L...',
      SOL, SOL, SOL] },
    { id: 'fosse', zones: TOUS, rows: [
      ...vide(10),
      '................................',
      '...............F................',
      '................................',
      '...........===......===.........',
      '................................',
      '................................',
      '...L..E...................E..L..',
      '#########......##......#########',
      '#########^^^^^^##^^^^^^#########',
      SOL] },
    { id: 'arche', zones: TOUS, rows: [
      ...vide(6),
      '...............F................',
      '................................',
      '..........############..........',
      '..........#..........#..........',
      '....===...#..P.......#...===....',
      '..........#..........#..........',
      '..........####....####..........',
      '................................',
      '......===..............===......',
      '................................',
      '....L....E......E.......E...L...',
      SOL, SOL, SOL] },
    { id: 'tour', zones: TOUS, rows: [
      ...vide(5),
      '.....F..................F.......',
      '................................',
      '................................',
      '..............####..............',
      '..............####..............',
      '..............####..............',
      '..........===.####.===..........',
      '..............####..............',
      '..............####..............',
      '......===.....####.....===......',
      '..............####..............',
      '..L....E......####......E...L...',
      SOL, SOL, SOL] },
    { id: 'escalier', zones: TOUS, rows: [
      ...vide(9),
      '...........F.........F..........',
      '................................',
      '...............E.....P..........',
      '...........##########...........',
      '.........##############.........',
      '.......##################.......',
      '.....######################.....',
      '...L#######################.L...',
      SOL, SOL, SOL] },
    { id: 'pont', zones: TOUS, rows: [
      ...vide(10),
      '...............F................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '...L..........E.............L...',
      '#######~~~~~~~##~~~~~~~#########',
      '#######.......##.......#########',
      '#######^^^^^^^##^^^^^^^#########'] },
    { id: 'galerie', zones: TOUS, rows: [
      SOL, SOL, SOL, SOL, SOL, SOL, SOL, SOL,
      '######...###########...#########',
      '.....vvv.....vvvv.....vvv.......',
      '................................',
      '................................',
      '................................',
      '................................',
      '....L....E.......E......E...L...',
      SOL, SOL, SOL] },
    { id: 'gues', zones: TOUS, rows: [
      ...vide(4),
      '......F...............F.........',
      '................................',
      '..............===...............',
      '................................',
      '................................',
      '........===.........===.........',
      '................................',
      '................................',
      '....===...........P......===....',
      '................................',
      '.........===...===...===........',
      '................................',
      '...L..E......................L..',
      '###########^^^^^^^^^^###########',
      SOL, SOL] },
    { id: 'gargouilles', zones: TOUS, rows: [
      ...vide(4),
      '...F.......................F....',
      '................................',
      '.............######.............',
      '.............######.............',
      '............G######G............',
      '.............######.............',
      '.............######.............',
      '.............######.............',
      '.............######.............',
      '................................',
      '................................',
      '................................',
      '..L.....E.............E......L..',
      SOL, SOL, SOL] },
    { id: 'toits', zones: TOUS, rows: [
      ...vide(10),
      '................................',
      '................................',
      '................................',
      '.......F...............F........',
      '................................',
      '................................',
      '..L..E......E.......E........L..',
      '######...#########...#####...###',
      '######...#########...#####...###',
      '######^^^#########^^^#####^^^###'] },
    { id: 'embuscade', zones: TOUS, rows: [
      ...vide(8),
      '........F.........F.............',
      '................................',
      '................................',
      '................................',
      '...........======...............',
      '................................',
      '....====..............====......',
      '................................',
      '...L...E....E.....E....E....L...',
      SOL, SOL, SOL] },
    { id: 'breche', zones: TOUS, rows: [
      ...vide(9),
      '..............F.................',
      '................................',
      '................................',
      '................................',
      '..............===...............',
      '................................',
      '................................',
      '...L..E.......................L.',
      '##########..........############',
      '##########..........############',
      '##########^^^^^^^^^^############'] },
    { id: 'colonnes', zones: TOUS, rows: [
      ...vide(10),
      '......F............F............',
      '................................',
      '................................',
      '.........##.....##.....##.......',
      '.........##.....##.....##.......',
      '.........##.....##.....##.......',
      '..L..E...##..E..##..E..##....L..',
      SOL, SOL, SOL] },
    { id: 'pendules', zones: [3, 4, 5, 6, 7], rows: [
      SOL, SOL, SOL, SOL, SOL,
      '......|.........|.........|.....',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '..L.......E..........E.......L..',
      SOL, SOL, SOL] },
    { id: 'crypte', zones: [2, 3, 4, 5, 6, 7], rows: [
      SOL, SOL, SOL,
      '##########..........############',
      '#########............###########',
      '........................F.......',
      '................................',
      '.....######......######.........',
      '.....#....#......#..P.#.........',
      '.....#.E..#......#....#.........',
      '.....##..##......##..##.........',
      '................................',
      '.........====....====...........',
      '................................',
      '................................',
      '...........vvv...........vv.....',
      '..L....E.................E...L..',
      SOL, SOL, SOL] },
    { id: 'precipice', zones: [2, 3, 4, 5, 6, 7], rows: [
      ...vide(8),
      '..................F.............',
      '................................',
      '.........~~~~......~~~~.........',
      '................................',
      '................................',
      '....===..................===....',
      '................................',
      '................................',
      '..L.E.......................L...',
      '#######..................#######',
      '#######..................#######',
      '#######^^^^^^^^^^^^^^^^^^#######'] }
  ];


  // ---------------------------------------------------------------- morceaux hauts (26 rangées), pour grimper
  const HAUT = 26, PAD = 6;
  function dessiner(w, segs) {
    const g = [];
    for (let y = 0; y < HAUT; y++) g.push(new Array(w).fill('.'));
    for (let y = HAUT - 3; y < HAUT; y++) g[y].fill('#');
    for (const [y, x, str] of segs) for (let i = 0; i < str.length; i++) if (str[i] !== ' ') g[y][x + i] = str[i];
    return g.map(r => r.join(''));
  }
  const bloc = (y0, y1, x, larg) => { const out = []; for (let y = y0; y <= y1; y++) out.push([y, x, '#'.repeat(larg)]); return out; };
  const HAUTS = [
    { id: 'clocher', zones: TOUS, rows: dessiner(32, [
      ...bloc(9, 22, 13, 6),
      [8, 14, 'E...'], [3, 15, 'F'], [5, 4, 'F'],
      [20, 7, '====='], [17, 3, '====='], [14, 7, '====='], [11, 8, '====='],
      [20, 20, '====='], [17, 24, '====='], [14, 20, '====='], [11, 19, '====='],
      [6, 14, '..P.'], [22, 3, 'L'], [22, 28, 'L'], [22, 9, 'E']
    ]) },
    { id: 'echafaudage', zones: TOUS, rows: dessiner(32, [
      [22, 7, '^^^^^^^^^^^^^^^^^^'],
      [19, 4, '======'], [16, 9, '======'], [19, 14, '======'], [13, 15, '======'], [16, 20, '======'], [19, 25, '====='],
      [10, 8, '======'], [7, 14, '=====P'], [10, 21, '======'],
      [12, 16, 'E'], [9, 10, 'E'], [9, 23, 'E'], [4, 6, 'F'], [4, 25, 'F'], [22, 2, 'L'], [22, 30, 'L']
    ]) },
    { id: 'falaise', zones: TOUS, rows: dessiner(32, [
      ...bloc(12, 22, 13, 13), ...bloc(15, 22, 26, 2), ...bloc(18, 22, 28, 2),
      [20, 7, '====='], [17, 3, '====='], [14, 7, '====='],
      [11, 16, 'E......E'], [11, 26, 'L'], [6, 18, 'F'], [8, 4, 'F'], [10, 21, 'P'], [22, 2, 'L']
    ]) },
    { id: 'cheminee', zones: [2, 3, 4, 5, 6, 7], rows: dessiner(32, [
      ...bloc(4, 18, 9, 2), ...bloc(9, 22, 17, 2), ...bloc(0, 3, 9, 10),
      [21, 11, '======'], [18, 11, '======'], [15, 11, '======'], [12, 11, '======'], [9, 11, '======'], [6, 11, '======'],
      [5, 19, '.....'], [20, 3, '====='], [17, 4, '====='],
      [15, 20, '=====..====='], [22, 22, 'E'], [11, 23, 'F'], [8, 4, 'F'], [5, 13, 'P'], [22, 2, 'L'], [22, 29, 'L'], [16, 3, 'E']
    ]) }
  ];

  // ---------------------------------------------------------------- grandes montées (et descentes, en miroir)
  // Entrée en bas à gauche, sortie tout en haut à droite. Retournées, elles deviennent des descentes vertigineuses.
  function dessinerV(w, h, segs) {
    const g = [];
    for (let y = 0; y < h; y++) g.push(new Array(w).fill('.'));
    for (const [y, x, str] of segs) for (let i = 0; i < str.length; i++) if (str[i] !== ' ' && g[y] && x + i < w) g[y][x + i] = str[i];
    return g.map(r => r.join(''));
  }
  const MONTEES = [
    { id: 'guet', rows: dessinerV(34, 44, [
      ...bloc(41, 43, 0, 34), ...bloc(12, 40, 23, 11), ...bloc(0, 35, 0, 2),
      [38, 10, '======'], [35, 16, '======'], [32, 8, '======'], [29, 15, '======'], [26, 4, '======'], [23, 12, '======'],
      [20, 17, '======'], [17, 9, '======'], [14, 16, '======'],
      [28, 18, 'E'], [19, 19, 'E'], [11, 26, 'E...E'], [30, 12, 'F'], [18, 6, 'F'], [7, 20, 'F'],
      [40, 3, 'L'], [11, 31, 'L'], [25, 6, 'P'], [40, 14, 'E']
    ]) },
    { id: 'beffroi', rows: dessinerV(30, 50, [
      ...bloc(47, 49, 0, 30), ...bloc(8, 46, 20, 10), ...bloc(0, 41, 0, 2), ...bloc(14, 40, 9, 3),
      [44, 3, '====='], [41, 5, '===='], [38, 2, '===='], [35, 5, '===='], [32, 2, '===='], [29, 5, '===='], [26, 2, '===='],
      [23, 5, '===='], [20, 2, '===='], [17, 5, '===='], [14, 2, '===='], [11, 13, '====='],
      [30, 8, 'G'], [25, 12, 'G'], [35, 14, 'F'], [20, 15, 'F'], [46, 15, 'E.P'], [7, 23, 'E....E'], [7, 27, 'L'], [46, 3, 'L'], [13, 4, 'E']
    ]) },
    { id: 'racines', rows: dessinerV(36, 40, [
      ...bloc(37, 39, 0, 36), ...bloc(10, 36, 30, 6), ...bloc(0, 31, 0, 2),
      ...bloc(34, 35, 7, 6), ...bloc(31, 32, 14, 6), ...bloc(28, 29, 21, 6), ...bloc(25, 26, 14, 6), ...bloc(22, 23, 7, 6),
      ...bloc(19, 20, 14, 6), ...bloc(16, 17, 21, 6), ...bloc(13, 14, 25, 4),
      [33, 9, 'E'], [27, 23, 'E'], [21, 9, 'E'], [15, 23, 'E'], [9, 32, 'E'], [24, 17, 'P'],
      [29, 4, 'F'], [18, 28, 'F'], [8, 12, 'F'], [36, 3, 'L'], [9, 34, 'L'], [36, 26, '^^^^'], [36, 18, 'E']
    ]) },
    { id: 'gouffre', rows: dessinerV(40, 46, [
      ...bloc(43, 45, 0, 12), ...bloc(43, 45, 28, 12), [44, 12, '^^^^^^^^^^^^^^^^'], ...bloc(45, 45, 12, 16),
      ...bloc(9, 42, 34, 6), ...bloc(0, 37, 0, 2),
      [40, 13, '====='], [37, 19, '====='], [34, 24, '====='], [31, 17, '====='], [28, 10, '====='], [25, 4, '====='],
      [22, 10, '====='], [19, 17, '====='], [16, 24, '====='], [13, 29, '====='],
      [42, 5, 'E'], [42, 31, 'E'], [33, 25, 'E'], [21, 11, 'E'], [36, 30, 'F'], [24, 20, 'F'], [10, 14, 'F'],
      [42, 2, 'L'], [8, 37, 'L'], [27, 12, 'P'], [8, 36, 'E']
    ]) }
  ];


  // ---------------------------------------------------------------- morceaux à mécanique (v2)
  // Pièges : chaque piège a un rythme lisible (il s'annonce avant de frapper) et un moyen de passer sans dégâts.
  const PIEGES = [
    { id: 'forge', zones: [2, 3, 4, 5, 6, 7], piege: true, rows: [
      ...vide(10),
      '................................',
      '...............F................',
      '................................',
      '.........====......====.........',
      '................................',
      '................................',
      '...L..J....J....J....J....J..L..',
      SOL, SOL, SOL] },
    { id: 'broyeurs', zones: [1, 2, 3, 4, 5, 6, 7], piege: true, rows: [
      ...vide(8),
      SOL, SOL,
      '######..X....X....X....X..######',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '...L.......................L....',
      SOL, SOL, SOL] },
    { id: 'herse-pics', zones: [2, 3, 4, 5, 6, 7], piege: true, rows: [
      ...vide(10),
      '................................',
      '................F...............',
      '................................',
      '...........=====..====..........',
      '................................',
      '................................',
      '..L...RRRRRR...E...RRRRRR....L..',
      SOL, SOL, SOL] },
    { id: 'fournaise', zones: [5, 6, 7], piege: true, rows: [
      ...vide(8),
      '................................',
      '..............F.................',
      '................................',
      '......====..........====........',
      '................................',
      '...........===....===...........',
      '................................',
      '................................',
      '...L..J......X.......J.....L....',
      '#########RRRRRRRRRR#############',
      SOL, SOL] }
  ];


  // Récit : stèles et témoins, posés dans des passages calmes pour qu'on ait le temps de lire.
  const RECITS = [
    { id: 'charnier', zones: TOUS, recit: true, rows: [
      ...vide(10),
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '...L.....N.........V........L...',
      SOL, SOL, SOL] }
  ];

  // ---------------------------------------------------------------- pentes (v5, lot 23)
  // Le joueur ne descend plus par des puits : il dévale. Une pente entre en haut à gauche et sort en bas à droite
  // (miroir pour l'autre sens) ; elle est générée (largeur, dénivelé, style) et porte souvent un chemin annexe :
  //   - route haute : des planches qui restent en l'air pendant que le sol plonge, une fiole au bout ;
  //   - grotte : une poche sous la route (on y tombe par un trou, on en ressort en sautant à travers des planches).
  // Styles : escalier (marches d'une tuile), corniches (paliers et ressauts de 3 ou 4), fosses (paliers coupés de fosses
  // à pics qu'on saute à pleine vitesse), toboggan (marche toutes les deux colonnes : pour prendre l'élan).
  const STYLES_PENTE = ['escalier', 'corniches', 'fosses', 'toboggan', 'corniches', 'escalier'];
  const LIBRE_PENTE = 20; // rangées libres au-dessus du sol d'entrée
  function pente(rng, opts) {
    opts = opts || {};
    const style = opts.style || STYLES_PENTE[Math.floor(rng() * STYLES_PENTE.length)];
    const W = opts.w || (40 + 4 * Math.floor(rng() * 7));           // 40 à 64 tuiles
    let D = opts.d || (style === 'toboggan' ? 10 + Math.floor(rng() * 10) : 6 + Math.floor(rng() * 12));
    const TOP = LIBRE_PENTE, H = TOP + D + 3;
    const g = [];
    for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
    // profil du sol : sol[x] = rangée de la surface (pierre) ; il ne fait que descendre
    const sol = new Array(W).fill(TOP);
    const plats = []; // paliers [x0, x1, rangée]
    const marges = 3, utile = W - 2 * marges;
    let ressauts = [];
    if (style === 'escalier' || style === 'toboggan') {
      const pas = style === 'toboggan' ? 2 : Math.max(2, Math.floor(utile / D));
      let n = Math.min(D, Math.floor(utile / pas));
      D = n;
      for (let i = 0; i < n; i++) ressauts.push([marges + Math.floor((i + 0.5) * utile / n), 1]);
    } else {
      // paliers séparés par des ressauts de 2 à 4 tuiles
      let reste = D;
      while (reste > 0) { const h = Math.min(reste, 2 + Math.floor(rng() * 3)); ressauts.push([0, h]); reste -= h; }
      const n = ressauts.length;
      ressauts.forEach((r, i) => { r[0] = marges + Math.floor((i + 0.5 + (rng() - 0.5) * 0.4) * utile / n); });
    }
    let niveau = TOP, k = 0, debutPlat = 0;
    for (let x = 0; x < W; x++) {
      while (k < ressauts.length && ressauts[k][0] === x) { if (x - debutPlat >= 4) plats.push([debutPlat, x - 1, niveau]); niveau += ressauts[k][1]; debutPlat = x; k++; }
      sol[x] = niveau;
    }
    if (W - debutPlat >= 4) plats.push([debutPlat, W - 1, niveau]);
    const finalH = niveau;
    // on recale la hauteur réelle (l'escalier a pu raccourcir le dénivelé)
    while (g.length > finalH + 3) g.shift();
    const Hf = g.length;
    for (let x = 0; x < W; x++) for (let y = sol[x]; y < Hf; y++) g[y][x] = '#';
    const libre = (x, y) => g[y] && g[y][x] === '.';
    const poser = (x, y, c) => { if (y >= 0 && y < Hf && x > 0 && x < W - 1 && g[y][x] === '.') g[y][x] = c; };
    // fosses : un trou de 3 à 5 tuiles, deux de profondeur, des pics au fond
    if (style === 'fosses') for (const [x0, x1, y] of plats) {
      if (x1 - x0 < 12 || x0 < 4 || x1 > W - 5) continue;
      const larg = 3 + Math.floor(rng() * 3), fx = x0 + 3 + Math.floor(rng() * (x1 - x0 - 6 - larg));
      for (let x = fx; x < fx + larg; x++) { g[y][x] = '.'; g[y + 1][x] = '^'; }
    }
    // chemin annexe
    const annexe = opts.annexe !== undefined ? opts.annexe : rng() < 0.7 ? (rng() < 0.55 ? 'route' : 'grotte') : null;
    let annexeFait = null;
    if ((annexe === 'route' || (annexe === 'grotte' && style === 'fosses')) && finalH - TOP >= 6) {
      // planches qui restent à 4 tuiles au-dessus du sol d'entrée, espacées de 3 à 5 ; une fiole au bout
      const yR = TOP - 4;
      let x = 4 + Math.floor(rng() * 3), dernier = null;
      while (x < W - 10) {
        const l = 3 + Math.floor(rng() * 3);
        for (let i = 0; i < l; i++) poser(x + i, yR, '=');
        dernier = [x, l];
        x += l + 3 + Math.floor(rng() * 3);
        if (sol[x] - yR > 12 && rng() < 0.35) break; // la route s'arrête au-dessus du vide
      }
      if (dernier) { poser(dernier[0] + dernier[1] - 1, yR - 1, 'P'); if (rng() < 0.5) poser(dernier[0], yR - 1, 'E'); annexeFait = 'route'; }
    } else if (annexe === 'grotte' && style !== 'fosses') {
      // le plus long palier qui a assez de pierre dessous
      const p = plats.filter(([x0, x1, y]) => x1 - x0 >= 12 && x0 >= 3 && x1 <= W - 4 && y + 5 <= Hf - 1).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
      if (p) {
        const [x0, x1, y] = p, gx0 = x0 + 2, gx1 = x1 - 2;
        for (let yy = y + 1; yy <= y + 3; yy++) for (let x = gx0; x <= gx1; x++) g[yy][x] = '.';
        g[y][gx0] = '.'; g[y][gx0 + 1] = '.';                       // le trou par où l'on tombe
        for (let x = gx1 - 3; x <= gx1; x++) g[y][x] = '=';          // la sortie : des planches qu'on traverse en sautant
        poser(Math.floor((gx0 + gx1) / 2), y + 3, 'P');
        if (gx1 - gx0 > 9) poser(gx0 + 4, y + 3, 'E');
        annexeFait = 'grotte';
      }
    }
    // habitants : un ennemi sur les paliers, quelques volants, des lumières
    for (const [x0, x1, y] of plats) {
      if (x1 - x0 >= 6 && rng() < 0.75) { const x = x0 + 2 + Math.floor(rng() * (x1 - x0 - 3)); if (libre(x, y - 1) && g[y][x] === '#') poser(x, y - 1, 'E'); }
      if (rng() < 0.5) { const x = x0 + 1 + Math.floor(rng() * (x1 - x0)); if (g[y][x] === '#') poser(x, y - 1, 'L'); }
    }
    const nbF = Math.floor(W / 24);
    for (let i = 0; i < nbF; i++) { const x = 6 + Math.floor(rng() * (W - 12)); poser(x, Math.max(2, sol[x] - 7 - Math.floor(rng() * 4)), 'F'); }
    poser(1, TOP - 1, 'L');
    return { id: 'pente-' + style + (annexeFait ? '-' + annexeFait : ''), pente: true, annexe: annexeFait, rows: g.map(r => r.join('')) };
  }

  const SPECIAUX = {
    depart: { rows: [
      ...vide(13),
      '................................',
      '................................',
      '................................',
      '..L...S.......L..............L..',
      SOL, SOL, SOL] },
    cloche: { rows: [
      ...vide(11),
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '...L..........B..........L......',
      SOL, SOL, SOL] },
    // Zone calme : aucun ennemi n'y entre, la musique s'apaise, la cloche sauvegarde, l'autel fait monter en niveau.
    sanctuaire: { calme: true, rows: [
      ...vide(9),
      '................................',
      '..............vvvv..............',
      '.............######.............',
      '................................',
      '................................',
      '................................',
      '................................',
      '...L...N.......B.......A....L...',
      SOL, SOL, SOL] },
    fin: { rows: [
      ...vide(11),
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '...L..................D....L....',
      SOL, SOL, SOL] },
    sonneur: { arene: true, boss: 'sonneur', rows: [
      '##################################',
      '##################################',
      '##################################',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '...=====..................=====...',
      '..................................',
      '..................................',
      '..................................',
      '...L...........a..............L...',
      '##################################',
      '##################################',
      '##################################'] },
    // Arène des gardiens des cercles 1, 3 à 6 (lot 13) : plafond, deux étages de plateformes pour sauter par-dessus
    // les charges et atteindre les gardiens qui volent. Le gardien est choisi par G.Gardiens.PAR_CERCLE.
    gardien: { arene: true, boss: 'gardien', rows: [
      '##################################',
      '##################################',
      '##################################',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '.......=====..........=====.......',
      '..................................',
      '..................................',
      '..................................',
      '...=====.......====.......=====...',
      '..................................',
      '..................................',
      '...L...........a..............L...',
      '##################################',
      '##################################',
      '##################################'] },
    agonisant: { arene: true, boss: 'agonisant', rows: [
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '..................................',
      '.............a......a.............',
      '..................................',
      '.......=====..........=====.......',
      '..................................',
      '..................................',
      '...=====.......====.......=====...',
      '..................................',
      '..................................',
      '...L...........................L..',
      '##################################',
      '##################################',
      '##################################'] }
  };

  // Le gardien de chaque cercle (lot 13) : Aldric et l'Agonisant dans boss.js, les autres dans gardiens.js
  const GARDIENS = { 1: 'bouc', 2: 'sonneur', 3: 'avare', 4: 'destrier', 5: 'heresiarque', 6: 'veuve', 7: 'agonisant' };

  /*
   * Lot 25 « Les Arènes » : chaque gardien a son arène, de la taille d'un niveau (96 × 36 tuiles : quatre écrans de
   * large, deux de haut). Un sol plat (les gardiens qui marchent y restent), des étages de planches tous les quatre
   * rangs pour atteindre ceux qui volent, et des murs de pierre sur toute la hauteur : on n'entre et ne sort que par
   * une porte au ras du sol, que la herse ferme pendant le combat. La forme dit le monde du gardien.
   *   etages : nombre d'étages ; long : longueur des planches [min, max] ; pas : écart entre deux planches ;
   *   friable : part de planches qui s'effritent ; piliers : colonnes qui tombent du plafond ; lampes : écart des
   *   braseros au sol ; ouvert : pas de plafond (l'Agonisant : le gouffre de la gorge du dieu).
   */
  const ARENE_L = 96, ARENE_H = 36;
  const ARENES = {
    bouc:        { etages: 3, long: [6, 9], pas: 15, lampes: 10 },            // la place du bûcher : large, des échafauds
    sonneur:     { etages: 5, long: [9, 13], pas: 16, lampes: 16, sym: true }, // le beffroi : poutres en étages réguliers
    avare:       { etages: 4, long: [5, 8], pas: 13, friable: 0.4, lampes: 14 }, // l'ossuaire : des planches qui cèdent
    destrier:    { etages: 2, long: [7, 10], pas: 20, lampes: 12 },            // la berge : longue, presque nue
    heresiarque: { etages: 4, long: [6, 8], pas: 14, piliers: 6, sym: true, lampes: 16 }, // la nef : piliers, symétrie
    veuve:       { etages: 4, long: [4, 7], pas: 11, lampes: 18 },             // le bois des pendus : branches éparses
    agonisant:   { etages: 4, long: [6, 9], pas: 15, ouvert: true, lampes: 20 } // la gorge du dieu
  };
  function areneGeante(qui, graine) {
    const D = ARENES[qui] || ARENES.bouc, rng = G.util.alea(graine), L = ARENE_L, H = ARENE_H, sol = H - 3;
    const g = [];
    for (let y = 0; y < H; y++) g.push(new Array(L).fill(y >= sol || (y < 3 && !D.ouvert) ? '#' : '.'));
    // murs pleins, sauf la porte (cinq rangs au ras du sol) de chaque côté
    for (let y = 0; y < sol - 5; y++) { g[y][0] = '#'; g[y][L - 1] = '#'; }
    const met = (x, y, ch) => { if (y > 0 && y < sol && x > 1 && x < L - 2) g[y][x] = ch; };
    // étages : un rang de planches tous les quatre rangs, décalés d'un étage à l'autre pour monter en zigzag
    for (let k = 1; k <= D.etages; k++) {
      const y = sol - 1 - 4 * k, dec = (k % 2) * Math.round(D.pas / 2);
      for (let x = 5 + dec; x < (D.sym ? L / 2 - 3 : L - 6); x += D.pas) {
        let n = D.long[0] + Math.floor(rng() * (D.long[1] - D.long[0] + 1));
        if (D.sym) n = Math.min(n, L / 2 - 2 - x); // en symétrie, rien ne traverse le milieu
        const x0 = D.sym ? x : x + Math.floor(rng() * 3) - 1, ch = rng() < (D.friable || 0) ? '~' : '=';
        for (let i = 0; i < n; i++) met(x0 + i, y, ch);
      }
    }
    if (D.sym) for (let y = 0; y < H; y++) for (let x = 0; x < L / 2; x++) g[y][L - 1 - x] = g[y][x];
    // piliers : de lourdes colonnes qui descendent du plafond (on passe dessous)
    if (D.piliers) for (let k = 1; k <= D.piliers; k++) {
      const x = Math.round(k * L / (D.piliers + 1)) - 1, bas = sol - 1 - 4 * D.etages - 3;
      for (let y = 3; y < bas; y++) { met(x, y, '#'); met(x + 1, y, '#'); }
    }
    // braseros au sol, et le point d'apparition au milieu
    for (let x = 4; x < L - 4; x += D.lampes) g[sol - 1][x] = 'L';
    g[sol - 1][Math.floor(L / 2)] = 'a';
    return g.map(r => r.join(''));
  }

  function miroir(rows) { return rows.map(r => r.split('').reverse().join('')); }

  /*
   * Plan d'un cercle : { rangees: [{ dir, morceaux: [{ id, rows, arene, boss, calme, ... }] }] }
   * dir = 1 : la rangée se parcourt vers la droite ; -1 : vers la gauche. Les morceaux sont donnés dans l'ordre de
   * parcours et déjà orientés (miroir si besoin) : le bord d'entrée est celui par lequel on arrive.
   *
   * v5 (lot 23, playtest de la 3.7 : « plus de descentes verticales, des niveaux beaucoup plus grands, moins de
   * zigzag, de longues descentes ») : un cercle est UNE route dans un seul sens, environ trois fois plus longue
   * qu'en v4. Elle est faite d'étapes ; chaque étape commence par une zone calme (seuil, puis sanctuaires) et mêle
   * pentes (la moitié), morceaux plats ou hauts, une montée de temps en temps (jamais jouée à l'envers), un piège.
   * Un récit dans la première étape ; le gardien et la porte au bout.
   */
  function plan(zone, graine) {
    const rng = G.util.alea(graine);
    const pad = rows => rows.length >= HAUT ? rows : Array(HAUT - rows.length).fill('.'.repeat(rows[0].length)).concat(rows);
    const dans = c => c.zones.indexOf(zone) >= 0;
    const plats = GENERIQUES.concat(HAUTS).filter(dans);
    const pieges = PIEGES.filter(dans), recits = RECITS.filter(dans);
    const dir = rng() < 0.5 ? 1 : -1;
    const oriente = rows => dir > 0 ? rows.slice() : miroir(rows);
    let sacP = [], sacV = [], sacT = [], dernier = '';
    const plat = () => {
      let c;
      do { if (!sacP.length) sacP = G.util.melanger(rng, plats.slice()); c = sacP.pop(); } while (c.id === dernier && plats.length > 1);
      dernier = c.id;
      return { id: c.id, rows: pad(rng() < 0.5 ? miroir(c.rows) : c.rows.slice()) };
    };
    const special = (c, extra) => Object.assign({ id: c.id, rows: pad(rng() < 0.5 ? miroir(c.rows) : c.rows.slice()) }, extra);
    const piege = () => { if (!sacT.length) sacT = G.util.melanger(rng, pieges.slice()); return sacT.length ? special(sacT.pop(), { piege: true }) : null; };
    // une montée (on la grimpe dans le sens de la route) ; elle ne ramène jamais au-dessus du seuil du cercle
    const montee = etat => {
      if (!sacV.length) sacV = G.util.melanger(rng, MONTEES.slice());
      const c = sacV.pop();
      const dh = c.rows.length - 3 - premierSol(c.rows, c.rows[0].length - 1);
      if (etat.hauteur + dh > -8) { sacV.push(c); return null; }
      etat.hauteur += dh;
      return { id: c.id, rows: oriente(c.rows) };
    };
    const descente = etat => {
      const p = pente(rng);
      etat.hauteur -= p.rows.length - 3 - LIBRE_PENTE;
      return Object.assign(p, { rows: oriente(p.rows) });
    };
    // étapes : 3 au premier cercle, puis 4 ; 8 à 10 morceaux chacune
    const nbEtapes = zone === 1 ? 3 : 4;
    const etat = { hauteur: 0 }, liste = [];
    for (let k = 0; k < nbEtapes; k++) {
      if (k === 0) liste.push({ id: 'depart', rows: pad(SPECIAUX.depart.rows), calme: true }); // le seuil du cercle est une zone calme
      else liste.push({ id: 'sanctuaire', rows: pad(SPECIAUX.sanctuaire.rows), calme: true });
      const n = 8 + Math.floor(rng() * 3) + (zone >= 5 ? 1 : 0);
      const meca = k === 0 ? (recits.length ? special(G.util.melanger(rng, recits.slice())[0], { recit: true }) : null) : piege();
      const posMeca = 2 + Math.floor(rng() * (n - 3));
      let depuisMontee = 0;
      for (let i = 0; i < n; i++) {
        if (i === posMeca && meca) { liste.push(meca); continue; }
        const r = rng();
        let m = null;
        if (r < 0.12 && depuisMontee > 3) { m = montee(etat); if (m) depuisMontee = 0; }
        if (!m) m = (r < 0.6 || i === 0) ? descente(etat) : plat();
        depuisMontee++;
        liste.push(m);
      }
    }
    // une dernière pente vers le gardien, son arène, puis la porte
    liste.push(descente(etat));
    const qui = GARDIENS[zone];
    if (qui) liste.push({ id: qui, rows: areneGeante(qui, graine * 31 + zone), arene: true, boss: qui }); // lot 25
    if (zone !== NB_CERCLES) liste.push({ id: 'fin', rows: pad(oriente(SPECIAUX.fin.rows)) });
    return { rangees: [{ dir, morceaux: liste }] };
  }
  // Rangée du sol au bord d'un morceau (en remontant depuis le bas tant que c'est de la pierre)
  function premierSol(rows, col) {
    let y = rows.length - 1;
    while (y > 0 && rows[y][col] === '#') y--;
    return y + 1;
  }

  G.Niveaux = { GARDIENS, ARENES, ARENE_L, ARENE_H, areneGeante, GENERIQUES, HAUTS, MONTEES, PIEGES, RECITS, SPECIAUX, NB_CERCLES, plan, pente, LIBRE_PENTE, premierSol, miroir, HAUT, PAD };
})(window.G);
