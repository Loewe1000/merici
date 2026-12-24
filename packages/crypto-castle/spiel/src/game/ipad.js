// Der Weg aufs iPad: Knopf mit QR-Code und Adresse.
//   stelleEin({ L, B, state, offen })              einmal in main.js: Link, Spielplan, Spielstand
//   ipadKnopf(el, { fund?: 'fund1', alle? })   fund: QR-Code und Adresse dieses Pergaments in ein Element setzen · alle: Knopf „Aufs iPad holen“ für das ganze Notizbuch, dahinter QR-Code und Adresse
//   fundAnsicht(el, 'fund1')               Lesemodus eines Fundstücks: links das Pergament in lesbarer Größe zum Rollen, rechts QR-Code und Platz für Knöpfe → Element für die Knöpfe
import { I, sag } from './eingabe.js';
import { FUND, freigestellt } from '../inhalt/fund.js';
import { blattUrl, blattSatz, wahlCode, geschenkCode } from '../chapters.js';
import { DOCS, imRegal, zettelDran } from '../content.js';
import { macheNotizCode, ZETTEL_NR } from './notizkennung.js';
import { qrMatrix, qrSvg, qrPasst } from './qr.js';

let kern = null;
export const stelleEin = k => { kern = k; };
// Auf dem iPad meint localhost das iPad selbst: ohne Netzadresse kein QR-Code
const nurHier = a => { try { const u = new URL(a); return !/^https?:$/.test(u.protocol) || /^(localhost|.*\.localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1?\])\.?$/i.test(u.hostname); } catch (e) { return true; } };
// Adresse eines Pergaments, die ein anderes Gerät öffnen kann, oder ''
export const fundAdresse = id => { const L = kern && kern.L, a = L && L.blatt === 'qr' && FUND[id] ? blattUrl(L, FUND[id].nr) : ''; return a && !nurHier(a) && qrPasst(a) ? a : ''; };
// Adresse des Notizbuchs mit allen Zetteln, die bisher gelesen sind oder zum Nachschlagen daliegen
export const notizZettel = () => { const { B, state, offen } = kern; return [...new Set([...state.read.filter(id => DOCS[id]), ...Object.keys(DOCS).filter(id => DOCS[id] && imRegal(id, B, offen) && zettelDran(id, B))])].filter(id => ZETTEL_NR.includes(id)); };
export const notizAdresse = () => { const a = kern && kern.L ? new URL('notizbuch.html#' + macheNotizCode(wahlCode(kern.B.w), notizZettel(), geschenkCode(kern.B.w)), kern.L.basis).href : ''; return a && !nurHier(a) && qrPasst(a) ? a : ''; };
const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
function tafel(ziel, a, name, satz) { const d = el('div', { className: 'ipad' }), p = el('p', { textContent: satz }); if (a) { const q = el('div', { className: 'qr', innerHTML: qrSvg(a) }); q.firstElementChild.setAttribute('role', 'img'); q.firstElementChild.setAttribute('aria-label', 'QR-Code zu ' + name); q.style.setProperty('--n', qrMatrix(a).length + 8); d.append(q, p, el('small', { textContent: a, style: 'overflow-wrap:anywhere' })); } else d.append(p); ziel.append(d); return d; }
export function ipadKnopf(ziel, { fund, alle } = {}) {
  const L = kern && kern.L; if (!L || I.finger) return; // hier ist schon ein iPad
  if (alle) { const b = el('button', { type: 'button', textContent: 'Aufs iPad holen' }), innen = el('div'); let auf = false; b.setAttribute('aria-expanded', 'false'); ziel.append(b, innen);
    b.onclick = () => { b.blur(); auf = !auf; b.setAttribute('aria-expanded', auf); innen.replaceChildren(); if (!auf) return; const n = notizZettel().length, a = n ? notizAdresse() : ''; // immer der Stand von jetzt
      tafel(innen, a, 'deinem Notizbuch', a ? `Scanne den Code mit dem iPad. Dein Notizbuch enthält ${n === 1 ? 'einen Zettel' : n + ' Zettel'}. Findest du neue, hol es dir noch einmal.` : !n ? 'Dein Notizbuch ist noch leer. Lies zuerst einen Zettel.' : 'Dieses Spiel läuft nur auf diesem Rechner. Fotografiere den Zettel mit dem iPad.'); }; return; }
  if (!FUND[fund] || L.blatt === 'aus') return; tafel(ziel, fundAdresse(fund), FUND[fund].titel, L.blatt === 'druck' && L.lokal && L.bl === 'qr' ? 'Dieses Spiel läuft nur auf diesem Rechner. Fotografiere das Pergament mit dem iPad oder schreib auf Papier.' : blattSatz(L));
}
const CSS = `.fa{display:grid;grid-template-columns:minmax(0,1fr) minmax(12rem,16rem);gap:1.6rem;align-items:start;width:min(74rem,92vw);margin:auto;text-align:left}.fa-blatt{max-height:84vh;overflow-y:scroll;scrollbar-width:auto;scrollbar-color:#b98a3c rgba(0,0,0,.35);outline-offset:3px}.fa-blatt canvas{display:block;width:100%}.fa-rand{display:grid;gap:1rem;justify-items:start}.fa-rand p{margin:0;font-size:1.15rem;line-height:1.4}.fa-rand .ipad{display:grid;gap:.7rem}.fa-rand .qr svg{display:block;width:12rem;height:12rem;background:#fff}.fa-rand small{font-size:.85rem;opacity:.8}@media (max-width:760px){.fa{grid-template-columns:1fr}}`;
export function fundAnsicht(ziel, id) {
  if (!document.getElementById('facss')) document.head.append(el('style', { id: 'facss', textContent: CSS })); const f = FUND[id], blatt = el('div', { className: 'fa-blatt', tabIndex: 0 }), bild = freigestellt(id), rand = el('div', { className: 'fa-rand' }), knoepfe = el('div', { className: 'row' });
  if (bild) { const c = el('canvas', { width: bild.width, height: bild.height }); c.getContext('2d').drawImage(bild, 0, 0); blatt.append(c); } blatt.setAttribute('role', 'img'); blatt.setAttribute('aria-label', f.titel); const rolle = el('p', { textContent: sag('Unten geht es weiter. ⟦Roll das Pergament mit dem Mausrad.|Wisch das Pergament nach oben.⟧') }); rand.append(rolle); blatt.onscroll = () => { rolle.style.visibility = blatt.scrollTop + blatt.clientHeight > blatt.scrollHeight - 24 ? 'hidden' : ''; }; ipadKnopf(rand, { fund: id }); rand.append(knoepfe); ziel.append(el('div', { className: 'fa' }, blatt, rand)); return knoepfe;
}
