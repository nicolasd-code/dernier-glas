/*
 * Le Dernier Glas : les mondes des gardiens (lot 25 « Les Arènes »). L'arène, grande comme un niveau, réagit à l'état
 * de son gardien : chaque phase l'abîme un peu plus, et le combat change de terrain.
 *  - Ansel, le Bûcher : dès la phase 2, les braseros crachent des vagues de feu au ras du sol (montez aux étages).
 *  - Aldric, le Beffroi : dès la phase 2, des cloches se décrochent du plafond au-dessus du héros (deux en phase 3).
 *  - Le Trésorier, l'Ossuaire : chaque coup qu'il porte vole des échos ; il les rend au double en mourant.
 *  - Le Destrier, la Berge : dès la phase 2, le fleuve de sang monte par crues ; seules les planches sont sûres.
 *  - Ysolde, la Nef : à chaque phase, des braseros s'éteignent et la nuit s'épaissit ; votre lumière rétrécit.
 *  - La Veuve, le Bois des pendus : à chaque phase, des pendus descendent du plafond et balaient l'arène.
 *  - L'Agonisant, sa Gorge : dès la phase 2, sa chair crache des colonnes de sang sous le héros ; en phase 3 l'arène
 *    bat comme un cœur (plus vite, plus souvent).
 * Tout est annoncé (marque rouge, bouillonnement, texte) : un danger du monde ne tombe jamais sans prévenir.
 * Appelé par seigneurs.js (maj, transition, mourir) et jeu.js (obscurité, lumière du héros, braseros).
 */
