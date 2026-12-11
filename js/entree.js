/*
 * Le Dernier Glas : commandes. Tactile d'abord (joystick flottant à gauche, boutons à droite qu'on peut glisser de
 * l'un à l'autre), puis clavier (ZQSD ou flèches) et manette.
 * Les touches du clavier viennent de G.Reglages (remappables dans Paramètres), et les boutons de la souris aussi
 * (lot 17 : codes « Souris0 » à « Souris4 », « MoletteHaut », « MoletteBas », qu'on assigne comme une touche).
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
  // ---------------------------------------------------------------- souris (boutons remappables comme des touches)
  // En jeu seulement (ni menu ouvert, ni clic sur un bouton de l'interface) ; dans l'écran de remappage, le prochain
  // clic ou cran de molette est capté comme une touche. Les clics simulés après un toucher sont ignorés.
  let dernierToucher = -1e9;
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') { dernierToucher = performance.now(); return; }
    // un bouton assigné : le joystick tactile (couche des commandes) ne doit pas le prendre pour un pouce
    if (CLES['Souris' + e.button] && sourisEnJeu(e)) e.stopPropagation();
  }, true);
  const clicSimule = e => performance.now() - dernierToucher < 900 || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents);
  function sourisEnJeu(e) {
    const j = G.Jeu;
    if (!j || (j.etat !== 'jeu' && j.etat !== 'cine') || menuOuvert()) return false;
    return !(e.target && e.target.closest && e.target.closest('button, a, input, select, label, [data-action], .ecran-menu'));
  }
  // capter un bouton de souris pendant le remappage, puis avaler le clic qui suit (il cliquerait une autre case)
  function capter(code, e) {
    e.preventDefault();
    const f = E.capture; E.capture = null; f(code);
    const avaler = c => { c.stopPropagation(); c.preventDefault(); };
    addEventListener('click', avaler, { capture: true, once: true });
    addEventListener('contextmenu', avaler, { capture: true, once: true });
    setTimeout(() => { removeEventListener('click', avaler, true); removeEventListener('contextmenu', avaler, true); }, 600);
  }
  function appuiSouris(code, oui, src) {
    const a = CLES[code]; if (!a) return false;
    if (dirs[a] !== undefined) { dirs[a] = oui; majClavier(); } else if (oui) presser(a, src); else lacher(a, src);
    return true;
  }
  addEventListener('mousedown', e => {
    if (clicSimule(e)) return;
    const code = 'Souris' + e.button;
    if (E.capture) { capter(code, e); return; }
    if (sourisEnJeu(e) && appuiSouris(code, true, 'm' + e.button)) e.preventDefault();
  });
  addEventListener('mouseup', e => { if (!clicSimule(e)) appuiSouris('Souris' + e.button, false, 'm' + e.button); });
  addEventListener('contextmenu', e => { if (CLES.Souris2 && sourisEnJeu(e)) e.preventDefault(); });
  let moletteT = 0;
  addEventListener('wheel', e => {
    if (!e.deltaY) return;
    const code = e.deltaY < 0 ? 'MoletteHaut' : 'MoletteBas';
    if (E.capture) { capter(code, e); return; }
    if (!CLES[code] || !sourisEnJeu(e)) return;
    e.preventDefault();
    const t = performance.now(); if (t - moletteT < 90) return; // un cran à la fois
    moletteT = t;
    appuiSouris(code, true, 'w'); setTimeout(() => appuiSouris(code, false, 'w'), 60);
  }, { passive: false });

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
  // ---- v3 : la manette dans les menus. Croix ou stick : déplacer le focus (navigation spatiale) ; A : valider ;
  // B : retour ; Start : reprendre (pause). Le jeu ne reçoit aucune action tant qu'un menu est ouvert.
  const RETOURS = { classes: 'b-classes-retour', pause: 'b-reprendre', autel: 'b-autel-fermer', chroniques: 'b-chroniques-fermer', parametres: 'b-param-fermer', prologue: 'b-passer' };
  const FOCUSABLES = 'button:not([disabled]), [role="tab"], input:not([disabled]), select, a[href], [tabindex="0"]';
  const menuNav = { dir: null, t: 0, avant: {} };
  function menuOuvert() {
    const m = document.querySelectorAll('.ecran-menu:not([hidden])');
    return m.length ? m[m.length - 1] : null;
  }
  function visibles(menu) {
    return [...menu.querySelectorAll(FOCUSABLES)].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; });
  }
  function focaliser(el) { try { el.focus({ preventScroll: false, focusVisible: true }); } catch (e) { el.focus(); } el.scrollIntoView && el.scrollIntoView({ block: 'nearest' }); }
  function deplacerFocus(menu, dx, dy) {
    const liste = visibles(menu);
    if (!liste.length) return;
    const actuel = document.activeElement;
    if (!actuel || !menu.contains(actuel) || !liste.includes(actuel)) { focaliser(liste[0]); return; }
    // un curseur : gauche et droite le règlent
    if (actuel.type === 'range' && dx) {
      const pas = +actuel.step || 1;
      actuel.value = Math.max(+actuel.min, Math.min(+actuel.max, +actuel.value + dx * pas));
      actuel.dispatchEvent(new Event('input', { bubbles: true })); actuel.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const a = actuel.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let meilleur = null, score = Infinity;
    for (const el of liste) {
      if (el === actuel) continue;
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const vx = x - ax, vy = y - ay, avance = vx * dx + vy * dy;
      if (avance <= 4) continue; // pas dans la bonne direction
      const ecart = Math.abs(vx * dy) + Math.abs(vy * dx); // distance perpendiculaire
      const sc = avance + ecart * 2.5;
      if (sc < score) { score = sc; meilleur = el; }
    }
    if (meilleur) focaliser(meilleur);
    else { // bout de liste : on fait le tour, dans l'ordre du document
      const i = liste.indexOf(actuel), n = liste.length;
      if (dy > 0 || dx > 0) { if (i === n - 1) focaliser(liste[0]); }
      else if (i === 0) focaliser(liste[n - 1]);
    }
  }
  function retourMenu(menu) {
    const id = RETOURS[menu.id], b = id && document.getElementById(id);
    if (b && !b.hidden && !b.disabled) b.click();
    else document.activeElement && document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
  }
  function naviguerMenu(menu, pad, dt) {
    let ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    const bt = i => !!(pad.buttons[i] && pad.buttons[i].pressed);
    if (bt(14)) ax = -1; if (bt(15)) ax = 1; if (bt(12)) ay = -1; if (bt(13)) ay = 1;
    let dir = null;
    if (Math.abs(ax) > 0.5 && Math.abs(ax) >= Math.abs(ay)) dir = ax < 0 ? 'g' : 'd';
    else if (Math.abs(ay) > 0.5) dir = ay < 0 ? 'h' : 'b';
    if (dir !== menuNav.dir) { menuNav.dir = dir; menuNav.t = 0.38; if (dir) bouger(); }
    else if (dir) { menuNav.t -= dt; if (menuNav.t <= 0) { menuNav.t = 0.12; bouger(); } }
    function bouger() { deplacerFocus(menu, dir === 'g' ? -1 : dir === 'd' ? 1 : 0, dir === 'h' ? -1 : dir === 'b' ? 1 : 0); }
    const front = i => { const k = pad.index + ':' + i, on = bt(i), f = on && !menuNav.avant[k]; menuNav.avant[k] = on; return f; };
    if (front(0)) {
      const el = document.activeElement;
      if (el && menu.contains(el) && el !== document.body) el.click();
      else { const l = visibles(menu); if (l.length) focaliser(l[0]); }
    }
    if (front(1)) retourMenu(menu);
    if (front(9) && menu.id === 'pause') document.getElementById('b-reprendre').click();
  }
  // annonce « Manette connectée » ; le corps prend la classe « manette » dès qu'on s'en sert (et la perd au toucher)
  let infoT = null;
  function info(texte) {
    const el = document.getElementById('info-manette'); if (!el) return;
    el.textContent = texte; el.hidden = false;
    clearTimeout(infoT); infoT = setTimeout(() => { el.hidden = true; }, 2600);
  }
  addEventListener('gamepadconnected', e => { info('Manette connectée : ' + (e.gamepad.id.split('(')[0].trim() || 'manette') + '. A valider, B retour.'); document.body.classList.add('manette'); });
  addEventListener('gamepaddisconnected', () => { info('Manette déconnectée.'); document.body.classList.remove('manette'); });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.remove('manette'); }, true);
  E.menuOuvert = menuOuvert; E.deplacerFocus = deplacerFocus; // pour les essais
  let tManette = performance.now();

  function lireManette() {
    manX = manY = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const now = performance.now(), dt = Math.min(0.1, (now - tManette) / 1000); tManette = now;
    const menu = menuOuvert();
    for (const pad of pads) {
      if (!pad) continue;
      if (pad.buttons.some(b => b && b.pressed) && !document.body.classList.contains('manette')) document.body.classList.add('manette');
      if (menu) {
        naviguerMenu(menu, pad, dt);
        // les boutons déjà tenus en arrivant en jeu ne doivent pas déclencher d'action : on les mémorise comme enfoncés
        for (const k in MANETTE) { const cle = pad.index + ':' + k; if (etatManette[cle]) lacher(MANETTE[k], 'm' + cle); etatManette[cle] = !!(pad.buttons[k] && pad.buttons[k].pressed); }
        continue;
      }
      // hors menu : on garde l'état des boutons de menu, pour qu'un Start qui ouvre la pause ne la referme pas aussitôt
      for (const i of [0, 1, 9]) menuNav.avant[pad.index + ':' + i] = !!(pad.buttons[i] && pad.buttons[i].pressed);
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
