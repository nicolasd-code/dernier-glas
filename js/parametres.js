/*
 * Le Dernier Glas : l'écran Paramètres (onglets Jeu, Audio, Commandes, Accessibilité).
 *
 * L'écran est décrit par des données (ONGLETS) puis construit en DOM : ajouter un réglage = ajouter une ligne ici et
 * une entrée dans config.js. Chaque contrôle écrit directement dans G.Reglages, qui sauvegarde et prévient le jeu.
 * Remappage : on clique sur une case, la prochaine touche pressée y est assignée (Échap annule, sauf pour Pause).
 */
(function (G) {
  'use strict';
  const RG = G.Reglages;
  const $ = id => document.getElementById(id);

  // type : curseur (0..1 affiché en %), choix (boutons segmentés), bascule (oui/non), touches (tableau de remappage)
  const ONGLETS = [
    { id: 'jeu', nom: 'Jeu', lignes: [
      { type: 'choix', cle: 'difficulte', nom: 'Difficulté', aide: 'Chasse facile : coups deux fois moins lourds, monstres et gardiens moins solides. Nuit sans fin : coups plus lourds, monstres plus durs. Vaut tout de suite, même en pleine partie.',
        options: [['facile', 'Chasse facile'], ['normale', 'Ordinaire'], ['sansfin', 'Nuit sans fin']] },
      { type: 'choix', cle: 'vitesse', nom: 'Vitesse du jeu', aide: 'Tout va plus vite : toi, les monstres, les projectiles. Nerveuse (conseillé) : +15 %. Frénétique : +30 %. Les sauts gardent la même forme.',
        options: [['normale', 'Normale'], ['nerveuse', 'Nerveuse'], ['frenetique', 'Frénétique']] },
      { type: 'choix', cle: 'aideSaut', nom: 'Aide au saut', aide: 'Temps de grâce au bord du vide (coyote time) et saut mémorisé.',
        options: [['stricte', 'Stricte'], ['normale', 'Normale'], ['genereuse', 'Généreuse']] },
      { type: 'choix', cle: 'fenetreRebond', nom: 'Rebond sur les murs', aide: 'Quand tu heurtes un mur lancé, tu as quelques dixièmes de seconde pour sauter ou ruer et repartir dans l’autre sens sans perdre ton élan. Courte : 0,18 s. Normale : 0,26 s. Large : 0,4 s.',
        options: [['courte', 'Courte'], ['normale', 'Normale'], ['large', 'Large']] },
      { type: 'choix', cle: 'sang', nom: 'Sang', aide: 'Quantité de sang projeté et collé au décor.',
        options: [['sobre', 'Sobre'], ['normal', 'Abondant'], ['carnage', 'Carnage'], ['deluge', 'Déluge']] },
      { type: 'bascule', cle: 'spritesDessines', nom: 'Sprites dessinés', aide: 'Oui : héros et monstres dessinés par Luis Zuno (GothicVania, domaine public). Non : les sprites faits en code, plus petits.' },
      { type: 'bascule', cle: 'decorsDessines', nom: 'Décors dessinés', aide: 'Oui : les fonds des cercles sont tirés des décors GothicVania (Luis Zuno), recolorés. Non : les fonds faits en code.' },
      { type: 'bascule', cle: 'frappe', nom: 'Frappe classique', aide: 'Non (conseillé) : la ruée est ta seule attaque, et le bouton Frappe lance l’Art. Oui : la frappe d’avant revient.' },
      { type: 'bascule', cle: 'cris', nom: 'Cris du héros', aide: 'De courtes répliques sur les gros moments : palier 5, rebond, tuerie en série, gnôle.' },
      { type: 'bascule', cle: 'cinematiques', nom: 'Cinématiques', aide: 'Les courtes scènes avant les gardiens. Toujours passables d’un toucher.' },
      { type: 'bascule', cle: 'afficherDegats', nom: 'Chiffres de dégâts', aide: 'Affiche les dégâts infligés au-dessus des ennemis.' }
    ] },
    { id: 'audio', nom: 'Audio', lignes: [
      { type: 'curseur', cle: 'volumeGeneral', nom: 'Volume général' },
      { type: 'curseur', cle: 'volumeMusique', nom: 'Musique' },
      { type: 'curseur', cle: 'volumeEffets', nom: 'Effets sonores' },
      { type: 'choix', cle: 'musique', nom: 'Style de musique', aide: 'Vrai rock : 22 morceaux de rock et de métal libres, tirés au hasard (titre affiché en bas de l’écran). Rock synthé : guitares saturées jouées par le jeu. Orgue : la musique d’avant, bourdon et chœurs.',
        options: [['disque', 'Vrai rock'], ['rock', 'Rock synthé'], ['orgue', 'Orgue']] },
      { type: 'bascule', cle: 'bruitages', nom: 'Bruitages enregistrés', aide: 'Lames, chocs, cris de monstres et rots de gnôle enregistrés, en plus des sons du jeu.' }
    ] },
    { id: 'commandes', nom: 'Commandes', lignes: [{ type: 'touches' }] },
    { id: 'accessibilite', nom: 'Accessibilité', lignes: [
      { type: 'curseur', cle: 'secousses', nom: 'Secousses de l’écran' },
      { type: 'bascule', cle: 'flashs', nom: 'Éclairs et impact frames', aide: 'Désactive les éclairs plein écran (photosensibilité).' },
      { type: 'choix', cle: 'tailleBoutons', nom: 'Boutons tactiles', aide: 'Taille des boutons à l’écran, sur téléphone et tablette.',
        options: [['normale', 'Normaux'], ['grande', 'Grands'], ['enorme', 'Énormes']] },
      { type: 'bascule', cle: 'vibrations', nom: 'Vibrations', aide: 'Sur téléphone et manette compatibles.' }
    ] }
  ];

  let ongletActif = 'jeu', surFermer = null, attente = null;

  function ligneHTML(L) {
    const aide = L.aide ? '<p class="param-aide">' + L.aide + '</p>' : '';
    const v = L.cle ? RG.lire(L.cle) : null;
    if (L.type === 'curseur') {
      return '<label class="param-ligne"><span class="param-nom">' + L.nom + '</span>' +
        '<input type="range" min="0" max="100" step="5" data-cle="' + L.cle + '" value="' + Math.round(v * 100) + '">' +
        '<output>' + Math.round(v * 100) + ' %</output>' + aide + '</label>';
    }
    if (L.type === 'choix') {
      return '<div class="param-ligne" role="group" aria-label="' + L.nom + '"><span class="param-nom">' + L.nom + '</span><div class="segments">' +
        L.options.map(o => '<button type="button" class="segment" data-cle="' + L.cle + '" data-valeur="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>').join('') +
        '</div>' + aide + '</div>';
    }
    if (L.type === 'bascule') {
      return '<div class="param-ligne"><span class="param-nom">' + L.nom + '</span>' +
        '<button type="button" class="bascule" role="switch" data-cle="' + L.cle + '" aria-checked="' + v + '">' + (v ? 'Oui' : 'Non') + '</button>' + aide + '</div>';
    }
    // tableau de remappage
    const t = RG.lire('touches');
    let h = '<p class="param-aide">Clique sur une case puis appuie sur la touche voulue, ou sur un bouton de la souris (clics, boutons latéraux, molette). Échap annule. Une touche ne sert qu’à une action.</p>';
    h += '<table class="touches"><thead><tr><th>Action</th><th>Touche 1</th><th>Touche 2</th></tr></thead><tbody>';
    for (const [action, nom] of RG.ACTIONS_LIBELLES) {
      h += '<tr><th scope="row">' + nom + '</th>' + [0, 1].map(i =>
        '<td><button type="button" class="touche" data-action="' + action + '" data-emplacement="' + i + '">' + RG.nomTouche(t[action][i]) + '</button></td>').join('') + '</tr>';
    }
    h += '</tbody></table>';
    h += '<div class="actions"><button type="button" class="bouton petit" data-reinit-touches>Touches par défaut</button> <button type="button" class="bouton petit" data-touches-souris>Clavier + souris</button></div>';
    h += '<p class="param-aide">Tactile : pouce gauche pour bouger, boutons à droite. Manette : A saut, B ou RB ruée (c’est l’attaque), X, Y ou RT Art (X frappe si « Frappe classique »), LB gnôle, Start pause. Dans les menus : croix ou stick pour choisir, A valider, B retour.</p>';
    return h;
  }

  function afficher() {
    const nav = $('param-onglets');
    nav.innerHTML = ONGLETS.map(o => '<button type="button" role="tab" id="onglet-' + o.id + '" data-onglet="' + o.id + '" aria-selected="' + (o.id === ongletActif) + '" tabindex="' + (o.id === ongletActif ? 0 : -1) + '">' + o.nom + '</button>').join('');
    const O = ONGLETS.find(o => o.id === ongletActif);
    const corps = $('param-corps');
    corps.setAttribute('aria-labelledby', 'onglet-' + O.id);
    corps.innerHTML = O.lignes.map(ligneHTML).join('');
  }

  // Un seul gestionnaire par événement, délégué : le contenu est reconstruit à chaque changement d'onglet.
  function brancher() {
    $('param-onglets').addEventListener('click', e => {
      const b = e.target.closest('[data-onglet]'); if (!b) return;
      ongletActif = b.dataset.onglet; annulerAttente(); afficher(); G.Son.jouer('menu');
      $('onglet-' + ongletActif).focus();
    });
    // flèches gauche/droite entre les onglets (motif ARIA des onglets)
    $('param-onglets').addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const i = ONGLETS.findIndex(o => o.id === ongletActif), n = ONGLETS.length;
      ongletActif = ONGLETS[(i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n].id;
      afficher(); $('onglet-' + ongletActif).focus(); e.preventDefault();
    });
    const corps = $('param-corps');
    corps.addEventListener('input', e => {
      const el = e.target; if (el.type !== 'range') return;
      RG.ecrire(el.dataset.cle, el.value / 100);
      el.nextElementSibling.textContent = el.value + ' %';
    });
    corps.addEventListener('click', e => {
      const seg = e.target.closest('.segment');
      if (seg) { RG.ecrire(seg.dataset.cle, seg.dataset.valeur); afficher(); G.Son.jouer('menu'); return; }
      const bas = e.target.closest('.bascule');
      if (bas) { RG.ecrire(bas.dataset.cle, !RG.lire(bas.dataset.cle)); afficher(); G.Son.jouer('menu'); if (bas.dataset.cle === 'vibrations') G.Entree.vibre(30); return; }
      if (e.target.closest('[data-reinit-touches]')) { RG.reinitialiserTouches(); afficher(); return; }
      if (e.target.closest('[data-touches-souris]')) { RG.toucheSouris(); afficher(); G.Son.jouer('menu'); return; }
      const t = e.target.closest('.touche');
      if (t) attendreTouche(t);
    });
    $('b-param-fermer').onclick = fermer;
    RG.ecouter(cle => { if (cle === 'touches' && !$('parametres').hidden && ongletActif === 'commandes' && !attente) afficher(); });
  }

  function attendreTouche(bouton) {
    annulerAttente();
    attente = bouton;
    bouton.classList.add('attente'); bouton.textContent = 'Appuie…';
    G.Entree.capture = code => {
      const action = bouton.dataset.action, emp = +bouton.dataset.emplacement;
      attente = null;
      if (code === 'Escape' && action !== 'pause') { afficher(); return; }
      RG.assigner(action, emp, code);
      G.Son.jouer('menu');
      afficher();
    };
  }
  function annulerAttente() { if (attente) { attente = null; G.Entree.capture = null; } }

  function ouvrir(rappelFermer) {
    surFermer = rappelFermer;
    afficher();
    $('parametres').hidden = false;
    $('onglet-' + ongletActif).focus();
  }
  function fermer() {
    annulerAttente();
    $('parametres').hidden = true;
    if (surFermer) surFermer();
  }

  brancher();
  G.Parametres = { ouvrir, fermer, ONGLETS };
})(window.G);
