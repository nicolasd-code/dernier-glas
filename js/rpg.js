/*
 * Le Dernier Glas : la progression du héros (le « RPG »).
 *
 * BOUCLE : tuer → échos de sang → à l'autel d'un sanctuaire, « communier » : un rang de plus, un point dans l'un des
 * quatre attributs. C'est un choix, pas une montée automatique : dégâts, vie, vitesse ou soin.
 *   Force     : +8 % de dégâts par point.                      Paliers : Exécution, Brise-garde, Fureur
 *   Vigueur   : un cœur de plus tous les trois points (v3).     Paliers : Seconde peau, Flasque de plus, Double ration
 *   Célérité  : +3 % de vitesse, ruée qui recharge 4 % plus vite. Paliers : Ruée aérienne, Saut de plus, Ruée fantôme
 *   Foi       : fioles +10 %, Ferveur +8 % par point.          Paliers : Fiole ardente, Art allégé, Art béni
 * Paliers à 3, 6 et 9 points : un talent qui change la manière de jouer, pas seulement un chiffre.
 * ÉVOLUTION VISIBLE : l'attribut dominant teinte le manteau (dès le rang 4), allume les yeux (rang 8) et pose une
 * couronne d'épines (rang 14). On lit la construction du personnage d'un coup d'œil.
 *
 * Données d'un profil (sauvegardées telles quelles) : { rang, points: { force, vigueur, celerite, foi } }.
 * Les effets sont appliqués incrémentalement sur le héros (comme les reliques) : appliquerTout() rejoue un profil
 * sauvegardé sur un héros neuf, acheter() ajoute un point. J.rpg ne contient que des valeurs dérivées.
 */
