/*
 * Le Dernier Glas : socle commun.
 * Un seul espace de noms (window.G), les constantes du monde et quelques outils sans dépendance.
 * Unités : le pixel de la petite image (G.T = 16 pixels par tuile) et la seconde.
 */
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  // Version du jeu (gestion sémantique : MAJEUR.MINEUR.CORRECTIF). À changer avec CHANGELOG.md.
  G.VERSION = '3.3.0';
  G.VERSION_NOM = 'Le Sang et le Rock';

  G.T = 16;          // taille d'une tuile
  G.VUE_H = 192;     // hauteur de la vue en pixels de jeu (paysage)
  G.VUE_W_PORTRAIT = 352;

  const U = (G.util = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    signe: v => (v < 0 ? -1 : v > 0 ? 1 : 0),
    approche(v, cible, pas) { return v < cible ? Math.min(v + pas, cible) : Math.max(v - pas, cible); },
    // Générateur pseudo-aléatoire à graine (xorshift32), rend [0, 1[
    alea(graine) {
      let s = (graine >>> 0) || 0x9e3779b9;
      const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
      f.entre = (a, b) => a + (b - a) * f();
      f.ent = (a, b) => Math.floor(a + (b - a + 1) * f());
      f.choix = arr => arr[Math.floor(f() * arr.length)];
      return f;
    },
    choixPondere(rng, table) { // table : [[valeur, poids], ...]
      let tot = 0;
      for (const t of table) tot += t[1];
      let r = rng() * tot;
      for (const t of table) { r -= t[1]; if (r <= 0) return t[0]; }
      return table[table.length - 1][0];
    },
    melanger(rng, arr) {
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      return arr;
    },
    chevauche(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; },
    dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; },
    // Retire sur place les éléments marqués morts (ordre non conservé, sans allocation)
    purger(arr) {
      let n = arr.length;
      for (let i = 0; i < n; ) { if (arr[i].mort) { arr[i] = arr[n - 1]; n--; } else i++; }
      arr.length = n;
    },
    toile(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; },
    hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; },
    melange(a, b, k) {
      const x = U.hex(a), y = U.hex(b);
      return '#' + [0, 1, 2].map(i => Math.round(x[i] + (y[i] - x[i]) * k).toString(16).padStart(2, '0')).join('');
    },
    format(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); },
    temps(s) { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60), r = s % 60; return m + ':' + String(r).padStart(2, '0'); }
  });

  // Trame de Bayer 4×4 : dégradés en pixels (ciel, brume)
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  U.trame = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

  // Sauvegarde locale : peut être absente (navigation privée, aperçu) ; le jeu fonctionne sans.
  G.stock = {
    lire(cle, defaut) {
      try { const v = localStorage.getItem('glas.' + cle); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; }
    },
    ecrire(cle, v) { try { localStorage.setItem('glas.' + cle, JSON.stringify(v)); } catch (e) { /* rien */ } }
  };
})();
