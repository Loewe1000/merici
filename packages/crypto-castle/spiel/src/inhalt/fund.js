// Die Fundstücke: Pergamente, die man auf dem iPad oder auf Papier ausfüllt. Das Ergebnis kommt am Pult (mech/blattpult.js) oder an der Station zurück ins Spiel.
//   FUND.fund1 = { nr, titel, modul, schritt, ort, pdf(L), druck, bild }    schritt: Schloss, zu dem es gehört · pdf, druck, bild: Pfad im Spielordner, gebaut mit fund/quellen/bauen.sh · L: Link aus chapters.js (bl=druck bekommt die helle Fassung)
//   DOCS_FUND.fund1 = Zettel wie in content.js (fund: true), hängt oder liegt mit E.doc('fund1', …) in der Burg und steht im Notizbuch. nur: 'rolle' = gibt es nur, wenn dieses Schloss heute gelöst wird
// Ohne three.js und ohne DOM beim Laden: chapters.js liest FUND auch in node.
import { F, parchment, wrap } from '../content.js';

const dateien = n => { const pdf = `fund/${n}.pdf`, druck = `fund/${n}-druck.pdf`; return { pdf: L => (L && L.blatt === 'druck' ? druck : pdf), druck, bild: `fund/bild/${n}.jpg` }; }, stueck = (nr, titel, modul, schritt, ort) => ({ nr, titel, modul, schritt, ort, ...dateien(nr) });
export const FUND = {
  fund1: stueck('F1', 'Emils Nachtbild', 'c1', 'rolle', 'für das Schreibpult am Binärplatz'),
  fund2: stueck('F2', 'Der zerrissene Strichcode', 'c5', 'strich', 'für das Pult im Krämerladen'),
  fund3: stueck('F3', 'Emils Angriffsplan', 's1', 'burgen', 'für die Burgen in der Roten Halle'),
  fund4: stueck('F4', 'Gutachten für Königin Anna', 's2', 'gutachten', 'für das Gutachterpult in der Wappenkammer'),
  fund5: stueck('F5', 'Zwölf Boten', 'a1', 'gitter', 'für das Pult im Mausoleum'),
  fund6: stueck('F6', 'Emils Prahlerei', '', 'prahl', 'für das Pult hinter dem letzten Portal'),
};

// Andere Fassung desselben Fundstücks, je nach Auswahl (blattFuer in chapters.js, gesetzt in finale.js). Vor laden() aufrufen
export const fassung = (id, datei) => Object.assign(FUND[id], dateien(datei));
// Der Zettel zeigt das Bild der Datei. index.js lädt sie, main.js wartet darauf (bereit), bevor die Burg gebaut wird
const BILD = {};
export const laden = () => typeof Image === 'undefined' ? Promise.resolve() : Promise.all(Object.entries(FUND).filter(([, f]) => f.bild).map(([id, f]) => new Promise(r => { const i = new Image(); i.onload = () => { BILD[id] = i; r(); }; let n = 0; const hol = () => { i.src = new URL('../../' + f.bild, import.meta.url).href + (n ? '?' + n : ''); }; i.onerror = () => (++n > 3 ? r() : setTimeout(hol, 400 * n)); hol(); })));
// Das Bild als Leinwand: außerhalb der Risskante durchsichtig (die Datei ist dort weiß), das Papier einen Ton dunkler wie die übrigen Zettel. Von den Rändern her gefüllt bis zur braunen Kante
const FREI = {}; export function freigestellt(id) {
  if (FREI[id] || !BILD[id]) return FREI[id]; const c = document.createElement('canvas'), W = c.width = BILD[id].naturalWidth, H = c.height = BILD[id].naturalHeight, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(BILD[id], 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#f0e2c0'; x.fillRect(0, 0, W, H);
  const b = x.getImageData(0, 0, W, H), d = b.data, q = []; const nimm = i => { const k = i * 4; if (d[k + 3] && d[k + 2] > 95) { d[k + 3] = 0; q.push(i); } }; for (let i = 0; i < W; i++) { nimm(i); nimm((H - 1) * W + i); } for (let i = 0; i < H; i++) { nimm(i * W); nimm(i * W + W - 1); }
  while (q.length) { const i = q.pop(), a = i % W; if (a) nimm(i - 1); if (a < W - 1) nimm(i + 1); if (i >= W) nimm(i - W); if (i < (H - 1) * W) nimm(i + W); } x.putImageData(b, 0, 0); return (FREI[id] = c);
}
const pergament = id => { const f = FUND[id]; return { title: f.titel, aspect: 1.414, W: 1000, fund: true, nur: f.schritt, ...(f.modul ? { modul: f.modul } : {}), area: { c: 'Burgturm', s: 'Burghof', a: 'Gruft' }[f.modul[0]] || 'Höhle',
  draw(x, W, H) { if (BILD[id]) { x.drawImage(freigestellt(id), 0, 0, W, H); return; }
    parchment(x, W, H, 60 + id.length); x.fillStyle = '#3a1c0c'; x.textAlign = 'left'; x.font = `700 58px ${F.title}`; const y = wrap(x, f.titel, W * 0.1, H * 0.14, W * 0.8, 70); x.font = `40px ${F.body}`; wrap(x, 'Dieses Pergament ist noch leer.', W * 0.1, y + 60, W * 0.8, 52); } }; };
export const DOCS_FUND = Object.fromEntries(Object.keys(FUND).map(id => [id, pergament(id)]));
