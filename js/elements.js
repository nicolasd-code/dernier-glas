/*
 * Le Dernier Glas : les éléments interactifs du monde (v2).
 *
 *  ZONES CALMES  départ et sanctuaires : aucun ennemi n'y entre, aucun coup n'y porte, la musique s'apaise.
 *  AUTELS (A)    « communier » : dépenser ses échos pour monter en rang (rpg.js, écran dans interface.js).
 *  STÈLES (N)    inscriptions (récit), lues en s'approchant.
 *  TÉMOINS (V)   un mourant qui parle tant qu'on reste près de lui, puis s'éteint en laissant une fiole.
 *  PIÈGES        jets de flammes (J), broyeurs (X), pics rétractables (R, tuile 6 gérée par monde.js).
 *                Chaque piège s'annonce avant de frapper ; tous blessent aussi les ennemis (on peut s'en servir).
 *  EX-VOTO (v3)  trois par cercle, posés sur les hauteurs par monde.js ; on les ramasse en les touchant. Quatre
 *                ex-voto donnent un cœur de plus (jeu.js). Les énigmes de la v2 ont été retirées (playtest : le rythme).
 *
 * Interface avec jeu.js : preparer(jeu) au chargement d'un cercle, maj(jeu, dt) à chaque pas, dessiner(jeu, g, cx, cy,
 * couche) au rendu (couche 0 avant l'obscurité, 1 émissif), lumieres(jeu, trou) pour percer l'obscurité.
 * Aucun état global : tout vit dans jeu.el (recréé à chaque cercle) et dans la sauvegarde (ex-voto ramassés).
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T, FX = G.Effets, E = G.Entree;

  // ---------------------------------------------------------------- préparation
  function preparer(jeu) {
    const niv = jeu.niv, R = G.Recit;
    const el = (jeu.el = { autels: [], steles: [], temoins: [], jets: [], broyeurs: [], exvoto: [], calmes: [], autelProche: null, hautAvant: false, calmeAvant: null, sanctuairesVus: new Set() });
    // zones calmes : rectangles en pixels
    for (const m of niv.morceaux) if (m.calme) el.calmes.push({ m, x0: m.x0 * T, x1: (m.x0 + m.w) * T, y0: m.oy * T, y1: (m.oy + m.h) * T });
    let iStele = 0;
    for (const o of niv.objets) {
      switch (o.type) {
        case 'A': el.autels.push({ x: o.x, y: o.y, m: o.m, ph: Math.random() * 6 }); break;
        case 'N': el.steles.push({ x: o.x, y: o.y, m: o.m, i: iStele++, lue: false }); break;
        case 'V': el.temoins.push({ x: o.x, y: o.y, m: o.m, ligne: -1, t: 0, eteint: false }); break;
        case 'J': el.jets.push({ x: o.x, y: o.y, ph: (o.x * 0.013) % 3, etat: 'repos' }); break;
        case 'X': el.broyeurs.push(creerBroyeur(niv, o)); break;
        case 'O': el.exvoto.push({ x: o.x, y: o.y, i: o.i, ph: Math.random() * 6, pris: ((jeu.exvoto || {})[jeu.zone] || []).includes(o.i) }); break;
        default: break;
      }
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
    if (s.m.calme && s.m.id === 'sanctuaire') return G.Recit.sanctuaire.autel;
    const L = G.Recit.steles[jeu.zone] || [];
    return L[s.i % L.length] || '';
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
    // ---- ex-voto : on les ramasse en passant dessus (ou en les traversant d'une ruée)
    for (const v of el.exvoto) {
      if (v.pris || !proche(J, v.x, v.y - 6, 12, 22)) continue;
      v.pris = true;
      FX.ames(v.x, v.y - 10, 26, '#f3d48e'); FX.lumiere(v.x, v.y - 10, 90, 1, 0.5, '#f3d48e'); FX.anneau(v.x, v.y - 10, 3, 26, 0.3, '#fff6d8');
      G.Son.jouer('relique'); E.vibre(30);
      G.Style.ajouter(jeu, 'exvoto', v.x, v.y - 10);
      jeu.ramasserExvoto(v.i);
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
      // ex-voto : un cœur d'argent percé d'une flamme, qui flotte et luit (on doit le voir de loin)
      for (const v of el.exvoto) {
        if (v.pris) continue;
        const y = v.y - 12 + Math.round(Math.sin(t * 2.4 + v.ph) * 2), x = v.x;
        g.globalAlpha = 0.45 + 0.2 * Math.sin(t * 4 + v.ph); g.drawImage(G.Sprites.lueur(16, '#f3d48e'), Math.round(x - cx - 16), Math.round(y - cy - 16)); g.globalAlpha = 1;
        const C = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
        for (let yy = 0; yy < 6; yy++) for (let xx = 0; xx < 7; xx++) if (C[yy][xx] === '#') P(x - 3 + xx, y - 2 + yy, 1, 1, yy < 2 && xx < 3 ? '#ffffff' : (xx + yy) % 3 ? '#d8d4e0' : '#9a96a8');
        P(x, y - 5 - (Math.sin(t * 12 + v.ph) > 0 ? 1 : 0), 1, 2, '#ffd27a'); P(x, y - 3, 1, 1, '#ff8a2a');
      }
    }
  }

  // Lumières ajoutées à l'obscurité : trou(x, y, rayon, intensité)
  function lumieres(jeu, trou) {
    const el = jeu.el;
    if (!el) return;
    for (const a of el.autels) trou(a.x, a.y - 16, 48, 0.8);
    for (const s of el.steles) trou(s.x, s.y - 12, 28, 0.45);
    for (const j of el.jets) if (j.etat === 'flamme') trou(j.x, j.y - 24, 48, 0.9);
    for (const v of el.exvoto) if (!v.pris) trou(v.x, v.y - 12, 40, 0.8);
  }

  G.Elements = { preparer, maj, dessiner, lumieres, dansCalme };
})(window.G);
