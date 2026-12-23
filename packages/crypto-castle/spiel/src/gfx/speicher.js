// Grafikspeicher sparen. Zettel, Schilder und Beschriftungen landen je nach Stufe kleiner auf der Grafikkarte (Q.schrift in quality.js), Zeichenflächen werden danach freigegeben.
//  malTextur(b, h, male, …)  Textur, die erst beim Hochladen gemalt wird und keine eigene Zeichenfläche behält. Geht sie verloren, wird sie einfach neu gemalt.
//  t.fest = true             Kennzeichen an einer fertigen CanvasTexture: Ihr Bild ändert sich nie mehr, die Zeichenfläche darf nach dem Hochladen weg. Wird es doch einmal ganz neu gemalt, vorher wecke(leinwand) rufen.
//  verkleinere(t)            ruft gfx/sicht.js für jede Textur auf, bevor sie auf die Grafikkarte geht. Wer weiter in seine große Zeichenfläche malt, merkt nichts davon.
// Die Leseansicht eines Zettels (E.docUrl) wird immer in voller Größe gemalt und hat mit alldem nichts zu tun.
import * as THREE from 'three';
import { Q } from './quality.js';

const flaeche = () => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; }, KLEINST = 256;
let voll = null, klein = null, wer = null, stand = -1; // eine gemeinsame Fläche zum Malen, eine zum Verkleinern
const mass = (w, h, k) => { const f = Math.min(1, Math.max(k, KLEINST / Math.max(w, h))); return [Math.max(1, Math.round(w * f)), Math.max(1, Math.round(h * f))]; };
// Legt den Inhalt von bild verkleinert in die gemeinsame Fläche. three.js liest das Bild je Hochladen mehrmals, gemalt wird nur einmal
function abzug(t, w, h, bild) {
  klein ||= flaeche(); if (wer === t && stand === t.version) return klein.c; wer = t; stand = t.version;
  klein.c.width = w; klein.c.height = h; klein.x.imageSmoothingQuality = 'high'; klein.x.drawImage(bild(), 0, 0, w, h); return klein.c;
}
export function malTextur(w, h, male, { k = Q.schrift, aniso = 4, srgb = true, name = '' } = {}) {
  const t = new THREE.CanvasTexture(null), [W, H] = mass(w, h, k); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.name = name; t.faul = true;
  Object.defineProperty(t, 'image', { configurable: true, get: () => abzug(t, W, H, () => { voll ||= flaeche(); voll.c.width = w; voll.c.height = h; male(voll.x, w, h); return voll.c; }) });
  t.onUpdate = aufraeumen; t.needsUpdate = true; return t;
}
export function verkleinere(t) {
  if (!t.isCanvasTexture || t.faul || t.sparsam) return; const c = t.image; if (!c || !c.getContext || !c.width) return; const [w, h] = mass(c.width, c.height, Q.schrift); t.sparsam = true;
  if (w < c.width) Object.defineProperty(t, 'image', { configurable: true, get: () => abzug(t, w, h, () => c) });
  const vor = t.onUpdate; t.onUpdate = q => { vor && vor(q); aufraeumen(); if (t.fest && c.width) { c._mass = [c.width, c.height]; c.width = c.height = 0; } };
}
// Für Bilder, die bei jeder Änderung ganz neu gemalt werden: vor dem Malen rufen, dann darf auch dort t.fest stehen
export function wecke(c) { if (c._mass && !c.width) [c.width, c.height] = c._mass; }
function aufraeumen() { wer = null; }
// Nach dem Vorwärmen: die gemeinsamen Flächen selbst brauchen auch keinen Platz
export function leereFlaechen() { for (const f of [voll, klein]) if (f) f.c.width = f.c.height = 1; wer = null; }
