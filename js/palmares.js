/*
 * Le Dernier Glas : le palmarès (4.4.0). Trois façons de gagner une nuit, retenues pour chaque classe sur l'appareil :
 *  - le plus petit TEMPS pour finir le jeu (retenu à la fin) ;
 *  - le plus de MISES À MORT dans une partie, et le plus long COMBO (retenus en direct) ;
 *  - l'ÉLAN 5 tenu le plus longtemps d'affilée, en secondes (retenu en direct, chrono à côté de la jauge).
 * Un record battu pendant la partie s'annonce une fois (« RECORD ! »), et s'écrit tout de suite : une partie
 * abandonnée, un téléphone qui s'éteint, rien ne se perd. Stock « palmares » : { classe: { temps, tues, elan, combo } }.
 * L'ancien stock « records » (temps de fin, v3) est repris à la première lecture.
 *
 * 4.5.0 « Le Champion » : chaque partie tire une LIVRÉE au hasard (les couleurs du héros). Le record de temps garde
 * la livrée et le temps de chaque cercle de sa partie : c'est le champion. Pendant la course, chaque cercle bouclé
 * dit l'écart avec lui (« −0:08 ») ; à la fin, il attend déjà en ronflant si on a été plus lent, ou il arrive après
 * nous, essoufflé, si on l'a battu (champion.js).
 */
