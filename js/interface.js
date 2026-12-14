/*
 * Le Dernier Glas : menus et liaisons DOM. Titre, prologue, choix de la classe (avec aperçu animé), pause, mort,
 * reliques, chroniques (le lore et le bestiaire, débloqué en jouant), fin. Lance la boucle de jeu.
 */
(function (G) {
  'use strict';
  const $ = id => document.getElementById(id);
  const jeu = G.Jeu, R = G.Recit;
  const ecrans = ['titre', 'prologue', 'classes', 'pause', 'mort', 'relique', 'chroniques', 'fin', 'parametres', 'autel'];
  function montrer(id) { ecrans.forEach(e => { $(e).hidden = e !== id; }); }
  function cacherTout() { ecrans.forEach(e => { $(e).hidden = true; }); }
  function enJeu(oui) { $('controles').hidden = !oui; $('hud').hidden = !oui; }

  G.Sprites.charger();
  G.Atlas.charger(); G.Decor.chargerDessines(); // sprites dessinés (lot 12), avec repli sur ceux faits en code
  // v3 : taille des boutons tactiles
  function tailleBoutons() { const t = G.Reglages.lire('tailleBoutons'); ['normale', 'grande', 'enorme'].forEach(n => document.body.classList.toggle('boutons-' + n, n === t)); }
  tailleBoutons();
  G.Reglages.ecouter(cle => { if (cle === 'tailleBoutons') tailleBoutons(); });
  G.Entree.brancher($('controles'));

  function premierToucher() {
    G.Son.init();
    G.Son.musique('titre');
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* rien */ }
  }
  function pleinEcran() {
    const el = document.documentElement;
    try {
      const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : null;
      if (p && p.then) p.then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* rien */ } }).catch(() => {});
    } catch (e) { /* rien */ }
  }
  addEventListener('pointerdown', premierToucher, { once: true });
  addEventListener('keydown', premierToucher, { once: true });

  // ---------------------------------------------------------------- réglages
  // Raccourci « Son : oui/non » (le détail des volumes est dans Paramètres)
  function majReglages() {
    const muet = G.Son.muet();
    for (const id of ['b-son', 'b-pause-son']) { $(id).textContent = 'Son : ' + (muet ? 'non' : 'oui'); $(id).setAttribute('aria-pressed', String(!muet)); }
  }
  const basculerSon = () => { G.Son.init(); G.Son.basculer(); majReglages(); };
  $('b-son').onclick = basculerSon; $('b-pause-son').onclick = basculerSon;
  G.Reglages.ecouter(cle => { if (cle === 'volumeGeneral') majReglages(); });
  // Paramètres : ouverts depuis le titre ou la pause, on revient d'où l'on vient
  $('b-parametres').onclick = () => { cacherTout(); G.Parametres.ouvrir(ouvrirTitre); };
  $('b-pause-parametres').onclick = () => { cacherTout(); G.Parametres.ouvrir(() => montrer('pause')); };

  // ---------------------------------------------------------------- titre
  $('version').textContent = 'v' + G.VERSION + ' · ' + G.VERSION_NOM;
  function ouvrirTitre() {
    jeu.etat = 'titre';
    enJeu(false);
    montrer('titre');
    const sauve = jeu.lireSauvegarde();
    $('b-continuer').hidden = !sauve;
    if (sauve) $('b-continuer').textContent = 'Continuer : ' + R.classes[sauve.classe].nom + ', ' + R.zones[sauve.zone].num.toLowerCase();
    majReglages();
    G.Son.musique('titre');
  }
  $('b-jouer').onclick = () => { G.Son.jouer('menu'); pleinEcran(); ouvrirPrologue(); };
  $('b-continuer').onclick = () => { const s = jeu.lireSauvegarde(); if (!s) return; pleinEcran(); lancer(() => jeu.continuer(s)); };
  $('b-chroniques').onclick = () => ouvrirChroniques('titre');

  // ---------------------------------------------------------------- prologue
  let page = 0;
  function ouvrirPrologue() {
    if (G.stock.lire('prologueVu', false)) { ouvrirClasses(); return; }
    page = 0; montrer('prologue'); afficherPage();
  }
  function afficherPage() {
    const el = $('prologue-texte');
    el.textContent = R.prologue[page];
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    $('prologue-num').textContent = (page + 1) + ' / ' + R.prologue.length;
    if (page === 3 || page === 4) G.Son.cloche(page === 3 ? 196 : 98, 0.22, 5);
  }
  $('prologue').addEventListener('click', e => {
    if (e.target.id === 'b-passer') return;
    page++;
    if (page >= R.prologue.length) { G.stock.ecrire('prologueVu', true); ouvrirClasses(); } else afficherPage();
  });
  $('b-passer').onclick = () => { G.stock.ecrire('prologueVu', true); ouvrirClasses(); };

  // ---------------------------------------------------------------- classes
  const apercus = [];
  // Ordre d'affichage des classes. Une classe = une entrée ici + R.classes (récit) + Sprites (CLASSES) + Joueur (CLASSES).
  const CLASSES_JOUABLES = ['chasseur', 'saignee', 'penitent', 'fossoyeuse'];
  function ouvrirClasses() {
    montrer('classes');
    const liste = $('classes-liste');
    liste.innerHTML = '';
    apercus.length = 0;
    for (const id of CLASSES_JOUABLES) {
      const C = R.classes[id];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'carte-classe';
      // v3 : mêmes chiffres pour toutes les classes ; la carte montre les sauts et ruées en l'air, et le verbe signature
      const barre = n => '<span class="barre">' + [1, 2, 3].map(i => '<i class="' + (i <= n ? 'on' : '') + '"></i>').join('') + '</span>';
      b.innerHTML = '<canvas width="192" height="80" aria-hidden="true"></canvas>' +
        '<div><h3>' + C.nom + '</h3><p class="epithete">' + C.titre + '</p></div>' +
        '<div style="display:grid;gap:8px;align-content:start"><p class="lore">' + C.recit + '</p>' +
        '<div class="stats"><span>Sauts</span>' + barre(C.stats.sauts) + '<span>Ruées</span>' + barre(C.stats.ruees) + (C.stats.longue ? ' <small>× 2 de long</small>' : '') + '<span>Signature</span><b class="verbe">' + C.verbe + '</b></div>' +
        '<ul>' + C.armes.map(a => '<li>' + a + '</li>').join('') + '</ul></div>' +
        '<span class="bouton principal choisir">Descendre</span>';
      b.onclick = () => { G.Son.jouer('relique'); lancer(() => jeu.nouvellePartie(id)); };
      liste.appendChild(b);
      apercus.push({ c: b.querySelector('canvas'), id });
    }
  }
  $('b-classes-retour').onclick = ouvrirTitre;
  // aperçu animé des classes : marche puis frappe
  let apT = 0;
  function animerApercus(t) {
    requestAnimationFrame(animerApercus);
    if ($('classes').hidden) return;
    apT = t / 1000;
    for (const a of apercus) {
      const g = a.c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.setTransform(2, 0, 0, 2, 0, 0); // toile deux fois plus fine : les sprites dessinés y gardent leur détail
      g.clearRect(0, 0, 96, 40);
      const F = G.Sprites.heros[a.id];
      const cyc = apT % 3.2;
      let img, lame = null;
      if (cyc < 1.6) img = F.course ? F.course[Math.floor(apT * 14) % F.course.length] : F['course' + (Math.floor(apT * 11) % 4)];
      else if (cyc < 2.2) { const k = (cyc - 1.6) / 0.6; img = k < 0.3 ? F.armer : F.frappe; if (a.id !== 'saignee') lame = G.Sprites.lames[a.id].cote[Math.min(2, Math.floor(k * 3))]; else img = F.tir; }
      else img = Math.floor(apT * 2) % 2 ? F.repos0 : F.repos1;
      G.Pixel.dessiner(g, img, 40, 38, 1, 0);
      G.Pixel.dessiner(g, img, 40, 38, 1, 2);
      if (lame) g.drawImage(lame.d, Math.round(40 + 9 - lame.R), Math.round(28 - lame.R));
      if (a.id === 'saignee' && cyc >= 1.6 && cyc < 2.2) { g.fillStyle = '#ff4d58'; g.fillRect(Math.round(52 + (cyc - 1.6) * 70), 27, 4, 3); }
    }
  }
  requestAnimationFrame(animerApercus);

  function lancer(f) {
    G.Son.init();
    cacherTout();
    enJeu(true);
    G.Entree.relacherTout();
    f();
  }

  // ---------------------------------------------------------------- en jeu
  let annonceMinuterie = null;
  G.UI = {
    titreZone(z) {
      const Z = R.zones[z];
      this.annonce(Z.nom, Z.num + '. ' + Z.texte, 'zone', 6.5);
      G.Son.cloche(110, 0.2, 5);
    },
    annonce(titre, sous, classe, duree) {
      const el = $('annonce');
      el.hidden = true; void el.offsetWidth;
      el.className = classe || '';
      el.querySelector('.annonce-titre').textContent = titre;
      el.querySelector('.annonce-sous').textContent = sous || '';
      el.style.animationDuration = (duree || 3.2) + 's';
      el.hidden = false;
      clearTimeout(annonceMinuterie);
      annonceMinuterie = setTimeout(() => { el.hidden = true; }, (duree || 3.2) * 1000);
    },
    boss(b) {
      $('barre-boss').hidden = !b;
      if (b) $('nom-boss').textContent = b.nom; // lot 24 : la carte-titre (seigneurs.js) remplace l'annonce
    },
    majBoss(b) { if (b && !b.mort) $('vie-boss').style.transform = 'scaleX(' + Math.max(0, b.vie / b.vieMax) + ')'; },
    majBoutons(J) {
      if (!J) return;
      const fr = $('controles').querySelector('.t-frappe');
      // v3 : sans frappe classique, ce bouton est celui de l'Art
      const classique = G.Joueur.frappeClassique();
      if (fr.dataset.mode !== String(classique)) {
        fr.dataset.mode = String(classique);
        document.body.classList.toggle('frappe-classique', classique);
        fr.querySelector('.lib-frappe').textContent = classique ? 'Frappe' : 'Art';
        fr.setAttribute('aria-label', classique ? 'Frapper (maintenir quand la jauge est pleine : Art)' : 'Art (quand la jauge est pleine)');
      }
      const pret = J.ferveur >= G.Joueur.coutArt(J);
      if (fr.classList.contains('pret') !== pret) fr.classList.toggle('pret', pret);
      const h = pret ? '100%' : Math.round(J.ferveur / G.Joueur.coutArt(J) * 100) + '%';
      const j = fr.querySelector('.jauge-art'); if (j.style.height !== h) j.style.height = h;
      const fi = $('controles').querySelector('.t-fiole'), vide = J.fioles <= 0;
      if (fi && fi.classList.contains('vide') !== vide) fi.classList.toggle('vide', vide);
    },
    pause(oui) {
      if (oui) {
        if (jeu.etat !== 'jeu') return;
        jeu.etat = 'pause'; G.Entree.relacherTout(); G.Son.suspendre(true);
        const Z = R.zones[jeu.zone];
        $('pause-info').textContent = Z.num + ' : ' + Z.nom + '. ' + G.RPG.titre(jeu.J) + '. ' + G.util.format(jeu.echos) + ' échos, ' + jeu.tues + ' mises à mort, ' + jeu.morts + ' morts. Ex-voto : ' + jeu.nbExvoto() + ' (' + ((jeu.exvoto[jeu.zone] || []).length) + '/3 dans ce cercle). Livrée ' + G.Palmares.livree(jeu.livree).nom + '. Temps : ' + G.util.temps(jeu.temps) + (jeu.reference ? ' (champion : ' + G.util.temps(jeu.reference.temps) + ')' : '') + ', élan 5 tenu ' + G.Palmares.secondes(jeu.elanMeilleur) + '.' + (G.Palmares.texte(jeu.classe) ? ' Records ' + R.classes[jeu.classe].nom + ' : ' + G.Palmares.texte(jeu.classe) + '.' : '');
        $('pause-reliques').innerHTML = jeu.J.reliques.map(id => '<span>' + R.reliques.find(r => r.id === id).nom + '</span>').join('');
        majReglages();
        montrer('pause');
      } else {
        cacherTout(); jeu.etat = 'jeu'; G.Son.suspendre(false); G.Entree.oublier();
      }
    },
    mort(phrase) {
      $('mort-phrase').textContent = phrase;
      montrer('mort');
      G.stock.ecrire('bestiaire', Array.from(jeu.vus));
    },
    relique(choix, rappel, ec) {
      G.stock.ecrire('bestiaire', Array.from(jeu.vus));
      // 4.5.0 : le cercle bouclé, et l'écart avec le champion (vert : en avance, rouge : en retard)
      const ch = $('relique-chrono');
      ch.hidden = !ec;
      if (ec) ch.innerHTML = 'Cercle bouclé en <b>' + G.util.temps(ec.cercle) + '</b>' + ecartHTML(ec.ecartCercle) + ' · depuis le début <b>' + G.util.temps(ec.total) + '</b>' + ecartHTML(ec.ecartTotal);
      const box = $('reliques-choix');
      box.innerHTML = '';
      for (const r of choix) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'carte-relique';
        b.innerHTML = '<h3>' + r.nom + '</h3><p>' + r.texte + '</p>';
        b.onclick = () => { cacherTout(); rappel(r); };
        box.appendChild(b);
      }
      G.Entree.relacherTout();
      montrer('relique');
    },
    fin(type) {
      G.stock.ecrire('bestiaire', Array.from(jeu.vus));
      enJeu(false);
      let p = 0;
      const TEXTE = type === 'boule' ? R.finBoule : R.fin; // lot 21 : deux fins
      montrer('fin');
      $('fin-stats').hidden = true; $('b-fin-titre').hidden = true; $('fin-pied').hidden = false;
      const aff = () => { const el = $('fin-texte'); el.textContent = TEXTE[p]; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; if (p === 3 && type !== 'boule') G.Son.cloche(98, 0.3, 7); };
      aff();
      $('fin').onclick = e => {
        if (e.target.id === 'b-fin-titre') return;
        if ($('b-fin-titre').hidden === false) return;
        p++;
        if (p < TEXTE.length) { aff(); return; }
        $('fin-texte').textContent = 'Le Dernier Glas';
        $('fin-texte').style.fontFamily = 'var(--f-titre)';
        const st = $('fin-stats'), B = jeu.recordsBattus || {}, rec = k => (B[k] ? ' <strong class="record">record !</strong>' : '');
        st.innerHTML = '<dl style="display:contents"><dt>Fin</dt><dd>' + (type === 'boule' ? 'Le coup de boule' : 'La cloche') + '</dd><dt>Classe</dt><dd>' + R.classes[jeu.classe].nom + '</dd><dt>Temps</dt><dd>' + G.util.temps(jeu.temps) + (jeu.reference ? ecartHTML(jeu.temps - jeu.reference.temps) : '') + rec('temps') + '</dd><dt>Livrée</dt><dd>' + G.Palmares.livree(jeu.livree).nom + '</dd><dt>Rang</dt><dd>' + G.RPG.titre(jeu.J) + '</dd><dt>Échos de sang</dt><dd>' + G.util.format(jeu.echosTotal) + '</dd><dt>Mises à mort</dt><dd>' + jeu.tues + rec('tues') + '</dd><dt>Plus long combo</dt><dd>×' + jeu.comboMax + rec('combo') + '</dd><dt>Élan 5 tenu</dt><dd>' + G.Palmares.secondes(jeu.elanMeilleur) + rec('elan') + '</dd><dt>Morts</dt><dd>' + jeu.morts + '</dd><dt>Difficulté</dt><dd>' + G.Reglages.difficulte().nom + '</dd></dl>' + tableCercles(jeu.parCercle || {}, jeu.reference);
        st.hidden = false; $('fin-pied').hidden = true; $('b-fin-titre').hidden = false;
      };
    }
  };
  // ---------------------------------------------------------------- autel (communier : dépenser ses échos)
  // Le jeu est en pause pendant la communion (état 'autel'). Chaque carte = un attribut, avec son prochain talent.
  function majAutel(message) {
    const J = jeu.J, RPG = G.RPG, prix = RPG.cout(J.profil.rang);
    $('autel-etat').textContent = RPG.titre(J) + '. ' + G.util.format(jeu.echos) + ' échos. Prochain rang : ' + G.util.format(prix) + ' échos.';
    const box = $('autel-attributs');
    box.innerHTML = '';
    for (const id of RPG.ORDRE) {
      const A = RPG.ATTRIBUTS[id], n = J.profil.points[id];
      const prochain = RPG.PALIERS.findIndex(p => p > n);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'carte-attribut';
      b.style.setProperty('--teinte', A.couleur);
      const max = n >= RPG.MAX_POINTS;
      b.disabled = max || jeu.echos < prix;
      b.innerHTML = '<h3>' + A.nom + '</h3><p class="effet">' + A.effet + '</p>' +
        '<span class="perles" aria-label="' + n + ' sur ' + RPG.MAX_POINTS + '">' + Array.from({ length: RPG.MAX_POINTS }, (_, i) => '<i class="' + (i < n ? 'on' : '') + (RPG.PALIERS.indexOf(i + 1) >= 0 ? ' palier' : '') + '"></i>').join('') + '</span>' +
        '<ul>' + A.talents.map((t, i) => '<li class="' + (J.rpg.talents.has(t.id) ? 'acquis' : i === prochain ? 'prochain' : '') + '"><b>' + t.nom + '</b> (' + RPG.PALIERS[i] + ') : ' + t.texte + '</li>').join('') + '</ul>' +
        '<span class="bouton principal">' + (max ? 'Accompli' : 'Offrir ' + G.util.format(prix)) + '</span>';
      b.onclick = () => {
        const r = RPG.acheter(jeu, id);
        if (!r.ok) { G.Son.jouer('bouclier'); return; }
        G.Son.jouer('relique'); G.Son.cloche(196 + J.profil.rang * 8, 0.18, 3);
        G.Effets.ames(J.x + J.w / 2, J.y + J.h / 2, 30, A.couleur);
        jeu.sauver();
        majAutel(r.talent ? 'Talent éveillé : ' + r.talent.nom + '. ' + r.talent.texte : 'Le sang de l’autel coule en toi. ' + A.nom + ' ' + J.profil.points[id] + '.');
      };
      box.appendChild(b);
    }
    $('autel-message').textContent = message || '';
  }
  function fermerAutel() { cacherTout(); jeu.etat = 'jeu'; G.Entree.oublier(); }
  G.UI.autel = function () {
    if (jeu.etat !== 'jeu') return;
    jeu.etat = 'autel'; G.Entree.relacherTout();
    majAutel('');
    montrer('autel');
    const b = $('autel-attributs').querySelector('button:not([disabled])') || $('b-autel-fermer');
    b.focus();
  };
  $('b-autel-fermer').onclick = fermerAutel;
  $('autel').addEventListener('keydown', e => { if (e.code === 'Escape') { e.preventDefault(); fermerAutel(); } });

  $('b-fin-titre').onclick = () => { $('fin-texte').style.fontFamily = ''; ouvrirTitre(); };
  $('b-pause').onclick = () => G.UI.pause(true);
  // un toucher n'importe où passe la cinématique
  $('controles').addEventListener('pointerdown', () => { if (jeu.etat === 'cine') G.Cinematique.passer(); });
  $('ecran').addEventListener('pointerdown', () => { if (jeu.etat === 'cine') G.Cinematique.passer(); });
  $('b-reprendre').onclick = () => G.UI.pause(false);
  $('b-coince').onclick = () => { G.UI.pause(false); jeu.decoincer(); };
  $('b-pause-chroniques').onclick = () => ouvrirChroniques('pause');
  $('b-quitter').onclick = () => { G.Son.suspendre(false); ouvrirTitre(); };
  $('b-renaitre').onclick = () => { cacherTout(); jeu.renaitre(); };
  $('mort').addEventListener('click', e => { if (e.target === $('mort')) { cacherTout(); jeu.renaitre(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && jeu.etat === 'jeu') G.UI.pause(true); });

  // ---------------------------------------------------------------- chroniques
  let retourChroniques = 'titre';
  // Lot 14 : le détail par cercle (temps, morts, dont morts face au gardien)
  // 4.5.0 : écart avec le champion (ref = jeu.reference), et « Morts au gardien » plutôt que « Gardien »
  function tableCercles(pc, ref) {
    const zs = Object.keys(pc).sort((a, b) => a - b);
    if (!zs.length) return '';
    const avecEcart = !!(ref && zs.some(z => ref.cercles[z]));
    return '<table class="table-cercles"><tr><th>Cercle</th><th>Temps</th>' + (avecEcart ? '<th>Écart</th>' : '') + '<th>Morts</th><th>Morts au gardien</th></tr>' + zs.map(z =>
      '<tr><td>' + (R.zones[z] ? R.zones[z].nom : z) + '</td><td>' + G.util.temps(pc[z].temps) + '</td>' + (avecEcart ? '<td>' + (ref.cercles[z] ? ecartHTML(pc[z].temps - ref.cercles[z], true) : '-') + '</td>' : '') + '<td>' + pc[z].morts + '</td><td>' + pc[z].gardien + '</td></tr>').join('') + '</table>';
  }
  function ecartHTML(d, nu) {
    if (d === null || d === undefined) return '';
    const cls = Math.abs(d) < 1 ? 'egal' : d < 0 ? 'avance' : 'retard', t = G.Palmares.signe(d);
    return nu ? '<span class="ecart ' + cls + '">' + t + '</span>' : ' <span class="ecart ' + cls + '">(' + t + ')</span>';
  }
  function ouvrirChroniques(retour) {
    retourChroniques = retour;
    const vus = jeu.vus.size ? jeu.vus : new Set(G.stock.lire('bestiaire', []));
    let h = '<section><h3>Le Glas</h3><dl>' + R.prologue.map(p => '<dd>' + p + '</dd>').join('') + '</dl></section>';
    h += '<section><h3>Les cercles</h3><dl>' + Object.keys(R.zones).map(k => '<dt>' + R.zones[k].num + ' : ' + R.zones[k].nom + '</dt><dd>' + R.zones[k].texte + '</dd>').join('') + '</dl></section>';
    h += '<section><h3>Bestiaire</h3><dl>' + Object.keys(R.bestiaire).map(k => vus.has(k)
      ? '<dt>' + R.bestiaire[k].nom + '</dt><dd>' + R.bestiaire[k].texte + '</dd>'
      : '<div class="inconnu"><dt>Inconnu</dt><dd>Tu ne l’as pas encore croisé.</dd></div>').join('') + '</dl></section>';
    const lus = [];
    for (const z of Object.keys(R.steles)) R.steles[z].forEach((t, i) => { if (vus.has('stele:' + z + ':' + i)) lus.push('<dd>' + t + '</dd>'); });
    for (const z of Object.keys(R.temoins)) if (vus.has('temoin:' + z)) lus.push('<dt>' + R.temoins[z].nom + '</dt><dd>' + R.temoins[z].lignes.join(' ') + '</dd>');
    if (lus.length) h += '<section><h3>Inscriptions et témoins</h3><dl>' + lus.join('') + '</dl></section>';
    h += '<section><h3>L’Envers</h3><dl><dd>' + R.envers + '</dd></dl></section>';
    // 4.4.0 : le palmarès, par classe (plus petit temps, plus de mises à mort, élan 5 tenu le plus longtemps, combo)
    const pal = G.Palmares.lire(), cl = Object.keys(pal).filter(k => R.classes[k] && Object.keys(pal[k]).length);
    if (cl.length) h = '<section><h3>Tes records</h3><p class="note-tele">Gardés sur cet appareil. Le temps compte une partie finie ; le reste s’enregistre en jouant.</p>' +
      '<table class="table-cercles"><tr><th>Classe</th><th>Meilleur temps</th><th>Mises à mort</th><th>Élan 5 tenu</th><th>Combo</th></tr>' + cl.map(k => {
        const r = pal[k];
        return '<tr><td>' + R.classes[k].nom + '</td><td>' + (r.temps ? G.util.temps(r.temps) + (r.livree && r.livree !== 'origine' ? ' <small>(livrée ' + G.Palmares.livree(r.livree).nom + ')</small>' : '') : '-') + '</td><td>' + (r.tues || 0) + '</td><td>' + (r.elan ? G.Palmares.secondes(r.elan) : '-') + '</td><td>' + (r.combo ? '×' + r.combo : '-') + '</td></tr>';
      }).join('') + '</table></section>' + h; // en tête des Chroniques
    const t = jeu.telemetrie(), zs = Object.keys(t.cercles).sort((a, b) => a - b);
    if (zs.length) {
      const pire = zs.reduce((m, z) => (t.cercles[z].morts > (m ? t.cercles[m].morts : -1) ? z : m), null);
      h += '<section><h3>Ta nuit en chiffres</h3><p class="note-tele">Gardé sur cet appareil seulement. ' + t.fins + ' fin' + (t.fins > 1 ? 's' : '') + ' atteinte' + (t.fins > 1 ? 's' : '') + (t.finsType ? ' (cloche : ' + (t.finsType.cloche || 0) + ', coup de boule : ' + (t.finsType.boule || 0) + ')' : '') +
        (pire && t.cercles[pire].morts ? '. Le cercle qui te coûte le plus : ' + (R.zones[pire] ? R.zones[pire].nom : pire) : '') + '.</p>' +
        '<table class="table-cercles"><tr><th>Cercle</th><th>Traversées</th><th>Meilleur</th><th>Moyenne</th><th>Morts</th><th>Morts au gardien</th></tr>' + zs.map(z => {
          const l = t.cercles[z];
          return '<tr><td>' + (R.zones[z] ? R.zones[z].nom : z) + '</td><td>' + l.passages + '</td><td>' + (l.passages ? G.util.temps(l.meilleur) : '-') + '</td><td>' +
            (l.passages ? G.util.temps(l.temps / l.passages) : '-') + '</td><td>' + l.morts + '</td><td>' + l.gardien + '</td></tr>';
        }).join('') + '</table></section>';
    }
    $('chroniques-corps').innerHTML = h;
    montrer('chroniques');
  }
  $('b-chroniques-fermer').onclick = () => { if (retourChroniques === 'pause') montrer('pause'); else ouvrirTitre(); };

  // ---------------------------------------------------------------- démarrage
  jeu.demarrer();
  ouvrirTitre();
  // accès direct pour les essais : #essai-chasseur, #essai-saignee-3 ... (sans la scène du cachot ; #cachot-penitent la joue)
  const m = /^#essai-(chasseur|saignee|penitent|fossoyeuse)(?:-(\d))?$/.exec(location.hash);
  const mk = /^#cachot-(chasseur|saignee|penitent|fossoyeuse)$/.exec(location.hash);
  if (mk) { G.stock.ecrire('prologueVu', true); lancer(() => jeu.nouvellePartie(mk[1])); }
  // mode construction : #construction-3-12345 (cercle, graine), le monde sans ennemis avec le quadrillage de l'explorateur
  const mc = /^#construction-(\d)(?:-(\d+))?$/.exec(location.hash);
  if (mc) { G.stock.ecrire('prologueVu', true); lancer(() => jeu.modeConstruction(+mc[1], +(mc[2] || 1))); }
  if (m) { G.stock.ecrire('prologueVu', true); lancer(() => { jeu.nouvellePartie(m[1], true); if (m[2] && +m[2] > 1) jeu.continuer({ version: 2, classe: m[1], zone: +m[2], graine: jeu.graine, reliques: [], echos: 2000 }); }); }
})(window.G);
