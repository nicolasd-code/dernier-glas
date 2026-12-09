/*
 * Le Dernier Glas : bulles de texte (DOM, au-dessus du canvas).
 *
 * Les bulles sont du HTML, pas des pixels : le texte reste net et lisible à toutes les tailles d'écran, et les lecteurs
 * d'écran l'annoncent (aria-live). Chaque bulle est accrochée à un point du monde (x, y en pixels de jeu) ; à chaque
 * image, jeu.js appelle G.Bulles.placer(versEcran) qui convertit ce point en coordonnées de l'écran.
 * Utilisées par les stèles, les témoins et les cinématiques. Une bulle est identifiée par une clé : redire la même
 * clé remplace le texte au lieu d'empiler.
 */
(function (G) {
  'use strict';
  const couche = document.getElementById('bulles');
  const actives = new Map(); // cle -> { el, x, y, fin, style }

  // style : 'parole' (personnage), 'inscription' (stèle, texte gravé), 'cri' (combat, court)
  function dire(cle, texte, x, y, opts) {
    opts = opts || {};
    let b = actives.get(cle);
    if (!b) {
      const el = document.createElement('div');
      el.className = 'bulle';
      el.setAttribute('role', 'status');
      couche.appendChild(el);
      b = { el };
      actives.set(cle, b);
    }
    if (b.texte !== texte) {
      b.el.innerHTML = (opts.nom ? '<b class="bulle-nom">' + opts.nom + '</b>' : '') + '<span>' + texte + '</span>';
      b.texte = texte;
      b.el.classList.remove('entre'); void b.el.offsetWidth; b.el.classList.add('entre');
    }
    b.el.dataset.style = opts.style || 'parole';
    b.x = x; b.y = y;
    b.fin = opts.duree ? performance.now() + opts.duree * 1000 : Infinity;
    return b;
  }
  function cacher(cle) { const b = actives.get(cle); if (b) { b.el.remove(); actives.delete(cle); } }
  function viderTout() { actives.forEach(b => b.el.remove()); actives.clear(); }
  function deplacer(cle, x, y) { const b = actives.get(cle); if (b) { b.x = x; b.y = y; } }

  // versEcran(x, y) -> { x, y } en pixels CSS. Les bulles hors de l'écran sont masquées, les expirées retirées.
  function placer(versEcran) {
    const maintenant = performance.now();
    actives.forEach((b, cle) => {
      if (maintenant > b.fin) { cacher(cle); return; }
      const p = versEcran(b.x, b.y);
      const dehors = p.x < -100 || p.y < -100 || p.x > innerWidth + 100 || p.y > innerHeight + 100;
      b.el.style.visibility = dehors ? 'hidden' : 'visible';
      // la bulle reste entière à l'écran (la pointe, elle, ne bouge pas : elle suit le point d'accroche)
      const w = b.el.offsetWidth, h = b.el.offsetHeight, m = 8;
      const x = Math.min(Math.max(p.x, w / 2 + m), innerWidth - w / 2 - m), y = Math.max(p.y, h + m + 10);
      b.el.style.setProperty('--pointe', Math.round(Math.min(Math.max(p.x - x, -w / 2 + 14), w / 2 - 14)) + 'px');
      b.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%, -100%)';
    });
  }

  G.Bulles = { dire, cacher, viderTout, deplacer, placer, nombre: () => actives.size };
})(window.G);