(function (G) {
  'use strict';
  const U = G.util, FX = G.Effets, T = G.T;

  function proj(jeu, o) {
    const p = Object.assign({ vx: 0, vy: 0, r: 4, vie: 3, camp: 'e', deg: 16, touches: new Set(), gardien: true, monde: true }, o);
    p.vie0 = p.vie;
    if (p.attente > 0) p.actif = false;
    jeu.projectiles.push(p);
    return p;
  }
  function marque(jeu, x, y, t) { jeu.projectiles.push({ type: 'marque', x, y: y - 2, vx: 0, vy: 0, r: 9, vie: t, vie0: t, camp: 'n', deg: 0, touches: new Set() }); }
  const heros = jeu => jeu.J.x + jeu.J.w / 2;
  // braseros de l'arène (les 'L' du morceau), du plus proche au plus lointain du héros
  function braseros(jeu, b) {
    const V = b.arene.vraie || b.arene, hx = heros(jeu);
    return jeu.lampes.filter(l => l.x > V.x0 && l.x < V.x1 && Math.abs(l.y - V.sol) < T * 2).sort((a, c) => Math.abs(a.x - hx) - Math.abs(c.x - hx));
  }

  const MONDES = {
    // ---------------------------------------------------------------- Ansel : le bûcher s'étend
    bouc: {
      maj(jeu, b, dt, Z) {
        if (b.phase < 2) return;
        if ((b.mondeT -= dt) > 0) return;
        b.mondeT = b.phase >= 3 ? 3.2 : 4.6;
        const hx = heros(jeu), dir = Math.random() < 0.5 ? 1 : -1, x = dir > 0 ? Z.x0 + 20 : Z.x1 - 20;
        marque(jeu, x, Z.sol, 0.7);
        FX.texte('LE BÛCHER', x, Z.sol - 30, '#ff8a2a', 0.8);
        // la vague attend sa marque, puis part (elle ne bouge pas avant : le moteur déplace tout projectile)
        const v = b.phase >= 3 ? 230 : 190, vague = (x0, d, att) => proj(jeu, { type: 'vagueFeu', x: x0, y: Z.sol - 9, vx: 0, d, r: 7, h: 18, vie: (Z.x1 - Z.x0) / v + att, attente: att, deg: 16, persiste: true, traverse: true, alActif: p => { p.vx = p.d * v; G.Son.jouer('feu', 0.7); } });
        vague(x, dir, 0.7);
        if (b.phase >= 3 && Math.abs(hx - (Z.x0 + Z.x1) / 2) < 200) { marque(jeu, Z.x0 + Z.x1 - x, Z.sol, 1.6); vague(Z.x0 + Z.x1 - x, -dir, 1.6); }
      }
    },
    // ---------------------------------------------------------------- Aldric : le beffroi lâche ses cloches
    sonneur: {
      maj(jeu, b, dt, Z) {
        if (b.phase < 2) return;
        if ((b.mondeT -= dt) > 0) return;
        b.mondeT = b.phase >= 3 ? 2.4 : 3.4;
        const J = jeu.J, n = b.phase >= 3 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const x = U.clamp(heros(jeu) + J.vx * 0.5 + (k - (n - 1) / 2) * 70, Z.x0 + 16, Z.x1 - 16), y0 = Math.max(Z.haut + 4, J.y - 150);
          marque(jeu, x, J.y + J.h, 1.0);
          jeu.retards.push({ t: 0.85, f: () => jeu.projectiles.push({ type: 'clocheTombe', x, y: y0, vx: 0, vy: 60, r: 7, h: 14, vie: 2.5, vie0: 2.5, deg: 18, camp: 'e', touches: new Set() }) });
        }
        G.Son.cloche(196, 0.12, 2);
      }
    },
    // ---------------------------------------------------------------- le Trésorier : il vole, il rend au double
    avare: {
      blesse(jeu, b) {
        const vol = Math.min(jeu.echos, Math.max(5, Math.floor(jeu.echos * 0.08)));
        if (vol <= 0) return;
        jeu.echos -= vol; b.butin = (b.butin || 0) + vol;
        const J = jeu.J;
        FX.texte('-' + vol + ' ÉCHOS', J.x + J.w / 2, J.y - 12, '#ffd27a', 0.9);
        for (let k = 0; k < 8; k++) FX.particule(J.x + J.w / 2, J.y + 6, (b.x + b.w / 2 - J.x) * (0.8 + Math.random() * 0.6), -120 - Math.random() * 80, 0.8, '#ffd27a', 2, 300);
        G.Son.jouer('echo', 0.5);
      },
      mourir(jeu, b) {
        if (!b.butin) return;
        const n = b.butin * 2; jeu.echos += n; jeu.echosTotal = (jeu.echosTotal || 0) + b.butin;
        FX.texte('+' + n + ' ÉCHOS RENDUS', b.x + b.w / 2, b.y - 20, '#ffd27a', 1.6);
        for (let k = 0; k < 24; k++) FX.particule(b.x + b.w / 2, b.y + b.h / 2, (Math.random() - 0.5) * 260, -200 - Math.random() * 160, 1.2, '#ffd27a', 2, 420);
        G.Son.jouer('relique');
      },
      dessiner(jeu, b, g, cx, cy) {
        if (!b.butin) return;
        G.Pixel.texte(g, b.butin + ' ÉCHOS', Math.round(b.x + b.w / 2 - cx), Math.round(b.y - cy - 14), '#ffd27a', 'c', 1);
      }
    },
    // ---------------------------------------------------------------- le Destrier : le fleuve de sang monte
    destrier: {
      maj(jeu, b, dt, Z) {
        const c = b.crue || (b.crue = { etat: 'bas', t: 6, niv: 0 });
        if (b.phase < 2 && c.etat === 'bas') return;
        const haut = b.phase >= 3 ? 30 : 20;
        c.t -= dt;
        switch (c.etat) {
          case 'bas': if (c.t <= 0) { c.etat = 'gronde'; c.t = 1.3; FX.texte('LE FLEUVE MONTE', heros(jeu), jeu.J.y - 20, '#ff4d58', 1.1); G.Son.jouer('battement'); } break;
          case 'gronde': if (c.t <= 0) { c.etat = 'monte'; c.t = 0.9; G.Son.jouer('ecrase', 0.6); } break;
          case 'monte': c.niv = U.lerp(c.niv, haut, Math.min(1, dt * 5)); if (c.t <= 0) { c.etat = 'haut'; c.t = b.phase >= 3 ? 3.6 : 2.8; } break;
          case 'haut': if (c.t <= 0) { c.etat = 'baisse'; c.t = 1; } break;
          case 'baisse': c.niv = U.lerp(c.niv, 0, Math.min(1, dt * 3)); if (c.t <= 0) { c.etat = 'bas'; c.niv = 0; c.t = b.phase >= 3 ? 5 : 7; } break;
        }
        // le sang brûle le héros qui y a les pieds
        const J = jeu.J, V = Z.vraie || Z;
        if (c.niv > 4 && J.y + J.h > V.sol - c.niv + 2 && J.x + J.w > V.x0 && J.x < V.x1) G.Joueur.blesser(J, 12, J.x + J.w / 2 + (Math.random() - 0.5), jeu);
        if (c.etat === 'gronde' && Math.random() < dt * 30) FX.particule(Z.x0 + Math.random() * (Z.x1 - Z.x0), V.sol - 2, 0, -40 - Math.random() * 40, 0.5, '#b5182d', 2, 200);
      },
      dessiner(jeu, b, g, cx, cy) {
        const c = b.crue; if (!c || c.niv < 0.5) return;
        const V = b.arene.vraie || b.arene, y = Math.round(V.sol - c.niv - cy), t = jeu.t;
        g.fillStyle = 'rgba(122,10,24,0.85)'; g.fillRect(Math.round(V.x0 - cx), y, V.x1 - V.x0, Math.ceil(c.niv) + 2);
        g.fillStyle = '#d02a3a';
        for (let x = Math.ceil((V.x0 - cx) / 4) * 4; x < V.x1 - cx; x += 4) g.fillRect(x, y + Math.round(Math.sin(t * 4 + x * 0.12) * 1.2), 4, 1);
      }
    },
    // ---------------------------------------------------------------- Ysolde : la nef s'éteint
    heresiarque: {
      transition(jeu, b, p) {
        const L = braseros(jeu, b), n = p >= 3 ? L.length : Math.ceil(L.length / 2);
        let k = 0;
        for (const l of L.slice().reverse()) { if (k++ >= n) break; if (!l.eteinte) { l.eteinte = true; for (let i = 0; i < 6; i++) FX.particule(l.x, l.y - 8, (Math.random() - 0.5) * 20, -30 - Math.random() * 20, 1.2, '#5a5058', 2, -20); } }
        FX.texte(p >= 3 ? 'LA NEF S’ÉTEINT' : 'LES CIERGES MEURENT', heros(jeu), jeu.J.y - 24, '#c8bca4', 1.2);
      },
      obscurite: b => (b.phase >= 3 ? 0.45 : b.phase >= 2 ? 0.25 : 0),
      lumiere: b => (b.phase >= 3 ? 0.65 : b.phase >= 2 ? 0.85 : 1)
    },
    // ---------------------------------------------------------------- la Veuve : les pendus descendent
    veuve: {
      transition(jeu, b, p) {
        const Z = b.arene, V = Z.vraie || Z, n = 2;
        b.pendus = b.pendus || [];
        for (let k = 0; k < n; k++) {
          const x = U.clamp(heros(jeu) + (k ? 1 : -1) * (90 + Math.random() * 80), V.x0 + 40, V.x1 - 40), y = V.haut;
          const pe = { x, y, l: Math.max(60, V.sol - 26 - y), ph: Math.random() * 6, v: 1.2 + Math.random() * 0.4 + (p >= 3 ? 0.3 : 0), pendu: true };
          jeu.pendules.push(pe); b.pendus.push(pe);
          FX.poussiere(x, y + 4, 6, 0, '#5a5058');
        }
        FX.texte('LES PENDUS DESCENDENT', heros(jeu), jeu.J.y - 24, '#c8bca4', 1.2);
        G.Son.jouer('lameLourde', 0.6);
      },
      mourir(jeu, b) {
        if (!b.pendus) return;
        for (const pe of b.pendus) { if (pe.bx !== undefined) FX.poussiere(pe.bx, pe.by, 8, 0, '#5a5058'); }
        jeu.pendules = jeu.pendules.filter(pe => !pe.pendu);
      }
    },
    // ---------------------------------------------------------------- l'Agonisant : sa chair saigne
    agonisant: {
      maj(jeu, b, dt, Z) {
        if (b.phase < 2) return;
        if ((b.mondeT -= dt) > 0) return;
        b.mondeT = b.phase >= 3 ? 1.6 : 2.6;
        const J = jeu.J, n = b.phase >= 3 ? 2 : 1, V = Z.vraie || Z;
        for (let k = 0; k < n; k++) {
          const x = U.clamp(heros(jeu) + J.vx * 0.45 + (k ? (Math.random() < 0.5 ? -1 : 1) * 60 : 0), Z.x0 + 12, Z.x1 - 12);
          marque(jeu, x, V.sol, 0.85);
          proj(jeu, { type: 'colonneSang', x, y: V.sol - 40, r: 8, h: 80, vie: 1.85, attente: 0.85, deg: 18, persiste: true, traverse: true, alActif: p => { FX.sang(p.x, V.sol, 0, 14); FX.secouer(3); G.Son.jouer('ecrase', 0.5); p.ne = jeu.t; } });
        }
        if (b.phase >= 3) G.Son.jouer('battement', 0.6);
      },
      dessiner(jeu, b, g, cx, cy) {
        if (b.phase < 3) return;
        // l'arène bat comme un cœur : un voile rouge qui pulse
        const k = Math.pow(Math.max(0, Math.sin(jeu.t * 5.2)), 6) * 0.22;
        if (k > 0.01) { g.fillStyle = 'rgba(150,10,30,' + k.toFixed(3) + ')'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
      }
    }
  };

  // ---------------------------------------------------------------- branchements
  const monde = b => (b && MONDES[b.type]) || null;
  function maj(jeu, b, dt) {
    const M = monde(b); if (!M || b.mort) return;
    if (b.mondeT === undefined) b.mondeT = 2.5;
    if (M.maj) M.maj(jeu, b, dt, b.arene);
  }
  function transition(jeu, b, p) { const M = monde(b); if (M && M.transition) M.transition(jeu, b, p); }
  function mourir(jeu, b) {
    const M = monde(b); if (M && M.mourir) M.mourir(jeu, b);
    for (const q of jeu.projectiles) if (q.monde) q.mort = true;
  }
  function blesse(jeu, b) { const M = monde(b); if (M && M.blesse && !b.mort) M.blesse(jeu, b); }
  function dessiner(jeu, b, g, cx, cy) { const M = monde(b); if (M && M.dessiner && !b.mort) M.dessiner(jeu, b, g, cx, cy); }
  // obscurité ajoutée (0 à 1) et facteur de la lumière du héros
  function obscurite(jeu) { const b = jeu.boss, M = monde(b); return M && M.obscurite && !b.mort ? M.obscurite(b) : 0; }
  function lumiere(jeu) { const b = jeu.boss, M = monde(b); return M && M.lumiere && !b.mort ? M.lumiere(b) : 1; }
  // le héros meurt ou l'arène se rouvre : le monde se rallume
  function oublier(jeu) {
    for (const l of jeu.lampes) l.eteinte = false;
    jeu.pendules = jeu.pendules.filter(pe => !pe.pendu);
  }

  function dessinerProjectile(p, ctx, x, y) {
    switch (p.type) {
      case 'vagueFeu': {
        if (p.actif === false) return true;
        const d = p.d || Math.sign(p.vx) || 1;
        for (let k = 0; k < 4; k++) {
          const h = 16 - k * 3 + Math.round(Math.sin((p.vie + k) * 30) * 2);
          ctx.fillStyle = k === 0 ? '#fff1b0' : k === 1 ? '#ffb347' : k === 2 ? '#ff6a1a' : '#b5182d';
          ctx.fillRect(x - d * k * 5 - 3, y + 9 - h, 6, h);
        }
        if (Math.random() < 0.5) FX.particule(p.x, p.y - 6, -d * 30, -50, 0.4, '#ff8a2a', 1, -40);
        return true;
      }
      case 'colonneSang': {
        if (p.actif === false) return true;
        const des = G.Atlas && G.Atlas.gardiens && G.Atlas.gardiens.agonisant, v = p.vie0 - p.vie - 0.85, base = y + 40;
        if (des) {
          const a = v < 0.25 ? des.colMonte : des.colTient, i = v < 0.25 ? Math.floor(v / 0.25 * a.length) : Math.floor(v * 12);
          const img = a[((i % a.length) + a.length) % a.length];
          G.Boss.echelle(ctx, x, base, 1.6, () => G.Pixel.dessiner(ctx, img, x, base, 1, 0));
        } else {
          const h = Math.round(80 * Math.min(1, v * 6));
          ctx.fillStyle = '#7a0a18'; ctx.fillRect(x - 7, base - h, 14, h); ctx.fillStyle = '#d02a3a'; ctx.fillRect(x - 4, base - h, 8, h);
        }
        return true;
      }
    }
    return false;
  }

  G.Mondes = { MONDES, maj, transition, mourir, blesse, dessiner, obscurite, lumiere, oublier, dessinerProjectile };
})(window.G);
