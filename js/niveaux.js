/*
 * Le Dernier Glas : les morceaux de niveaux, dessinés à la main, et le plan de chaque cercle.
 *
 * STRUCTURE D'UN CERCLE (v3) : une descente, image des cercles de l'Enfer de Dante.
 *   rangée 0  →→→→→→→→→→→→→→ ┐        Chaque rangée se parcourt dans un sens, puis un puits
 *                            │ puits  fait descendre le joueur à la rangée suivante, qui
 *   ┌ ←←←←←←←←←←←←←←←← rangée 1        repart dans l'autre sens (zigzag) ou dans le même (cascade :
 *   │ puits                           le puits traverse). 3 à 5 rangées ; des sanctuaires (zone
 *   └ →→→→→→→→→→ ┐                    calme : cloche, autel, sauvegarde) en tête de rangée.
 *                │ puits
 *                └ →→→→→ (gardien) → porte
 * plan() décrit les rangées ; monde.js les place dans la grille et creuse les puits (puits() ci-dessous).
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

  // Puits : relie la sortie d'une rangée (en haut) à l'entrée de la suivante (en bas).
  //   hautSol : rangée locale du sol du couloir d'arrivée ; basSol : rangée locale du sol de sortie ;
  //   entree, sortie : côté ('g' ou 'd') où s'ouvrent le couloir d'arrivée et celui de sortie. Même côté : la rangée
  //   suivante repart en sens inverse (zigzag) ; côtés opposés : elle continue dans le même sens (cascade, v3).
  //   Des corniches alternées tous les 4 ou 5 rangs permettent de remonter (on n'est jamais coincé en bas).
  const PUITS_L = 12;
  function puits(hautSol, basSol, entree, sortie, rng) {
    const W = PUITS_L, H = basSol + 3, g = [];
    for (let y = 0; y < H; y++) g.push(new Array(W).fill('#'));
    const creuser = (y0, y1, x0, x1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y]) g[y][x] = '.'; };
    const couloir = (sol, cote) => creuser(sol - 5, sol - 1, cote === 'g' ? 0 : 2, cote === 'g' ? W - 3 : W - 1);
    couloir(hautSol, entree);                            // couloir d'arrivée
    creuser(hautSol - 5, basSol - 1, 2, W - 3);          // le puits
    couloir(basSol, sortie);                             // couloir de sortie
    let gauche = rng() < 0.5;
    const pas = rng() < 0.5 ? 4 : 5;
    for (let y = hautSol + 3; y < basSol - 3; y += pas) { // corniches
      const x0 = gauche ? 2 : W - 7;
      for (let x = x0; x < x0 + 5; x++) g[y][x] = '=';
      gauche = !gauche;
    }
    g[hautSol - 1][entree === 'g' ? W - 4 : 3] = 'L'; g[basSol - 1][sortie === 'g' ? W - 4 : 3] = 'L';
    if (basSol - hautSol > 14) g[Math.floor((hautSol + basSol) / 2)][Math.floor(W / 2)] = 'F';
    return g.map(r => r.join(''));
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

  function miroir(rows) { return rows.map(r => r.split('').reverse().join('')); }

  /*
   * Plan d'un cercle : { rangees: [{ dir, morceaux: [{ id, rows, arene, boss, calme, ... }] }] }
   * dir = 1 : la rangée se parcourt vers la droite ; -1 : vers la gauche. Les morceaux sont donnés dans l'ordre de
   * parcours et déjà orientés (miroir si besoin) : le bord d'entrée est celui par lequel on arrive.
   *
   * v3 (playtest : « toujours la même construction ») : le plan varie d'un cercle et d'une graine à l'autre.
   *  - 3 à 5 rangées (plus il y en a, plus elles sont courtes : la longueur totale reste comparable) ;
   *  - chaque rangée repart dans l'autre sens (zigzag) ou dans le même (cascade) : le puits traverse alors ;
   *  - le nombre de montées et de descentes varie d'une rangée à l'autre ;
   *  - plus d'épreuve à vagues ni d'énigme : un récit dans la première rangée, des pièges ensuite ; chaque cercle
   *    finit par l'arène de son gardien (lot 13), puis la porte.
   */
  function plan(zone, graine) {
    const rng = G.util.alea(graine);
    const pad = rows => rows.length >= HAUT ? rows : Array(HAUT - rows.length).fill('.'.repeat(rows[0].length)).concat(rows);
    const dans = c => c.zones.indexOf(zone) >= 0;
    const plats = GENERIQUES.concat(HAUTS).filter(dans);
    const pieges = PIEGES.filter(dans), recits = RECITS.filter(dans);
    let sacP = [], sacV = [], sacT = [], dernier = '';
    const plat = () => {
      let c;
      do { if (!sacP.length) sacP = G.util.melanger(rng, plats.slice()); c = sacP.pop(); } while (c.id === dernier && plats.length > 1);
      dernier = c.id;
      return { id: c.id, rows: pad(rng() < 0.5 ? miroir(c.rows) : c.rows.slice()) };
    };
    const special = (c, extra) => Object.assign({ id: c.id, rows: pad(rng() < 0.5 ? miroir(c.rows) : c.rows.slice()) }, extra);
    const piege = () => { if (!sacT.length) sacT = G.util.melanger(rng, pieges.slice()); return sacT.length ? special(sacT.pop(), { piege: true }) : null; };
    // montée ou descente, orientée selon le sens de la rangée ; hauteur : dénivelé cumulé depuis l'entrée de la rangée
    const vertical = (dir, etat) => {
      if (!sacV.length) sacV = G.util.melanger(rng, MONTEES.slice());
      const c = sacV.pop();
      const dh = c.rows.length - 3 - premierSol(c.rows, c.rows[0].length - 1);
      // on descend aux enfers : une montée sur cinq, et jamais au-dessus du sol d'entrée de la rangée
      let monte = rng() < 0.2;
      if (etat.hauteur >= 0) monte = false;
      if (etat.hauteur < -50) monte = true;
      etat.hauteur += monte ? dh : -dh;
      const enMiroir = dir > 0 ? !monte : monte;
      return { id: c.id + (monte ? '' : '-desc'), rows: enMiroir ? miroir(c.rows) : c.rows.slice() };
    };
    // nombre de rangées et longueur de chacune (morceaux ordinaires) : le total suit la profondeur du cercle
    const nbR = zone === 1 ? 3 : 3 + Math.floor(rng() * 3);
    const total = (4 + Math.min(2, Math.floor(zone / 3))) * 3;
    const longueurs = Array(nbR).fill(2);
    for (let r = total - 2 * nbR; r > 0; r--) longueurs[Math.floor(rng() * nbR)]++;
    const rangees = [];
    let dir = rng() < 0.5 ? 1 : -1;
    for (let k = 0; k < nbR; k++) {
      // zigzag (deux fois sur trois) ou cascade
      if (k > 0 && rng() < 0.66) dir = -dir;
      const etat = { hauteur: 0 }, liste = [], n = longueurs[k];
      if (k === 0) liste.push({ id: 'depart', rows: pad(SPECIAUX.depart.rows), calme: true }); // le seuil du cercle est une zone calme
      else if (k % 2 === 1 || k === nbR - 1) liste.push({ id: 'sanctuaire', rows: pad(SPECIAUX.sanctuaire.rows), calme: true });
      // une pièce à mécanique par rangée : un récit dans la première, des pièges ensuite
      const meca = k === 0 ? (recits.length ? special(G.util.melanger(rng, recits.slice())[0], { recit: true }) : null) : piege();
      const posMeca = 1 + Math.floor(rng() * Math.max(1, n - 1));
      const pVert = 0.2 + rng() * 0.45; // certaines rangées sont plates, d'autres accidentées
      for (let i = 0; i < n; i++) {
        if (i === posMeca && meca) liste.push(meca);
        liste.push(rng() < pVert ? vertical(dir, etat) : plat());
      }
      if (k === nbR - 1) {
        // chaque cercle finit par son gardien (lot 13) : Aldric au 2, l'Agonisant au 7, les autres dans gardiens.js
        const qui = GARDIENS[zone];
        const fin = qui === 'sonneur' ? SPECIAUX.sonneur : qui === 'agonisant' ? SPECIAUX.agonisant : qui ? SPECIAUX.gardien : null;
        if (fin) liste.push({ id: qui, rows: pad(fin.rows), arene: true, boss: qui });
        if (zone !== NB_CERCLES) liste.push({ id: 'fin', rows: pad(dir > 0 ? SPECIAUX.fin.rows : miroir(SPECIAUX.fin.rows)) });
      }
      rangees.push({ dir, morceaux: liste });
    }
    return { rangees };
  }
  // Rangée du sol au bord d'un morceau (en remontant depuis le bas tant que c'est de la pierre)
  function premierSol(rows, col) {
    let y = rows.length - 1;
    while (y > 0 && rows[y][col] === '#') y--;
    return y + 1;
  }

  G.Niveaux = { GARDIENS, GENERIQUES, HAUTS, MONTEES, PIEGES, RECITS, SPECIAUX, NB_CERCLES, PUITS_L, plan, puits, premierSol, miroir, HAUT, PAD };
})(window.G);
