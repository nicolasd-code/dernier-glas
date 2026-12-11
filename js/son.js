/*
 * Le Dernier Glas : sons et musique, tout synthétisé (Web Audio), aucun fichier.
 * Musique par défaut (lot 15) : du ROCK, guitares saturées, basse, batterie, solo en combat (voir ROCK plus bas).
 * Bruitages : bruit filtré et oscillateurs à enveloppe courte. Cloches : partiels inharmoniques (vraie cloche d'église).
 * Musique « orgue » (réglage, et toujours dans les sanctuaires) : un bourdon grave, des accords de chœur lents, des glas lointains, et des percussions qui montent avec
 * l'intensité du combat (G.Son.intensite). Une réverbération de cathédrale générée relie le tout.
 * Le contexte audio ne démarre qu'après un toucher (règle des navigateurs).
 */
(function (G) {
  'use strict';
  let ctx = null, maitre, sortieSfx, sortieMus, reverb, bruit = null;
  // Les volumes viennent des réglages (config.js) ; « muet » = volume général à zéro.
  const RG = G.Reglages;
  let muet = RG.lire('volumeGeneral') <= 0;
  const dernier = {};
  const S = (G.Son = { pret: false });

  function creerReverb(duree, decroit) {
    const n = Math.floor(ctx.sampleRate * duree), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decroit); }
    const cv = ctx.createConvolver(); cv.buffer = b; return cv;
  }

  S.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    maitre = ctx.createGain(); maitre.gain.value = RG.lire('volumeGeneral');
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    maitre.connect(comp); comp.connect(ctx.destination);
    sortieSfx = ctx.createGain(); sortieSfx.gain.value = RG.lire('volumeEffets'); sortieSfx.connect(maitre);
    sortieMus = ctx.createGain(); sortieMus.gain.value = RG.lire('volumeMusique'); sortieMus.connect(maitre);
    reverb = creerReverb(2.8, 2.6);
    const rg = ctx.createGain(); rg.gain.value = 0.32; reverb.connect(rg); rg.connect(maitre);
    const n = ctx.sampleRate * 2; bruit = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = bruit.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    S.pret = true;
    Musique.demarrer();
  };
  S.muet = () => muet;
  // Coupe ou rétablit le son (garde le dernier volume non nul pour le rétablir).
  let volumeAvantMuet = RG.lire('volumeGeneral') || 0.9;
  S.basculer = function () {
    if (muet) RG.ecrire('volumeGeneral', volumeAvantMuet || 0.9);
    else { volumeAvantMuet = RG.lire('volumeGeneral'); RG.ecrire('volumeGeneral', 0); }
    return muet;
  };
  // Les curseurs de volume agissent tout de suite (rampe courte : pas de claquement).
  RG.ecouter((cle, v) => {
    if (cle === 'volumeGeneral') { muet = v <= 0; if (maitre) maitre.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }
    else if (cle === 'volumeEffets' && sortieSfx) sortieSfx.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    else if (cle === 'volumeMusique' && sortieMus) sortieMus.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  });
  S.suspendre = function (oui) { if (ctx) { if (oui) ctx.suspend(); else ctx.resume(); } };

  // ---------------------------------------------------------------- briques
  function env(g, t, a, v, r) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + r); }
  function sortie(vers, reverbe) {
    const g = ctx.createGain(); g.connect(vers || sortieSfx);
    if (reverbe) { const s = ctx.createGain(); s.gain.value = reverbe; g.connect(s); s.connect(reverb); }
    return g;
  }
  function souffle(t, dur, type, f0, f1, q, vol, a, reverbe, vers) {
    const src = ctx.createBufferSource(); src.buffer = bruit; src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = sortie(vers, reverbe); env(g, t, a || 0.005, vol, dur);
    src.connect(f); f.connect(g); src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }
  function ton(t, dur, type, f0, f1, vol, a, reverbe, vers) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur);
    const g = sortie(vers, reverbe); env(g, t, a || 0.004, vol, dur);
    o.connect(g); o.start(t); o.stop(t + dur + 0.05);
  }
  function cloche(t, f0, vol, duree, vers) {
    const partiels = [0.56, 0.92, 1.19, 1.71, 2, 2.74, 3, 3.76, 4.07];
    const amps = [1, 0.7, 0.6, 0.5, 0.45, 0.3, 0.25, 0.18, 0.12];
    partiels.forEach((p, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * p * (1 + (Math.random() - 0.5) * 0.004);
      const g = sortie(vers, 0.9); const d = duree * (1.2 - i * 0.1);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * amps[i], t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); o.start(t); o.stop(t + d + 0.1);
    });
  }
  S.cloche = (f, vol, d) => { if (S.pret) cloche(ctx.currentTime, f || 196, vol || 0.25, d || 4); };

  // ---------------------------------------------------------------- bruitages
  const SFX = {
    lame(t, v) { souffle(t, 0.11, 'bandpass', 3600 * v, 700, 1.4, 0.32, 0.004, 0.1); ton(t, 0.06, 'triangle', 300 * v, 120, 0.08); },
    lameLourde(t) { souffle(t, 0.22, 'bandpass', 1600, 260, 1.2, 0.42, 0.01, 0.2); ton(t, 0.18, 'sine', 120, 50, 0.22); },
    touche(t, v) { souffle(t, 0.09, 'lowpass', 2400, 300, 0.8, 0.5); ton(t, 0.12, 'sine', 170 * v, 55, 0.4); souffle(t + 0.01, 0.06, 'highpass', 5000, 3000, 1, 0.12); },
    tue(t) { souffle(t, 0.28, 'lowpass', 1400, 120, 0.9, 0.6, 0.004, 0.25); ton(t, 0.25, 'square', 90, 30, 0.14); ton(t, 0.3, 'sine', 140, 38, 0.5); },
    saut(t) { ton(t, 0.09, 'sine', 260, 520, 0.12); souffle(t, 0.08, 'highpass', 2200, 4000, 1, 0.06); },
    doubleSaut(t) { souffle(t, 0.18, 'bandpass', 900, 2600, 2, 0.22, 0.01, 0.2); ton(t, 0.12, 'triangle', 420, 760, 0.06); },
    atterrit(t) { souffle(t, 0.08, 'lowpass', 600, 120, 1, 0.22); },
    ruee(t) { souffle(t, 0.2, 'bandpass', 600, 4200, 1.6, 0.36, 0.01, 0.15); ton(t, 0.16, 'sawtooth', 90, 200, 0.05); },
    mur(t) { souffle(t, 0.06, 'highpass', 1800, 900, 1, 0.12); },
    blesse(t) { ton(t, 0.35, 'sawtooth', 160, 45, 0.3); souffle(t, 0.3, 'lowpass', 1800, 150, 0.8, 0.5, 0.004, 0.3); ton(t, 0.5, 'sine', 70, 35, 0.6); },
    tir(t) { souffle(t, 0.4, 'lowpass', 5000, 90, 0.7, 0.9, 0.002, 0.5); ton(t, 0.3, 'sine', 160, 35, 0.8); souffle(t, 0.05, 'highpass', 6000, 3000, 1, 0.3); },
    dard(t) { ton(t, 0.12, 'sine', 1100, 260, 0.14); souffle(t, 0.07, 'bandpass', 2400, 900, 3, 0.12); },
    nova(t) { souffle(t, 0.7, 'lowpass', 3000, 80, 1, 0.8, 0.01, 0.6); ton(t, 0.6, 'sawtooth', 220, 40, 0.18); ton(t, 0.8, 'sine', 90, 30, 0.6); },
    sentence(t) { cloche(t, 110, 0.18, 2.5); souffle(t, 0.5, 'lowpass', 2000, 100, 1, 0.7, 0.01, 0.4); ton(t, 0.45, 'sine', 80, 30, 0.7); },
    ecrase(t) { ton(t, 0.4, 'sine', 110, 28, 0.9); souffle(t, 0.4, 'lowpass', 1200, 60, 0.7, 0.8, 0.003, 0.4); },
    explose(t) { souffle(t, 0.8, 'lowpass', 2600, 50, 0.6, 1, 0.003, 0.5); ton(t, 0.7, 'sine', 90, 22, 0.9); },
    bouclier(t) { [1200, 1810, 2630, 3400].forEach((f, i) => ton(t, 0.25 - i * 0.04, 'square', f, f * 0.99, 0.05)); souffle(t, 0.05, 'highpass', 6000, 4000, 1, 0.2); },
    elan(t) { ton(t, 0.22, 'sawtooth', 300, 700, 0.06); souffle(t, 0.2, 'bandpass', 800, 2000, 4, 0.08); },
    cri(t) { ton(t, 0.3, 'sawtooth', 700, 320, 0.07, 0.02, 0.3); ton(t, 0.3, 'square', 707, 300, 0.04, 0.02); },
    // lot 18 : le cri (gorge saturée + souffle), la gnôle (glouglou et « ahh »), la flamme de la résurrection
    hurlement(t) { ton(t, 0.5, 'sawtooth', 210, 120, 0.22, 0.01, 0.3); ton(t, 0.5, 'square', 214, 118, 0.1, 0.01); souffle(t, 0.45, 'bandpass', 900, 500, 1.5, 0.5, 0.01, 0.3); ton(t, 0.3, 'sine', 70, 35, 0.6); },
    gnole(t) { for (let i = 0; i < 2; i++) souffle(t + i * 0.07, 0.06, 'lowpass', 500, 180, 5, 0.3); ton(t + 0.16, 0.35, 'sawtooth', 160, 110, 0.08, 0.02, 0.2); souffle(t + 0.16, 0.3, 'bandpass', 700, 400, 1, 0.12, 0.03); },
    flamme(t) { souffle(t, 1.2, 'lowpass', 300, 2400, 0.7, 0.7, 0.05, 0.6); ton(t, 1, 'sine', 50, 90, 0.5, 0.05, 0.5); for (let i = 0; i < 6; i++) souffle(t + 0.1 + i * 0.12, 0.03, 'highpass', 3000, 2500, 1, 0.15); },
    fiole(t) { [1568, 2093, 2637].forEach((f, i) => ton(t + i * 0.06, 0.4, 'sine', f, f, 0.08, 0.004, 0.5)); },
    boire(t) { for (let i = 0; i < 3; i++) souffle(t + i * 0.1, 0.07, 'lowpass', 700, 200, 4, 0.3); ton(t + 0.32, 0.5, 'sine', 330, 660, 0.08, 0.02, 0.4); },
    echo(t, v) { ton(t, 0.12, 'sine', 900 + v * 40, 1400 + v * 40, 0.04); },
    sifflement(t) { souffle(t, 0.5, 'highpass', 3000, 6000, 1, 0.1, 0.05); },
    projectile(t) { ton(t, 0.18, 'sine', 600, 200, 0.08); souffle(t, 0.12, 'bandpass', 1200, 500, 2, 0.08); },
    feu(t) { souffle(t, 0.35, 'lowpass', 1500, 300, 0.7, 0.3, 0.02); },
    choc(t) { ton(t, 0.25, 'sine', 70, 30, 0.6); souffle(t, 0.3, 'lowpass', 800, 60, 1, 0.5); },
    envers(t) { ton(t, 1.4, 'sine', 55, 40, 0.6, 0.05, 0.8); ton(t, 1.6, 'triangle', 440, 220, 0.08, 0.3, 1); cloche(t, 70, 0.2, 5); },
    remonte(t) { ton(t, 1, 'triangle', 220, 660, 0.1, 0.05, 0.8); cloche(t, 262, 0.15, 3); },
    gong(t) { cloche(t, 98, 0.32, 6); },
    clocheCheck(t) { cloche(t, 196, 0.28, 4.5); cloche(t + 0.02, 294, 0.1, 3); },
    relique(t) { [523, 659, 784, 1046].forEach((f, i) => ton(t + i * 0.08, 0.7, 'triangle', f, f, 0.07, 0.01, 0.7)); },
    combo(t, v) { ton(t, 0.18, 'square', 220 * Math.pow(1.06, Math.min(v, 24)), 220 * Math.pow(1.06, Math.min(v, 24)), 0.035); },
    porte(t) { ton(t, 0.8, 'sawtooth', 50, 40, 0.2); souffle(t, 0.8, 'lowpass', 500, 80, 1, 0.4); },
    rafale(t) { souffle(t, 0.25, 'bandpass', 2000, 700, 2, 0.12); },
    pas(t) { souffle(t, 0.04, 'lowpass', 400, 120, 1, 0.05); },
    menu(t) { ton(t, 0.08, 'triangle', 660, 660, 0.06); },
    battement(t) { ton(t, 0.12, 'sine', 62, 40, 0.5); ton(t + 0.18, 0.12, 'sine', 55, 36, 0.35); }
  };
  // Joue un bruitage (v : variation de hauteur), limité à une fois toutes les 25 ms par nom
  S.jouer = function (nom, v) {
    if (!S.pret || muet) return;
    const t = ctx.currentTime;
    if (dernier[nom] && t - dernier[nom] < 0.025) return;
    dernier[nom] = t;
    const f = SFX[nom]; if (!f) return;
    try { f(t, v === undefined ? 0.9 + Math.random() * 0.2 : v); } catch (e) { /* ignoré */ }
  };

  // ---------------------------------------------------------------- musique
  // Deux moteurs : l'« orgue » (bourdon, chœur, glas : la musique d'avant, gardée pour les sanctuaires et en réglage)
  // et le ROCK (lot 15) : deux guitares saturées doublées gauche/droite, une basse, une batterie, et une guitare
  // solo quand le combat s'emballe. Tout est synthétisé : oscillateurs en dents de scie → distorsion → « baffle ».
  const NOTES = n => 440 * Math.pow(2, (n - 69) / 12);
  const THEMES = {
    titre: { racine: 38, tempo: 64, accords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], glas: 9 },
    1: { racine: 38, tempo: 92, accords: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-5, -1, 2]], glas: 14 },
    2: { racine: 36, tempo: 84, accords: [[0, 3, 7], [1, 5, 8], [-2, 3, 7], [0, 3, 6]], glas: 7 },
    3: { racine: 33, tempo: 100, accords: [[0, 3, 7], [0, 3, 6], [-4, 0, 3], [-1, 3, 6]], glas: 18 },
    4: { racine: 35, tempo: 88, accords: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -2, 2]], glas: 12 },   // le Fleuve : houle lente
    5: { racine: 34, tempo: 120, accords: [[0, 3, 6], [1, 4, 7], [0, 3, 6], [-2, 1, 5]], glas: 8 },    // Dis : marche de forge
    6: { racine: 32, tempo: 76, accords: [[0, 3, 7], [0, 2, 7], [-3, 0, 5], [-5, -1, 2]], glas: 16 },  // le Bois : presque silence
    7: { racine: 31, tempo: 112, accords: [[0, 1, 7], [0, 3, 6], [-1, 3, 6], [1, 4, 8]], glas: 11 },
    calme: { racine: 40, tempo: 52, accords: [[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [0, 4, 7]], glas: 6 }, // sanctuaires
    boss: { racine: 33, tempo: 138, accords: [[0, 3, 7], [1, 4, 8], [0, 3, 6], [-2, 1, 5]], glas: 6 },
    fin: { racine: 40, tempo: 56, accords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [0, 4, 7]], glas: 5 }
  };
  // Thèmes rock. racine : note MIDI de la corde grave ; prog : fondamentale de chaque mesure (demi-tons) ;
  // riff : 16 doubles croches par mesure. x = corde grave étouffée (palm mute), o = quinte ouverte sur la
  // fondamentale, 1 à 9 / a b c = quinte ouverte à tant de demi-tons, t = trémolo sur la note de la mesure,
  // - = on tient la note, . = silence. batterie : rock, galop, lourd, marche, blast. gamme : pour le solo.
  // min : intensité plancher (le rock ne s'arrête jamais tout à fait). Les sanctuaires restent à l'orgue.
  const MINEUR = [0, 2, 3, 5, 7, 8, 10], HARMO = [0, 2, 3, 5, 7, 8, 11], PHRYG = [0, 1, 3, 5, 7, 8, 10];
  const ROCK = {
    titre: { racine: 38, tempo: 96, prog: [0, -2, -4, -5], riff: ['o-------o---3-5-', 'o-------o---3-1-'], batterie: 'lourd', gamme: MINEUR, min: 0.3, glas: 8 },
    1: { racine: 40, tempo: 152, prog: [0, 0, -4, -2], riff: ['x-x-xxo-x-x-xx3-', 'x-x-xxo-x-xx5-3-'], batterie: 'rock', gamme: MINEUR, min: 0.3, glas: 16 },
    2: { racine: 38, tempo: 132, prog: [0, 1, -2, 0], riff: ['o---x-x-o---x-x-', 'o-----x-x-6-5-1-'], batterie: 'rock', gamme: HARMO, min: 0.3, glas: 8, orgue: true },
    3: { racine: 40, tempo: 178, prog: [0, 0, 1, -1], riff: ['x.xxx.xxx.xxo-3-', 'x.xxx.xxx.xx1-o-'], batterie: 'galop', gamme: PHRYG, min: 0.3, glas: 16 },
    4: { racine: 38, tempo: 140, prog: [0, -2, -4, -5], riff: ['x--x--x-x--x-6-5', 'x--x--x-o---3---'], batterie: 'rock', gamme: MINEUR, min: 0.3, glas: 12 },
    5: { racine: 37, tempo: 124, prog: [0, 0, 1, 0], riff: ['x.x.x.x.o---6---', 'x.x.x.x.1---o---'], batterie: 'marche', gamme: PHRYG, min: 0.3, glas: 8 },
    6: { racine: 36, tempo: 88, prog: [0, -2, -3, -5], riff: ['o-------5-----3-', 'o-------6---5---'], batterie: 'lourd', gamme: MINEUR, min: 0.3, glas: 12, orgue: true },
    7: { racine: 37, tempo: 188, prog: [0, 1, 0, -1], riff: ['tttttttttttttttt', 'tttttttto-------'], batterie: 'blast', gamme: PHRYG, min: 0.35, glas: 8 },
    boss: { racine: 38, tempo: 168, prog: [0, 1, -2, 0], riff: ['x.xxx.xxo-x.xx6-', 'x.xxx.xx1-x.xxo-'], batterie: 'galop', gamme: HARMO, min: 0.6, glas: 8 },
    fin: { racine: 40, tempo: 72, prog: [0, -4, -2, 0], riff: ['o---------------', 'o-------5-------'], batterie: 'lourd', gamme: MINEUR, min: 0.25, glas: 4, orgue: true }
  };
  const rockActif = () => RG.lire('musique') !== 'orgue';

  // Courbe de saturation : douce au début, écrasée ensuite (un overdrive poussé à fond)
  function courbeSaturation(k) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    return c;
  }
  // Une guitare : entrée → coupe-bas → gain → saturation → « baffle » (passe-bas, creux dans les médiums) → panoramique
  function chaineGuitare(pan, gainSortie, coupeHaut) {
    const entree = ctx.createGain();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    const pre = ctx.createGain(); pre.gain.value = 7;
    const sat = ctx.createWaveShaper(); sat.curve = courbeSaturation(60); sat.oversample = '2x';
    const creux = ctx.createBiquadFilter(); creux.type = 'peaking'; creux.frequency.value = 700; creux.Q.value = 0.9; creux.gain.value = -5;
    const presence = ctx.createBiquadFilter(); presence.type = 'peaking'; presence.frequency.value = 2400; presence.Q.value = 1; presence.gain.value = 4;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = coupeHaut || 4200; lp.Q.value = 0.7;
    const sortieG = ctx.createGain(); sortieG.gain.value = gainSortie;
    entree.connect(hp); hp.connect(pre); pre.connect(sat); sat.connect(creux); creux.connect(presence); presence.connect(lp); lp.connect(sortieG);
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; sortieG.connect(p); return { entree, sortie: p }; }
    return { entree, sortie: sortieG };
  }

  const Musique = {
    theme: THEMES.titre, nom: 'titre', intens: 0, cible: 0, pas: 0, prochain: 0, bourdon: null, filtre: null, minuterie: null, bus: null,
    demarrer() {
      if (this.minuterie) return;
      this.bus = ctx.createGain(); this.bus.gain.value = 1; this.bus.connect(sortieMus);
      const sm = ctx.createGain(); sm.gain.value = 0.5; this.bus.connect(sm); sm.connect(reverb);
      this.filtre = ctx.createBiquadFilter(); this.filtre.type = 'lowpass'; this.filtre.frequency.value = 260; this.filtre.Q.value = 3;
      this.drone = ctx.createGain(); this.drone.gain.value = 0.16; this.filtre.connect(this.drone); this.drone.connect(this.bus);
      this.bourdon = [0, 0.13, -0.11].map(det => {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.value = NOTES(this.theme.racine - 12) * (1 + det / 100); o.connect(this.filtre); o.start(); return o;
      });
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 90; lfo.connect(lg); lg.connect(this.filtre.frequency); lfo.start();
      // le rock : son propre bus, peu de réverbération (sinon tout devient bouillie)
      this.rbus = ctx.createGain(); this.rbus.gain.value = 0.9; this.rbus.connect(sortieMus);
      const rs = ctx.createGain(); rs.gain.value = 0.1; this.rbus.connect(rs); rs.connect(reverb);
      this.gL = chaineGuitare(-0.7, 0.11); this.gR = chaineGuitare(0.7, 0.11);
      this.gSolo = chaineGuitare(0, 0.07, 5200);
      [this.gL, this.gR, this.gSolo].forEach(g => g.sortie.connect(this.rbus));
      // écho du solo
      const d = ctx.createDelay(1), dg = ctx.createGain(); d.delayTime.value = 0.32; dg.gain.value = 0.3;
      this.gSolo.sortie.connect(d); d.connect(dg); dg.connect(d); dg.connect(this.rbus);
      this.prochain = ctx.currentTime + 0.1;
      this.choisir(this.nom);
      this.minuterie = setInterval(() => this.planifier(), 40);
    },
    // le thème vraiment joué : rock si le réglage le veut et si le thème en a un (les sanctuaires restent calmes)
    choisir(nom) {
      this.nom = nom;
      const rock = rockActif() && ROCK[nom];
      this.rock = rock || null;
      this.theme = THEMES[nom] || THEMES[1];
      if (!ctx || !this.bourdon) return;
      const th = this.theme;
      this.bourdon.forEach((o, i) => o.frequency.setTargetAtTime(NOTES(th.racine - 12) * (1 + [0, 0.13, -0.11][i] / 100), ctx.currentTime, 0.8));
      this.drone.gain.setTargetAtTime(rock ? 0.035 : 0.16, ctx.currentTime, 0.4);
    },
    changer(nom) {
      if (nom === this.nom && !!this.rock === !!(rockActif() && ROCK[nom])) return;
      this.choisir(nom); this.pas = 0;
      if (this.rock && ctx) this.crash(ctx.currentTime + 0.05, 0.5);
    },
    planifier() {
      if (!ctx || ctx.state !== 'running') return;
      const R = this.rock;
      const cible = R ? Math.max(R.min, this.cible) : this.cible;
      // le rock monte vite et redescend lentement
      this.intens += (cible - this.intens) * (cible > this.intens ? 0.18 : 0.04);
      this.filtre.frequency.setTargetAtTime(220 + this.intens * 900, ctx.currentTime, 0.3);
      const dt = R ? 60 / R.tempo / 4 : 60 / this.theme.tempo / 2; // rock : doubles croches ; orgue : croches
      while (this.prochain < ctx.currentTime + 0.15) {
        if (R) this.noteRock(this.prochain, this.pas, dt); else this.note(this.prochain, this.pas, dt);
        this.prochain += dt; this.pas++;
      }
    },
    // ------------------------------------------------ rock
    // une attaque de guitare : quinte (fondamentale, quinte, octave) ou note seule ; étouffée = filtrée et courte
    guitare(t, dur, n, quinte, etouffe, vol) {
      const notes = quinte ? [n, n + 7, n + 12] : [n, n + 7];
      [[this.gL, -7, 0], [this.gR, 7, 0.006]].forEach(([g, det, dec]) => {
        const env = ctx.createGain(), t0 = t + dec, fin = t0 + dur;
        env.gain.setValueAtTime(0.0001, t0); env.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
        env.gain.setValueAtTime(vol * (etouffe ? 0.5 : 0.85), t0 + Math.min(dur * 0.5, 0.06));
        env.gain.exponentialRampToValueAtTime(0.0001, fin + (etouffe ? 0.02 : 0.08));
        let dest = env;
        if (etouffe) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 1.2; env.connect(f); f.connect(g.entree); }
        else env.connect(g.entree);
        for (const m of notes) {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTES(m); o.detune.value = det + (Math.random() - 0.5) * 6;
          o.connect(dest); o.start(t0); o.stop(fin + 0.12);
        }
      });
    },
    basse(t, dur, n, vol) {
      const o = ctx.createOscillator(), s = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; s.type = 'sine'; o.frequency.value = NOTES(n - 12); s.frequency.value = NOTES(n - 24);
      f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 2;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f); s.connect(g); f.connect(g); g.connect(this.rbus);
      o.start(t); s.start(t); o.stop(t + dur + 0.02); s.stop(t + dur + 0.02);
    },
    solo(t, dur, n, vol) {
      const o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = NOTES(n);
      v.frequency.value = 6; vg.gain.value = NOTES(n) * 0.012; v.connect(vg); vg.connect(o.frequency); // vibrato
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
      o.connect(g); g.connect(this.gSolo.entree); o.start(t); v.start(t); o.stop(t + dur + 0.1); v.stop(t + dur + 0.1);
    },
    grosseCaisse(t, v) { ton(t, 0.16, 'sine', 150, 42, 0.55 * v, 0.002, 0, this.rbus); souffle(t, 0.012, 'highpass', 3500, 3000, 1, 0.12 * v, 0.001, 0, this.rbus); },
    caisseClaire(t, v) { souffle(t, 0.17, 'bandpass', 2000, 1400, 0.7, 0.42 * v, 0.002, 0.25, this.rbus); ton(t, 0.08, 'triangle', 230, 170, 0.2 * v, 0.002, 0, this.rbus); },
    charley(t, v, ouvert) { souffle(t, ouvert ? 0.2 : 0.03, 'highpass', 8500, 7500, 1, (ouvert ? 0.07 : 0.06) * v, 0.001, 0, this.rbus); },
    crash(t, v) { souffle(t, 1.5, 'highpass', 5200, 3800, 0.6, 0.16 * v, 0.002, 0.3, this.rbus); },
    tom(t, f, v) { ton(t, 0.22, 'sine', f, f * 0.55, 0.4 * v, 0.002, 0.1, this.rbus); },
    noteRock(t, p, dt) {
      const R = this.rock, I = this.intens, pm = p % 16, mesure = Math.floor(p / 16);
      const racine = R.racine + R.prog[mesure % R.prog.length];
      const riff = R.riff[mesure % R.riff.length], c = riff[pm];
      // ---- guitares
      if (c !== '-' && c !== '.') {
        let dur = 1; while (pm + dur < 16 && riff[pm + dur] === '-') dur++;
        const leger = I < 0.18; // plancher bas : seulement les accords ouverts, plus doux
        if (c === 'x') { if (!leger) this.guitare(t, dt * 0.9, racine, false, true, 0.5); }
        else if (c === 't') this.guitare(t, dt * 0.85, racine + (pm >= 8 && mesure % 2 ? 1 : 0), false, false, 0.38);
        else { const off = c === 'o' ? 0 : parseInt(c, 16); this.guitare(t, dt * dur * 0.97, racine + off, true, false, leger ? 0.3 : 0.5); }
      }
      // ---- basse : suit la fondamentale (croches ; doubles croches sur les chugs quand ça chauffe)
      if (pm % 2 === 0 || (I > 0.6 && c === 'x')) {
        const off = c >= '1' && c <= '9' || c >= 'a' && c <= 'c' ? parseInt(c, 16) : 0;
        if (c !== '.') this.basse(t, dt * 1.8, racine + off, 0.16 + I * 0.06);
      }
      // ---- batterie
      const B = R.batterie, crashDebut = pm === 0 && (mesure % 4 === 0 || I > 0.75);
      if (crashDebut && I > 0.25) this.crash(t, 0.8);
      const fill = mesure % 4 === 3 && pm >= 12 && I > 0.3;
      if (fill) { this.tom(t, [200, 170, 140, 110][pm - 12], 0.9); if (pm % 2 === 0) this.caisseClaire(t, 0.7); return; }
      if (B === 'blast') {
        this.grosseCaisse(t, 0.8);
        if (pm % 2 === 1 || I < 0.4 && pm % 4 === 2) this.caisseClaire(t, 0.75);
        if (pm % 2 === 0) this.charley(t, 0.8);
      } else if (B === 'galop') {
        if (pm % 4 !== 1 || I > 0.6) this.grosseCaisse(t, 0.8); // tagada-tagada, double pédale quand ça chauffe
        if (pm % 8 === 4) this.caisseClaire(t, 1);
        if (pm % 2 === 0) this.charley(t, 0.8, pm % 8 === 6 && I > 0.7);
      } else if (B === 'lourd') {
        if (pm === 0 || pm === 10 || (I > 0.6 && (pm === 3 || pm === 6))) this.grosseCaisse(t, 1);
        if (pm === 8) this.caisseClaire(t, 1);
        if (pm % 4 === 0) this.charley(t, 0.7, I > 0.5 && pm % 8 === 4);
      } else if (B === 'marche') {
        if (pm % 4 === 0 || (I > 0.55 && pm % 2 === 0)) this.grosseCaisse(t, 0.9);
        if (pm % 8 === 4) { this.caisseClaire(t, 1); this.tom(t, 90, 0.4); }
        if (pm % 2 === 0) this.charley(t, 0.7);
      } else { // rock
        if (pm === 0 || pm === 6 || pm === 10 || (I > 0.55 && (pm === 3 || pm === 11 || pm === 14)) || (I > 0.8 && pm % 2 === 1 && c === 'x')) this.grosseCaisse(t, 0.95);
        if (pm % 8 === 4) this.caisseClaire(t, 1);
        if (I > 0.5 ? true : pm % 2 === 0) this.charley(t, pm % 2 ? 0.55 : 0.85, pm === 14 && I > 0.6);
      }
      // ---- solo : quand le combat s'emballe (croches, notes de la gamme, motif qui revient toutes les 2 mesures)
      if (I > 0.72 && pm % 2 === 0) {
        const g = R.gamme, graine = (mesure % 2) * 16 + pm, h = Math.sin(graine * 12.9898 + R.tempo) * 43758.5453, r = h - Math.floor(h);
        if (r < 0.82) {
          const deg = Math.floor(r * 10) % g.length, oct = r > 0.6 ? 24 : 12;
          this.solo(t, dt * (r < 0.15 ? 4 : 1.8), racine + 12 + oct + g[deg] - (r > 0.7 ? 12 : 0), 0.22);
        }
      }
      // ---- l'identité gothique reste : un glas, et l'orgue sur certains thèmes
      if (pm === 0 && mesure % R.glas === R.glas - 1) cloche(t, NOTES(R.racine + 24), 0.1, 5, this.bus);
      if (R.orgue && pm === 0 && mesure % 2 === 0) [0, 3, 7].forEach(n => ton(t, dt * 30, 'triangle', NOTES(racine + 36 + n), NOTES(racine + 36 + n), 0.012, 0.3, 0.6, this.bus));
    },
    // ------------------------------------------------ orgue (la musique d'avant)
    note(t, p, dt) {
      const th = this.theme, I = this.intens, mesure = Math.floor(p / 16), ac = th.accords[mesure % th.accords.length];
      const B = this.bus;
      // accord de chœur à chaque mesure
      if (p % 16 === 0) ac.forEach((n, i) => {
        const f = NOTES(th.racine + 24 + n);
        [0, 0.6].forEach(det => {
          const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f * (1 + det / 100);
          const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 4.5 + i * 0.3; vg.gain.value = f * 0.006; v.connect(vg); vg.connect(o.frequency);
          const g = ctx.createGain(); const d = dt * 16;
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + d * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + d * 1.05);
          o.connect(g); g.connect(B); o.start(t); v.start(t); o.stop(t + d * 1.1); v.stop(t + d * 1.1);
        });
      });
      // glas lointain
      if (p % (th.glas * 8) === 0 && p > 0) cloche(t, NOTES(th.racine + 12), 0.12, 6, B);
      // basse pulsée
      if (I > 0.15 && p % 4 === 0) ton(t, dt * 3, 'sawtooth', NOTES(th.racine + ac[0]), NOTES(th.racine + ac[0]), 0.05 + I * 0.06, 0.01, 0, B);
      // tambours : le cœur, puis la charge
      if (I > 0.08) {
        const kick = p % 8 === 0 || (I > 0.55 && p % 8 === 3) || (I > 0.8 && p % 4 === 2);
        if (kick) { ton(t, 0.28, 'sine', 110, 36, 0.35 + I * 0.25, 0.002, 0.1, B); }
        if (I > 0.4 && p % 8 === 4) souffle(t, 0.18, 'bandpass', 1800, 900, 1, 0.12 * I, 0.002, 0.3, B);
        if (I > 0.65 && p % 2 === 1) souffle(t, 0.04, 'highpass', 7000, 6000, 1, 0.05 * I, 0.001, 0, B);
        if (I > 0.75 && p % 16 === 14) { ton(t, 0.2, 'sine', 180, 60, 0.3, 0.002, 0.2, B); ton(t + dt / 2, 0.2, 'sine', 160, 55, 0.3, 0.002, 0.2, B); }
      }
      // mélodie d'orgue en combat intense
      if (I > 0.5 && p % 4 === 2 && Math.random() < 0.5) {
        const n = ac[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? 12 : 24);
        ton(t, dt * 2.5, 'square', NOTES(th.racine + 12 + n), NOTES(th.racine + 12 + n), 0.018, 0.01, 0.4, B);
      }
    }
  };
  S.musique = nom => { if (ctx) Musique.changer(nom); else Musique.choisir(nom); };
  RG.ecouter(cle => { if (cle === 'musique' && ctx && Musique.bourdon) { Musique.choisir(Musique.nom); Musique.pas = 0; } });
  S.intensite = v => { Musique.cible = Math.max(0, Math.min(1, v)); };
})(window.G);
