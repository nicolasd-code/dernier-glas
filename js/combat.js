/*
 * Le Dernier Glas : le combat. Coups du héros (côté, haut, bas avec rebond), Arts de classe, projectiles des deux
 * camps, ondes de choc, explosions (qui blessent aussi les ennemis : les réactions en chaîne sont voulues),
 * mises à mort, échos de sang (le score, attiré vers le héros) et fioles.
 * Ressenti d'impact : arrêt sur image court, éclair blanc sur l'ennemi, recul, gerbe de sang, secousse, vibration.
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, FX = G.Effets, E = G.Entree;

  // ---------------------------------------------------------------- coups du héros
  function frapper(J, jeu) {
    const D = J.D;
    let dir = E.haut ? 'haut' : (E.bas && !J.sol) ? 'bas' : 'cote';
    J.attaqueCd = D.cadence;
    if (D.tir) { // la Saignée tire
      let dx = E.x, dy = E.y;
      if (Math.hypot(dx, dy) < 0.5) { dx = J.face; dy = 0; }
      const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      dx = Math.cos(a); dy = Math.sin(a);
      if (J.sol && dy > 0.1) { dy = 0; dx = J.face; }
      if (Math.abs(dx) > 0.1) J.face = dx > 0 ? 1 : -1;
      const ox = J.x + J.w / 2 + dx * 8, oy = J.y + 8 + dy * 8;
      tirer(jeu, ox, oy, dx * 340, dy * 340, 'dard', 'j', D.degats * G.Joueur.puissance(J), 0.42);
      if (dy > 0.5 && !J.sol) J.vy = Math.min(J.vy * 0.3, 10);
      J.attaque = { t: 0, dur: 0.12, dir: dy < -0.5 ? 'haut' : dy > 0.5 ? 'bas' : 'cote', id: 0, fin: false, tir: true };
      G.Son.jouer('dard');
      FX.lumiere(ox, oy, 20, 0.6, 0.08);
      return;
    }
    J.comboT > 0 ? J.combo = (J.combo + 1) % 3 : J.combo = 0;
    J.comboT = 0.55;
    const fort = J.classe === 'chasseur' && J.combo === 2;
    J.attaque = { t: 0, dur: D.cadence * 0.95 + (fort ? 0.04 : 0), dir, id: G.Joueur.nouvelId(), fin: false, touches: new Set(), fort };
    if (fort) J.attaqueCd += 0.06;
    if (J.classe === 'penitent' && dir === 'bas') { J.ecrase = true; J.attaque = { t: 0, dur: 9, dir: 'bas', id: G.Joueur.nouvelId(), fin: false, touches: new Set() }; G.Son.jouer('lameLourde'); return; }
    G.Son.jouer(J.classe === 'penitent' ? 'lameLourde' : 'lame', fort ? 0.7 : undefined);
    if (J.sol && dir === 'cote') J.vx += J.face * (J.classe === 'penitent' ? 40 : 70);
  }

  function boiteAttaque(J) {
    const A = J.attaque, cx = J.x + J.w / 2, cy = J.y + J.h / 2;
    const [pw, ph] = J.D.portee || [30, 26];
    if (A.dir === 'haut') return [cx - ph / 2 - 2, J.y - pw + 4, ph + 4, pw];
    if (A.dir === 'bas') return [cx - ph / 2, J.y + J.h - 6, ph, pw - 2];
    return J.face > 0 ? [cx + 2, cy - ph / 2 - 2, pw, ph] : [cx - 2 - pw, cy - ph / 2 - 2, pw, ph];
  }

  function majAttaque(J, dt, jeu) {
    const A = J.attaque;
    if (!A) return;
    A.t += dt;
    if (A.t >= A.dur || A.fin) { J.attaque = null; return; }
    if (A.tir) return;
    const actif = J.ecrase || (A.t >= A.dur * 0.18 && A.t <= A.dur * 0.75);
    if (!actif) return;
    const [bx, by, bw, bh] = J.ecrase ? [J.x - 4, J.y + J.h - 4, J.w + 8, 12] : boiteAttaque(J);
    let rebond = false;
    const deg = J.D.degats * G.Joueur.puissance(J) * (A.fort ? 1.6 : 1);
    for (const e of jeu.ennemis) {
      if (e.mort || A.touches.has(e)) continue;
      if (!U.chevauche(bx, by, bw, bh, e.x, e.y, e.w, e.h)) continue;
      A.touches.add(e);
      const dirX = A.dir === 'cote' ? J.face : Math.sign(e.x + e.w / 2 - (J.x + J.w / 2)) || J.face;
      // la pelle de la Fossoyeuse soulève l'ennemi un coup latéral sur deux (on enchaîne alors en l'air)
      const souleve = J.classe === 'fossoyeuse' && A.dir === 'cote' && A.id % 2 === 0;
      toucher(jeu, e, J.ecrase ? deg * 1.2 : deg, dirX, { vertical: souleve ? 'haut' : A.dir, fort: A.fort, deDos: A.dir === 'bas' });
      if (A.dir === 'bas') rebond = true;
    }
    if (jeu.boss && !jeu.boss.mort && !A.touches.has(jeu.boss)) {
      const b = jeu.boss;
      for (const r of G.Boss.boites(b)) if (U.chevauche(bx, by, bw, bh, r[0], r[1], r[2], r[3])) {
        A.touches.add(b); G.Boss.toucher(jeu, b, deg, J.face); J.vx -= J.face * 40; if (A.dir === 'bas') rebond = true; break;
      }
    }
    // projectiles ennemis : on peut les renvoyer d'un coup
    for (const p of jeu.projectiles) {
      if (p.camp !== 'e' || p.mort || !p.cassable) continue;
      if (U.chevauche(bx, by, bw, bh, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2)) {
        p.mort = true; FX.etincelles(p.x, p.y, 8, '#ffffff'); G.Son.jouer('bouclier'); FX.arreter(0.03);
        if (A.dir === 'bas') rebond = true;
        J.ferveur = Math.min(100, J.ferveur + 3);
      }
    }
    // rebond sur les pics
    if (A.dir === 'bas' && !rebond) {
      const x0 = Math.floor(bx / T), x1 = Math.floor((bx + bw) / T), y0 = Math.floor(by / T), y1 = Math.floor((by + bh) / T);
      for (let ty = y0; ty <= y1 && !rebond; ty++) for (let tx = x0; tx <= x1; tx++) if (jeu.niv.brut(tx, ty) === 3) { rebond = true; FX.etincelles(tx * T + 8, ty * T + 8, 6, '#ffffff'); G.Son.jouer('bouclier'); break; }
    }
    if (rebond) {
      if (J.ecrase) { J.ecrase = false; ecrasement(J, jeu, true); }
      G.Joueur.rebondir(J);
    }
  }

  // ---------------------------------------------------------------- traversée : la ruée fend ce qu'elle croise
  // v3 : la ruée est l'attaque principale.
  //  - boîte LARGE (playtest : « trop précis, surtout en l'air ») : 10 px autour au sol, 16 px en l'air, plus 12 px
  //    devant, dans le sens de la ruée ;
  //  - chaîne : J.etape vaut 1 (Coupure), 2 (Revers : entaille dans l'autre sens) ou 3 (Estoc : arrêt sur image,
  //    gros dégâts, gros recul). L'étape avance quand on relance une ruée peu après une ruée qui a touché ;
  //  - ruée droit vers le bas : rebond (pogo) sur le premier ennemi touché ;
  //  - un bouclier de face pare la ruée (sauf Pénitent, talent Brise-garde, ruée vers le bas) : on rebondit en arrière.
  const DEG_RUEE = 18;
  const ETAPES = [null, { nom: null, mult: 1, angle: -0.55, long: 16 }, { nom: 'REVERS', mult: 1.25, angle: 0.55, long: 18 }, { nom: 'ESTOC', mult: 2, angle: 0, long: 30 }];
  function boiteRuee(J) {
    const air = !J.sol || J.rueeDy !== 0, m = air ? 16 : 10, av = 12;
    let bx = J.x - m, by = J.y - m, bw = J.w + 2 * m, bh = J.h + 2 * m;
    if (J.rueeDx > 0) bw += av; else if (J.rueeDx < 0) { bx -= av; bw += av; }
    if (J.rueeDy > 0) bh += av; else if (J.rueeDy < 0) { by -= av; bh += av; }
    return [bx, by, bw, bh];
  }
  function traverser(J, jeu) {
    const [bx, by, bw, bh] = boiteRuee(J);
    const col = G.Joueur.couleurRuee(J), et = ETAPES[J.etape || 1];
    const pogo = J.rueeDy > 0.9;
    const fendre = (cx, cy) => {
      // entaille orientée selon l'étape : Coupure et Revers se croisent, l'Estoc est un long trait droit
      const a = Math.atan2(J.rueeDy, J.rueeDx || J.face) + et.angle * (J.rueeDx < 0 ? -1 : 1), l = et.long;
      const ux = Math.cos(a), uy = Math.sin(a);
      FX.entaille(cx - ux * l, cy - uy * l, cx + ux * l, cy + uy * l, col, J.etape === 3 ? 0.3 : 0.22);
      if (J.classe === 'chasseur') FX.entaille(cx - uy * l * 0.6, cy + ux * l * 0.6, cx + uy * l * 0.6, cy - ux * l * 0.6, '#ffffff', 0.12); // en X
      else if (J.classe === 'saignee') FX.sang(cx, cy, J.face, 12, 0.7);
      else if (J.classe === 'penitent') { FX.lumiere(cx, cy, 56, 1, 0.22, col); for (let k = 0; k < 3; k++) FX.particule(cx + (k - 1) * 6, cy, 0, -300, 0.2, '#fff2c8', 1, FX.EMIS); }
      else if (J.classe === 'fossoyeuse') for (let k = 0; k < 5; k++) FX.particule(cx, cy, (Math.random() - 0.5) * 80, -40 - Math.random() * 60, 0.7, '#8dffc8', 1, FX.EMIS | FX.MONTE);
      FX.etincelles(cx, cy, 10, '#ffffff', 0.8);
      FX.lumiere(cx, cy, 40, 0.9, 0.18, col);
      J.coupeT = 0.12;
      // la ruée est rendue : on enchaîne ; la chaîne passera à l'étape suivante
      G.Joueur.recharger(J); J.rueeCd = 0; J.chaineTouche = true;
      J.rueeT = Math.max(J.rueeT, 0.05);
      if (J.D.suspension) J.suspenduT = J.D.suspension;  // la Saignée reste en l'air
      G.Son.jouer('lame', J.etape === 3 ? 0.8 : J.etape === 2 ? 1.15 : 1.3); G.Son.jouer('touche', 0.8);
    };
    const deg = (DEG_RUEE + J.mods.rueeBlesse) * G.Joueur.puissance(J) * et.mult;
    const opts = { ruee: true, art: !!J.D.briseGarde, vertical: pogo ? 'bas' : J.rueeDy < -0.5 ? 'haut' : null, fort: J.etape === 3 };
    let premier = J.rueeTouches.size === 0;
    for (const e of jeu.ennemis) {
      if (e.mort || J.rueeTouches.has(e)) continue;
      if (!U.chevauche(bx, by, bw, bh, e.x, e.y, e.w, e.h)) continue;
      J.rueeTouches.add(e);
      const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
      if (toucher(jeu, e, deg, J.face, opts) === false) {
        // paré par un bouclier : la ruée s'arrête net et le héros est repoussé
        J.rueeT = 0; J.vx = -J.face * 200; J.vy = Math.min(J.vy, -120); J.chaineTouche = false;
        return;
      }
      fendre(cx, cy);
      if (!e.mort) { e.etourdi = Math.max(e.etourdi, J.etape === 3 ? 0.8 : 0.45); e.alerte = 0; if (e.etat === 'armer') e.etat = 'repos'; if (J.etape === 3 && !e.D.fixe) e.vx = J.face * 260; }
      if (premier && et.nom) {
        FX.texte(et.nom, cx, e.y - 12, J.etape === 3 ? '#ffd27a' : '#efe7d8', 0.6);
        G.Style.ajouter(jeu, J.etape === 3 ? 'estoc' : 'revers', cx, cy);
        if (J.etape === 3) { FX.impact(0.08, [J, e]); FX.arreter(0.09); FX.secouer(7); E.vibre(45); }
      }
      premier = false;
      // pogo : la ruée vers le bas rebondit sur le premier ennemi
      if (pogo) { J.rueeT = 0; G.Joueur.rebondir(J); G.Style.ajouter(jeu, 'pogo', cx, cy); return; }
      // plusieurs ennemis dans la même ruée : impact frame (le monde s'efface, seuls restent le héros et ses victimes)
      if (J.rueeTouches.size === 2) { FX.texte('DOUBLE TRAVERSÉE', cx, e.y - 10, '#ffd27a', 0.9); FX.impact(0.07, [J, ...J.rueeTouches]); FX.arreter(0.07); }
      else if (J.rueeTouches.size >= 3) { FX.texte('MASSACRE', cx, e.y - 10, '#ff4d58', 1); FX.impact(0.1, [J, ...J.rueeTouches]); FX.arreter(0.1); FX.secouer(8); if (J.rueeTouches.size === 3) G.Style.ajouter(jeu, 'massacre', cx, cy); }
      else if (e.mort) FX.impact(0.045, [J, e]);
    }
    const b = jeu.boss;
    if (b && !b.mort && !J.rueeTouches.has(b)) for (const r of G.Boss.boites(b)) if (U.chevauche(bx, by, bw, bh, r[0], r[1], r[2], r[3])) {
      J.rueeTouches.add(b); fendre(r[0] + r[2] / 2, r[1] + r[3] / 2); G.Boss.toucher(jeu, b, deg, J.face);
      if (pogo) { J.rueeT = 0; G.Joueur.rebondir(J); }
      break;
    }
    // la ruée casse aussi les projectiles ennemis qu'elle croise (plus de frappe pour les renvoyer)
    for (const p of jeu.projectiles) {
      if (p.camp !== 'e' || p.mort || !p.cassable) continue;
      if (U.chevauche(bx, by, bw, bh, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2)) { p.mort = true; FX.etincelles(p.x, p.y, 8, '#ffffff'); G.Son.jouer('bouclier'); J.ferveur = Math.min(100, J.ferveur + 3); }
    }
  }

  // ---------------------------------------------------------------- toucher, tuer
  function toucher(jeu, e, deg, dirX, opts) {
    opts = opts || {};
    const J = jeu.J;
    const [ex, ey] = [e.x + e.w / 2, e.y + e.h / 2];
    // bouclier du Porte-Cloche : de face, il pare (sauf coup d'en haut, Art ou ennemi brisé)
    if (e.D.bouclier && !opts.art && !opts.pietine && opts.vertical !== 'bas' && e.etourdi <= 0 && e.etat !== 'repos' && e.etat !== 'frappe' && !G.RPG.a(J, 'briseGarde') && !J.D.briseGarde && G.Joueur.palier(J) < 3) { // lot 17 : dès le palier 3, la vitesse brise la garde
      const deFace = (J.x + J.w / 2 - ex) * e.face > 0;
      if (deFace) {
        FX.etincelles(ex + e.face * 8, ey, 10, '#ffd27a'); G.Son.jouer('bouclier'); FX.arreter(0.04); FX.secouer(2);
        J.vx = -dirX * 160; e.vx = dirX * 40;
        return false;
      }
    }
    let d = deg;
    if (e.brise > 0 && !opts.art) { d *= 3.2; e.brise = 0; FX.texte('VISCÉRAL', ex, e.y - 6, '#ff4d58', 0.9); FX.sang(ex, ey, dirX, 40, 1.4); FX.arreter(0.14); FX.secouer(9); G.Son.jouer('tue'); E.vibre(60); FX.impact(0.06, [J, e]); G.Style.ajouter(jeu, 'visceral', ex, ey); }
    // talent Exécution (Force 3) : l'ennemi affaibli meurt d'un coup
    if (G.RPG.a(J, 'execution') && !e.D.fixe && e.vie - d > 0 && e.vie - d <= e.vieMax * 0.15) { d = e.vie; FX.texte('EXÉCUTION', ex, e.y - 8, '#ff4d58', 0.9); FX.sang(ex, ey, dirX, 30, 1.3); G.Style.ajouter(jeu, 'execution', ex, ey); }
    e.vie -= d;
    e.flash = 0.09;
    if (G.Reglages.lire('afficherDegats')) FX.texte(String(Math.round(d)), ex + (Math.random() - 0.5) * 8, e.y - 2, d >= 30 ? '#ffd27a' : '#efe7d8', 0.5);
    G.Joueur.aTouche(J, d);
    jeu.ajouterCombo(1);
    // style : les coups de l'Art et des pièges sont comptés ailleurs (à l'Art lancé, à la mise à mort)
    const cle = opts.piege || opts.pietine ? null : opts.ruee ? 'ruee' : opts.art ? null : J.sol ? 'frappe' : 'aerien';
    if (cle) G.Style.ajouter(jeu, cle, ex, ey);
    const recul = e.D.fixe ? 0 : (opts.fort ? 1.6 : 1) * (e.type === 'porteCloche' ? 0.35 : 1);
    if (!e.D.fixe) {
      e.vx = dirX * 150 * recul;
      if (opts.vertical === 'haut') e.vy = -200;
      else if (!e.D.vole) e.vy = Math.min(e.vy, -60 * recul);
      else e.vy += (opts.vertical === 'bas' ? 120 : -40);
    }
    if (e.etat === 'armer' && opts.fort) { e.etat = 'repos'; e.t = 0.5; }
    FX.sang(ex, ey, dirX, 10 + Math.round(d / 2));
    FX.etincelles(ex - dirX * 3, ey, 4, '#ffffff', 0.6);
    G.Son.jouer('touche');
    FX.arreter(opts.ruee ? 0.035 : opts.fort ? 0.07 : 0.045);
    FX.secouer(opts.fort ? 4 : 2.5);
    E.vibre(14);
    if (e.vie <= 0) tuer(jeu, e, dirX);
    return true;
  }

  function tuer(jeu, e, dirX, silencieux) {
    if (e.mort) return;
    e.mort = true;
    const [ex, ey] = [e.x + e.w / 2, e.y + e.h / 2];
    const J = jeu.J;
    jeu.vus.add(e.type);
    if (!silencieux) {
      FX.sang(ex, ey, dirX || 0, 36, 1.2);
      FX.sang(ex, ey, 0, 14, 0.8);
      FX.lambeaux(ex, ey, dirX || 0, 7);
      FX.geyser(ex, ey - 2, -(dirX || 0) * 0.5, e.elite ? 1.2 : 0.7, e.elite ? 110 : 65); // lot 15 : la plaie pulse
      FX.arreter(0.08); FX.secouer(5); G.Son.jouer('tue'); E.vibre(30);
      FX.lumiere(ex, ey, 36, 0.7, 0.2, '#ff4d58');
    }
    // style de la mise à mort : piège > ruée > en l'air > au sol
    G.Style.ajouter(jeu, e.piegeT > 0 ? 'piege' : J.rueeT > 0 ? 'tueRuee' : !J.sol ? 'tueAerien' : 'tue', ex, ey);
    bainDeSang(jeu, e, ex, ey);
    // lot 17 : chaque mise à mort nourrit l'élan ; lot 15 : le sang éclabousse le héros s'il est près
    G.Joueur.gagnerElan(J, G.Joueur.ELAN.TUE);
    // lot 20 : trois mises à mort coup sur coup, le héros le fait savoir
    J.serie = J.serieT > 0 ? (J.serie || 0) + 1 : 1; J.serieT = 1.5;
    if (J.serie === 3 || J.serie === 8) G.Joueur.crier(J, 'tuerie');
    if (U.dist2(ex, ey, J.x + J.w / 2, J.y + J.h / 2) < 70 * 70) J.sang = Math.min(1, J.sang + (e.elite ? 0.3 : 0.14));
    if (e.type === 'pelerin') { exploser(jeu, e); return; }
    if (J.envers) { J.ames++; FX.ames(ex, ey, 10, '#9ff6ff'); if (J.ames >= J.mods.ames) jeu.remonter(); }
    if (J.mods.vol) G.Joueur.soigner(J, J.mods.vol);
    if (J.D.ferveurMort) J.ferveur = Math.min(100, J.ferveur + J.D.ferveurMort * J.rpg.ferveur); // la Fossoyeuse récolte
    jeu.tues++;
    // échos de sang
    const n = Math.round(e.D.echos * (e.elite ? 2.5 : 1));
    semerEchos(jeu, ex, ey, n);
    if ((e.elite && Math.random() < 0.9) || Math.random() < 0.07) poserFiole(jeu, ex, ey);
  }

  // Bain de sang (Ultrakill) : tuer au contact soigne. Le jeu pousse à rester dans la mêlée, pas à reculer.
  // Portée 56 px ; soin : un quart de cœur (un demi pour un ennemi d'élite). Pas dans l'Envers (on y vit d'âmes).
  const PORTEE_BAIN = 56;
  function bainDeSang(jeu, e, ex, ey) {
    const J = jeu.J;
    if (J.mort || J.envers) return;
    const d2 = U.dist2(ex, ey, J.x + J.w / 2, J.y + J.h / 2);
    if (d2 > PORTEE_BAIN * PORTEE_BAIN) return;
    const soin = e.elite ? 0.5 : 0.25;
    if (J.vie < J.vieMax) {
      G.Joueur.soigner(J, soin);
      // le sang « remonte » vers le héros
      const jx = J.x + J.w / 2, jy = J.y + J.h / 2;
      for (let k = 0; k < 10; k++) FX.particule(ex + (Math.random() - 0.5) * 8, ey + (Math.random() - 0.5) * 8, (jx - ex) * 3 + (Math.random() - 0.5) * 60, (jy - ey) * 3 - 30, 0.32, k & 1 ? '#ff4d58' : '#c42a3a', 1, FX.EMIS);
      G.Style.ajouter(jeu, 'bainDeSang');
    }
    FX.eclabousser(d2 < 26 * 26 ? 5 : 2);
  }

  function exploser(jeu, e) {
    e.mort = true;
    G.Style.ajouter(jeu, 'explose', e.x, e.y);
    const ex = e.x + e.w / 2, ey = e.y + e.h / 2, r = 44;
    FX.explosion(ex, ey, r); G.Son.jouer('explose'); E.vibre(60);
    const J = jeu.J;
    if (U.dist2(ex, ey, J.x + J.w / 2, J.y + J.h / 2) < r * r) G.Joueur.blesser(J, e.deg, ex, jeu);
    for (const o of jeu.ennemis) if (!o.mort && o !== e && U.dist2(ex, ey, o.x + o.w / 2, o.y + o.h / 2) < r * r) toucher(jeu, o, 40, Math.sign(o.x - ex) || 1, { art: true });
    if (jeu.boss && !jeu.boss.mort) for (const b of G.Boss.boites(jeu.boss)) if (U.chevauche(ex - r, ey - r, r * 2, r * 2, b[0], b[1], b[2], b[3])) { G.Boss.toucher(jeu, jeu.boss, 40, 1); break; }
    semerEchos(jeu, ex, ey, e.D.echos);
    jeu.tues++;
  }

  // ---------------------------------------------------------------- Arts
  // ---------------------------------------------------------------- lot 18 : le Hurlement
  // L'Art se lance en pleine course, sans ralentir : le héros hurle, ce qui le colle est renversé et une onde de choc
  // part devant lui, plus vite que lui, d'autant plus large et violente que l'élan est haut. Elle étourdit, brise les
  // boucliers (c'est un Art) et les projectiles. Chaque classe garde sa touche :
  //   Chasseur : le tromblon part dans le cri (gerbe de plombs) et brise qui prend son élan ;
  //   Saignée : le sang des ennemis traversés éclate et la soigne ; Pénitent : l'onde rebondit deux fois sur les murs ;
  //   Fossoyeuse : les morts jaillissent du sol tout le long de l'onde.
  const COUL_HURLEMENT = { chasseur: '#ffd27a', saignee: '#ff4d58', penitent: '#f3d48e', fossoyeuse: '#8dffc8' };
  const INCASSABLES = new Set(['main', 'rayon', 'anneauGlas', 'clocheTombe', 'marque', 'hurlement']);
  function art(J, jeu) {
    const cx = J.x + J.w / 2, cy = J.y + J.h / 2, pal = G.Joueur.palier(J), k = 1 + 0.22 * (pal - 1);
    J.artT = 0.28; J.hurleSoin = 0;
    const deg = G.Joueur.puissance(J) * G.RPG.multArt(J), coul = COUL_HURLEMENT[J.classe] || '#ffffff';
    G.Style.ajouter(jeu, 'art', cx, cy);
    G.Son.jouer('hurlement'); FX.secouer(5 + pal); FX.arreter(0.04); E.vibre(30 + pal * 6);
    FX.anneau(cx, cy, 4, 32 * k, 0.3, coul); FX.anneau(cx, cy, 2, 20 * k, 0.2, '#ffffff'); FX.lumiere(cx, cy, 70 * k, 0.9, 0.25, coul);
    // autour du héros : ce qui le colle est renversé
    const R = 24 * k;
    for (const e of jeu.ennemis) if (!e.mort && U.dist2(cx, cy, e.x + e.w / 2, e.y + e.h / 2) < R * R) frapperHurlement(jeu, J, e, 14 * deg, Math.sign(e.x + e.w / 2 - cx) || J.face, k);
    // devant : l'onde, toujours plus rapide que le héros
    const v = (Math.sign(J.vx) === J.face ? Math.abs(J.vx) : 0) + 320;
    const vie = 0.42 + 0.04 * pal;
    jeu.projectiles.push({ type: 'hurlement', x: cx + J.face * 10, y: cy, vx: J.face * v, vy: 0, r: 9 * k, h: 30 * k, k, vie, vie0: vie, deg: 22 * deg, camp: 'j', art: true, touches: new Set(), classe: J.classe, coul, rebonds: J.classe === 'penitent' ? 2 : 0, semis: 0 });
    if (J.classe === 'chasseur') {
      G.Son.jouer('tir');
      const bx = cx + J.face * 10, by = J.y + 9;
      FX.lumiere(bx, by, 60, 1, 0.12, '#ffd27a');
      for (let n = 0; n < 9; n++) tirer(jeu, bx, by, J.face * (420 + Math.random() * 260) + J.vx, (Math.random() - 0.5) * 170, 'plomb', 'j', 7 * deg, 0.24);
    }
    if (pal >= 4) FX.texte('HAAAAA', cx, J.y - 14, coul, 0.5);
  }
  function frapperHurlement(jeu, J, e, d, dir, k) {
    const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
    const elan = e.etat === 'armer' || e.etat === 'meche';
    toucher(jeu, e, d, dir, { art: true, fort: true });
    if (J.classe === 'saignee') {
      FX.sang(ex, ey, dir, 28, 1.4);
      if ((J.hurleSoin || 0) < 1.5) { G.Joueur.soigner(J, 0.25); J.hurleSoin = (J.hurleSoin || 0) + 0.25; FX.ames(ex, ey, 4, '#ff4d58'); }
    }
    if (e.mort) return;
    e.etourdi = Math.max(e.etourdi || 0, 0.9); e.alerte = 0;
    if (e.etat === 'meche') e.etat = 'patrouille';
    if (!e.D.fixe) { e.vx = dir * (200 + 40 * (k || 1)); if (!e.D.vole) e.vy = -170; }
    if (J.classe === 'chasseur' && elan) { e.brise = 1.6; e.etourdi = 1.6; FX.texte('BRISÉ', ex, e.y - 4, '#ffd27a', 0.8); }
  }
  function solSous(niv, x, y) {
    const tx = Math.floor(x / T);
    for (let yy = y; yy < y + 80; yy += 4) { const ty = Math.floor(yy / T); if (G.Monde.solide(niv, tx, ty) || niv.tuile(tx, ty) === 2) return ty * T; }
    return null;
  }
  function majHurlement(jeu, p, dt) {
    const niv = jeu.niv, J = jeu.J, d = Math.sign(p.vx) || 1;
    p.r += dt * 18 * p.k; p.h += dt * 30 * p.k;
    // un mur : l'onde s'y brise, sauf celle du Pénitent qui rebondit deux fois
    if (G.Monde.dansPierre(niv, p.x + d * p.r * 0.6, p.y)) {
      if (p.rebonds > 0) {
        p.rebonds--; p.vx = -p.vx; p.x -= d * 4; p.vie = Math.max(p.vie, p.vie0 * 0.75); p.touches.clear();
        FX.etincelles(p.x, p.y, 12, p.coul); FX.anneau(p.x, p.y, 2, 16, 0.18, p.coul); G.Son.jouer('bouclier');
      } else { p.mort = true; FX.poussiere(p.x, p.y, 8, -d); FX.etincelles(p.x, p.y, 6, p.coul); return; }
    }
    if (Math.random() < 0.6) FX.particule(p.x - d * p.r * 0.5, p.y + (Math.random() - 0.5) * p.h, -p.vx * 0.15, (Math.random() - 0.5) * 30, 0.2, p.coul, 1, FX.EMIS);
    // Fossoyeuse : les morts jaillissent du sol sur le passage
    if (p.classe === 'fossoyeuse') {
      p.semis -= Math.abs(p.vx) * dt;
      if (p.semis <= 0) {
        p.semis = 26;
        const sol = solSous(niv, p.x, p.y);
        if (sol !== null) { jeu.projectiles.push({ x: p.x, y: sol - 16, vx: 0, vy: 0, r: 8, h: 32, vie: 0.3, vie0: 0.3, deg: p.deg * 0.5, camp: 'j', type: 'os', touches: new Set(), art: true, cloue: 1.2 }); FX.poussiere(p.x, sol, 4, d, '#5a4636'); }
      }
    }
    const hx = p.x - p.r, hy = p.y - p.h / 2, hw = p.r * 2, hh = p.h;
    // les projectiles ennemis se brisent dans l'onde
    for (const q of jeu.projectiles) if (q.camp === 'e' && !q.mort && !q.persiste && !INCASSABLES.has(q.type) && U.chevauche(hx, hy, hw, hh, q.x - q.r, q.y - q.r, q.r * 2, q.r * 2)) { q.mort = true; FX.etincelles(q.x, q.y, 6, '#ffffff'); }
    for (const e of jeu.ennemis) if (!e.mort && !p.touches.has(e) && U.chevauche(hx, hy, hw, hh, e.x, e.y, e.w, e.h)) { p.touches.add(e); frapperHurlement(jeu, J, e, p.deg, d, p.k); }
    const b = jeu.boss;
    if (b && !b.mort && !p.touches.has(b)) for (const r of G.Boss.boites(b)) if (U.chevauche(hx, hy, hw, hh, r[0], r[1], r[2], r[3])) { p.touches.add(b); G.Boss.toucher(jeu, b, p.deg * 1.2, d); if (p.classe === 'chasseur' && b.elan && G.Boss.briser) G.Boss.briser(jeu, b); break; }
  }

  function ecrasement(J, jeu, enLAir) {
    const cx = J.x + J.w / 2, sol = J.y + J.h;
    G.Son.jouer('ecrase'); FX.secouer(9); FX.arreter(0.06); E.vibre(45);
    FX.poussiere(cx, sol, 18, 0); FX.anneau(cx, sol, 2, 36, 0.25, '#f3d48e'); FX.lumiere(cx, sol, 50, 0.8, 0.2, '#f3d48e');
    const deg = 18 * G.Joueur.puissance(J);
    for (const e of jeu.ennemis) if (!e.mort && Math.abs(e.x + e.w / 2 - cx) < 40 && Math.abs(e.y + e.h - sol) < 26) { toucher(jeu, e, deg, Math.sign(e.x - J.x) || 1, { art: true }); if (!e.mort) { e.vy = -220; } }
    if (!enLAir) { onde(jeu, cx, sol, 1, 'j', 14 * G.Joueur.puissance(J)); onde(jeu, cx, sol, -1, 'j', 14 * G.Joueur.puissance(J)); }
  }

  // ---------------------------------------------------------------- projectiles
  function tirer(jeu, x, y, vx, vy, type, camp, deg, vie) {
    const p = { x, y, vx, vy, r: type === 'feu' ? 4 : 3, vie: vie || 4, vie0: vie || 4, deg, camp, type, touches: new Set(), cassable: type === 'larme' || type === 'feu' };
    jeu.projectiles.push(p);
    return p;
  }
  function onde(jeu, x, y, dir, camp, deg) {
    jeu.projectiles.push({ x: x + dir * 6, y: y - 6, vx: dir * 210, vy: 0, r: 6, h: 12, vie: 0.45, vie0: 0.45, deg, camp, type: 'onde', touches: new Set(), sol: y });
  }

  function majProjectiles(jeu, dt) {
    const J = jeu.J, niv = jeu.niv;
    for (const p of jeu.projectiles) {
      if (p.mort) continue;
      p.vie -= dt;
      if (p.vie <= 0) { p.mort = true; if (p.type === 'dard') FX.sang(p.x, p.y, 0, 3, 0.4); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === 'larme') p.vy += 40 * dt;
      if (p.type === 'hurlement') { majHurlement(jeu, p, dt); continue; }
      if (p.type === 'onde') {
        // l'onde suit le sol et meurt contre un mur ou au bord du vide
        const tx = Math.floor((p.x + Math.sign(p.vx) * 4) / T), ty = Math.floor((p.sol - 4) / T);
        if (G.Monde.solide(niv, tx, ty) || !G.Monde.solide(niv, tx, Math.floor((p.sol + 2) / T)) && niv.tuile(tx, Math.floor((p.sol + 2) / T)) !== 2) { p.mort = true; continue; }
        if (Math.random() < 0.6) FX.poussiere(p.x, p.sol, 1, Math.sign(p.vx), p.camp === 'j' ? '#f3d48e' : '#8a7f98');
      } else if (p.type !== 'colonne' && p.type !== 'os' && p.type !== 'main' && p.type !== 'marque' && p.type !== 'anneauGlas' && p.type !== 'clocheTombe' && !p.traverse && G.Monde.dansPierre(niv, p.x, p.y)) {
        p.mort = true; FX.etincelles(p.x, p.y, 5, p.type === 'dard' ? '#ff4d58' : '#ffd27a'); continue;
      }
      if (p.type === 'clocheTombe') {
        p.vy += 900 * dt;
        if (G.Monde.dansPierre(niv, p.x, p.y + 8)) { p.mort = true; FX.poussiere(p.x, p.y + 8, 12, 0); FX.secouer(4); G.Son.jouer('choc'); G.Son.cloche(330, 0.08, 1.5); }
      }
      if (p.camp === 'n' || p.type === 'anneauGlas') continue;
      const hx = p.x - p.r, hy = p.h ? p.y - p.h / 2 : p.y - p.r, hw = p.r * 2, hh = p.h || p.r * 2;
      if (p.camp === 'e') {
        if (p.actif === false) continue;
        if (U.chevauche(hx, hy, hw, hh, J.x, J.y, J.w, J.h)) { G.Joueur.blesser(J, p.deg, p.x - p.vx, jeu); if (p.type !== 'onde' && p.type !== 'main' && p.type !== 'rayon' && !p.persiste) p.mort = true; }
      } else {
        for (const e of jeu.ennemis) {
          if (e.mort || p.touches.has(e)) continue;
          if (U.chevauche(hx, hy, hw, hh, e.x, e.y, e.w, e.h)) {
            p.touches.add(e);
            toucher(jeu, e, p.deg, Math.sign(p.vx) || (e.x > p.x ? 1 : -1), { art: p.art, deDos: true, vertical: p.vy > 100 ? 'bas' : undefined });
            if (p.cloue && !e.mort) { e.etourdi = Math.max(e.etourdi || 0, p.cloue); e.vx = 0; }
            if (p.type === 'dard' || p.type === 'plomb') { p.mort = true; break; }
          }
        }
        if (!p.mort && jeu.boss && !jeu.boss.mort && !p.touches.has(jeu.boss)) {
          for (const r of G.Boss.boites(jeu.boss)) if (U.chevauche(hx, hy, hw, hh, r[0], r[1], r[2], r[3])) { p.touches.add(jeu.boss); G.Boss.toucher(jeu, jeu.boss, p.deg, Math.sign(p.vx) || 1); if (p.type === 'dard' || p.type === 'plomb') p.mort = true; break; }
        }
      }
    }
    U.purger(jeu.projectiles);
  }

  function dessinerProjectiles(jeu, ctx, cx, cy) {
    for (const p of jeu.projectiles) {
      const x = Math.round(p.x - cx), y = Math.round(p.y - cy);
      switch (p.type) {
        case 'dard':
          ctx.fillStyle = '#ff4d58'; ctx.fillRect(x - 2, y - 1, 4, 3); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(x - 1, y, 2, 1);
          ctx.fillStyle = '#b5182d'; ctx.fillRect(Math.round(x - p.vx * 0.012), Math.round(y - p.vy * 0.012), 2, 2);
          break;
        case 'plomb':
          ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.fillStyle = '#9a7430'; ctx.fillRect(Math.round(x - p.vx * 0.01), y, 1, 1);
          break;
        case 'hurlement': { // trois arcs de son, le premier blanc
          const a = p.vie / p.vie0, d = Math.sign(p.vx) || 1;
          ctx.globalAlpha = Math.min(1, a * 1.6);
          for (let n = 0; n < 3; n++) {
            const r = p.h / 2 - n * 4 * p.k;
            if (r <= 2) break;
            ctx.fillStyle = n === 0 ? '#ffffff' : p.coul;
            for (let i = -Math.floor(r); i <= r; i++) ctx.fillRect(Math.round(x - n * 5 * d + d * Math.sqrt(Math.max(0, r * r - i * i)) * 0.45), Math.round(y + i), 2, 1);
          }
          ctx.globalAlpha = 1;
          break;
        }
        case 'larme':
          ctx.fillStyle = '#e4b4ff'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2);
          break;
        case 'feu':
          ctx.fillStyle = '#ff8a2a'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2);
          if (Math.random() < 0.5) FX.particule(p.x, p.y, (Math.random() - 0.5) * 30, -20, 0.25, '#ff8a2a', 1, FX.EMIS);
          break;
        case 'onde': {
          const k = p.vie / p.vie0, hgt = Math.round(4 + 8 * k);
          ctx.fillStyle = p.camp === 'j' ? '#f3d48e' : '#c8bca4';
          ctx.globalAlpha = 0.4 + 0.6 * k;
          for (let i = 0; i < 3; i++) ctx.fillRect(x - Math.sign(p.vx) * i * 3, Math.round(p.sol - cy) - hgt + i * 2, 2, hgt - i * 2);
          ctx.globalAlpha = 1;
          break;
        }
        case 'colonne': {
          const k = p.vie / p.vie0;
          ctx.globalAlpha = Math.min(1, k * 2);
          ctx.fillStyle = '#e2b85c'; ctx.fillRect(x - 5, y - 24, 10, 48);
          ctx.fillStyle = '#fff6d8'; ctx.fillRect(x - 2, y - 24, 4, 48);
          for (let i = 0; i < 48; i += 6) { ctx.fillStyle = '#9a7430'; ctx.fillRect(x - 6, y - 24 + i, 12, 2); }
          ctx.globalAlpha = 1;
          break;
        }
        case 'os': { // ossements qui jaillissent puis retombent dans la terre
          const k = p.vie / p.vie0, hgt = Math.round(32 * Math.min(1, (1 - k) * 4) * Math.min(1, k * 3)), base = y + 16;
          for (let i = -1; i <= 1; i++) {
            const hh = Math.max(0, hgt - Math.abs(i) * 8);
            ctx.fillStyle = '#c8bca4'; ctx.fillRect(x + i * 4 - 1, base - hh, 3, hh);
            ctx.fillStyle = '#f3ead8'; ctx.fillRect(x + i * 4, base - hh, 1, hh);
            if (hh > 3) { ctx.fillStyle = '#f3ead8'; ctx.fillRect(x + i * 4 - 2, base - hh, 5, 2); }
          }
          break;
        }
        default: G.Boss && G.Boss.dessinerProjectile && G.Boss.dessinerProjectile(p, ctx, x, y);
      }
    }
  }

  // ---------------------------------------------------------------- butin
  function semerEchos(jeu, x, y, n) {
    const nb = Math.min(12, Math.max(2, Math.round(n / 3)));
    const val = n / nb;
    for (let i = 0; i < nb; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, s = 60 + Math.random() * 120;
      jeu.butins.push({ type: 'echo', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, val });
    }
  }
  function poserFiole(jeu, x, y) { jeu.butins.push({ type: 'fiole', x, y: y - 4, vx: 0, vy: -150, t: 0, sol: false }); }

  function majButins(jeu, dt) {
    const J = jeu.J, jx = J.x + J.w / 2, jy = J.y + J.h / 2;
    for (const b of jeu.butins) {
      b.t += dt;
      if (b.type === 'echo') {
        if (b.t < 0.35) { b.vx *= 1 - 3 * dt; b.vy += 300 * dt; b.vy *= 1 - 2 * dt; }
        else {
          const dx = jx - b.x, dy = jy - b.y, d = Math.hypot(dx, dy) || 1, v = 120 + b.t * 500;
          b.vx = dx / d * v; b.vy = dy / d * v;
          if (d < 8) { b.mort = true; jeu.ajouterEchos(b.val); G.Son.jouer('echo', Math.min(20, jeu.combo)); }
        }
        b.x += b.vx * dt; b.y += b.vy * dt;
      } else {
        if (!b.sol) { b.vy += 700 * dt; b.y += b.vy * dt; if (G.Monde.dansPierre(jeu.niv, b.x, b.y) || jeu.niv.tuile(Math.floor(b.x / T), Math.floor(b.y / T)) === 2) { b.y = Math.floor(b.y / T) * T; b.sol = true; } }
        if (b.y > jeu.niv.pxH) b.mort = true;
        if (Math.abs(jx - b.x) < 12 && Math.abs(jy - b.y) < 18 && b.t > 0.3) {
          if (J.fioles < J.fiolesMax) { J.fioles++; b.mort = true; G.Son.jouer('fiole'); FX.texte('+1 GNÔLE', b.x, b.y - 12, '#ff4d58', 1); }
          else if (J.vie < J.vieMax) { b.mort = true; G.Joueur.soigner(J, 1); G.Son.jouer('fiole'); FX.texte('+1 CŒUR', b.x, b.y - 12, '#ff4d58', 1); }
        }
      }
    }
    U.purger(jeu.butins);
  }
  function dessinerButins(jeu, ctx, cx, cy, t) {
    for (const b of jeu.butins) {
      const x = Math.round(b.x - cx), y = Math.round(b.y - cy);
      if (b.type === 'echo') { ctx.fillStyle = '#ff4d58'; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(x, y - 1, 1, 1); }
      else { const f = G.Sprites.objets.fiole; G.Pixel.dessiner(ctx, f, x, y + Math.round(Math.sin(t * 4) * 1.5) - 1, 1, 0); G.Pixel.dessiner(ctx, f, x, y + Math.round(Math.sin(t * 4) * 1.5) - 1, 1, 2); }
    }
  }

  G.Combat = { traverser, boiteRuee, frapper, majAttaque, boiteAttaque, toucher, tuer, exploser, art, ecrasement, tirer, onde, majProjectiles, dessinerProjectiles, semerEchos, poserFiole, majButins, dessinerButins };
})(window.G);
