/*
 * Petit serveur statique pour les outils de test : les scripts du jeu se chargent comme sur l'hébergement réel
 * (pas de file://, qui bloque certaines API). Port libre choisi par le système.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const RACINE = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };

function servir() {
  return new Promise(ok => {
    const srv = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
      const f = path.join(RACINE, url === '/' ? 'index.html' : url);
      if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, () => ok(srv));
  });
}

module.exports = { servir, RACINE };