(function (G) {
  'use strict';
  const FX = G.Effets;
  const NOMS = { tues: 'MISES A MORT', elan: 'ELAN 5 TENU', combo: 'COMBO' };

  // ---- les livrées (voir G.Pixel.livree) : h = teinte visée (vives et gris), f = force donnée aux gris, s/l = saturation, lumière
  const LIVREES = [
    { id: 'origine', nom: 'd’origine' },
    { id: 'pourpre', nom: 'Pourpre', h: 288, f: 0.3 },
    { id: 'azur', nom: 'Azur', h: 214, f: 0.32 },
    { id: 'emeraude', nom: 'Émeraude', h: 142, f: 0.28 },
    { id: 'or', nom: 'Or', h: 44, f: 0.36, l: 0.03 },
    { id: 'sang', nom: 'Sang', h: 356, f: 0.4, s: 1.15 },
    { id: 'cendre', nom: 'Cendre', s: 0.08, l: 0.05 },
    { id: 'spectre', nom: 'Spectre', h: 180, f: 0.24, s: 0.8, l: 0.1 },
    { id: 'charbon', nom: 'Charbon', s: 0.45, l: -0.05 }
  ];
  const livree = id => LIVREES.find(L => L.id === id) || LIVREES[0];
  // au hasard, jamais celle du champion : on le reconnaît d'un coup d'œil
  function tirerLivree(exclue) {
    const L = LIVREES.filter(q => q.id !== (exclue || 'origine'));
    return L[Math.floor(Math.random() * L.length)].id;
  }

  let cache = null;
  function lire() {
    if (cache) return cache;
    cache = G.stock.lire('palmares', null) || {};
    const vieux = G.stock.lire('records', {}) || {};
    for (const k in vieux) {
      const r = cache[k] || (cache[k] = {});
      if (vieux[k] && vieux[k].temps && (!r.temps || vieux[k].temps < r.temps)) r.temps = vieux[k].temps;
    }
    return cache;
  }
  function ecrire() { G.stock.ecrire('palmares', cache); }
  const ligne = classe => lire()[classe] || (lire()[classe] = {});

  // ---- le champion de la classe, pris au début de la partie (et sauvegardé avec elle) : son temps, sa livrée, le temps
  // de chacun de ses cercles. Un record d'avant 4.5.0 n'a pas ses cercles : on prend les meilleurs temps de la
  // télémétrie, qui sont presque toujours les siens.
  function reference(classe) {
    const r = lire()[classe];
    if (!r || !r.temps) return null;
    let cercles = r.cercles;
    if (!cercles) {
      const t = G.stock.lire('telemetrie', null), c = (t && t.cercles) || {};
      cercles = {};
      for (const z in c) if (c[z].meilleur) cercles[z] = c[z].meilleur;
    }
    return { temps: r.temps, livree: r.livree || 'origine', cercles };
  }
  // L'écart au cercle z : { cercle, ecartCercle, total, ecartTotal } (les écarts sont null sans référence)
  function ecart(jeu, z) {
    const pc = jeu.parCercle || {}, R = jeu.reference, c = pc[z];
    if (!c) return null;
    let total = 0, ref = 0, complet = !!R;
    for (let k = 1; k <= z; k++) {
      total += (pc[k] && pc[k].temps) || 0;
      const rk = R && R.cercles[k];
      if (rk) ref += rk; else complet = false;
    }
    const rc = R && R.cercles[z];
    return { cercle: c.temps, ecartCercle: rc ? c.temps - rc : null, total, ecartTotal: complet ? total - ref : null };
  }
  // « −0:08 », « +1:12 » (signe moins typographique)
  const signe = d => (d < 0 ? '−' : '+') + G.util.temps(Math.abs(d));

  // ---- la partie en cours : série d'élan 5, records connus à son début (pour n'annoncer que les vrais records)
  function nouvellePartie(jeu, elanMeilleur) { jeu.elanSerie = 0; jeu.elanMeilleur = elanMeilleur || 0; jeu.recordsDebut = null; jeu.recordsVus = {}; }
  const valeurs = jeu => ({ tues: jeu.tues || 0, combo: jeu.comboMax || 0, elan: Math.floor((jeu.elanMeilleur || 0) * 10) / 10 });
  let verifT = 0;
  function maj(jeu, dt) {
    if (jeu.construction || jeu.etat !== 'jeu' || !jeu.J) return;
    const J = jeu.J;
    if (!J.mort && G.Joueur.palier(J) >= 5) {
      jeu.elanSerie = (jeu.elanSerie || 0) + dt;
      if (jeu.elanSerie > (jeu.elanMeilleur || 0)) jeu.elanMeilleur = jeu.elanSerie;
    } else jeu.elanSerie = 0;
    if ((verifT -= dt) > 0) return;
    verifT = 0.5;
    const r = ligne(jeu.classe), v = valeurs(jeu);
    if (!jeu.recordsDebut) jeu.recordsDebut = Object.assign({}, r);
    if (!jeu.recordsVus) jeu.recordsVus = {};
    let change = false;
    for (const k in v) {
      if (!(v[k] > (r[k] || 0))) continue;
      r[k] = v[k]; change = true;
      // annoncé une fois par partie, et seulement s'il y avait un record à battre (pas à la toute première partie)
      if ((jeu.recordsDebut[k] || 0) > 0 && !jeu.recordsVus[k]) {
        jeu.recordsVus[k] = true;
        FX.texte('RECORD ! ' + NOMS[k], J.x + J.w / 2, J.y - 22, '#ffd27a', 1.6);
        G.Son.jouer('relique', 0.6);
      }
    }
    if (change) ecrire();
  }
  // Fin du jeu : le temps (plus petit est mieux), et le reste rattrapé ; renvoie les records battus par cette partie
  function fin(jeu) {
    const r = ligne(jeu.classe), d = jeu.recordsDebut || {}, v = valeurs(jeu), battus = {};
    if (!r.temps || jeu.temps < r.temps) {
      if (r.temps) battus.temps = true;
      r.temps = jeu.temps;
      // le nouveau champion : sa livrée et ses cercles
      r.livree = jeu.livree || 'origine';
      r.cercles = {};
      for (const z in jeu.parCercle || {}) r.cercles[z] = jeu.parCercle[z].temps;
    }
    for (const k in v) {
      if (v[k] > (r[k] || 0)) r[k] = v[k];
      if ((d[k] || 0) > 0 && v[k] > d[k]) battus[k] = true;
    }
    ecrire();
    return battus;
  }
  const secondes = s => (Math.round((s || 0) * 10) / 10).toFixed(1).replace('.', ',') + ' s';
  function texte(classe) {
    const r = lire()[classe];
    if (!r) return '';
    const p = [];
    if (r.temps) p.push('meilleur temps ' + G.util.temps(r.temps));
    if (r.tues) p.push(r.tues + ' mises à mort');
    if (r.elan) p.push('élan 5 tenu ' + secondes(r.elan));
    if (r.combo) p.push('combo ×' + r.combo);
    return p.join(', ');
  }

  G.Palmares = { LIVREES, livree, tirerLivree, reference, ecart, signe, lire, nouvellePartie, maj, fin, texte, secondes, oublierCache: () => { cache = null; } };
})(window.G);
