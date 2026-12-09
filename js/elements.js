/*
 * Le Dernier Glas : les éléments interactifs du monde (v2).
 *
 *  ZONES CALMES  départ et sanctuaires : aucun ennemi n'y entre, aucun coup n'y porte, la musique s'apaise.
 *  AUTELS (A)    « communier » : dépenser ses échos pour monter en rang (rpg.js, écran dans interface.js).
 *  STÈLES (N)    inscriptions (récit), lues en s'approchant. Dans la salle de l'énigme, la stèle donne l'indice.
 *  TÉMOINS (V)   un mourant qui parle tant qu'on reste près de lui, puis s'éteint en laissant une fiole.
 *  PIÈGES        jets de flammes (J), broyeurs (X), pics rétractables (R, tuile 6 gérée par monde.js).
 *                Chaque piège s'annonce avant de frapper ; tous blessent aussi les ennemis (on peut s'en servir).
 *  ÉNIGME        trois clochettes (c) à frapper dans l'ordre, une herse (K), un reliquaire ($).
 *
 * Interface avec jeu.js : preparer(jeu) au chargement d'un cercle, maj(jeu, dt) à chaque pas, dessiner(jeu, g, cx, cy,
 * couche) au rendu (couche 0 avant l'obscurité, 1 émissif), lumieres(jeu, trou) pour percer l'obscurité.
 * Aucun état global : tout vit dans jeu.el (recréé à chaque cercle) et dans la sauvegarde (énigmes résolues).
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, FX = G.Effets, E = G.Entree;

  // ---------------------------------------------------------------- préparation
  function preparer(jeu) {
    const niv = jeu.niv, R = G.Recit;
    const el = (jeu.el = { autels: [], steles: [], temoins: [], jets: [], broyeurs: [], clochettes: [], reliquaires: [], calmes: [], enigme: null, autelProche: null, hautAvant: false, calmeAvant: null, sanctuairesVus: new Set() });
    // zones calmes : rectangles en pixels
    for (const m of niv.morceaux) if (m.calme) el.calmes.push({ m, x0: m.x0 * T, x1: (m.x0 + m.w) * T, y0: m.oy * T, y1: (m.oy + m.h) * T });
    let iStele = 0;
    const rngEnigme = U.alea(niv.graine ^ 0xc10c4e);
    for (const o of niv.objets) {
      switch (o.type) {
        case 'A': el.autels.push({ x: o.x, y: o.y, m: o.m, ph: Math.random() * 6 }); break;
        case 'N': el.steles.push({ x: o.x, y: o.y, m: o.m, i: iStele++, lue: false }); break;
        case 'V': el.temoins.push({ x: o.x, y: o.y, m: o.m, ligne: -1, t: 0, eteint: false }); break;
        case 'J': el.jets.push({ x: o.x, y: o.y, ph: (o.x * 0.013) % 3, etat: 'repos' }); break;
        case 'X': el.broyeurs.push(creerBroyeur(niv, o)); break;
        case 'c': el.clochettes.push({ x: o.x, y: o.y - T, m: o.m, cd: 0, balance: 0, allumee: false }); break;
        case '$': el.reliquaires.push({ x: o.x, y: o.y, m: o.m, ouvert: false }); break;
        default: break;
      }
    }
    // énigme : l'ordre des clochettes est tiré au sort (même graine = même ordre), la stèle de la salle le dit
    if (el.clochettes.length === 3) {
      const parHauteur = el.clochettes.slice().sort((a, b) => a.y - b.y); // 0 : la plus haute
      parHauteur.forEach((c, i) => { c.rangHauteur = i; c.note = [523, 392, 262][i]; });
      const ordre = U.melanger(rngEnigme, [0, 1, 2]);
      el.enigme = { m: el.clochettes[0].m, ordre, progres: 0, resolue: false, parHauteur };
      el.enigme.indice = R.enigme.indice(ordre.map(i => R.enigme.hauteurs[i]));
      if ((jeu.enigmesResolues || new Set()).has(jeu.zone)) resoudre(jeu, true);
    }
  }

  // Le broyeur tombe jusqu'au premier sol sous lui
  function creerBroyeur(niv, o) {
    let ty = Math.floor(o.y / T) + 1;
    while (ty < niv.h && niv.tuile(Math.floor(o.x / T), ty) === 0) ty++;
    return { x: o.x, y0: o.y, sol: ty * T, y: o.y, w: 22, h: 14, etat: 'attente', t: 0.6 + (o.x * 0.007) % 1.4 };
  }

  // ---------------------------------------------------------------- outils
  function dansCalme(jeu, x, y) {
    for (const c of jeu.el.calmes) if (x >= c.x0 && x < c.x1 && y >= c.y0 && y < c.y1) return c;
    return null;
  }
  const proche = (J, x, y, dx, dy) => Math.abs(J.x + J.w / 2 - x) < dx && Math.abs(J.y + J.h - y) < dy;
  function texteStele(jeu, s) {
    if (jeu.el.enigme && s.m === jeu.el.enigme.m) return jeu.el.enigme.indice;
    if (s.m.calme && s.m.id === 'sanctuaire') return G.Recit.sanctuaire.autel;
    const L = G.Recit.steles[jeu.zone] || [];
    return L[s.i % L.length] || '';
  }
  // Un coup du héros (frappe, ruée ou projectile) touche-t-il ce rectangle ?
  function frappe(jeu, x, y, w, h) {
    const J = jeu.J;
    if (J.attaque && !J.attaque.tir && !J.attaque.fin) { const b = G.Combat.boiteAttaque(J); if (U.chevauche(b[0], b[1], b[2], b[3], x, y, w, h)) return true; }
    if (J.rueeT > 0 && U.chevauche(J.x - 4, J.y - 2, J.w + 8, J.h + 4, x, y, w, h)) return true;
    for (const p of jeu.projectiles) if (p.camp === 'j' && !p.mort && U.chevauche(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, x, y, w, h)) { if (p.type === 'dard') p.mort = true; return true; }
    return false;
  }
  // Les pièges blessent tout le monde
  function blesserZone(jeu, x, y, w, h, deg) {
    const J = jeu.J;
    if (!J.mort && U.chevauche(x, y, w, h, J.x, J.y, J.w, J.h)) G.Joueur.blesser(J, deg, x + w / 2, jeu, 'piege');
    for (const e of jeu.ennemis) if (!e.mort && !e.D.vole && U.chevauche(x, y, w, h, e.x, e.y, e.w, e.h) && !(e.piegeT > 0)) {
      e.piegeT = 0.5; G.Combat.toucher(jeu, e, deg * 1.5, Math.sign(e.x + e.w / 2 - x - w / 2) || 1, { art: true, piege: true });
    }
  }

  // ---------------------------------------------------------------- mise à jour
  function maj(jeu, dt) {
    const el = jeu.el, J = jeu.J, niv = jeu.niv;
    if (!el) return;
    // ---- zones calmes
    const zc = J.mort ? null : dansCalme(jeu, J.x + J.w / 2, J.y + J.h / 2);
    jeu.calme = !!zc;
    if (zc !== el.calmeAvant) {
      if (zc) {
        G.Son.musique('calme');
        jeu.sauver(); // la progression est gardée dès qu'on pose le pied dans une zone calme
        if (zc.m.id === 'sanctuaire' && !el.sanctuairesVus.has(zc.m)) { el.sanctuairesVus.add(zc.m); G.UI.annonce(G.Recit.sanctuaire.titre, G.Recit.sanctuaire.sous, 'cloche', 4.5); }
      } else if (!jeu.boss) G.Son.musique(jeu.zone);
      el.calmeAvant = zc;
    }
    // aucun ennemi n'entre dans une zone calme : on le repousse vers le bord le plus proche
    for (const e of jeu.ennemis) {
      if (e.mort) continue;
      if (e.piegeT > 0) e.piegeT -= dt;
      const c = dansCalme(jeu, e.x + e.w / 2, e.y + e.h / 2);
      if (!c) continue;
      if (e.type === 'ombre') { e.mort = true; FX.ames(e.x + e.w / 2, e.y + e.h / 2, 8, '#9ff6ff'); continue; }
      const gauche = e.x + e.w / 2 - c.x0 < c.x1 - e.x - e.w / 2;
      e.x = gauche ? c.x0 - e.w - 1 : c.x1 + 1; e.vx = 0; e.face = gauche ? -1 : 1; e.aggro = false; e.etat = e.D.vole ? e.etat : 'patrouille';
    }
    for (const p of jeu.projectiles) if (p.camp === 'e' && !p.mort && dansCalme(jeu, p.x, p.y)) { p.mort = true; FX.etincelles(p.x, p.y, 4, '#ffd27a'); }

    // ---- autels : HAUT pour communier
    el.autelProche = null;
    for (const a of el.autels) if (proche(J, a.x, a.y, 22, 26) && !J.mort) el.autelProche = a;
    const haut = E.haut;
    if (el.autelProche && haut && !el.hautAvant && jeu.etat === 'jeu') { G.Son.jouer('relique'); G.UI.autel(); }
    el.hautAvant = haut;

    // ---- stèles
    for (const s of el.steles) {
      const cle = 'stele' + s.i;
      if (proche(J, s.x, s.y, 30, 40) && !J.mort) {
        G.Bulles.dire(cle, texteStele(jeu, s), s.x, s.y - 30, { style: 'inscription' });
        if (!s.lue) { s.lue = true; jeu.vus.add('stele:' + jeu.zone + ':' + (s.i % 3)); }
      } else G.Bulles.cacher(cle);
    }
    // ---- témoins : une réplique toutes les 3,6 s tant qu'on reste près
    jeu.el.temoins.forEach((v, i) => {
      const cle = 'temoin' + i, D = G.Recit.temoins[jeu.zone];
      if (v.eteint || !D) return;
      if (proche(J, v.x, v.y, 46, 40) && !J.mort) {
        v.t -= dt;
        if (v.t <= 0) {
          v.ligne++; v.t = 3.6;
          if (v.ligne >= D.lignes.length) {
            v.eteint = true; G.Bulles.cacher(cle); G.Combat.poserFiole(jeu, v.x, v.y - 8);
            FX.ames(v.x, v.y - 8, 16, '#b7abc3'); jeu.vus.add('temoin:' + jeu.zone);
            return;
          }
        }
        G.Bulles.dire(cle, D.lignes[v.ligne], v.x, v.y - 26, { nom: D.nom });
      } else { G.Bulles.cacher(cle); if (v.ligne >= 0) v.t = Math.min(v.t, 0.6); }
    });

    // ---- jets de flammes : repos 1,4 s → alerte 0,6 s (fumée, grésillement) → flamme 1 s
    for (const j of el.jets) {
      j.ph = (j.ph + dt) % 3;
      const avant = j.etat;
      j.etat = j.ph < 1.4 ? 'repos' : j.ph < 2 ? 'alerte' : 'flamme';
      if (j.etat === 'alerte' && Math.random() < 0.3) FX.poussiere(j.x, j.y - 2, 1, 0, '#5a5060');
      if (j.etat === 'flamme') {
        if (avant !== 'flamme') G.Son.jouer('feu');
        if (Math.random() < 0.8) FX.feu(j.x, j.y - 6 - Math.random() * 30, 2, 50);
        blesserZone(jeu, j.x - 6, j.y - 46, 12, 46, 16);
      }
    }
    // ---- broyeurs : attente → tremble (alerte) → chute → écrasé au sol → remonte
    for (const b of el.broyeurs) {
      b.t -= dt;
      if (b.etat === 'attente' && b.t <= 0) { b.etat = 'tremble'; b.t = 0.45; G.Son.jouer('elan'); }
      else if (b.etat === 'tremble' && b.t <= 0) { b.etat = 'chute'; b.v = 0; }
      else if (b.etat === 'chute') {
        b.v += 2200 * dt; b.y += b.v * dt;
        blesserZone(jeu, b.x - b.w / 2, b.y + 4, b.w, b.h - 4, 26);
        if (b.y + b.h >= b.sol) { b.y = b.sol - b.h; b.etat = 'sol'; b.t = 0.55; FX.secouer(5); FX.poussiere(b.x, b.sol, 12, 0); G.Son.jouer('choc'); FX.sang(b.x, b.sol - 2, 0, 0); }
      } else if (b.etat === 'sol' && b.t <= 0) b.etat = 'remonte';
      else if (b.etat === 'remonte') { b.y -= 60 * dt; if (b.y <= b.y0) { b.y = b.y0; b.etat = 'attente'; b.t = 1.3; } }
      // le broyeur est solide pour le héros quand il est en bas : on ne passe pas au travers
      if (b.etat === 'sol' && U.chevauche(b.x - b.w / 2, b.y, b.w, b.h, J.x, J.y, J.w, J.h)) J.x = J.x + J.w / 2 < b.x ? b.x - b.w / 2 - J.w : b.x + b.w / 2;
    }
    // ---- énigme
    const en = el.enigme;
    if (en && !en.resolue) for (const c of el.clochettes) {
      if (c.cd > 0) c.cd -= dt;
      c.balance *= Math.pow(0.02, dt);
      if (c.cd <= 0 && frappe(jeu, c.x - 6, c.y - 4, 12, 14)) {
        c.cd = 0.45; c.balance = 1;
        G.Son.cloche(c.note, 0.16, 2.5);
        if (en.ordre[en.progres] === c.rangHauteur) {
          c.allumee = true; en.progres++;
          FX.lumiere(c.x, c.y, 40, 0.9, 0.4, '#ffd27a');
          if (en.progres >= 3) resoudre(jeu, false);
        } else {
          en.progres = 0; for (const k of el.clochettes) k.allumee = false;
          G.Son.jouer('bouclier'); FX.texte(G.Recit.enigme.faux.toUpperCase(), c.x, c.y - 14, '#b7abc3', 1.2);
        }
      }
    } else if (en) for (const c of el.clochettes) c.balance *= Math.pow(0.02, dt);
    // ---- reliquaires (ouverts une fois l'énigme résolue)
    for (const r of el.reliquaires) if (!r.ouvert && en && en.resolue && proche(J, r.x, r.y, 14, 24)) ouvrirReliquaire(jeu, r);
  }

  function resoudre(jeu, silencieux) {
    const en = jeu.el.enigme;
    en.resolue = true; jeu.niv.herseOuverte = true;
    for (const c of jeu.el.clochettes) c.allumee = true;
    (jeu.enigmesResolues || (jeu.enigmesResolues = new Set())).add(jeu.zone);
    if (silencieux) { for (const r of jeu.el.reliquaires) r.ouvert = true; return; }
    G.Son.jouer('porte'); G.Son.cloche(392, 0.2, 4); FX.secouer(4);
    for (const h of jeu.niv.herses) FX.poussiere(h.x * T + 8, h.y * T + 8, 4, 0);
    G.UI.annonce(G.Recit.enigme.juste.toUpperCase(), '', 'cloche', 2.4);
  }
  function ouvrirReliquaire(jeu, r) {
    r.ouvert = true;
    const J = jeu.J, R = G.Recit;
    const dispo = R.reliques.filter(q => J.reliques.indexOf(q.id) < 0);
    FX.lumiere(r.x, r.y - 8, 90, 1, 0.6, '#ffd27a'); FX.ames(r.x, r.y - 8, 30, '#ffd27a'); G.Son.jouer('relique');
    if (dispo.length) {
      const q = dispo[Math.floor(Math.random() * dispo.length)];
      q.mod(J); J.reliques.push(q.id);
      G.UI.annonce(R.reliquaire.titre + ' : ' + q.nom.toUpperCase(), q.texte, 'cloche', 4);
    } else {
      const n = 150 + jeu.zone * 40; jeu.echos += n;
      G.UI.annonce(R.reliquaire.titre, R.reliquaire.echos(n), 'cloche', 3);
    }
  }

  // ---------------------------------------------------------------- rendu (pixels dessinés à la main, sans sprite)
  function dessiner(jeu, g, cx, cy, couche) {
    const el = jeu.el, niv = jeu.niv, t = jeu.t;
    if (!el) return;
    const P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x - cx), Math.round(y - cy), w, h); };
    if (couche === 0) {
      // pics rétractables : trous, pointes qui sortent (alerte), pointes sorties
      for (const r of niv.retractables) {
        const x = r.x * T, y = r.y * T + T;
        if (x - cx < -T || x - cx > g.canvas.width) continue;
        for (let k = 0; k < 4; k++) {
          P(x + k * 4 + 1, y - 1, 3, 1, '#0b0810');
          const hgt = r.etat === 'sortis' ? 7 : r.etat === 'alerte' ? 2 : 0;
          for (let j = 0; j < hgt; j++) P(x + k * 4 + 2 - (j < 3 ? 1 : 0), y - 1 - j, j < 3 ? 3 : 1, 1, j === hgt - 1 ? '#e0dccf' : '#9aa1b2');
        }
      }
      // herse : barreaux de fer (levée quand l'énigme est résolue)
      for (const h of niv.herses) {
        const ouverte = niv.herseOuverte, x = h.x * T, y = h.y * T - (ouverte ? T - 3 : 0);
        for (let k = 1; k < T; k += 3) P(x + k, y, 1, ouverte ? 3 : T, '#5a6072');
        P(x, y + (ouverte ? 2 : T - 2), T, 2, '#3f4451');
      }
      // autels : pierre, calice de sang
      for (const a of el.autels) { P(a.x - 9, a.y - 10, 18, 10, '#4a4258'); P(a.x - 11, a.y - 12, 22, 3, '#6e6280'); P(a.x - 3, a.y - 18, 6, 6, '#c29a5e'); P(a.x - 2, a.y - 17, 4, 2, '#b5182d'); P(a.x - 1, a.y - 12, 2, 2, '#86643a'); }
      // stèles : dalle gravée
      for (const s of el.steles) { P(s.x - 6, s.y - 20, 12, 20, '#534c5a'); P(s.x - 5, s.y - 21, 10, 1, '#7f7884'); for (let k = 0; k < 4; k++) P(s.x - 3, s.y - 16 + k * 4, 6, 1, '#302a35'); }
      // témoins : silhouette assise contre un mur
      for (const v of el.temoins) {
        const c = v.eteint ? '#2a2430' : '#6a503f';
        P(v.x - 5, v.y - 9, 10, 9, c); P(v.x - 3, v.y - 14, 6, 5, v.eteint ? '#3a3440' : '#c2a593'); P(v.x - 4, v.y - 15, 8, 2, c); P(v.x + 4, v.y - 3, 6, 3, c);
      }
      // jets : grille au sol
      for (const j of el.jets) { P(j.x - 6, j.y - 2, 12, 2, '#2a2430'); for (let k = -5; k < 6; k += 3) P(j.x + k, j.y - 2, 1, 2, j.etat === 'alerte' ? '#ff8a2a' : '#4a4f5e'); }
      // broyeurs : chaîne et bloc à dents
      for (const b of el.broyeurs) {
        const sx = b.etat === 'tremble' ? (Math.random() - 0.5) * 2 : 0;
        for (let y = b.y0 - 2; y < b.y; y += 3) P(b.x - 1, y, 2, 2, '#5a6072');
        P(b.x - b.w / 2 + sx, b.y, b.w, b.h - 3, '#3f4451'); P(b.x - b.w / 2 + sx, b.y, b.w, 2, '#6f7584');
        for (let k = 0; k < b.w; k += 4) P(b.x - b.w / 2 + sx + k + 1, b.y + b.h - 3, 2, 3, '#aab0bc');
      }
      // clochettes
      for (const c of el.clochettes) {
        const ang = Math.sin(t * 14) * 0.5 * c.balance, ox = Math.round(Math.sin(ang) * 6);
        for (let y = -10; y < 0; y += 2) P(c.x + Math.round(ox * (y + 10) / 10), c.y + y, 1, 1, '#5a6072');
        const coul = c.allumee ? '#f3d48e' : '#86643a';
        P(c.x - 3 + ox, c.y, 6, 2, coul); P(c.x - 4 + ox, c.y + 2, 8, 4, coul); P(c.x - 5 + ox, c.y + 6, 10, 1, coul); P(c.x + ox, c.y + 7, 1, 2, '#3a2719');
      }
      // reliquaires
      for (const r of el.reliquaires) { P(r.x - 7, r.y - 9, 14, 9, '#5e422b'); P(r.x - 7, r.y - (r.ouvert ? 13 : 10), 14, 2, '#8f6843'); P(r.x - 1, r.y - 7, 2, 3, '#e2b85c'); }
    } else {
      // émissif : flammes, braises des jets, autel qui luit, invite
      for (const j of el.jets) if (j.etat === 'flamme') for (let k = 0; k < 44; k += 2) {
        const l = 3 - Math.floor(k / 16) + (Math.random() < 0.3 ? 1 : 0);
        P(j.x - l + Math.round(Math.sin(t * 30 + k) * 1.5), j.y - 2 - k, l * 2, 2, k < 12 ? '#ffffff' : k < 28 ? '#ffd27a' : '#ff8a2a');
      }
      for (const a of el.autels) P(a.x - 1, a.y - 17 + Math.round(Math.sin(t * 3 + a.ph)), 2, 1, '#ff5a5a');
      if (el.autelProche) {
        const a = el.autelProche, prix = G.RPG.cout(jeu.J.profil.rang);
        g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 5);
        G.Pixel.texte(g, G.Recit.sanctuaire.invite, a.x - cx, a.y - cy - 34, '#f3d48e', 'c');
        G.Pixel.texte(g, U.format(prix) + ' ÉCHOS', a.x - cx, a.y - cy - 25, jeu.echos >= prix ? '#efe7d8' : '#b7abc3', 'c');
        g.globalAlpha = 1;
      }
      for (const c of el.clochettes) if (c.allumee) { g.globalAlpha = 0.5; g.drawImage(G.Sprites.lueur(16, '#ffd27a'), Math.round(c.x - cx - 16), Math.round(c.y + 4 - cy - 16)); g.globalAlpha = 1; }
      for (const r of el.reliquaires) if (!r.ouvert && el.enigme && el.enigme.resolue) P(r.x - 1, r.y - 7, 2, 3, '#fff6d8');
    }
  }

  // Lumières ajoutées à l'obscurité : trou(x, y, rayon, intensité)
  function lumieres(jeu, trou) {
    const el = jeu.el;
    if (!el) return;
    for (const a of el.autels) trou(a.x, a.y - 16, 48, 0.8);
    for (const s of el.steles) trou(s.x, s.y - 12, 28, 0.45);
    for (const j of el.jets) if (j.etat === 'flamme') trou(j.x, j.y - 24, 48, 0.9);
    for (const c of el.clochettes) if (c.allumee) trou(c.x, c.y, 30, 0.7);
  }

  G.Elements = { preparer, maj, dessiner, lumieres, dansCalme };
})(window.G);
