/*
 * Le Dernier Glas : effets. Particules (tableaux typés, aucune allocation en jeu), sang qui reste collé au décor,
 * lumières, secousses, arrêts sur image, ralentis, traînées de ruée, anneaux, textes de combo.
 * Les particules « émissives » sont dessinées après l'obscurité : elles brillent.
 */
(function (G) {
  'use strict';
  const U = G.util, T = G.T;
  const MAX = 3200; // lot 15 : plus de sang
  const px = new Float32Array(MAX), py = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX);
  const vie = new Float32Array(MAX), vie0 = new Float32Array(MAX), taille = new Uint8Array(MAX), coul = new Uint8Array(MAX), drap = new Uint8Array(MAX);
  let n = 0;
  const GRAV = 1, EMIS = 2, COLLE = 4, FROTTE = 8, MONTE = 16, CLIGNE = 32, GROS = 64;
  const COULEURS = [];
  const indexCoul = new Map();
  function ic(c) { let i = indexCoul.get(c); if (i === undefined) { i = COULEURS.length; COULEURS.push(c); indexCoul.set(c, i); } return i; }
  const SANG = ['#8a0d1e', '#b5182d', '#6a0a18', '#c42a3a', '#4e0712'].map(ic);

  const E = (G.Effets = {
    secousse: 0, arret: 0, ralenti: 1, ralentiT: 0, flashCoul: null, flashT: 0, flashT0: 0,
    lumieres: [], traines: [], entailles: [], anneaux: [], textes: [], ondes: [], ambiance: [], pluie: null,
    GRAV, EMIS, COLLE, FROTTE, MONTE
  });

  E.vider = function () { n = 0; E.taches.length = 0; E.geysers.length = 0; E.impactT = 0; E.lumieres.length = 0; E.traines.length = 0; E.entailles.length = 0; E.anneaux.length = 0; E.textes.length = 0; E.secousse = 0; E.arret = 0; E.ralenti = 1; E.ralentiT = 0; E.flashT = 0; };

  function ajouter(x, y, ax, ay, v, c, t, f) {
    let i;
    if (n < MAX) i = n++; else i = Math.floor(Math.random() * MAX);
    px[i] = x; py[i] = y; vx[i] = ax; vy[i] = ay; vie[i] = vie0[i] = v; coul[i] = c; taille[i] = t; drap[i] = f;
  }
  E.particule = (x, y, ax, ay, v, c, t, f) => ajouter(x, y, ax, ay, v, ic(c), t || 1, f || 0);

  // ---------------------------------------------------------------- recettes
  // Le nombre de gouttes suit le réglage « Sang » (sobre ×0,45, abondant ×2, carnage ×3,2, déluge ×5) : un seul point de réglage.
  E.sang = function (x, y, dir, nb, force) {
    force = force || 1;
    nb = Math.round(nb * G.Reglages.sang());
    for (let k = 0; k < nb; k++) {
      const a = (dir === 0 ? -Math.PI / 2 : dir > 0 ? -0.35 : Math.PI + 0.35) + (Math.random() - 0.5) * 1.6;
      const s = (60 + Math.random() * 200) * force;
      ajouter(x, y, Math.cos(a) * s, Math.sin(a) * s - 40, 0.6 + Math.random() * 0.9, SANG[k % SANG.length], Math.random() < 0.25 ? 2 : 1, GRAV | COLLE);
    }
  };
  // Geyser (lot 15) : une plaie qui pulse comme une artère pendant quelques dixièmes de seconde (mises à mort)
  E.geysers = [];
  E.geyser = function (x, y, dir, duree, debit) {
    if (G.Reglages.sang() < 1) return;
    E.geysers.push({ x, y, dir: dir || 0, t: duree || 0.7, t0: duree || 0.7, debit: (debit || 90) * Math.min(2, G.Reglages.sang() / 1.4), acc: 0 });
    if (E.geysers.length > 12) E.geysers.shift();
  };
  function majGeysers(dt) {
    for (const g of E.geysers) {
      g.t -= dt;
      const pouls = 0.35 + 0.65 * Math.max(0, Math.sin((g.t0 - g.t) * 26)); // battements du cœur, de plus en plus faibles
      g.acc += dt * g.debit * pouls * (g.t / g.t0 + 0.2);
      while (g.acc >= 1) {
        g.acc--;
        const a = -Math.PI / 2 + g.dir * 0.45 + (Math.random() - 0.5) * 0.5, s = 170 + Math.random() * 190;
        ajouter(g.x, g.y, Math.cos(a) * s, Math.sin(a) * s, 0.7 + Math.random() * 0.8, SANG[(Math.random() * SANG.length) | 0], Math.random() < 0.3 ? 2 : 1, GRAV | COLLE);
      }
    }
    if (E.geysers.length) E.geysers = E.geysers.filter(g => g.t > 0);
  }
  // Lambeaux : gros morceaux sombres qui retombent et laissent une large tache (mises à mort)
  const LAMBEAUX = ['#4e0712', '#6a0a18', '#8a0d1e', '#c2a593'].map(ic);
  E.lambeaux = function (x, y, dir, nb) {
    nb = Math.round(nb * Math.min(2, G.Reglages.sang()));
    for (let k = 0; k < nb; k++) {
      const a = -Math.PI / 2 + (dir || 0) * 0.7 + (Math.random() - 0.5) * 2, s = 90 + Math.random() * 170;
      ajouter(x, y, Math.cos(a) * s, Math.sin(a) * s - 60, 0.9 + Math.random() * 0.8, LAMBEAUX[k % 4 === 3 && Math.random() < 0.5 ? 3 : k % 3], 3, GRAV | COLLE | GROS);
    }
  };
  // Éclaboussures sur l'« objectif » : quelques taches à l'écran quand on tue au contact (pas en mode sobre)
  E.taches = [];
  E.eclabousser = function (force) {
    if (G.Reglages.sang() < 1) return;
    const n = Math.round(force * G.Reglages.sang());
    for (let k = 0; k < n; k++) {
      const bord = Math.random() < 0.5;
      // une tache = une goutte principale et quelques gouttelettes autour, tirées une fois pour toutes
      const r = 2 + Math.random() * 4, gouttes = [];
      for (let q = 0; q < 5 + r; q++) { const a = Math.random() * 6.28, d = r + 1 + Math.random() * r * 1.6; gouttes.push([Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d * 0.8), Math.random() < 0.3 ? 2 : 1]); }
      E.taches.push({ u: bord ? Math.random() : Math.random() < 0.5 ? Math.random() * 0.12 : 0.88 + Math.random() * 0.12, v: bord ? (Math.random() < 0.5 ? Math.random() * 0.15 : 0.85 + Math.random() * 0.15) : Math.random(), r, gouttes, t: 1.6 + Math.random(), t0: 2.6, c: SANG[k % SANG.length] });
    }
    if (E.taches.length > 40) E.taches.splice(0, E.taches.length - 40);
  };
  E.dessinerTaches = function (ctx, vw, vh) {
    for (const t of E.taches) {
      const x = Math.round(t.u * vw), y = Math.round(t.v * vh), k = Math.min(1, t.t / 0.8);
      ctx.globalAlpha = 0.7 * k; ctx.fillStyle = COULEURS[t.c];
      const r = Math.round(t.r);
      for (let dy = -r; dy <= r; dy++) { const q = Math.round(Math.sqrt(r * r - dy * dy)); ctx.fillRect(x - q, y + dy, q * 2 + 1, 1); }
      for (const g of t.gouttes) ctx.fillRect(x + g[0], y + g[1], g[2], g[2]);
      ctx.fillRect(x - 1, y + r - 1, 2, Math.round((1 - k) * 10) + 2); // la tache coule
    }
    ctx.globalAlpha = 1;
  };
  // Impact frame : quelques images noires où seuls les combattants restent, en silhouettes blanches
  // (ruées qui traversent plusieurs ennemis, coups viscéraux). Coupée avec les flashs (accessibilité).
  E.impactT = 0; E.impactCibles = [];
  E.impact = function (t, cibles) {
    if (!G.Reglages.lire('flashs')) return;
    E.impactT = Math.max(E.impactT, t); E.impactCibles = cibles;
  };

  E.etincelles = function (x, y, nb, c, force) {
    const k0 = ic(c || '#ffd27a');
    for (let k = 0; k < nb; k++) { const a = Math.random() * Math.PI * 2, s = (80 + Math.random() * 220) * (force || 1); ajouter(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.15 + Math.random() * 0.25, k0, 1, EMIS | FROTTE); }
  };
  E.poussiere = function (x, y, nb, dir, c) {
    const k0 = ic(c || '#6a6070');
    for (let k = 0; k < nb; k++) ajouter(x + (Math.random() - 0.5) * 8, y - Math.random() * 3, (dir || (Math.random() - 0.5)) * (20 + Math.random() * 70), -10 - Math.random() * 40, 0.25 + Math.random() * 0.3, k0, Math.random() < 0.3 ? 2 : 1, FROTTE);
  };
  E.debris = function (x, y, zone) {
    const c = ic(G.Decor.AMBIANCES[zone].pierre.clair);
    for (let k = 0; k < 10; k++) ajouter(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 120, -Math.random() * 120, 0.8, c, 2, GRAV);
  };
  E.feu = function (x, y, nb, r) {
    const cs = ['#ffd27a', '#ff8a2a', '#e0401a', '#ffae3d'].map(ic);
    for (let k = 0; k < nb; k++) { const a = Math.random() * Math.PI * 2, s = Math.random() * (r || 160); ajouter(x, y, Math.cos(a) * s, Math.sin(a) * s - 30, 0.3 + Math.random() * 0.5, cs[k & 3], Math.random() < 0.4 ? 2 : 1, EMIS | FROTTE | MONTE); }
  };
  E.ames = function (x, y, nb, c) {
    const k0 = ic(c || '#9ff6ff');
    for (let k = 0; k < nb; k++) ajouter(x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 50, -20 - Math.random() * 50, 0.6 + Math.random() * 0.6, k0, 1, EMIS | MONTE | FROTTE);
  };
  E.explosion = function (x, y, r) {
    E.feu(x, y, 46, r * 4);
    E.poussiere(x, y + 4, 14, 0, '#3a3040');
    E.anneau(x, y, 4, r, 0.28, '#ffd27a');
    E.lumiere(x, y, r * 3, 1, 0.35);
    E.secouer(7);
  };

  // ---------------------------------------------------------------- secousses, arrêts, ralentis, flash
  // Secousses et éclairs passent par les réglages (accessibilité : on peut les réduire ou les couper).
  E.secouer = f => { f *= G.Reglages.lire('secousses'); E.secousse = Math.min(14, Math.max(E.secousse, f)); };
  E.arreter = t => { E.arret = Math.max(E.arret, t); };
  E.ralentir = (k, t) => { E.ralenti = k; E.ralentiT = t; };
  E.flash = (c, t) => { if (!G.Reglages.lire('flashs')) return; E.flashCoul = c; E.flashT = E.flashT0 = t; };
  // lumière passagère : x, y, rayon, intensité, durée
  E.lumiere = (x, y, r, k, t, c) => { E.lumieres.push({ x, y, r, k, t, t0: t, c: c || null }); };
  E.traine = (spr, x, y, face, t, col) => { E.traines.push({ spr, x, y, face, t, t0: t, col: col || '#ffffff' }); };
  E.entaille = (x0, y0, x1, y1, col, t) => { E.entailles.push({ x0, y0, x1, y1, col, t, t0: t }); };
  E.anneau = (x, y, r0, r1, t, c) => { E.anneaux.push({ x, y, r0, r1, t, t0: t, c }); };
  E.texte = (s, x, y, c, t) => { E.textes.push({ s, x, y, c, t: t || 0.8, t0: t || 0.8 }); };

  // ---------------------------------------------------------------- mise à jour
  const ctxMorceaux = new Map();
  function tacher(niv, x, y, c, gros) {
    const m = niv.morceauA(x, y);
    if (!m || !m.image) return;
    let g = ctxMorceaux.get(m);
    if (!g) { g = m.image.getContext('2d'); ctxMorceaux.set(m, g); }
    g.fillStyle = c;
    const lx = Math.floor(x - m.x0 * T), ly = Math.floor(y - (m.imgY || 0));
    if (gros) { g.fillRect(lx - 2, ly, 5, 2); g.fillRect(lx - 1, ly - 1, 3, 4); if (Math.random() < 0.5) g.fillRect(lx, ly + 2, 1, 3 + (Math.random() * 4 | 0)); } // flaque, coulure
    else g.fillRect(lx, ly, 1 + (Math.random() < 0.4 ? 1 : 0), 1 + (Math.random() < 0.3 ? 1 : 0));
  }
  E.oublierTaches = () => ctxMorceaux.clear();

  E.maj = function (dt, niv) {
    majGeysers(dt);
    E.secousse = Math.max(0, E.secousse - dt * 30);
    if (E.flashT > 0) E.flashT -= dt;
    if (E.ralentiT > 0) { E.ralentiT -= dt / Math.max(0.05, E.ralenti); if (E.ralentiT <= 0) E.ralenti = 1; }
    for (let i = 0; i < n; i++) {
      vie[i] -= dt;
      if (vie[i] <= 0) { n--; px[i] = px[n]; py[i] = py[n]; vx[i] = vx[n]; vy[i] = vy[n]; vie[i] = vie[n]; vie0[i] = vie0[n]; coul[i] = coul[n]; taille[i] = taille[n]; drap[i] = drap[n]; i--; continue; }
      const f = drap[i];
      if (f & GRAV) vy[i] += 700 * dt;
      if (f & MONTE) vy[i] -= 60 * dt;
      if (f & FROTTE) { vx[i] *= 1 - 4 * dt; vy[i] *= 1 - 4 * dt; }
      const nx = px[i] + vx[i] * dt, ny = py[i] + vy[i] * dt;
      if ((f & COLLE) && niv && G.Monde.dansPierre(niv, nx, ny)) {
        tacher(niv, px[i], py[i], COULEURS[coul[i]], f & GROS);
        vie[i] = 0;
        continue;
      }
      px[i] = nx; py[i] = ny;
    }
    for (const l of E.lumieres) l.t -= dt;
    for (const t of E.traines) t.t -= dt;
    for (const t of E.entailles) t.t -= dt;
    E.entailles = E.entailles.filter(t => t.t > 0);
    for (const a of E.anneaux) a.t -= dt;
    for (const t of E.textes) { t.t -= dt; t.y -= dt * 14; }
    for (const t of E.taches) t.t -= dt;
    if (E.taches.length) E.taches = E.taches.filter(t => t.t > 0);
    E.lumieres = E.lumieres.filter(l => l.t > 0);
    E.traines = E.traines.filter(t => t.t > 0);
    E.anneaux = E.anneaux.filter(a => a.t > 0);
    E.textes = E.textes.filter(t => t.t > 0);
  };

  // couche : 0 = avant l'obscurité, 1 = émissif
  E.dessinerParticules = function (ctx, cx, cy, couche, vw, vh) {
    let derniere = -1;
    for (let i = 0; i < n; i++) {
      const emis = (drap[i] & EMIS) ? 1 : 0;
      if (emis !== couche) continue;
      const x = Math.round(px[i] - cx), y = Math.round(py[i] - cy);
      if (x < -2 || y < -2 || x > vw + 2 || y > vh + 2) continue;
      if (coul[i] !== derniere) { ctx.fillStyle = COULEURS[coul[i]]; derniere = coul[i]; }
      const s = taille[i] > 1 && vie[i] > vie0[i] * 0.4 ? taille[i] : 1;
      ctx.fillRect(x, y, s, s);
    }
  };
  E.dessinerTraines = function (ctx, cx, cy) {
    for (const t of E.traines) {
      const k = t.t / t.t0;
      ctx.globalAlpha = 0.65 * k * k;
      G.Pixel.dessiner(ctx, G.Pixel.teinte(t.spr, t.col), t.x - cx, t.y - cy, t.face, 0);
    }
    ctx.globalAlpha = 1;
    // entailles : une lame de lumière qui fend l'ennemi, épaisse puis fine
    for (const e of E.entailles) {
      const k = e.t / e.t0;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.strokeStyle = e.col; ctx.lineWidth = 1 + Math.round(4 * k);
      ctx.beginPath(); ctx.moveTo(Math.round(e.x0 - cx), Math.round(e.y0 - cy)); ctx.lineTo(Math.round(e.x1 - cx), Math.round(e.y1 - cy)); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, Math.round(2 * k));
      ctx.beginPath(); ctx.moveTo(Math.round(e.x0 - cx), Math.round(e.y0 - cy)); ctx.lineTo(Math.round(e.x1 - cx), Math.round(e.y1 - cy)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  E.dessinerAnneaux = function (ctx, cx, cy) {
    for (const a of E.anneaux) {
      const k = 1 - a.t / a.t0, r = a.r0 + (a.r1 - a.r0) * (1 - Math.pow(1 - k, 2));
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = a.c; ctx.lineWidth = Math.max(1, 3 * (1 - k));
      ctx.beginPath(); ctx.arc(Math.round(a.x - cx), Math.round(a.y - cy), r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  E.dessinerTextes = function (ctx, cx, cy) {
    for (const t of E.textes) {
      ctx.globalAlpha = Math.min(1, t.t / (t.t0 * 0.4));
      G.Pixel.texte(ctx, t.s, t.x - cx, t.y - cy, t.c, 'c');
    }
    ctx.globalAlpha = 1;
  };

  // ---------------------------------------------------------------- ambiance (pluie, cendre, spores, sang)
  E.preparerAmbiance = function (zone, vw, vh) {
    const type = G.Decor.AMBIANCES[zone].particules;
    E.ambiance = [];
    const nb = type === 'pluie' ? 110 : 46;
    for (let i = 0; i < nb; i++) E.ambiance.push({ x: Math.random() * vw, y: Math.random() * vh, z: 0.4 + Math.random() * 0.8, p: Math.random() * 6.28 });
    E.ambianceType = type;
  };
  E.dessinerAmbiance = function (ctx, dt, vw, vh, dcx, dcy, t) {
    const type = E.ambianceType;
    if (type === 'pluie') {
      ctx.fillStyle = '#6a2a3a';
      for (const p of E.ambiance) {
        p.y += (260 + 160 * p.z) * dt - dcy * p.z; p.x += -40 * dt - dcx * p.z;
        if (p.y > vh) { p.y -= vh + 6; p.x = Math.random() * vw; }
        if (p.x < -4) p.x += vw + 8; if (p.x > vw + 4) p.x -= vw + 8;
        if (p.y < -6) p.y += vh + 6;
        ctx.globalAlpha = 0.25 + p.z * 0.35;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, p.z > 0.9 ? 4 : 3);
      }
    } else {
      // couleur et sens de chute de chaque ambiance (vy > 0 : tombe ; vy < 0 : monte)
      const AMB = { cendre: ['#a89cb0', 10], spores: ['#8dff9c', -8], sang: ['#ff4d58', -8], bulles: ['#c43c47', -14], braises: ['#ffae3d', -22], feuilles: ['#6a4a2a', 16] };
      const [c, vyA] = AMB[type] || AMB.sang;
      ctx.fillStyle = c;
      for (const p of E.ambiance) {
        p.p += dt;
        p.y += vyA * p.z * dt - dcy * p.z; p.x += Math.sin(p.p * 0.8) * 8 * dt - dcx * p.z;
        if (p.y > vh + 2) p.y -= vh + 4; if (p.y < -2) p.y += vh + 4;
        if (p.x < -2) p.x += vw + 4; if (p.x > vw + 2) p.x -= vw + 4;
        ctx.globalAlpha = (0.25 + 0.5 * Math.abs(Math.sin(p.p))) * p.z;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  };
})(window.G);