(function (G) {
  'use strict';
  const MAX_POINTS = 10;          // par attribut
  const PALIERS = [3, 6, 9];

  const ATTRIBUTS = {
    force: {
      nom: 'Force', couleur: '#ff4d58', effet: '+8 % de dégâts',
      rampes: { R: ['#ff5a5a', '#b5182d', '#5e0a1a'], C: ['#5a2a34', '#3a1620', '#200a10'] },
      talents: [
        { id: 'execution', nom: 'Exécution', texte: 'Un ennemi sous 15 % de sa vie meurt au coup suivant.' },
        { id: 'briseGarde', nom: 'Brise-garde', texte: 'Tes coups traversent les boucliers, même de face.' },
        { id: 'fureur', nom: 'Fureur', texte: '+25 % de dégâts tant que ta vie est sous la moitié.' }
      ],
      point(J) { J.rpg.degats += 0.08; }
    },
    vigueur: {
      nom: 'Vigueur', couleur: '#e2b85c', effet: '+1 cœur tous les 3 points',
      rampes: { C: ['#6a5040', '#46342a', '#281c16'], R: ['#c29a5e', '#86643a', '#4f3a1f'] },
      talents: [
        { id: 'secondePeau', nom: 'Seconde peau', texte: 'Un coup sur quatre ne t’entame pas.' },
        { id: 'fioleVigueur', nom: 'Flasque de plus', texte: 'Une flasque de gnôle de plus dans ta réserve.', appliquer: J => { J.fiolesMax++; J.fioles++; } },
        { id: 'doubleEnvers', nom: 'Double ration', texte: 'La Frénésie de la gnôle dure deux fois plus longtemps.' } // lot 18 : l'Envers n'existe plus, l'identifiant reste pour les sauvegardes
      ],
      point(J) { if (J.profil.points.vigueur % 3 === 0) { J.vieMax += 1; J.vie += 1; } }
    },
    celerite: {
      nom: 'Célérité', couleur: '#9fd8ff', effet: '+3 % de vitesse, ruée plus fréquente',
      rampes: { C: ['#3a4a66', '#242f44', '#141a28'], R: ['#9fd8ff', '#5a90c0', '#2a4a6a'] },
      talents: [
        { id: 'rueeAerienne', nom: 'Ruée aérienne', texte: 'Une ruée de plus en l’air.', appliquer: J => { J.mods.ruees += 1; } },
        { id: 'sautCeleste', nom: 'Saut de plus', texte: 'Un saut de plus en l’air.', appliquer: J => { J.mods.sauts += 1; } },
        { id: 'rueeFantome', nom: 'Ruée fantôme', texte: 'La ruée va plus loin et se recharge deux fois plus vite.' }
      ],
      point(J) { J.rpg.vitesse += 0.03; J.rpg.recharge += 0.04; }
    },
    foi: {
      nom: 'Foi', couleur: '#f3d48e', effet: 'Fioles +10 %, Ferveur +8 %',
      rampes: { C: ['#e8e0d0', '#b0a690', '#6a6250'], R: ['#f3d48e', '#e2b85c', '#9a7430'] },
      talents: [
        { id: 'fioleArdente', nom: 'Gnôle ardente', texte: 'Boire la gnôle remplit aussi un tiers de Ferveur.' },
        { id: 'artAllege', nom: 'Art allégé', texte: 'L’Art coûte un quart de Ferveur en moins.' },
        { id: 'artBeni', nom: 'Art béni', texte: 'Ton Art frappe 50 % plus fort.' }
      ],
      point(J) { J.rpg.soin += 0.1; J.rpg.ferveur += 0.08; }
    }
  };
  const ORDRE = ['force', 'vigueur', 'celerite', 'foi'];

  // Prix du rang suivant, en échos : doux au début, plus raide ensuite (un rang par sanctuaire environ).
  function cout(rang) { return Math.round(70 + rang * 35 + rang * rang * 5); }

  function profilVide() { return { rang: 0, points: { force: 0, vigueur: 0, celerite: 0, foi: 0 } }; }

  // Valeurs dérivées remises à zéro sur un héros neuf (appelé par G.Joueur.creer).
  function initialiser(J) {
    J.profil = profilVide();
    J.rpg = { degats: 1, vitesse: 1, recharge: 0, soin: 1, ferveur: 1, talents: new Set() };
  }

  function ajouterPoint(J, attr) {
    const A = ATTRIBUTS[attr];
    J.profil.points[attr]++; J.profil.rang++;
    A.point(J);
    const i = PALIERS.indexOf(J.profil.points[attr]);
    if (i >= 0) { const t = A.talents[i]; J.rpg.talents.add(t.id); if (t.appliquer) t.appliquer(J); return t; }
    return null;
  }

  // Rejoue un profil sauvegardé (ordre indifférent : chaque point est indépendant).
  function appliquerTout(J, profil) {
    if (!profil || !profil.points) return;
    for (const a of ORDRE) { const n = Math.min(MAX_POINTS, profil.points[a] | 0); for (let k = 0; k < n; k++) ajouterPoint(J, a); }
  }

  // Achat d'un rang à l'autel. Renvoie { ok, raison, talent }.
  function acheter(jeu, attr) {
    const J = jeu.J, prix = cout(J.profil.rang);
    if (!ATTRIBUTS[attr]) return { ok: false, raison: 'inconnu' };
    if (J.profil.points[attr] >= MAX_POINTS) return { ok: false, raison: 'max' };
    if (jeu.echos < prix) return { ok: false, raison: 'echos' };
    jeu.echos -= prix;
    const talent = ajouterPoint(J, attr);
    J.vie = J.vieMax; // communier soigne
    majApparence(J);
    return { ok: true, talent };
  }

  const a = (J, id) => J.rpg && J.rpg.talents.has(id);

  // ---------------------------------------------------------------- multiplicateurs lus par le combat
  function multDegats(J) { return J.rpg.degats * (a(J, 'fureur') && J.vie < J.vieMax * 0.5 ? 1.25 : 1); }
  function multArt(J) { return a(J, 'artBeni') ? 1.5 : 1; }
  function multRecus(J) { return 1; } // v3 : les dégâts reçus sont des cœurs entiers ; voir esquive()
  function esquive(J) { return a(J, 'secondePeau') ? 0.25 : 0; }

  // ---------------------------------------------------------------- évolution visible
  function dominant(J) {
    let best = null, n = 0;
    for (const k of ORDRE) if (J.profil.points[k] > n) { n = J.profil.points[k]; best = k; }
    return best;
  }
  // Titre affiché (pause, autel) : « Rang 7, Bourreau de la Foi ».
  const TITRES = { force: 'de la Force', vigueur: 'de la Vigueur', celerite: 'de la Célérité', foi: 'de la Foi' };
  const GRADES = [[14, 'Saint'], [8, 'Bourreau'], [4, 'Chasseur'], [0, 'Novice']];
  function titre(J) {
    const d = dominant(J), r = J.profil.rang;
    const grade = GRADES.find(g => r >= g[0])[1];
    return 'Rang ' + r + (d ? ', ' + grade + ' ' + TITRES[d] : '');
  }
  // Variante du héros recolorée selon l'attribut dominant (mise en cache par classe et attribut).
  const cache = {};
  function majApparence(J) {
    const d = J.profil.rang >= 4 ? dominant(J) : null;
    J.apparence = d;
    if (!d) return;
  }
  // la variante est faite à la demande (et refaite si les sprites changent : G.Sprites.version, voir atlas.js)
  // 4.5.0 : et selon la livrée de la partie (G.Palmares.LIVREES). Un sprite fait en code se recolore depuis ses lignes
  // (variante d'abord, livrée ensuite) ; un sprite dessiné se voile (livrée d'abord, voile ensuite).
  const dominantes = {};
  function images(J) {
    const base = G.Sprites.heros[J.classe];
    let L = J.livree && J.livree !== 'origine' ? G.Palmares.livree(J.livree) : null;
    if (L && L.h !== undefined) { // la teinte dominante de la classe tombe sur la teinte visée
      const kd = J.classe + ':' + (G.Sprites.version || 0);
      if (dominantes[kd] === undefined) dominantes[kd] = G.Pixel.teinteDominante(base.repos ? base.repos[0] : base.repos0);
      L = Object.assign({}, L, { id: L.id + ':' + J.classe, rot: L.h - dominantes[kd] });
    }
    if (!J.apparence && !L) return base;
    const cle = J.classe + ':' + (J.apparence || '') + ':' + (L ? L.id : '') + ':' + (G.Sprites.version || 0);
    if (cache[cle]) return cache[cle];
    const hd = !!(base.repos0 && base.repos0.hd), varier = e => (J.apparence ? G.Pixel.variante(e, ATTRIBUTS[J.apparence].rampes) : e);
    return (cache[cle] = hd ? varier(G.Pixel.livree(base, L)) : G.Pixel.livree(varier(base), L));
  }
  function couleur(J) { return J.apparence ? ATTRIBUTS[J.apparence].couleur : null; }

  G.RPG = { ATTRIBUTS, ORDRE, PALIERS, MAX_POINTS, cout, profilVide, initialiser, appliquerTout, acheter, a, multDegats, multArt, multRecus, esquive, dominant, titre, majApparence, images, couleur };
})(window.G);
