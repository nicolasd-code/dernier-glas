/*
 * Le Dernier Glas : menus et liaisons DOM. Titre, prologue, choix de la classe (avec aperçu animé), pause, mort,
 * reliques, chroniques (le lore et le bestiaire, débloqué en jouant), fin. Lance la boucle de jeu.
 */
(function (G) {
  'use strict';
  const $ = id => document.getElementById(id);
  const jeu = G.Jeu, R = G.Recit;
  const ecrans = ['titre', 'prologue', 'classes', 'pause', 'mort', 'relique', 'chroniques', 'fin', 'parametres'];
  function montrer(id) { ecrans.forEach(e => { $(e).hidden = e !== id; }); }
  function cacherTout() { ecrans.forEach(e => { $(e).hidden = true; }); }
  function enJeu(oui) { $('controles').hidden = !oui; $('hud').hidden = !oui; }

  G.Sprites.charger();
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
  function ouvrirTitre() {
    jeu.etat = 'titre';
    enJeu(false);
    montrer('titre');
    const sauve = G.stock.lire('partie', null);
    $('b-continuer').hidden = !sauve;
    if (sauve) $('b-continuer').textContent = 'Continuer : ' + R.classes[sauve.classe].nom + ', ' + R.zones[sauve.zone].num.toLowerCase();
    majReglages();
    G.Son.musique('titre');
  }
  $('b-jouer').onclick = () => { G.Son.jouer('menu'); pleinEcran(); ouvrirPrologue(); };
  $('b-continuer').onclick = () => { const s = G.stock.lire('partie', null); if (!s) return; pleinEcran(); lancer(() => jeu.continuer(s)); };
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
  function ouvrirClasses() {
    montrer('classes');
    const liste = $('classes-liste');
    liste.innerHTML = '';
    apercus.length = 0;
    for (const id of ['chasseur', 'saignee', 'penitent']) {
      const C = R.classes[id];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'carte-classe';
      const barre = n => '<span class="barre">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= n ? 'on' : '') + '"></i>').join('') + '</span>';
      b.innerHTML = '<canvas width="96" height="40" aria-hidden="true"></canvas>' +
        '<div><h3>' + C.nom + '</h3><p class="epithete">' + C.titre + '</p></div>' +
        '<div style="display:grid;gap:8px;align-content:start"><p class="lore">' + C.recit + '</p>' +
        '<div class="stats"><span>Vie</span>' + barre(C.stats.vie) + '<span>Force</span>' + barre(C.stats.force) + '<span>Vitesse</span>' + barre(C.stats.vitesse) + '</div>' +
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
      g.clearRect(0, 0, 96, 40);
      const F = G.Sprites.heros[a.id];
      const cyc = apT % 3.2;
      let img, lame = null;
      if (cyc < 1.6) img = F['course' + (Math.floor(apT * 11) % 4)];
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
      if (b) { $('nom-boss').textContent = b.nom; this.annonce(b.nom, R.bestiaire[b.type].texte, 'boss', 4.5); }
    },
    majBoss(b) { if (b && !b.mort) $('vie-boss').style.transform = 'scaleX(' + Math.max(0, b.vie / b.vieMax) + ')'; },
    majBoutons(J) {
      if (!J) return;
      const fr = $('controles').querySelector('.t-frappe');
      const pret = J.ferveur >= G.Joueur.COUT_ART;
      if (fr.classList.contains('pret') !== pret) fr.classList.toggle('pret', pret);
      const h = pret ? '100%' : Math.round(J.ferveur / G.Joueur.COUT_ART * 100) + '%';
      const j = fr.querySelector('.jauge-art'); if (j.style.height !== h) j.style.height = h;
    },
    pause(oui) {
      if (oui) {
        if (jeu.etat !== 'jeu') return;
        jeu.etat = 'pause'; G.Entree.relacherTout(); G.Son.suspendre(true);
        const Z = R.zones[jeu.zone];
        $('pause-info').textContent = Z.num + ' : ' + Z.nom + '. ' + G.util.format(jeu.echos) + ' échos, ' + jeu.tues + ' mises à mort, ' + jeu.morts + ' morts.';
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
    relique(choix, rappel) {
      G.stock.ecrire('bestiaire', Array.from(jeu.vus));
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
    fin() {
      G.stock.ecrire('bestiaire', Array.from(jeu.vus));
      enJeu(false);
      let p = 0;
      montrer('fin');
      $('fin-stats').hidden = true; $('b-fin-titre').hidden = true; $('fin-pied').hidden = false;
      const aff = () => { const el = $('fin-texte'); el.textContent = R.fin[p]; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; if (p === 3) G.Son.cloche(98, 0.3, 7); };
      aff();
      $('fin').onclick = e => {
        if (e.target.id === 'b-fin-titre') return;
        if ($('b-fin-titre').hidden === false) return;
        p++;
        if (p < R.fin.length) { aff(); return; }
        $('fin-texte').textContent = 'Le Dernier Glas';
        $('fin-texte').style.fontFamily = 'var(--f-titre)';
        const st = $('fin-stats');
        st.innerHTML = '<dl style="display:contents"><dt>Classe</dt><dd>' + R.classes[jeu.classe].nom + '</dd><dt>Temps</dt><dd>' + G.util.temps(jeu.temps) + '</dd><dt>Échos de sang</dt><dd>' + G.util.format(jeu.echos) + '</dd><dt>Mises à mort</dt><dd>' + jeu.tues + '</dd><dt>Plus long combo</dt><dd>×' + jeu.comboMax + '</dd><dt>Morts</dt><dd>' + jeu.morts + '</dd></dl>';
        st.hidden = false; $('fin-pied').hidden = true; $('b-fin-titre').hidden = false;
      };
    }
  };
  $('b-fin-titre').onclick = () => { $('fin-texte').style.fontFamily = ''; ouvrirTitre(); };
  $('b-pause').onclick = () => G.UI.pause(true);
  $('b-reprendre').onclick = () => G.UI.pause(false);
  $('b-pause-chroniques').onclick = () => ouvrirChroniques('pause');
  $('b-quitter').onclick = () => { G.Son.suspendre(false); ouvrirTitre(); };
  $('b-renaitre').onclick = () => { cacherTout(); jeu.renaitre(); };
  $('mort').addEventListener('click', e => { if (e.target === $('mort')) { cacherTout(); jeu.renaitre(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && jeu.etat === 'jeu') G.UI.pause(true); });

  // ---------------------------------------------------------------- chroniques
  let retourChroniques = 'titre';
  function ouvrirChroniques(retour) {
    retourChroniques = retour;
    const vus = jeu.vus.size ? jeu.vus : new Set(G.stock.lire('bestiaire', []));
    let h = '<section><h3>Le Glas</h3><dl>' + R.prologue.map(p => '<dd>' + p + '</dd>').join('') + '</dl></section>';
    h += '<section><h3>Les cercles</h3><dl>' + Object.keys(R.zones).map(k => '<dt>' + R.zones[k].num + ' : ' + R.zones[k].nom + '</dt><dd>' + R.zones[k].texte + '</dd>').join('') + '</dl></section>';
    h += '<section><h3>Bestiaire</h3><dl>' + Object.keys(R.bestiaire).map(k => vus.has(k)
      ? '<dt>' + R.bestiaire[k].nom + '</dt><dd>' + R.bestiaire[k].texte + '</dd>'
      : '<div class="inconnu"><dt>Inconnu</dt><dd>Tu ne l’as pas encore croisé.</dd></div>').join('') + '</dl></section>';
    h += '<section><h3>L’Envers</h3><dl><dd>' + R.envers + '</dd></dl></section>';
    const rec = G.stock.lire('records', {});
    const lignes = Object.keys(rec).map(k => '<dt>' + R.classes[k].nom + '</dt><dd>' + G.util.temps(rec[k].temps) + ', ' + G.util.format(rec[k].echos) + ' échos, ' + rec[k].morts + ' morts</dd>');
    if (lignes.length) h += '<section><h3>Tes meilleures nuits</h3><dl>' + lignes.join('') + '</dl></section>';
    $('chroniques-corps').innerHTML = h;
    montrer('chroniques');
  }
  $('b-chroniques-fermer').onclick = () => { if (retourChroniques === 'pause') montrer('pause'); else ouvrirTitre(); };

  // ---------------------------------------------------------------- démarrage
  jeu.demarrer();
  ouvrirTitre();
  // accès direct pour les essais : #essai-chasseur, #essai-saignee-3 ...
  const m = /^#essai-(chasseur|saignee|penitent)(?:-(\d))?$/.exec(location.hash);
  if (m) { G.stock.ecrire('prologueVu', true); lancer(() => { jeu.nouvellePartie(m[1]); if (m[2] && +m[2] > 1) jeu.continuer({ classe: m[1], zone: +m[2], graine: jeu.graine, reliques: [] }); }); }
})(window.G);
