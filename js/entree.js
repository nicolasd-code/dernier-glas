/*
 * Le Dernier Glas : commandes. Tactile d'abord (joystick flottant à gauche, boutons à droite qu'on peut glisser de
 * l'un à l'autre), puis clavier (ZQSD ou flèches) et manette.
 * Les touches du clavier viennent de G.Reglages (remappables dans Paramètres).
 * Le jeu lit : E.x, E.y (direction -1..1), E.tenu(action), E.prendre(action, fenêtre) (appui mis en mémoire tampon :
 * un saut demandé 120 ms trop tôt part quand même), E.relache(action).
 */
(function (G) {
  'use strict';
  const ACTIONS = ['saut', 'frappe', 'ruee', 'art', 'fiole', 'pause'];
  const E = (G.Entree = { x: 0, y: 0, tactile: false, vibrer: true });
  const tenu = {}, appuiA = {}, sources = {};
  ACTIONS.forEach(a => { tenu[a] = false; appuiA[a] = -1; sources[a] = new Set(); });
  const maintenant = () => performance.now() / 1000;

  function presser(a, src) {
    if (!sources[a].size) { appuiA[a] = maintenant(); }
    sources[a].add(src); tenu[a] = true;
  }
  function lacher(a, src) { sources[a].delete(src); tenu[a] = sources[a].size > 0; }

  E.tenu = a => tenu[a];
  E.prendre = (a, fenetre) => {
    if (appuiA[a] < 0) return false;
    if (maintenant() - appuiA[a] <= (fenetre || 0.12)) { appuiA[a] = -1; return true; }
    return false;
  };
  // Appui récent, sans le consommer (le saut attend l'atterrissage) ; consommer() l'efface.
  E.recent = (a, fenetre) => appuiA[a] >= 0 && maintenant() - appuiA[a] <= (fenetre || 0.12);
  E.consommer = a => { appuiA[a] = -1; };
  E.oublier = () => { ACTIONS.forEach(a => { appuiA[a] = -1; }); };
  E.vibre = ms => { if (E.vibrer && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* rien */ } } };

  // ---------------------------------------------------------------- clavier (touches remappables, voir config.js)
  // Index inverse code -> action, reconstruit quand le joueur change ses touches. Les directions vont dans `dirs`.
  const DIRECTIONS = { gauche: 'g', droite: 'd', haut: 'h', bas: 'b' };
  let CLES = {};
  function indexerTouches() {
    CLES = {};
    const t = G.Reglages.lire('touches');
    for (const action in t) for (const code of t[action]) if (code) CLES[code] = DIRECTIONS[action] || action;
  }
  indexerTouches();
  G.Reglages.ecouter(cle => { if (cle === 'touches') indexerTouches(); if (cle === 'vibrations') E.vibrer = G.Reglages.lire('vibrations'); });
  E.vibrer = G.Reglages.lire('vibrations');
  // Pendant le remappage, l'écran Paramètres capte la prochaine touche : le jeu ne la voit pas.
  E.capture = null;
  const dirs = { g: false, d: false, h: false, b: false };
  let clavierX = 0, clavierY = 0;
  function majClavier() { clavierX = (dirs.d ? 1 : 0) - (dirs.g ? 1 : 0); clavierY = (dirs.b ? 1 : 0) - (dirs.h ? 1 : 0); }
  addEventListener('keydown', e => {
    if (E.capture) { e.preventDefault(); const f = E.capture; E.capture = null; f(e.code); return; }
    const a = CLES[e.code]; if (!a) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (dirs[a] !== undefined) { dirs[a] = true; majClavier(); } else presser(a, 'k');
  });
  addEventListener('keyup', e => {
    const a = CLES[e.code]; if (!a) return;
    if (dirs[a] !== undefined) { dirs[a] = false; majClavier(); } else lacher(a, 'k');
  });
  addEventListener('blur', () => { ACTIONS.forEach(a => { sources[a].clear(); tenu[a] = false; }); for (const k in dirs) dirs[k] = false; majClavier(); stick.id = null; stickX = stickY = 0; majStick(); });

  // ---------------------------------------------------------------- tactile
  let couche = null, base = null, bouton = null, boutons = [];
  const stick = { id: null, ox: 0, oy: 0 };
  let stickX = 0, stickY = 0;
  const pointeurs = new Map(); // id -> action (bouton) ou 'stick'
  const RAYON = 46;

  function majStick() {
    if (!base) return;
    if (stick.id === null) { base.classList.remove('actif'); return; }
    base.classList.add('actif');
    base.style.transform = `translate(${stick.ox - 60}px, ${stick.oy - 60}px)`;
    bouton.style.transform = `translate(${stickX * RAYON}px, ${stickY * RAYON}px)`;
  }
  function boutonSous(x, y) {
    let meilleur = null, md = Infinity;
    for (const b of boutons) {
      const r = b.el.getBoundingClientRect();
      if (!r.width) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, rr = r.width / 2 * 1.3;
      const d = Math.hypot(x - cx, y - cy);
      if (d < rr && d / rr < md) { md = d / rr; meilleur = b; }
    }
    return meilleur;
  }
  function zoneStick(x, y) {
    const r = couche.getBoundingClientRect();
    return x < r.left + r.width * 0.42 && y > r.top + r.height * 0.12;
  }
  function allumer(b, oui) { b.el.classList.toggle('presse', oui); }

  function bas(e) {
    E.tactile = true;
    const x = e.clientX, y = e.clientY;
    const b = boutonSous(x, y);
    if (b) {
      e.preventDefault();
      pointeurs.set(e.pointerId, b);
      presser(b.action, 'p' + e.pointerId); allumer(b, true);
      E.vibre(6);
      return;
    }
    if (stick.id === null && zoneStick(x, y)) {
      e.preventDefault();
      stick.id = e.pointerId; stick.ox = x; stick.oy = y; stickX = stickY = 0;
      pointeurs.set(e.pointerId, 'stick');
      majStick();
    }
  }
  function bouge(e) {
    const p = pointeurs.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    if (p === 'stick') {
      let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
      const d = Math.hypot(dx, dy);
      // le joystick suit le pouce s'il s'éloigne trop
      if (d > RAYON) { const k = (d - RAYON) / d; stick.ox += dx * k; stick.oy += dy * k; dx -= dx * k; dy -= dy * k; }
      stickX = dx / RAYON; stickY = dy / RAYON;
      majStick();
      return;
    }
    const b = boutonSous(e.clientX, e.clientY);
    if (b && b !== p) {
      lacher(p.action, 'p' + e.pointerId); allumer(p, false);
      pointeurs.set(e.pointerId, b); presser(b.action, 'p' + e.pointerId); allumer(b, true);
      E.vibre(5);
    }
  }
  function haut(e) {
    const p = pointeurs.get(e.pointerId);
    if (!p) return;
    pointeurs.delete(e.pointerId);
    if (p === 'stick') { stick.id = null; stickX = stickY = 0; majStick(); return; }
    lacher(p.action, 'p' + e.pointerId); allumer(p, false);
  }

  E.brancher = function (el) {
    couche = el;
    base = el.querySelector('.stick-base'); bouton = el.querySelector('.stick-bouton');
    boutons = Array.from(el.querySelectorAll('[data-action]')).map(b => ({ el: b, action: b.dataset.action }));
    el.addEventListener('pointerdown', bas, { passive: false });
    el.addEventListener('pointermove', bouge, { passive: false });
    el.addEventListener('pointerup', haut);
    el.addEventListener('pointercancel', haut);
    el.addEventListener('lostpointercapture', haut);
    el.addEventListener('contextmenu', e => e.preventDefault());
  };
  E.relacherTout = () => {
    pointeurs.forEach((p, id) => { if (p !== 'stick') { lacher(p.action, 'p' + id); allumer(p, false); } });
    pointeurs.clear(); stick.id = null; stickX = stickY = 0; majStick();
  };

  // ---------------------------------------------------------------- manette
  const MANETTE = { 0: 'saut', 2: 'frappe', 5: 'ruee', 1: 'ruee', 3: 'art', 4: 'fiole', 7: 'art', 9: 'pause' };
  const etatManette = {};
  let manX = 0, manY = 0;
  function lireManette() {
    manX = manY = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      let ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
      if (pad.buttons[14] && pad.buttons[14].pressed) ax = -1;
      if (pad.buttons[15] && pad.buttons[15].pressed) ax = 1;
      if (pad.buttons[12] && pad.buttons[12].pressed) ay = -1;
      if (pad.buttons[13] && pad.buttons[13].pressed) ay = 1;
      if (Math.abs(ax) > 0.25) manX = ax;
      if (Math.abs(ay) > 0.25) manY = ay;
      for (const k in MANETTE) {
        const b = pad.buttons[k], on = !!(b && b.pressed), cle = pad.index + ':' + k;
        if (on && !etatManette[cle]) presser(MANETTE[k], 'm' + cle);
        if (!on && etatManette[cle]) lacher(MANETTE[k], 'm' + cle);
        etatManette[cle] = on;
      }
    }
  }

  // Appelé à chaque image : fusionne les sources de direction
  E.lire = function () {
    lireManette();
    let x = clavierX, y = clavierY;
    if (stick.id !== null) {
      const d = Math.hypot(stickX, stickY);
      if (d > 0.22) { x = stickX; y = stickY; }
    }
    if (manX || manY) { x = manX; y = manY; }
    E.x = Math.max(-1, Math.min(1, x)); E.y = Math.max(-1, Math.min(1, y));
    // directions franches
    E.gauche = E.x < -0.33; E.droite = E.x > 0.33;
    E.haut = E.y < -0.55; E.bas = E.y > 0.55;
  };
})(window.G);
