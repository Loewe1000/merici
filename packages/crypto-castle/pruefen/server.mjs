// Liefert das Spiel ohne Merici aus, nur für Prüfungen: die Seiten unter /burg/dev/ und ein erfundenes Konto unter /api/burg/<Bereich>. Nichts wird gespeichert.
//   node server.mjs [Port] [Adresse]     Port 0: ein freier. Adresse 0.0.0.0 macht das Spiel im eigenen WLAN erreichbar, etwa für ein iPad: http://<Rechner>:<Port>/burg/dev/index.html?konto=alles&messen
//   Bereiche: turm, hof, gruft, hoehle, alles, zweit und dritt (Stationen, die in „alles“ nicht vorkommen)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SPIEL = fileURLToPath(new URL('../spiel/', import.meta.url));
export const WAHL = { turm: { k: 'c12345' }, hof: { k: 's12' }, gruft: { k: 'a123' }, hoehle: { k: 'c12345-s12-a123-f2', g: 'csa' }, alles: { k: 'c12345-s12-a123-f2' }, zweit: { k: 'c16-s34-a1-f2' }, dritt: { k: 'c1-s34-a1-f2' } };
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', txt: 'text/plain; charset=utf-8', gltf: 'model/gltf+json', glb: 'model/gltf-binary', bin: 'application/octet-stream', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', pdf: 'application/pdf' };
export function starte(port = 0, adresse = '127.0.0.1') {
  const s = http.createServer((q, a) => {
    const sende = (code, typ, b) => { a.writeHead(code, { 'Content-Type': typ, 'Cache-Control': 'no-store' }); a.end(b); }, p = decodeURIComponent(q.url.split('?')[0]);
    if (p.startsWith('/api/burg/')) { q.resume(); q.on('end', () => sende(200, 'application/json', JSON.stringify(q.method === 'GET' ? { konto: 'pruefung', lehrkraft: true, wahl: WAHL[p.split('/').pop()] || WAHL.alles, stand: null, revision: 0, durchgang: 0 } : { revision: 1 }))); return; }
    const datei = p.startsWith('/burg/dev/') ? path.join(SPIEL, path.normalize('/' + p.slice(10))) : '', typ = TYP[datei.split('.').pop()]; if (!datei.startsWith(SPIEL) || !typ || !fs.existsSync(datei)) return sende(404, 'text/plain', 'Nicht gefunden.');
    a.writeHead(200, { 'Content-Type': typ, 'Cache-Control': 'no-store' }); fs.createReadStream(datei).pipe(a);
  });
  return new Promise(r => s.listen(port, adresse, () => r({ port: s.address().port, zu: () => { s.closeAllConnections(); s.close(); } })));
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const { port } = await starte(+process.argv[2] || 0, process.argv[3]); console.log(`http://127.0.0.1:${port}/burg/dev/index.html?konto=alles`); }
