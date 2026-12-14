/*
 * Le Dernier Glas : le cœur. Boucle (pas fixes de 1/120 s, rendu à chaque image de l'écran), caméra, éclairage,
 * cloches (points de repos), arènes, pendules, Envers, mort, passage d'un cercle à l'autre, interface en jeu.
 * Rendu : tout est dessiné dans une petite image (216 pixels de haut en paysage) puis agrandie sans lissage ;
 * la caméra garde sa partie fractionnaire, appliquée à l'agrandissement : le défilement reste parfaitement fluide.
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, FX = G.Effets, S = () => G.Sprites;

  const ecran = document.getElementById('ecran');
  const sctx = ecran.getContext('2d', { alpha: false });
  let buf, bctx, lum, lctx, vignette, voileRouge, sil, sctxSil;
  // Le tampon de rendu a deux fois plus de pixels que la vue (lot 12) : tout le jeu y est dessiné à l'échelle 2
  // (setTransform), donc à l'identique, mais les sprites dessinés (atlas, G.Pixel.dessiner avec s.hd) y gardent
  // toute leur finesse : un personnage de 40 pixels d'image occupe 20 pixels de jeu, la taille de sa boîte.
  const HD = 2;
  let VW = 384, VH = G.VUE_H, echelle = 3, portrait = false;
  let fonds = null, fondsCle = '';

  const jeu = (G.Jeu = {
    etat: 'titre', J: null, niv: null, zone: 1, classe: 'chasseur', ennemis: [], projectiles: [], butins: [], retards: [],
    cloches: [], lampes: [], pendules: [], portes: [], arenes: [], boss: null, cam: { x: 0, y: 0, av: 0 },
    echos: 0, tues: 0, morts: 0, temps: 0, combo: 0, comboT: 0, comboMax: 0, vus: new Set(G.stock.lire('bestiaire', [])),
    point: null, enversUtilise: 0, ombreT: 0, t: 0, graine: 1, enCours: false, arene: null, horsJeu: 0,
    echosTotal: 0, exvoto: {}, calme: false, el: null
  });

  // Version du format de sauvegarde. À incrémenter à chaque changement de forme, avec une migration dans migrer().
  const VERSION_SAUVE = 4;

  // ---------------------------------------------------------------- taille de l'écran
  function dimensionner() {
    const w = innerWidth, h = innerHeight;
    portrait = h > w * 1.05;
    document.body.classList.toggle('portrait', portrait);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let aw = w, ah = h;
    if (portrait) ah = Math.round(Math.min(h * 0.6, w * 0.82));
    ecran.style.width = aw + 'px'; ecran.style.height = ah + 'px';
    ecran.width = Math.round(aw * dpr); ecran.height = Math.round(ah * dpr);
    if (portrait) { VW = G.VUE_W_PORTRAIT; echelle = ecran.width / VW; VH = Math.round(ecran.height / echelle); }
    else { VH = G.VUE_H; echelle = ecran.height / VH; VW = Math.ceil(ecran.width / echelle); }
    document.documentElement.style.setProperty('--zone-jeu', ah + 'px');
    buf = U.toile((VW + 2) * HD, (VH + 2) * HD); bctx = buf.getContext('2d'); bctx.imageSmoothingEnabled = false;
    lum = U.toile(VW + 2, VH + 2); lctx = lum.getContext('2d');
    sil = U.toile((VW + 2) * HD, (VH + 2) * HD); sctxSil = sil.getContext('2d'); sctxSil.imageSmoothingEnabled = false; // silhouettes des impact frames
    vignette = U.toile(VW + 2, VH + 2);
    const vg = vignette.getContext('2d'), gr = vg.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    vg.fillStyle = gr; vg.fillRect(0, 0, VW + 2, VH + 2);
    // lot 18 : bords rouges de la Frénésie
    voileRouge = U.toile(VW + 2, VH + 2);
    const vr = voileRouge.getContext('2d'), gr2 = vr.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VW * 0.6);
    gr2.addColorStop(0, 'rgba(120,0,20,0)'); gr2.addColorStop(1, 'rgba(170,12,32,0.85)');
    vr.fillStyle = gr2; vr.fillRect(0, 0, VW + 2, VH + 2);
    sctx.imageSmoothingEnabled = false;
    fondsCle = '';
    FX.preparerAmbiance(jeu.zone, VW, VH);
    lireMarges();
  }
  let marges = { h: 0, g: 0, d: 0 };
  function lireMarges() {
    const cs = getComputedStyle(document.documentElement);
    const v = n => parseFloat(cs.getPropertyValue(n)) || 0;
    const k = (window.devicePixelRatio > 2 ? 2 : window.devicePixelRatio || 1) / echelle;
    marges = { h: Math.round(v('--sat') * k), g: Math.round(v('--sal') * k), d: Math.round(v('--sar') * k) };
  }
  addEventListener('resize', dimensionner);
  addEventListener('orientationchange', () => setTimeout(dimensionner, 120));

  // « Décors dessinés » changé en cours de partie : on repeint les morceaux du cercle (les fonds suivent seuls)
  G.Reglages.ecouter(cle => { if (cle === 'decorsDessines' && jeu.niv) G.Monde.oublierImages(jeu.niv); });

  function assurerFonds() {
    const cle = jeu.zone + ':' + VW + 'x' + VH + ':' + G.Decor.cle(jeu.zone);
    if (cle !== fondsCle) { fonds = G.Decor.fonds(jeu.zone, VW + 2, VH + 2); fondsCle = cle; }
  }

  // ---------------------------------------------------------------- partie
  jeu.nouvellePartie = function (classe, sansCachot) {
    jeu.construction = null;
    jeu.classe = classe;
    jeu.J = G.Joueur.creer(classe);
    jeu.echos = 0; jeu.echosTotal = 0; jeu.tues = 0; jeu.morts = 0; jeu.temps = 0; jeu.comboMax = 0;
    jeu.exvoto = {}; jeu.parCercle = {};
    G.Palmares.nouvellePartie(jeu, 0);
    // 4.5.0 : le champion de la classe (record de temps) et la livrée de cette partie, jamais la sienne
    jeu.reference = G.Palmares.reference(classe);
    jeu.livree = jeu.J.livree = G.Palmares.tirerLivree(jeu.reference && jeu.reference.livree);
    jeu.graine = (Math.random() * 1e9) | 0;
    chargerZone(1, null, true);
    // lot 16 : le prologue (grille du cachot, l'ordre du Prieur), puis le titre du cercle
    const titre = () => G.UI.titreZone(1);
    if (sansCachot || !jeu.grille || !G.Cinematique.jouer(jeu, 'cachot', { nom: G.Recit.cachot.nom, point: { x: jeu.grille.x, y: jeu.grille.sol - 30 } }, titre)) titre();
  };

  // ---------------------------------------------------------------- sauvegarde
  // La partie est enregistrée à chaque cloche sonnée, à chaque entrée dans une zone calme et à chaque cercle.
  // Format v3 : { version, classe, zone, point:{x,y}|null, echos, echosTotal, tues, morts, temps, comboMax,
  //               reliques:[id], graine, profil:{rang, points}, exvoto:{ cercle: [index des ex-voto ramassés] },
  //               parCercle:{ cercle: {temps, morts, gardien} } (lot 14, facultatif) }
  // Une sauvegarde v1 (4 zones, sans profil) est migrée : son ancienne zone 4 (la Gorge) devient le cercle 7.
  // v2 → v3 : les énigmes n'existent plus (champ « enigmes » oublié), les ex-voto commencent vides.
  // v3 → v4 (lot 23, le grand monde) : les cercles n'ont plus le même plan ; la cloche enregistrée n'existe plus, on
  // reprend au seuil du cercle (point oublié). Le reste (classe, niveau, reliques, ex-voto) est gardé.
  function migrer(sauve) {
    if (!sauve || !sauve.classe) return null;
    const v = sauve.version || 1;
    if (v < 2) {
      sauve = Object.assign({}, sauve, { version: 2, point: null, echosTotal: sauve.echos || 0, profil: null, enigmes: [] });
      if (sauve.zone === 4) sauve.zone = G.Niveaux.NB_CERCLES;
    }
    if ((sauve.version || 1) < 3) { sauve = Object.assign({}, sauve, { version: 3, exvoto: {} }); delete sauve.enigmes; }
    if (sauve.version < 4) sauve = Object.assign({}, sauve, { version: 4, point: null });
    if (!G.Sprites.heros[sauve.classe]) return null; // classe retirée : sauvegarde inutilisable
    sauve.zone = U.clamp(sauve.zone | 0 || 1, 1, G.Niveaux.NB_CERCLES);
    return sauve;
  }
  jeu.lireSauvegarde = () => migrer(G.stock.lire('partie', null));

  jeu.continuer = function (brute) {
    jeu.construction = null;
    const sauve = migrer(brute);
    if (!sauve) return jeu.nouvellePartie('chasseur');
    jeu.classe = sauve.classe;
    const J = (jeu.J = G.Joueur.creer(sauve.classe));
    jeu.echos = sauve.echos || 0; jeu.echosTotal = sauve.echosTotal || jeu.echos; jeu.tues = sauve.tues || 0; jeu.morts = sauve.morts || 0;
    jeu.temps = sauve.temps || 0; jeu.comboMax = sauve.comboMax || 0;
    G.Palmares.nouvellePartie(jeu, sauve.elanMeilleur);
    jeu.graine = sauve.graine || 1;
    jeu.exvoto = sauve.exvoto || {};
    jeu.parCercle = sauve.parCercle || {};
    jeu.reference = sauve.reference !== undefined ? sauve.reference : G.Palmares.reference(sauve.classe);
    jeu.livree = J.livree = sauve.livree || G.Palmares.tirerLivree(jeu.reference && jeu.reference.livree);
    for (const id of sauve.reliques || []) { const r = G.Recit.reliques.find(q => q.id === id); if (r) { r.mod(J); J.reliques.push(id); } }
    G.RPG.appliquerTout(J, sauve.profil);
    G.RPG.majApparence(J);
    appliquerExvoto(J);
    J.vie = J.vieMax; J.fioles = J.fiolesMax;
    chargerZone(sauve.zone, sauve.point);
  };
  function sauver() {
    const J = jeu.J;
    if (jeu.construction) return; // le mode construction ne touche pas à la vraie partie
    G.stock.ecrire('partie', {
      version: VERSION_SAUVE, classe: jeu.classe, zone: jeu.zone, point: jeu.point,
      echos: Math.floor(jeu.echos), echosTotal: Math.floor(jeu.echosTotal), tues: jeu.tues, morts: jeu.morts, temps: jeu.temps, comboMax: jeu.comboMax, elanMeilleur: jeu.elanMeilleur || 0,
      reliques: J.reliques, graine: jeu.graine, profil: J.profil, exvoto: jeu.exvoto, parCercle: jeu.parCercle,
      livree: jeu.livree, reference: jeu.reference || null
    });
  }
  jeu.sauver = sauver;

  // ---------------------------------------------------------------- ex-voto (v3) : 3 par cercle, 4 = un cœur de plus
  const EXVOTO_PAR_COEUR = 4;
  jeu.nbExvoto = () => Object.values(jeu.exvoto).reduce((n, l) => n + l.length, 0);
  // Cœurs gagnés par les ex-voto, rejoués sur un héros neuf (J.coeursExvoto retient ce qui est déjà compté)
  function appliquerExvoto(J) {
    const dus = Math.floor(jeu.nbExvoto() / EXVOTO_PAR_COEUR), deja = J.coeursExvoto || 0;
    if (dus > deja) { J.vieMax += dus - deja; J.vie += dus - deja; J.coeursExvoto = dus; return true; }
    return false;
  }
  jeu.ramasserExvoto = function (i) {
    const l = jeu.exvoto[jeu.zone] || (jeu.exvoto[jeu.zone] = []);
    if (l.includes(i)) return;
    l.push(i);
    const coeur = appliquerExvoto(jeu.J);
    const n = jeu.nbExvoto();
    G.UI.annonce(coeur ? 'UN CŒUR DE PLUS' : 'EX-VOTO', coeur ? 'Quatre ex-voto : ton cœur bat plus fort.' : (n % EXVOTO_PAR_COEUR) + ' / ' + EXVOTO_PAR_COEUR + ' pour un cœur de plus', 'cloche', 2.6);
    if (coeur) jeu.J.vie = jeu.J.vieMax;
    sauver();
  };

  // « Je suis coincé » (menu pause) : retour au dernier point de reprise, sans pénalité
  jeu.decoincer = function () {
    const J = jeu.J;
    G.Joueur.placer(J, jeu.point.x, jeu.point.y);
    J.invuln = 1.2; J.ecrase = false; J.attaque = null;
    jeu.cam.x = U.clamp(J.x - VW / 2, 0, jeu.niv.pxW - VW); jeu.cam.y = U.clamp(J.y - VH * 0.56, 0, jeu.niv.pxH - VH);
    FX.ames(J.x + J.w / 2, J.y + J.h, 16, '#f3d48e');
  };

  // reprise : point de retour sauvegardé ({x, y}) pour reprendre une partie là où on l'a laissée
  // sansTitre : le titre du cercle attend (le prologue l'affiche à la fin)
  function chargerZone(zone, reprise, sansTitre) {
    jeu.zone = zone;
    FX.vider(); FX.oublierTaches();
    jeu.niv = G.Monde.construire(zone, jeu.graine + zone * 7919);
    jeu.projectiles = []; jeu.butins = []; jeu.retards = []; jeu.boss = null; jeu.arene = null; jeu.finale = null; G.Champion.oublier(jeu);
    jeu.cloches = []; jeu.lampes = []; jeu.pendules = []; jeu.portes = []; jeu.arenes = [];
    const niv = jeu.niv;
    let depart = null;
    for (const o of niv.objets) {
      if (o.type === 'S') depart = o;
      else if (o.type === 'B') jeu.cloches.push({ x: o.x, y: o.y, allumee: false, cd: 0 });
      else if (o.type === 'L') jeu.lampes.push({ x: o.x, y: o.y, ph: Math.random() * 6 });
      else if (o.type === '|') jeu.pendules.push({ x: o.x, y: o.y, l: longueurPendule(niv, o) , ph: Math.random() * 6, v: 1.6 + Math.random() * 0.6 });
      else if (o.type === 'D') jeu.portes.push({ x: o.x, y: o.y });
    }
    for (const m of niv.morceaux) if (m.arene && m.boss) jeu.arenes.push({ m, x0: m.x0 * T, x1: (m.x0 + m.w) * T, sol: (m.oy + m.sg) * T, solRang: m.oy + m.sg, haut: (m.oy + plafond(m.rows)) * T, etat: 'attente', vague: 0, boss: m.boss, points: niv.objets.filter(o => o.type === 'a' && o.m === m) });
    jeu.point = reprise && reprise.x < niv.pxW && reprise.y < niv.pxH ? { x: reprise.x, y: reprise.y } : { x: depart.x, y: depart.y };
    // une cloche déjà sonnée avant la reprise reste allumée
    for (const c of jeu.cloches) if (c.x === jeu.point.x && c.y === jeu.point.y) c.allumee = true;
    jeu.grille = zone === 1 ? grilleDuCachot(niv) : null;
    jeu.J.envers = false; jeu.enversUtilise = 0;
    jeu.J.vie = Math.max(jeu.J.vie, Math.ceil(jeu.J.vieMax / 2));
    G.Bulles.viderTout();
    G.Style.reinitialiser();
    G.Elements.preparer(jeu);
    peupler();
    G.Joueur.placer(jeu.J, jeu.point.x, jeu.point.y);
    jeu.cam.x = U.clamp(jeu.J.x - VW / 2, 0, niv.pxW - VW); jeu.cam.y = U.clamp(jeu.J.y - VH * 0.56, 0, niv.pxH - VH); jeu.refY = undefined;
    FX.preparerAmbiance(zone, VW, VH);
    G.Son.musique(zone);
    sauver();
    jeu.etat = 'jeu';
    if (!sansTitre) G.UI.titreZone(zone);
  }

  // Lot 16 : la grille du cachot d'où l'Ordre a tiré le héros, au bout de la rue de départ du premier cercle, du côté
  // opposé à la descente. Elle reste fermée : un mur pour le joueur.
  function grilleDuCachot(niv) {
    const m = niv.morceaux.find(o => o.id === 'depart');
    if (!m) return null;
    const autre = niv.morceaux.find(o => o !== m);
    const cote = autre && autre.x0 < m.x0 ? -1 : 1; // +1 : la façade à gauche, la rue part à droite
    return { cote, x: cote > 0 ? m.x0 * T + 30 : (m.x0 + m.w) * T - 30, sol: (m.oy + m.sg) * T, ouv: 0, pretre: 0, hampe: 0 };
  }

  function dessinerGrille(g, cx, cy, A) {
    const Gr = jeu.grille, d = Gr.cote, P = A.pierre;
    const sol = Gr.sol - cy, bord = Math.round(Gr.x - cx);
    if (bord < -60 || bord > VW + 60) return;
    // façade de la prison de l'Ordre : du bord de la rue jusqu'au mur du monde
    const x0 = d > 0 ? bord - 64 : bord, l = 64, haut = 92;
    g.fillStyle = P.joint; g.fillRect(x0, sol - haut, l, haut);
    g.fillStyle = P.fond;
    for (let r = 0; r < haut / 6; r++) for (let c = -1; c < l / 12 + 1; c++) {
      const bx = x0 + c * 12 + (r % 2) * 6, by = sol - haut + r * 6;
      g.fillRect(Math.max(x0, bx + 1), by + 1, Math.min(11, x0 + l - bx - 1), 5);
    }
    g.fillStyle = P.cap; g.fillRect(x0, sol - haut, l, 2);
    g.fillStyle = P.clair; g.fillRect(d > 0 ? bord - 2 : bord, sol - haut, 2, haut);
    // embrasure en arc, noire ; le Prieur et sa lanterne au fond
    const ex = d > 0 ? bord - 22 : bord + 2, ew = 20, eh = 34;
    g.fillStyle = P.cap;
    g.fillRect(ex - 2, sol - eh - 4, ew + 4, eh + 4);
    g.fillStyle = '#050307';
    for (let y = 0; y < eh; y++) {
      const dy = eh - y, ret = dy > eh - 8 ? Math.round(8 - Math.sqrt(Math.max(0, 64 - Math.pow(dy - (eh - 8), 2)))) : 0;
      g.fillRect(ex + ret, sol - dy, ew - ret * 2, 1);
    }
    if (Gr.pretre > 0) {
      g.globalAlpha = Gr.pretre;
      const px = ex + ew / 2, lx = px - d * 5; // la lanterne, tenue du côté de la rue
      g.fillStyle = '#2e2234'; // capuche et robe
      g.fillRect(px - 3, sol - 29, 6, 2); g.fillRect(px - 4, sol - 27, 8, 6); g.fillRect(px - 5, sol - 21, 10, 21); g.fillRect(px - 6, sol - 10, 12, 10);
      g.fillStyle = '#4a3644'; g.fillRect(px - d * 4, sol - 26, 1, 26);   // le bord de la robe que la lanterne éclaire
      g.fillStyle = '#120a12'; g.fillRect(px - 2, sol - 26, 4, 4);       // le creux de la capuche
      g.fillStyle = '#d8b48a'; g.fillRect(px - 1 - d, sol - 24, 2, 2);   // le visage, à demi
      g.fillStyle = '#ffd890'; g.fillRect(px - d, sol - 24, 1, 1);
      g.fillStyle = '#7a6a5a'; g.fillRect(lx, sol - 19, 1, 2);           // l'anse
      g.fillStyle = '#ffe2a0'; g.fillRect(lx - 1, sol - 17, 3, 4);
      g.fillStyle = '#fff4d0'; g.fillRect(lx, sol - 16, 1, 2);
      g.globalAlpha = 1;
    }
    // la hampe qui pousse le héros dehors
    if (Gr.hampe > 0) { g.fillStyle = '#6a4a34'; g.fillRect(d > 0 ? ex + 4 : ex + ew - 4 - Math.round(30 * Gr.hampe), sol - 12, Math.round(30 * Gr.hampe), 2); }
    // la herse : barreaux et traverses, qui remontent dans le mur
    g.save(); g.beginPath(); g.rect(ex, sol - eh, ew, eh); g.clip();
    const dy = Math.round(Gr.ouv * eh);
    for (let b = 1; b < ew; b += 4) { g.fillStyle = '#2a2530'; g.fillRect(ex + b, sol - eh - dy, 2, eh); g.fillStyle = '#5a5466'; g.fillRect(ex + b, sol - eh - dy, 1, eh); }
    g.fillStyle = '#3a3442'; g.fillRect(ex, sol - eh + 9 - dy, ew, 2); g.fillRect(ex, sol - eh + 22 - dy, ew, 2);
    g.fillStyle = '#5a5466'; for (let b = 1; b < ew; b += 4) g.fillRect(ex + b, sol - 3 - dy, 2, 3); // pointes
    g.restore();
  }

  function longueurPendule(niv, o) {
    let ty = Math.floor(o.y / T) + 1;
    while (ty < niv.h && niv.tuile(Math.floor(o.x / T), ty) === 0) ty++;
    return Math.max(40, ty * T - 30 - o.y);
  }

  function peupler() {
    const niv = jeu.niv, rng = U.alea(jeu.graine + jeu.zone * 31 + jeu.morts * 13);
    jeu.ennemis = [];
    if (jeu.construction) return; // mode construction : le monde seul, sans ennemis
    for (const o of niv.objets) {
      if (o.m.arene || o.m.calme) continue; // ni arène (vagues à part) ni sanctuaire (zone calme)
      if (o.type === 'E' || o.type === 'F') {
        const type = U.choixPondere(rng, G.Ennemis.POOLS[o.type][jeu.zone]);
        const elite = jeu.zone >= 2 && rng() < 0.08 + jeu.zone * 0.02;
        jeu.ennemis.push(G.Ennemis.creer(type, o.x, o.type === 'F' ? o.y - 8 : o.y, jeu.zone, rng, elite));
      } else if (o.type === 'G') {
        const e = G.Ennemis.creer('gargouille', o.x + o.face * 2, o.y + 6, jeu.zone, rng, false); e.face = o.face; jeu.ennemis.push(e);
      } else if (o.type === 'P' && rng() < 0.5) G.Combat.poserFiole(jeu, o.x, o.y - 6);
    }
  }

  jeu.invoquer = function (type, n, x, y) {
    const rng = Math.random;
    for (let i = 0; i < n; i++) {
      const e = G.Ennemis.creer(type, x + (rng() - 0.5) * 80, y + (rng() - 0.5) * 30, jeu.zone, U.alea((Math.random() * 1e9) | 0), false);
      e.aggro = true; jeu.ennemis.push(e);
      FX.ames(e.x + e.w / 2, e.y + e.h / 2, 12, type === 'ombre' ? '#9ff6ff' : '#ff4d58');
    }
  };

  // ---------------------------------------------------------------- combo et échos
  const PALIERS = [[100, 'APOCALYPSE'], [50, 'CARNAGE'], [25, 'FRÉNÉSIE'], [10, 'SAUVAGE'], [5, 'SANGLANT']];
  jeu.ajouterCombo = function (n) {
    jeu.combo += n; jeu.comboT = 2.4;
    if (jeu.combo > jeu.comboMax) jeu.comboMax = jeu.combo;
    for (const p of PALIERS) if (jeu.combo === p[0]) { FX.texte(p[1], jeu.J.x + jeu.J.w / 2, jeu.J.y - 14, '#ffd27a', 1.2); G.Son.jouer('combo', jeu.combo / 5); G.Entree.vibre(20); break; }
  };
  jeu.ajouterEchos = function (v) {
    const n = v * (1 + Math.min(jeu.combo, 100) * 0.04) * jeu.J.mods.combo * G.Style.multEchos();
    jeu.echos += n; jeu.echosTotal += n; // echosTotal : pour les statistiques, les dépenses à l'autel n'y touchent pas
  };

  // ---------------------------------------------------------------- chute, Envers, mort
  // Lot 18 : plus d'Envers ni d'écran d'échec. À la mort, le héros revient dans une colonne de flammes à la dernière
  // cloche sonnée, lâche une réplique (R.resurrection) et repart aussitôt. L'ancien Envers reste dans le code, éteint
  // (ENVERS = false), au cas où on en ferait un réglage.
  const ENVERS = false;
  jeu.chute = function () {
    const J = jeu.J;
    if (ENVERS && !J.envers && jeu.enversUtilise < (G.RPG.a(J, 'doubleEnvers') ? 2 : 1)) {
      J.envers = true; jeu.enversUtilise++; J.ames = 0;
      J.vie = Math.ceil(J.vieMax / 2); J.riposte = 0; J.invuln = 1.6;
      FX.ralentir(0.25, 0.9); FX.flash('#9ff6ff', 0.6); FX.secouer(10);
      FX.ames(J.x + J.w / 2, J.y + J.h / 2, 40, '#9ff6ff');
      G.Son.jouer('envers'); G.Entree.vibre(120);
      G.UI.annonce('L’ENVERS', 'Fauche ' + J.mods.ames + ' âmes ou trouve une cloche pour remonter', 'envers');
      jeu.ombreT = 2.5;
      jeu.vus.add('ombre');
      return;
    }
    mourir();
  };
  jeu.remonter = function () {
    const J = jeu.J;
    if (!J.envers) return;
    J.envers = false; J.ames = 0;
    G.Joueur.soigner(J, 1);
    FX.flash('#ffffff', 0.4); G.Son.jouer('remonte');
    G.UI.annonce('TU REMONTES', '', 'remonte');
    for (const e of jeu.ennemis) if (e.type === 'ombre' && !e.mort) { e.mort = true; FX.ames(e.x + e.w / 2, e.y + e.h / 2, 8, '#9ff6ff'); }
  };
  function mourir() {
    const J = jeu.J;
    J.mort = true; jeu.morts++;
    noterMort();
    FX.sang(J.x + J.w / 2, J.y + J.h / 2, 0, 60, 1.6);
    FX.ralentir(0.2, 1.0); FX.secouer(12); G.Son.jouer('tue'); G.Son.cloche(82, 0.3, 6); G.Entree.vibre([60, 40, 120]);
    jeu.combo = 0;
    jeu.etat = 'mort';
    jeu.retourT = 0.7; // la flamme vient la chercher (voir maj)
  }
  // la colonne de flammes et la réplique
  let derniereReplique = -1;
  function flamme() {
    const J = jeu.J, x = J.x + J.w / 2, y = J.y + J.h;
    const C = ['#ff4d58', '#ff8a2a', '#ffd27a', '#fff2c8'];
    FX.flash('#ff8a2a', 0.35); FX.secouer(7); FX.lumiere(x, y - 16, 120, 1, 1.2, '#ff8a2a'); FX.anneau(x, y - 4, 4, 40, 0.4, '#ff8a2a');
    const gerbe = n => { for (let k = 0; k < n; k++) FX.particule(x + (Math.random() - 0.5) * 16, y - Math.random() * 8, (Math.random() - 0.5) * 30, -90 - Math.random() * 170, 0.4 + Math.random() * 0.6, C[k % 4], 1, FX.EMIS | FX.MONTE); };
    gerbe(70);
    for (let i = 1; i <= 8; i++) jeu.retards.push({ t: i * 0.09, f: () => gerbe(12) });
    G.Son.jouer('flamme'); G.Son.cloche(196, 0.2, 3);
    // le Pénitent n'a plus de langue : il ne répond que par des gestes ; les autres ont en plus leurs répliques à eux
    const RC = (G.Recit.resurrectionClasse || {})[J.classe] || [];
    const R = J.classe === 'penitent' ? RC : (G.Recit.resurrection || ['Pas encore.']).concat(RC);
    let n = Math.floor(Math.random() * R.length);
    if (n === derniereReplique && R.length > 1) n = (n + 1) % R.length;
    derniereReplique = n;
    jeu.replique = R[n]; jeu.repliqueT = 3;
    G.Bulles.dire('resurrection', R[n], x, J.y - 18, { style: 'cri', duree: 3 });
  }
  jeu.renaitre = function () {
    const J = jeu.J;
    J.mort = false; J.vie = J.vieMax; J.riposte = 0; J.fioles = J.fiolesMax; J.ferveur = 0; J.envers = false; J.invuln = 1;
    J.attaque = null; J.ecrase = false; J.boireT = 0;
    jeu.enversUtilise = 0;
    FX.vider(); G.Bulles.viderTout();
    jeu.projectiles = []; jeu.retards = []; jeu.butins = [];
    // arènes et boss reprennent du début
    for (const a of jeu.arenes) if (a.etat !== 'fini' && a.etat !== 'finale') { a.etat = 'attente'; fermer(a, false); } // lot 21 : la finale reste
    G.Mondes.oublier(jeu); // lot 25 : braseros rallumés, pendus remontés
    jeu.boss = null; jeu.arene = null; G.Bulles.cacher('seigneur');
    peupler();
    G.Joueur.placer(J, jeu.point.x, jeu.point.y);
    jeu.cam.x = U.clamp(J.x - VW / 2, 0, jeu.niv.pxW - VW); jeu.cam.y = U.clamp(J.y - VH * 0.56, 0, jeu.niv.pxH - VH);
    jeu.etat = 'jeu';
    G.Son.musique(jeu.zone);
    flamme();
  };

  // ---------------------------------------------------------------- cloches, portes, arènes, pendules
  function majObjets(dt) {
    const J = jeu.J, jx = J.x + J.w / 2, jy = J.y + J.h;
    for (const c of jeu.cloches) {
      if (c.cd > 0) c.cd -= dt;
      if (Math.abs(jx - c.x) < 16 && Math.abs(jy - c.y) < 24 && c.cd <= 0) {
        c.cd = 10;
        const premiere = !c.allumee;
        c.allumee = true;
        jeu.point = { x: c.x, y: c.y };
        J.vie = J.vieMax; J.riposte = 0; J.fioles = J.fiolesMax; jeu.enversUtilise = 0;
        if (J.envers) jeu.remonter();
        G.Son.jouer('clocheCheck'); FX.lumiere(c.x, c.y - 16, 110, 1, 0.8, '#ffd27a'); FX.ames(c.x, c.y - 10, 24, '#ffd27a');
        if (premiere) G.UI.annonce('CLOCHE SONNÉE', 'Vie et gnôle rendues. C’est ici que tu reviendras.', 'cloche');
        sauver();
      }
    }
    for (const p of jeu.portes) {
      if (Math.abs(jx - p.x) < 14 && Math.abs(jy - p.y) < 30 && jeu.etat === 'jeu') {
        // v3 : plus d'épreuve à vagues ; seul un gardien encore debout ferme la porte
        if (!jeu.arenes.some(a => a.boss && a.etat !== 'fini')) finirZone();
      }
    }
    // arènes
    for (const a of jeu.arenes) {
      // l'arène se ferme quand on y est bien entré, quel que soit le côté d'arrivée (rangées en zigzag)
      if (a.etat === 'attente' && jx > a.x0 + T * 4 && jx < a.x1 - T * 4 && Math.abs(jy - a.sol) < T * 6) commencerArene(a);
      else if (a.fermee && jeu.arene === a && !J.mort) retenirDansArene(a);
    }
    // pendules
    for (const p of jeu.pendules) {
      const ang = Math.sin(jeu.t * p.v + p.ph) * 1.05;
      p.bx = p.x + Math.sin(ang) * p.l; p.by = p.y + Math.cos(ang) * p.l;
      if (U.dist2(p.bx, p.by, jx, J.y + J.h / 2) < 13 * 13) {
        if (J.attaque && J.attaque.dir === 'bas' && J.y + J.h < p.by) { G.Joueur.rebondir(J); FX.etincelles(p.bx, p.by - 4, 8, '#ffffff'); G.Son.jouer('bouclier'); }
        else G.Joueur.blesser(J, 20, p.bx, jeu);
      }
    }
  }

  // Premier rang libre d'un morceau (sous son plafond), au milieu ; lot 25 : les arènes n'ont plus de rangs ajoutés
  function plafond(rows) { const x = rows[0].length >> 1; let y = 0; while (y < rows.length - 1 && rows[y][x] === '#') y++; return y; }
  // La herse ferme l'arène. Lot 25 : sur toute la hauteur du morceau (avant, cinq cases seulement : on sautait
  // par-dessus depuis les plateformes et l'on restait bloqué de l'autre côté). On ne rouvre que ce qui était vide.
  function fermer(a, oui) {
    const niv = jeu.niv, c0 = a.m.x0, c1 = a.m.x0 + a.m.w - 1;
    if (oui) a.trous = [];
    for (let y = a.m.oy; y <= a.solRang - 1; y++) for (const c of [c0, c1]) {
      const i = y * niv.w + c;
      if (oui) { if (niv.tuiles[i] !== 1) { a.trous.push([i, niv.tuiles[i]]); niv.tuiles[i] = 1; } }
    }
    if (!oui && a.trous) { for (const [i, t] of a.trous) niv.tuiles[i] = t; a.trous = null; }
    a.fermee = oui;
  }
  // Garde-fou : si le héros se retrouve hors de l'arène fermée (par n'importe quel moyen), il y est ramené
  function retenirDansArene(a) {
    const J = jeu.J, x0 = a.x0 + T + 2, x1 = a.x1 - T - 2 - J.w;
    if (J.x >= x0 && J.x <= x1) return;
    J.x = J.x < x0 ? x0 + 8 : x1 - 8; J.y = a.sol - J.h; J.vx = J.vy = 0; J.rueeT = 0;
    FX.poussiere(J.x + J.w / 2, a.sol, 10, 0, '#8a8a8a');
  }
  function commencerArene(a) {
    a.etat = 'boss'; // v3 : les arènes n'existent plus que pour les gardiens
    jeu.arene = a;
    fermer(a, true);
    G.Son.jouer('porte'); FX.secouer(6);
    // la première fois, une courte cinématique précède le combat (passable, désactivable)
    const cine = !a.cineVue; a.cineVue = true;
    if (a.boss) {
      jeu.boss = G.Boss.creer(a.boss, a, jeu.zone);
      const kB = G.Reglages.difficulte().vieB; // lot 14
      jeu.boss.vie = jeu.boss.vieMax = Math.round(jeu.boss.vieMax * kB);
      jeu.vus.add(a.boss);
      const go = () => { G.UI.boss(jeu.boss); if (jeu.boss) G.Seigneurs.debut(jeu, jeu.boss); }; // lot 24 : carte-titre, morceau du boss
      if (!cine || !G.Cinematique.jouer(jeu, a.boss, { boss: jeu.boss }, go)) go();
    }
  }
  jeu.bossVaincu = function (b) {
    const a = jeu.arene;
    G.UI.boss(null);
    setTimeout(() => {
      if (b.type === 'agonisant') { commencerFinale(a, b); return; } // lot 21 : la fin se choisit en jouant
      if (a) { a.etat = 'fini'; fermer(a, false); jeu.arene = null; }
      G.Mondes.oublier(jeu);
      G.UI.annonce('SA CLOCHE S’EST TUE', b.nom + '. Style : ' + G.Style.bilan().nom, 'boss');
      G.Son.musique(jeu.zone);
    }, 1800);
  };
  // ---------------------------------------------------------------- lot 21 : la fin à deux voies
  // L'Agonisant à terre, l'arène reste fermée : sa tête est tombée à un bout, la cloche attend à l'autre. Haut devant
  // la cloche : on la sonne (la fin d'avant, on devient le Sonneur). Ou on prend son élan d'un mur à l'autre jusqu'au
  // palier 5 et on fonce tête la première dans le front du dieu. En dessous, le dieu encaisse et renvoie le héros
  // comme un mur (rebond), et le héros se moque de lui-même.
  function commencerFinale(a, b) {
    const J = jeu.J;
    jeu.boss = null;
    if (a) a.etat = 'finale';
    const Z = (b && b.arene) || a; // lot 25 : dans la fenêtre du combat (l'arène fait quatre écrans de large)
    const sol = Z ? Z.sol : J.y + J.h, x0 = Z ? Z.x0 : J.x - 200, x1 = Z ? Z.x1 : J.x + 200;
    const droite = (J.x + J.w / 2) < (x0 + x1) / 2; // la tête tombe du côté opposé au héros
    const tete = { x: droite ? x1 - 32 - 56 : x0 + 32, y: sol - 44, w: 56, h: 44, face: droite ? -1 : 1, rebondT: 0 };
    const cloche = { x: droite ? x0 + 44 : x1 - 44, y: sol };
    jeu.finale = { tete, cloche, moqT: 0, fin: null };
    G.Champion.preparer(jeu, sol, x0, x1, cloche); // 4.5.0 : le champion dort peut-être déjà là
    jeu.point = { x: cloche.x, y: sol }; // mourir ici ramène dans l'arène, près de la cloche
    FX.poussiere(tete.x + tete.w / 2, sol, 24, 0, '#692b37'); FX.secouer(10); G.Son.jouer('choc'); G.Son.jouer('gong');
    G.UI.annonce('IL EST À TERRE', 'Sonne la cloche (Haut devant elle)… ou prends cinq fois plus d’élan et finis-le d’un coup de boule.', 'boss', 7);
  }
  function majFinale(dt) {
    const F = jeu.finale, J = jeu.J;
    if (!F || F.fin || J.mort) return;
    if (F.moqT > 0) F.moqT -= dt;
    const t = F.tete;
    if (t.rebondT > 0) t.rebondT -= dt;
    // la cloche : Haut devant elle
    const haut = G.Entree.haut;
    if (Math.abs(J.x + J.w / 2 - F.cloche.x) < 18 && Math.abs(J.y + J.h - F.cloche.y) < 26 && haut && !F.hautAvant) { F.fin = 'cloche'; G.Son.jouer('clocheCheck'); FX.lumiere(F.cloche.x, F.cloche.y - 16, 140, 1, 1.5, '#ffd27a'); setTimeout(() => finir('cloche'), 900); }
    F.hautAvant = haut;
    if (F.fin) return;
    // la tête : un coup de boule
    if (t.rebondT <= 0 && U.chevauche(J.x - 1, J.y, J.w + 2, J.h, t.x, t.y, t.w, t.h)) {
      const dir = Math.sign(t.x + t.w / 2 - (J.x + J.w / 2)) || 1;
      const vers = Math.sign(J.vx) === dir || (J.rueeT > 0 && Math.sign(J.rueeDx) === dir);
      if (G.Joueur.palier(J) >= 5 && vers) coupDeBoule(dir);
      else {
        // le dieu encaisse : il renvoie le héros comme un mur, un peu d'élan en plus pour la prochaine fois
        J.x = dir > 0 ? t.x - J.w - 1 : t.x + t.w + 1;
        J.vx = -dir * Math.max(160, Math.abs(J.vx) * 0.9); J.vy = Math.min(J.vy, -160); J.rueeT = 0;
        if (Math.abs(J.vx) > 200) G.Joueur.gagnerElan(J, 0.3);
        t.rebondT = 0.3;
        FX.etincelles(J.x + J.w / 2 + dir * 6, J.y + 6, 10, '#ffffff'); FX.secouer(4); G.Son.jouer('choc');
        if (F.moqT <= 0) {
          F.moqT = 3;
          const L = (G.Recit.finale.rate[J.classe] || G.Recit.finale.rate.commun);
          G.Bulles.dire('finale', L[Math.floor(Math.random() * L.length)], J.x + J.w / 2, J.y - 18, { style: 'cri', duree: 2.2 });
        }
      }
    }
  }
  function coupDeBoule(dir) {
    const F = jeu.finale, J = jeu.J, t = F.tete, cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    F.fin = 'boule'; F.teteMorte = true;
    J.vx = -dir * 120; J.vy = -260; J.rueeT = 0; J.invuln = 9;
    FX.impact(0.35, [J]); FX.arreter(0.3); FX.flash('#ffffff', 0.8); FX.secouer(18); G.Entree.vibre([80, 40, 160]);
    FX.texte('COUP DE BOULE', cx, t.y - 18, '#ffffff', 2);
    for (let k = 0; k < 5; k++) jeu.retards.push({ t: k * 0.15, f: () => { FX.sang(cx + (Math.random() - 0.5) * 40, cy + (Math.random() - 0.5) * 30, dir, 90, 2.2); FX.geyser(cx, cy, dir * 0.5, 1.8, 200); FX.lambeaux(cx, cy, dir, 10); FX.explosion(cx + (Math.random() - 0.5) * 30, cy, 24); G.Son.jouer('explose'); } });
    G.Son.jouer('tue'); G.Son.cloche(98, 0.4, 8); jeu.retards.push({ t: 0.5, f: () => G.Son.cloche(93, 0.3, 6) }); // la cloche se fend
    jeu.tues++;
    setTimeout(() => finir('boule'), 2600);
  }
  function finir(type) {
    if (jeu.etat !== 'jeu' && jeu.etat !== 'mort') return;
    if (G.Champion.finir(jeu, type, () => finir(type))) return; // 4.5.0 : la scène du champion, puis la fin
    G.Champion.oublier(jeu);
    jeu.finale = null;
    noterCercle(); jeu.etat = 'fin'; jeu.finType = type;
    const t = telemetrie(); t.finsType = t.finsType || {}; t.finsType[type] = (t.finsType[type] || 0) + 1; G.stock.ecrire('telemetrie', t);
    G.stock.ecrire('partie', null); enregistrerFin(); G.Son.musique('fin'); G.UI.fin(type);
  }
  function dessinerFinale(g, cx, cy, couche) {
    const F = jeu.finale;
    if (!F) return;
    if (couche === 0) G.Pixel.dessiner(g, F.fin === 'cloche' ? S().objets.clocheAllumee : S().objets.clocheEteinte, F.cloche.x - cx, F.cloche.y - cy, 1, 0);
    if (F.teteMorte) return;
    const t = F.tete, img = S().agonisant && S().agonisant.repos;
    if (!img) { g.fillStyle = '#692b37'; g.fillRect(Math.round(t.x - cx), Math.round(t.y - cy), t.w, t.h); return; }
    G.Pixel.dessiner(g, img, Math.round(t.x + t.w / 2 - cx + (t.rebondT > 0 ? Math.sin(jeu.t * 80) * 2 : 0)), Math.round(t.y + t.h - cy), t.face, couche === 1 ? 2 : t.rebondT > 0 ? 1 : 0);
  }
  jeu.finir = finir;

  // ---------------------------------------------------------------- télémétrie locale (lot 14)
  // jeu.parCercle : la partie en cours, { cercle: { temps, morts, gardien } } (gardien = morts dans l'arène), sauvegardée.
  // stock « telemetrie » : toutes les parties, { cercles: { n: { passages, temps, meilleur, morts, gardien } }, fins }.
  // Rien ne quitte l'appareil.
  function cercleCourant() {
    const pc = jeu.parCercle || (jeu.parCercle = {});
    return pc[jeu.zone] || (pc[jeu.zone] = { temps: 0, morts: 0, gardien: 0 });
  }
  function telemetrie() { const t = G.stock.lire('telemetrie', null); return t && t.cercles ? t : { cercles: {}, fins: 0 }; }
  function ligneTele(t, z) { return t.cercles[z] || (t.cercles[z] = { passages: 0, temps: 0, meilleur: 0, morts: 0, gardien: 0 }); }
  function noterMort() {
    if (jeu.construction) return;
    const c = cercleCourant(), t = telemetrie(), l = ligneTele(t, jeu.zone), arene = !!(jeu.arene && jeu.boss);
    c.morts++; l.morts++;
    if (arene) { c.gardien++; l.gardien++; }
    G.stock.ecrire('telemetrie', t);
  }
  function noterCercle() {
    if (jeu.construction) return;
    const c = cercleCourant(), t = telemetrie(), l = ligneTele(t, jeu.zone);
    l.passages++; l.temps += c.temps;
    if (!l.meilleur || c.temps < l.meilleur) l.meilleur = c.temps;
    if (jeu.zone === G.Niveaux.NB_CERCLES) t.fins++;
    G.stock.ecrire('telemetrie', t);
  }
  jeu.telemetrie = telemetrie;

  // 4.4.0 : le palmarès (palmares.js) remplace les « records » de la v3 (il les reprend à la première lecture)
  function enregistrerFin() { jeu.recordsBattus = G.Palmares.fin(jeu); }
  function finirZone() {
    noterCercle();
    jeu.etat = 'relique';
    G.Son.jouer('porte');
    const J = jeu.J;
    const dispo = G.Recit.reliques.filter(r => J.reliques.indexOf(r.id) < 0 || r.id === 'croc' || r.id === 'coeur');
    U.melanger(Math.random, dispo);
    G.UI.relique(dispo.slice(0, 3), r => {
      r.mod(J); J.reliques.push(r.id); G.Son.jouer('relique');
      J.vie = J.vieMax; J.fioles = J.fiolesMax;
      chargerZone(jeu.zone + 1);
    }, G.Palmares.ecart(jeu, jeu.zone)); // 4.5.0 : l'écart avec le champion, cercle bouclé
  }

  // ---------------------------------------------------------------- mise à jour
  function maj(dt) {
    jeu.t += dt;
    const J = jeu.J, niv = jeu.niv;
    if (jeu.etat === 'jeu' && !(jeu.champion && jeu.champion.scene)) { jeu.temps += dt; if (!jeu.construction) cercleCourant().temps += dt; }
    G.Palmares.maj(jeu, dt); // 4.4.0 : records en direct (mises à mort, combo, élan 5 tenu)
    // lot 18 : la flamme ramène le héros à la cloche ; sa réplique le suit un instant
    if (jeu.etat === 'mort' && jeu.retourT > 0) { jeu.retourT -= dt; if (jeu.retourT <= 0) { jeu.renaitre(); return; } }
    if (jeu.repliqueT > 0) { jeu.repliqueT -= dt; G.Bulles.deplacer('resurrection', J.x + J.w / 2, J.y - 18); }
    for (const r of jeu.retards) { r.t -= dt; if (r.t <= 0 && !r.fait) { r.fait = true; r.f(); } }
    jeu.retards = jeu.retards.filter(r => !r.fait);
    if (jeu.construction) majConstruction();
    G.Joueur.maj(J, dt, jeu);
    // la grille du cachot ne se rouvre pas
    const Gr = jeu.grille;
    if (Gr && Math.abs(J.y + J.h - Gr.sol) < 100) {
      if (Gr.cote > 0 && J.x < Gr.x) { J.x = Gr.x; if (J.vx < 0) J.vx = 0; }
      if (Gr.cote < 0 && J.x + J.w > Gr.x) { J.x = Gr.x - J.w; if (J.vx > 0) J.vx = 0; }
    }
    G.Combat.majAttaque(J, dt, jeu);
    // seuls les ennemis proches de l'écran vivent (les rangées se superposent : on borne aussi en hauteur)
    const actifX0 = jeu.cam.x - VW * 0.7, actifX1 = jeu.cam.x + VW * 1.7, actifY0 = jeu.cam.y - VH, actifY1 = jeu.cam.y + VH * 2;
    for (const e of jeu.ennemis) {
      if (e.mort) continue;
      if (e.x < actifX0 || e.x > actifX1 || e.y < actifY0 || e.y > actifY1) continue;
      G.Ennemis.maj(e, dt, jeu);
    }
    U.purger(jeu.ennemis);
    if (jeu.boss) G.Boss.maj(jeu.boss, dt, jeu);
    G.Seigneurs.majFocus(dt);
    majFinale(dt);
    G.Champion.maj(jeu, dt);
    G.Combat.majProjectiles(jeu, dt);
    G.Combat.majButins(jeu, dt);
    G.Monde.majFriables(niv, dt, J);
    G.Monde.majPieges(niv, dt);
    majObjets(dt);
    G.Elements.maj(jeu, dt);
    G.Style.maj(dt);
    if (jeu.comboT > 0) { jeu.comboT -= dt; if (jeu.comboT <= 0) jeu.combo = 0; }
    // l'Envers attire des ombres
    if (J.envers && !J.mort) {
      jeu.ombreT -= dt;
      if (jeu.ombreT <= 0 && jeu.ennemis.filter(e => e.type === 'ombre' && !e.mort).length < 5) {
        jeu.ombreT = 2.6 + Math.random() * 1.5;
        const cote = Math.random() < 0.5 ? -1 : 1;
        jeu.invoquer('ombre', 1, J.x + cote * (VW * 0.45), J.y - 30);
      }
    }
    // intensité de la musique
    let n = 0;
    for (const e of jeu.ennemis) if (e.aggro && Math.abs(e.x - J.x) < 260 && Math.abs(e.y - J.y) < 160) n++;
    G.Son.intensite(jeu.boss && !jeu.boss.mort ? 1 : Math.min(0.95, (n ? 0.3 : 0.05) + n * 0.15 + (J.envers ? 0.3 : 0) + (J.elan - 1) / 4 * 0.35 + (J.frenesieT > 0 ? 0.2 : 0))); // lots 17-18 : la musique suit l'élan et la Frénésie
    if (J.vie <= 1 && !J.mort) { jeu.coeurT = (jeu.coeurT || 0) - dt; if (jeu.coeurT <= 0) { jeu.coeurT = 0.9; G.Son.jouer('battement'); } }
  }

  function majCamera(dt) {
    const J = jeu.J, niv = jeu.niv, cam = jeu.cam;
    // lot 17 : plus on va vite, plus la caméra regarde loin devant
    cam.av = U.lerp(cam.av, U.clamp(J.face * 26 + J.vx * 0.16, -VW * 0.32, VW * 0.32), 1 - Math.exp(-(3 + J.elan) * dt));
    let tx = J.x + J.w / 2 + cam.av - VW / 2;
    cam.vy = U.lerp(cam.vy || 0, J.sol ? 0 : U.clamp(J.vy * 0.16, -30, 60), 1 - Math.exp(-4 * dt));
    let ty = J.y + J.h / 2 - VH * 0.56 + cam.vy;
    // lot 24 : en combat de boss, la caméra cadre aussi le boss (il est grand : on veut le voir venir)
    const B = jeu.boss;
    if (B && !B.mort && jeu.arene) {
      const hx = J.x + J.w / 2, hy = J.y + J.h / 2, bx = B.x + B.w / 2, d = bx - hx;
      // les deux à l'écran si possible, sinon le héros d'un côté et le regard vers le boss
      tx = Math.abs(d) < VW - 90 ? (bx + hx) / 2 - VW / 2 : hx - VW / 2 + Math.sign(d) * (VW / 2 - 60);
      // en hauteur : remonter pour voir le haut du boss, sans perdre le héros en bas de l'écran
      ty = Math.max(hy - VH + 44, Math.min(ty, B.y - 18));
    }
    const f = G.Cinematique.focus() || G.Seigneurs.focus(); // en cinématique (ou phase de boss), la caméra suit le cadrage de la scène
    if (f) { tx = f.x - VW / 2; ty = f.y - VH * 0.5; }
    let x0 = 0, x1 = niv.pxW - VW;
    if (jeu.arene) { const a = jeu.arene; x0 = a.x0; x1 = a.x1 - VW; if (x1 < x0) x0 = x1 = (a.x0 + a.x1 - VW) / 2; }
    tx = U.clamp(tx, x0, Math.max(x0, x1)); ty = U.clamp(ty, 0, niv.pxH - VH);
    cam.x += (tx - cam.x) * (1 - Math.exp(-9 * dt));
    cam.y += (ty - cam.y) * (1 - Math.exp(-(J.vy > 300 ? 12 : 7) * dt));
    cam.x = U.clamp(cam.x, 0, Math.max(0, niv.pxW - VW));
  }

  // ---------------------------------------------------------------- rendu
  function rendu(dt) {
    assurerFonds();
    const J = jeu.J, niv = jeu.niv, A = G.Decor.AMBIANCES[jeu.zone];
    let sx = 0, sy = 0;
    if (FX.secousse > 0) { const k = FX.secousse * 0.55; sx = (Math.random() * 2 - 1) * k; sy = (Math.random() * 2 - 1) * k; }
    const camX = jeu.cam.x + sx, camY = jeu.cam.y + sy;
    const cx = Math.floor(camX), cy = Math.floor(camY), fx = camX - cx, fy = camY - cy;
    const g = bctx; g.setTransform(HD, 0, 0, HD, 0, 0); g.imageSmoothingEnabled = false;
    // Roche partout, puis le fond (ciel, silhouettes, brume) seulement à travers les morceaux visibles :
    // la grille est pleine de roche hors des morceaux, il ne faut pas voir le ciel à travers les murs.
    g.fillStyle = fonds.roche; g.fillRect(0, 0, VW + 2, VH + 2);
    g.save(); g.beginPath();
    for (const m of niv.morceaux) {
      const x = m.x0 * T - cx, y = (m.ciel ? 0 : m.oy * T) - cy, b = (m.oy + m.h) * T - cy;
      if (x > VW + 2 || x + m.w * T < -2 || y > VH + 2 || b < -2) continue;
      g.rect(x, y, m.w * T, b - y);
    }
    g.clip();
    g.drawImage(fonds.ciel, 0, 0);
    if (A.style === 'gorge') { g.globalAlpha = 0.25 + 0.2 * Math.max(0, Math.sin(jeu.t * 5.5)) * Math.max(0, Math.sin(jeu.t * 2.75)); g.fillStyle = '#5a0c16'; g.fillRect(0, 0, VW + 2, VH + 2); g.globalAlpha = 1; }
    const yMax = niv.pxH - VH;
    const mc = niv.morceauA(J.x, J.y + J.h / 2) || niv.morceaux[0];
    jeu.refY = jeu.refY === undefined ? (mc.oy + mc.sg) * T - VH * 0.7 : U.lerp(jeu.refY, (mc.oy + Math.max(mc.sg, mc.sd)) * T - VH * 0.7, 0.02);
    const refY = jeu.refY;
    for (const c of fonds.couches) {
      const larg = c.c.width;
      let ox = -((camX * c.f) % larg); if (ox > 0) ox -= larg;
      const oy = Math.round(VH + 2 - c.c.height + Math.max(0, (refY - camY) * c.fy));
      for (let x = Math.round(ox); x < VW + 2; x += larg) g.drawImage(c.c, x, oy);
    }
    // brume lointaine
    g.globalAlpha = 0.35;
    const b = fonds.brume, bo = -((camX * 0.5 + jeu.t * 6) % b.width);
    for (let x = Math.round(bo) - b.width; x < VW + 2; x += b.width) g.drawImage(b, x, Math.round(VH * 0.55 + (refY - camY) * 0.4));
    // plus on descend, plus le lointain s'assombrit (v5 : selon la profondeur réelle du morceau, 0 au seuil, 1 au fond)
    g.globalAlpha = Math.min(0.6, (mc.profondeur || 0) * 0.6); g.fillStyle = '#000000'; g.fillRect(0, 0, VW + 2, VH + 2);
    g.globalAlpha = 1;
    g.restore();
    // décor des morceaux (peints à l'approche, lot 23)
    G.Monde.preparer(niv, cx, VW);
    for (const m of niv.morceaux) {
      if (!m.image) continue;
      const x = m.x0 * T - cx;
      if (x > VW + 2 || x + m.w * T < -2) continue;
      const iy = m.imgY - cy;
      if (iy < VH + 2 && iy + m.image.height > -2) g.drawImage(m.image, x, iy);
    }
    // sols friables
    niv.friables.forEach(f => {
      if (f.etat === 2) return;
      const x = f.x * T - cx + (f.etat === 1 ? Math.round((Math.random() - 0.5) * 2) : 0), y = f.y * T - cy;
      if (x < -T || x > VW + 2) return;
      g.fillStyle = '#0b0810'; g.fillRect(x, y, T, T);
      g.fillStyle = A.pierre.cap; g.fillRect(x + 1, y + 1, T - 2, 3);
      g.fillStyle = A.pierre.fond; g.fillRect(x + 1, y + 4, T - 2, T - 6);
      g.fillStyle = A.pierre.joint; g.fillRect(x + 5, y + 4, 1, 9); g.fillRect(x + 10, y + 7, 1, 8);
    });
    // barreaux des arènes
    for (const a of jeu.arenes) if (a.fermee) for (const c of [a.m.x0, a.m.x0 + a.m.w - 1]) for (let y = a.sol; y > a.haut; y -= 5 * T) G.Pixel.dessiner(g, S().objets.barreaux, c * T + 8 - cx, y - cy, 1, 0); // lot 25 : la herse monte jusqu'au plafond
    if (jeu.grille) dessinerGrille(g, cx, cy, A);
    // objets
    for (const l of jeu.lampes) G.Pixel.dessiner(g, spriteLampe(A), l.x - cx, l.y - cy, 1, 0);
    for (const c of jeu.cloches) G.Pixel.dessiner(g, c.allumee ? S().objets.clocheAllumee : S().objets.clocheEteinte, c.x - cx, c.y - cy, 1, 0);
    for (const p of jeu.portes) G.Pixel.dessiner(g, S().objets.porte, p.x - cx, p.y - cy, 1, 0);
    for (const p of jeu.pendules) {
      if (p.bx === undefined) continue;
      g.fillStyle = '#5a6072';
      for (let k = 0; k < p.l; k += 3) g.fillRect(Math.round(p.x + (p.bx - p.x) * k / p.l - cx), Math.round(p.y + (p.by - p.y) * k / p.l - cy), 1, 2);
      G.Pixel.dessiner(g, S().objets.pendule, p.bx - cx, p.by + 4 - cy, 1, 0);
    }
    G.Elements.dessiner(jeu, g, cx, cy, 0);
    G.Combat.dessinerButins(jeu, g, cx, cy, jeu.t);
    const visible = e => e.x + e.w > cx - 20 && e.x < cx + VW + 20 && e.y + e.h > cy - 30 && e.y < cy + VH + 30;
    for (const e of jeu.ennemis) if (visible(e)) G.Ennemis.dessiner(e, g, cx, cy, 0);
    if (jeu.boss) G.Boss.dessiner(jeu.boss, g, cx, cy, 0);
    dessinerFinale(g, cx, cy, 0);
    G.Champion.dessiner(jeu, g, cx, cy);
    G.Joueur.dessiner(J, g, cx, cy, false);
    FX.dessinerParticules(g, cx, cy, 0, VW, VH);

    // ---- obscurité et lumières
    const L = lctx;
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, VW + 2, VH + 2);
    L.fillStyle = J.envers ? 'rgba(2,10,14,0.64)' : A.obscur;
    L.fillRect(0, 0, VW + 2, VH + 2);
    const nuit = G.Mondes.obscurite(jeu); // lot 25 : la nef d'Ysolde s'éteint
    if (nuit > 0) { L.fillStyle = 'rgba(0,0,0,' + nuit + ')'; L.fillRect(0, 0, VW + 2, VH + 2); }
    L.globalCompositeOperation = 'destination-out';
    const trou = (x, y, r, k) => { const h = S().halo(r); L.globalAlpha = k; L.drawImage(h, Math.round(x - cx - r), Math.round(y - cy - r), r * 2, r * 2); };
    const lr = (110 + J.mods.lumiere) * G.Mondes.lumiere(jeu);
    if (!J.mort) trou(J.x + J.w / 2, J.y + J.h / 2, lr, 0.95);
    const hautLampe = A.style === 'bourg' ? 22 : 6;
    for (const l of jeu.lampes) { if (l.eteinte) continue; const fl = 0.85 + Math.sin(jeu.t * 9 + l.ph) * 0.06 + Math.random() * 0.05; trou(l.x, l.y - hautLampe, A.style === 'bourg' ? 80 : 64, fl); }
    for (const c of jeu.cloches) if (c.allumee) trou(c.x, c.y - 8, 56, 0.9);
    for (const p of jeu.portes) trou(p.x, p.y - 20, 60, 0.8);
    for (const e of jeu.ennemis) { if (e.D.lumiere) trou(e.x + e.w / 2, e.y, e.D.lumiere, 0.8); else if (e.type === 'pleureuse') trou(e.x + e.w / 2, e.y + 8, 30, 0.5); }
    for (const p of jeu.projectiles) if (p.type !== 'onde' && p.type !== 'marque') trou(p.x, p.y, p.type === 'colonne' ? 48 : p.type === 'anneauGlas' ? 32 : 24, 0.7);
    for (const l of FX.lumieres) trou(l.x, l.y, l.r, l.k * l.t / l.t0);
    G.Elements.lumieres(jeu, trou);
    if (jeu.grille && jeu.grille.pretre > 0) trou(jeu.grille.x - jeu.grille.cote * 12, jeu.grille.sol - 16, 64, jeu.grille.pretre);
    if (jeu.boss && !jeu.boss.mort) trou(jeu.boss.x + jeu.boss.w / 2, jeu.boss.y + jeu.boss.h / 2, 90, 0.6);
    L.globalAlpha = 1; L.globalCompositeOperation = 'source-over';
    g.drawImage(lum, 0, 0);

    // ---- lueurs colorées (additives)
    g.globalCompositeOperation = 'lighter';
    const lueur = (x, y, r, c, k) => { g.globalAlpha = k; g.drawImage(S().lueur(r, c), Math.round(x - cx - r), Math.round(y - cy - r)); };
    for (const l of jeu.lampes) if (!l.eteinte) lueur(l.x, l.y - hautLampe, 32, A.lumiere, 0.5 + Math.sin(jeu.t * 11 + l.ph) * 0.08);
    for (const l of FX.lumieres) if (l.c) lueur(l.x, l.y, Math.min(64, l.r * 0.6) | 0, l.c, 0.8 * l.t / l.t0);
    for (const e of jeu.ennemis) if (e.D.lumiere) lueur(e.x + e.w / 2, e.y, 20, '#ff8a2a', 0.45);
    if (jeu.grille && jeu.grille.pretre > 0) lueur(jeu.grille.x - jeu.grille.cote * 16, jeu.grille.sol - 15, 28, '#ffb060', 0.75 * jeu.grille.pretre);
    if (J.envers) lueur(J.x + J.w / 2, J.y + J.h / 2, 32, '#9ff6ff', 0.35);
    if (J.rueeT > 0) lueur(J.x + J.w / 2, J.y + J.h / 2, 32, G.Joueur.couleurRuee(J), 0.5);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

    // ---- émissifs
    for (const l of jeu.lampes) if (!l.eteinte) G.Pixel.dessiner(g, spriteLampe(A), l.x - cx, l.y - cy, 1, 2);
    for (const c of jeu.cloches) if (c.allumee) G.Pixel.dessiner(g, S().objets.clocheAllumee, c.x - cx, c.y - cy, 1, 2);
    for (const p of jeu.portes) G.Pixel.dessiner(g, S().objets.porte, p.x - cx, p.y - cy, 1, 2);
    for (const e of jeu.ennemis) if (visible(e)) G.Ennemis.dessiner(e, g, cx, cy, 1);
    if (jeu.boss) G.Boss.dessiner(jeu.boss, g, cx, cy, 1);
    dessinerFinale(g, cx, cy, 1);
    FX.dessinerTraines(g, cx, cy);
    G.Joueur.dessiner(J, g, cx, cy, true);
    dessinerLame(g, cx, cy);
    G.Combat.dessinerProjectiles(jeu, g, cx, cy);
    G.Elements.dessiner(jeu, g, cx, cy, 1);
    FX.dessinerParticules(g, cx, cy, 1, VW, VH);
    FX.dessinerAnneaux(g, cx, cy);
    FX.dessinerTextes(g, cx, cy);
    FX.dessinerAmbiance(g, dt, VW + 2, VH + 2, 0, 0, jeu.t);

    // ---- voile final
    g.drawImage(vignette, 0, 0);
    if (J.envers) {
      g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,0.75)'; g.fillRect(0, 0, VW + 2, VH + 2);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8ad0d6'; g.fillRect(0, 0, VW + 2, VH + 2);
      g.globalCompositeOperation = 'source-over';
    }
    if (J.frenesieT > 0) { g.globalAlpha = Math.min(1, J.frenesieT) * (0.55 + 0.25 * Math.sin(jeu.t * 9)); g.drawImage(voileRouge, 0, 0); g.globalAlpha = 1; }
    if (J.vie <= 1 && !J.mort) { g.globalAlpha = 0.18 + 0.12 * Math.sin(jeu.t * 7); g.fillStyle = '#5e0a1a'; g.fillRect(0, 0, VW + 2, VH + 2); g.globalAlpha = 1; }
    if (FX.flashT > 0) { g.globalAlpha = Math.min(0.32, FX.flashT / FX.flashT0 * 0.32); g.fillStyle = FX.flashCoul; g.fillRect(0, 0, VW + 2, VH + 2); g.globalAlpha = 1; }
    FX.dessinerTaches(g, VW + 2, VH + 2);
    if (FX.impactT > 0) impactFrame(g, cx, cy);
    const z = G.Cinematique.zoom();
    if (jeu.construction) dessinerConstruction(g, cx, cy);
    if (jeu.etat !== 'cine') hud(g);
    // agrandissement : la fraction de caméra glisse l'image d'une fraction de pixel. En cinématique, on zoome en
    // n'agrandissant qu'une partie de l'image (aucun coût de rendu en plus, les pixels grossissent, c'est voulu).
    if (z > 1.001) {
      const f = G.Cinematique.focus(), sw = (VW + 2) / z, sh = (VH + 2) / z;
      blit.sx = U.clamp(f.x - camX - sw / 2, 0, VW + 2 - sw); blit.sy = U.clamp(f.y - camY - sh / 2, 0, VH + 2 - sh); blit.z = z;
      sctx.drawImage(buf, blit.sx * HD, blit.sy * HD, sw * HD, sh * HD, 0, 0, (VW + 2) * echelle, (VH + 2) * echelle);
    } else {
      blit.sx = fx; blit.sy = fy; blit.z = 1;
      sctx.drawImage(buf, 0, 0, (VW + 2) * HD, (VH + 2) * HD, -fx * echelle, -fy * echelle, (VW + 2) * echelle, (VH + 2) * echelle);
    }
    const bandes = G.Cinematique.bandes();
    if (bandes > 0) cadreCinema(bandes);
    // bulles de texte (DOM) : point du monde -> pixels CSS de la page
    G.Bulles.placer((x, y) => versEcran(x - camX, y - camY));
  }
  // Transformation du dernier agrandissement : pixel du tampon (bx, by) -> pixel de l'écran ((b - s) * z * echelle)
  const blit = { sx: 0, sy: 0, z: 1 };
  // Coordonnées relatives à la caméra (pixels de jeu) -> pixels CSS dans la page
  function versEcran(x, y) {
    const r = ecran.getBoundingClientRect(), k = r.width / ecran.width * echelle * blit.z;
    return { x: r.left + (x - blit.sx) * k, y: r.top + (y - blit.sy) * k };
  }
  // Bandes noires haut et bas, coins assombris (k de 0 à 1 : entrée et sortie de la scène)
  function cadreCinema(k) {
    const W = ecran.width, H = ecran.height, b = Math.round(H * 0.1 * k);
    sctx.fillStyle = '#000000'; sctx.fillRect(0, 0, W, b); sctx.fillRect(0, H - b, W, b);
    const gr = sctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,' + (0.85 * k).toFixed(3) + ')');
    sctx.fillStyle = gr; sctx.fillRect(0, 0, W, H);
  }
  jeu.versEcran = versEcran;

  // Impact frame : noir total, combattants en blanc, entailles en rouge. Les silhouettes sont dessinées normalement
  // dans une toile à part, puis « peintes » en blanc (source-in) : ça marche pour tout sprite, sans version dédiée.
  function impactFrame(g, cx, cy) {
    const s = sctxSil;
    s.setTransform(HD, 0, 0, HD, 0, 0); s.imageSmoothingEnabled = false;
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, VW + 2, VH + 2);
    for (const c of FX.impactCibles) {
      if (c === jeu.J) G.Joueur.dessiner(c, s, cx, cy, false);
      else if (c === jeu.boss) G.Boss.dessiner(c, s, cx, cy, 0);
      else if (c && c.D) G.Ennemis.dessiner(c, s, cx, cy, 0);
    }
    s.globalCompositeOperation = 'source-in'; s.fillStyle = '#ffffff'; s.fillRect(0, 0, VW + 2, VH + 2);
    s.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000000'; g.fillRect(0, 0, VW + 2, VH + 2);
    g.drawImage(sil, 0, 0, VW + 2, VH + 2);
    for (const e of FX.entailles) { g.strokeStyle = '#ff2030'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.round(e.x0 - cx), Math.round(e.y0 - cy)); g.lineTo(Math.round(e.x1 - cx), Math.round(e.y1 - cy)); g.stroke(); }
  }

  // Lanterne du bourg, bougies de la cathédrale, braseros partout ailleurs
  function spriteLampe(A) { return A.style === 'bourg' ? S().objets.lampe : A.style === 'cathedrale' ? S().objets.bougies : S().objets.brasero; }

  function dessinerLame(g, cx, cy) {
    const J = jeu.J, A = J.attaque;
    if (!A || A.tir || A.fin || J.mort) return;
    const jeuL = S().lames[J.classe];
    if (!jeuL) return;
    const k = Math.min(2, Math.floor(A.t / A.dur * 3));
    const arc = jeuL[A.dir][k];
    const mx = J.x + J.w / 2, my = J.y + J.h / 2;
    let x = mx, y = my - 2;
    if (A.dir === 'cote') x += J.face * (J.classe === 'penitent' ? 12 : 9);
    else if (A.dir === 'haut') y = J.y - 2;
    else y = J.y + J.h + 1;
    if (J.ecrase) { y = J.y + J.h + 4; }
    g.drawImage(J.face < 0 ? arc.g : arc.d, Math.round(x - cx - arc.R), Math.round(y - cy - arc.R));
  }

  // ---------------------------------------------------------------- mode construction (lot « Construction des mondes »)
  // #construction-<cercle>-<graine> : pas d'ennemis, héros invulnérable, le quadrillage de l'explorateur par-dessus
  // (cases V<ligne>-H<colonne>), les cases à problème en rouge, les endroits atteignables pointés en vert.
  // Touche Art : se téléporter au problème suivant. Même graine que outils/explorer.js.
  jeu.modeConstruction = function (zone, graine) {
    jeu.construction = { i: -1 };
    jeu.classe = 'chasseur'; jeu.J = G.Joueur.creer('chasseur');
    jeu.echos = 0; jeu.echosTotal = 0; jeu.tues = 0; jeu.morts = 0; jeu.temps = 0; jeu.comboMax = 0; jeu.exvoto = {};
    jeu.graine = graine;
    chargerZone(zone);
    jeu.construction.r = G.Explorateur.analyser(jeu.niv);
    console.log('Construction, cercle ' + zone + ', graine ' + graine + ' : ' + (jeu.construction.r.problemes.map(p => 'problème case ' + p.case + ' : ' + p.texte).join(' ; ') || 'aucun problème'));
  };
  function majConstruction() {
    const C = jeu.construction, J = jeu.J;
    J.invuln = Math.max(J.invuln, 0.5); J.ferveur = 0;
    if (G.Entree.prendre('art', 0.2) && C.r.problemes.length) {
      C.i = (C.i + 1) % C.r.problemes.length;
      const p = C.r.problemes[C.i];
      G.Joueur.placer(J, p.x * T + 8, (p.y + 1) * T);
      G.UI.annonce('CASE ' + p.case, p.texte, 'cloche', 4);
    }
  }
  function dessinerConstruction(g, cx, cy) {
    const C = jeu.construction, r = C.r, E = G.Explorateur, cw = E.CASE_W * T, ch = E.CASE_H * T, niv = jeu.niv;
    if (!r) return;
    // endroits atteignables (vert) et culs-de-sac (orange), dans le champ seulement
    const x0 = Math.max(0, Math.floor(cx / T)), x1 = Math.min(niv.w - 1, Math.ceil((cx + VW) / T)), y0 = Math.max(0, Math.floor(cy / T)), y1 = Math.min(niv.h - 1, Math.ceil((cy + VH) / T));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const k = ty * niv.w + tx;
      if (!r.atteints.has(k)) continue;
      g.fillStyle = r.sortants.has(k) ? 'rgba(90,255,140,0.55)' : 'rgba(255,160,40,0.8)';
      g.fillRect(Math.round(tx * T + 7 - cx), Math.round(ty * T + 12 - cy), 2, 2);
    }
    for (const p of r.problemes) {
      const bx = Math.floor(p.x / E.CASE_W) * cw - cx, by = Math.floor(p.y / E.CASE_H) * ch - cy;
      g.fillStyle = 'rgba(255,40,60,0.18)'; g.fillRect(Math.round(bx), Math.round(by), cw, ch);
      g.fillStyle = '#ff4d58'; g.fillRect(Math.round(p.x * T + 4 - cx), Math.round(p.y * T + 2 - cy), 8, 8);
    }
    g.fillStyle = 'rgba(255,255,255,0.25)';
    for (let x = Math.floor(cx / cw) * cw; x < cx + VW; x += cw) g.fillRect(Math.round(x - cx), 0, 1, VH + 2);
    for (let y = Math.floor(cy / ch) * ch; y < cy + VH; y += ch) g.fillRect(0, Math.round(y - cy), VW + 2, 1);
    for (let x = Math.floor(cx / cw) * cw; x < cx + VW; x += cw) for (let y = Math.floor(cy / ch) * ch; y < cy + VH; y += ch)
      G.Pixel.texte(g, E.nomCase(x / T, y / T), Math.round(x - cx + 2), Math.round(y - cy + 2), 'rgba(255,255,255,0.6)', 'g');
    const J = jeu.J, ici = E.nomCase(Math.floor((J.x + J.w / 2) / T), Math.floor((J.y + J.h - 1) / T));
    G.Pixel.texte(g, 'CONSTRUCTION  ' + ici + '  PROBLÈMES : ' + r.problemes.length + '  ART : SUIVANT', 6 + marges.g, VH - 12, r.problemes.length ? '#ff8a5a' : '#8dffc8', 'g');
  }

  // ---------------------------------------------------------------- interface en jeu (pixel art)
  // Un cœur de 7 × 6 pixels, rempli par quarts dans l'ordre : bas gauche, haut gauche, haut droit, bas droit.
  const COEUR = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
  function dessinerCoeurs(g, J, x0, y0) {
    const n = Math.ceil(J.vieMax), parLigne = 10;
    const plein = J.envers ? ['#5fb8c0', '#c6efe9'] : ['#b5182d', '#ff5a5a'];
    const dernier = J.vie <= 1 && Math.sin(jeu.t * 10) > 0;
    for (let i = 0; i < n; i++) {
      const cx = x0 + (i % parLigne) * 9, cy = y0 + Math.floor(i / parLigne) * 8;
      const quarts = Math.round(U.clamp(J.vie - i, 0, 1) * 4);
      const riposte = J.riposte > 0 && J.riposteT > 0 && i === Math.floor(J.vie + 0.001) && quarts < 4;
      // contour
      g.fillStyle = riposte && Math.sin(jeu.t * 16) > 0 ? '#ffb070' : '#0b0810';
      for (let y = -1; y <= 6; y++) for (let x = -1; x <= 7; x++) {
        const dedans = (xx, yy) => yy >= 0 && yy < 6 && xx >= 0 && xx < 7 && COEUR[yy][xx] === '#';
        if (!dedans(x, y) && (dedans(x - 1, y) || dedans(x + 1, y) || dedans(x, y - 1) || dedans(x, y + 1))) g.fillRect(cx + x, cy + y, 1, 1);
      }
      for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) {
        if (COEUR[y][x] !== '#') continue;
        const q = x <= 3 ? (y >= 3 ? 0 : 1) : (y < 3 ? 2 : 3);
        g.fillStyle = q < quarts ? (y === 1 && x > 0 && x < 3 ? (dernier ? '#ffffff' : plein[1]) : plein[0]) : '#2a1018';
        g.fillRect(cx + x, cy + y, 1, 1);
      }
    }
    return Math.ceil(n / parLigne) * 8 - 2;
  }
  function hud(g) {
    const J = jeu.J;
    const x0 = 6 + marges.g, y0 = 5 + marges.h;
    // vie : des cœurs (v3), dix par ligne ; la riposte possible brille sur le cœur suivant
    const h = dessinerCoeurs(g, J, x0, y0);
    // ferveur : trois perles
    for (let i = 0; i < 3; i++) {
      const px = x0 + i * 13, py = y0 + h + 4, rempli = U.clamp((J.ferveur - i * 33.4) / 33.4, 0, 1);
      g.fillStyle = '#0b0810'; g.fillRect(px - 1, py - 1, 12, 5);
      g.fillStyle = '#2a2233'; g.fillRect(px, py, 10, 3);
      g.fillStyle = rempli >= 1 ? (Math.sin(jeu.t * 8) > 0 ? '#fff6d8' : '#f3d48e') : '#9a7430';
      g.fillRect(px, py, Math.round(10 * rempli), 3);
    }
    // fioles
    const fv = S().objets.fiole;
    for (let i = 0; i < J.fiolesMax; i++) {
      g.globalAlpha = i < J.fioles ? 1 : 0.25;
      g.drawImage(fv.d, x0 + 42 + i * 7, y0 + h + 1);
    }
    g.globalAlpha = 1;
    // lot 17 : jauge d'élan, un segment par palier, sous la Ferveur
    jaugeElan(g, J, x0, y0 + h + 11);
    // échos
    const ex = VW - 30 - marges.d, txt = U.format(jeu.echos).replace(/ /g, ' ');
    G.Pixel.texte(g, txt, ex, y0, '#efe7d8', 'd');
    g.fillStyle = '#ff4d58'; g.fillRect(ex + 2, y0 + 2, 3, 3); g.fillRect(ex + 3, y0 + 1, 1, 1);
    // combo
    if (jeu.combo >= 3) {
      const k = Math.min(1, jeu.comboT / 0.6);
      g.globalAlpha = k;
      const c = jeu.combo >= 50 ? '#ff4d58' : jeu.combo >= 10 ? '#ffd27a' : '#efe7d8';
      G.Pixel.texte(g, '×' + jeu.combo, VW - 30 - marges.d, y0 + 10, c, 'd', 2);
      let nom = '';
      for (const p of PALIERS) if (jeu.combo >= p[0]) { nom = p[1]; break; }
      if (nom) G.Pixel.texte(g, nom, VW - 30 - marges.d, y0 + 26, c, 'd');
      g.fillStyle = c; g.fillRect(VW - 30 - marges.d - Math.round(30 * jeu.comboT / 2.4), y0 + 34, Math.round(30 * jeu.comboT / 2.4), 1);
      g.globalAlpha = 1;
    }
    // rang de style (sous le combo)
    G.Style.dessiner(g, VW - 30 - marges.d, y0 + 40, jeu.t);
    // Envers
    if (J.envers) G.Pixel.texte(g, 'ÂMES ' + J.ames + '/' + J.mods.ames, VW / 2, y0, '#9ff6ff', 'c');
  }

  function jaugeElan(g, J, x, y) {
    const P = G.Joueur, p = P.palier(J), n = J.elanMax, c = P.COUL_PALIERS[p] || '#ffffff';
    const L = 7; // largeur d'un segment
    g.fillStyle = '#0b0810'; g.fillRect(x - 1, y - 1, n * (L + 1) + 1, 5);
    for (let i = 0; i < n; i++) {
      const px = x + i * (L + 1), rempli = U.clamp(J.elan - 1 - i, 0, 1);
      g.fillStyle = i >= 5 ? '#3a1a33' : '#2a2233'; g.fillRect(px, y, L, 3);
      if (rempli > 0) { g.fillStyle = rempli >= 1 ? c : '#6a5f78'; g.fillRect(px, y, Math.max(1, Math.round(L * rempli)), 3); }
    }
    const pulse = p >= 5 && Math.sin(jeu.t * 14) > 0;
    G.Pixel.texte(g, '×' + p, x + n * (L + 1) + 3, y - 2, pulse ? '#ffffff' : c);
    // 4.4.0 : le chrono de l'élan 5 tenu (doré quand il bat le record de la classe)
    if (p >= 5 && jeu.elanSerie >= 0.5) {
      const rec = ((jeu.recordsDebut || {}).elan) || 0, s = (Math.floor(jeu.elanSerie * 10) / 10).toFixed(1).replace('.', ',') + ' SEC';
      G.Pixel.texte(g, s, x + n * (L + 1) + 14, y - 2, rec && jeu.elanSerie > rec ? '#ffd27a' : '#c8bca4');
    }
  }

  // ---------------------------------------------------------------- boucle
  let avant = performance.now(), acc = 0;
  const PAS = 1 / 120;
  function boucle(maintenant) {
    requestAnimationFrame(boucle);
    let dt = (maintenant - avant) / 1000; avant = maintenant;
    if (dt > 0.1) dt = 0.1;
    if (dt <= 0) return;
    G.Entree.lire();
    if (jeu.etat === 'jeu' && G.Entree.prendre('pause', 0.2)) G.UI.pause(true); // en cinématique, Échap passe la scène (cinematique.js)
    if (jeu.etat === 'jeu' || jeu.etat === 'mort' || jeu.etat === 'relique' || jeu.etat === 'fin' || jeu.etat === 'cine') {
      const vrai = dt;
      if (FX.impactT > 0) FX.impactT -= vrai; // en temps réel : l'image reste même pendant l'arrêt sur image
      const V = jeu.etat === 'cine' ? 1 : G.Reglages.vitesse(); // lot 15 : le monde tourne plus vite
      dt *= FX.ralenti * V;
      if (FX.arret > 0) { FX.arret -= vrai; dt = 0; }
      if (jeu.etat === 'jeu' || jeu.etat === 'mort') {
        acc += dt;
        let n = 0;
        while (acc >= PAS && n < 14) { maj(PAS); acc -= PAS; n++; }
      } else if (jeu.etat === 'cine') { jeu.t += dt; G.Cinematique.maj(jeu, dt); }
      FX.maj(vrai * (FX.arret > 0 ? 0.15 : FX.ralenti) * V, jeu.niv);
      majCamera(vrai);
      rendu(vrai);
      G.UI.majBoss(jeu.boss);
      G.UI.majBoutons(jeu.J);
    } else if (jeu.etat === 'titre' || jeu.etat === 'menu') {
      renduTitre(dt);
    } else if ((jeu.etat === 'pause' || jeu.etat === 'autel') && jeu.niv) {
      rendu(0);
    }
  }

  // Écran titre : le bourg sous la lune, sans héros
  const titre = { x: 0 };
  function renduTitre(dt) {
    if (jeu.zone !== 1) jeu.zone = 1;
    assurerFonds();
    titre.x += dt * 14;
    const g = bctx; g.setTransform(HD, 0, 0, HD, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(fonds.ciel, 0, 0);
    for (const c of fonds.couches) {
      const larg = c.c.width;
      let ox = -((titre.x * c.f * 2) % larg); if (ox > 0) ox -= larg;
      for (let x = Math.round(ox); x < VW + 2; x += larg) g.drawImage(c.c, x, Math.round(VH + 2 - c.c.height + 40 * c.fy));
    }
    g.globalAlpha = 0.4;
    const b = fonds.brume;
    for (let x = -((titre.x * 1.5) % b.width) - b.width; x < VW + 2; x += b.width) g.drawImage(b, Math.round(x), Math.round(VH * 0.62));
    g.globalAlpha = 1;
    if (FX.ambianceType !== 'pluie') FX.preparerAmbiance(1, VW, VH);
    FX.dessinerAmbiance(g, dt, VW + 2, VH + 2, 0, 0, 0);
    g.drawImage(vignette, 0, 0);
    sctx.drawImage(buf, 0, 0, (VW + 2) * HD, (VH + 2) * HD, 0, 0, (VW + 2) * echelle, (VH + 2) * echelle);
  }

  jeu.demarrer = function () {
    dimensionner();
    requestAnimationFrame(t => { avant = t; boucle(t); });
  };
  jeu.dimensionner = dimensionner;
})(window.G);
