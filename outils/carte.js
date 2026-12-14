/*
 * Dessine la carte d'un cercle (1 tuile = 2 pixels) pour vérifier la forme du zigzag et les raccords.
 * Usage : node outils/carte.js <cercle> [graine]   → outils/captures/carte-<cercle>.png
 * Couleurs : roche sombre, vide clair, plateformes ocre, pics rouges, sanctuaires verts, chemins annexes bleus, arènes violettes.
 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const z = +(process.argv[2] || 1), graine = +(process.argv[3] || 12345);
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await p.waitForTimeout(300);
  const url = await p.evaluate(([z, graine]) => {
    const niv = G.Monde.construire(z, graine), k = 2;
    const c = document.createElement('canvas'); c.width = niv.w * k; c.height = niv.h * k;
    const g = c.getContext('2d');
    const COUL = { 0: '#d8d0c0', 1: '#2a2430', 2: '#c8902a', 3: '#e02030', 4: '#e02030', 5: '#8a6a4a', 6: '#ff7080', 7: '#40a0ff' };
    for (let y = 0; y < niv.h; y++) for (let x = 0; x < niv.w; x++) { g.fillStyle = COUL[niv.brut(x, y)]; g.fillRect(x * k, y * k, k, k); }
    for (const m of niv.morceaux) {
      g.strokeStyle = m.calme ? '#20c040' : m.annexe ? '#2080ff' : m.arene ? '#a040ff' : m.enigme ? '#ffd000' : m.piege ? '#ff6000' : m.recit ? '#00e0e0' : 'rgba(0,0,0,0.25)';
      g.lineWidth = m.calme || m.annexe || m.arene || m.enigme || m.piege || m.recit ? 2 : 1;
      g.strokeRect(m.x0 * k, m.oy * k, m.w * k, m.h * k);
    }
    for (const o of niv.objets) { g.fillStyle = o.type === 'S' ? '#00ff00' : o.type === 'D' ? '#ff00ff' : o.type === 'B' ? '#ffd27a' : null; if (g.fillStyle && 'SDB'.includes(o.type)) g.fillRect(o.x / 16 * k - 3, o.y / 16 * k - 6, 6, 6); }
    return c.toDataURL();
  }, [z, graine]);
  fs.mkdirSync(path.join(__dirname, 'captures'), { recursive: true });
  const f = path.join(__dirname, 'captures', `carte-${z}.png`);
  fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  console.log(f);
  await b.close();
})();
