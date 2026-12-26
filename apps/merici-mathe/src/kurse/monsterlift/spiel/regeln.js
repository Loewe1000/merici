// Regeln des Monsterlifts ohne DOM und three.js: Ladung, Fahrt, Goldstücke, was man aus den Fahrten wissen kann.
import { wuerfel } from "../../spielwerk/zufall.js";

/** So schwer kann ein Monster sein (ganze Kilogramm) */
export const LEICHT = 2,
  SCHWER = 12;

/**
 * Lage: { x, y (Gewichte), gold: [Tiefen], ziel, fahrten, korb (höchstens so viele Monster), tief (Schacht in m), marken: [[rot, blau]]
 * schon gefahren, kennt: "x" }
 */
export const tiefe = (l, rot, blau) => rot * l.x + blau * l.y;
const merkLadungen = new Map();
/** Alle erlaubten Ladungen: von jeder Sorte mindestens eines */
export function ladungen(korb) {
  if (!merkLadungen.has(korb)) {
    const l = [];
    for (let r = 1; r < korb; r++) for (let b = 1; r + b <= korb; b++) l.push([r, b]);
    merkLadungen.set(korb, l);
  }
  return merkLadungen.get(korb);
}
export const wege = (l, g) => ladungen(l.korb).filter(([r, b]) => tiefe(l, r, b) === g);

export function neuePartie(lage) {
  return { lage, offen: [...lage.gold], geholt: [], fahrten: lage.fahrten,
    gefahren: lage.marken.map(([r, b]) => ({ r, b, d: tiefe(lage, r, b), alt: true })) };
}
export const schonGefahren = (p, r, b) => p.gefahren.findIndex((f) => f.r === r && f.b === b);
/** Fahrt ausführen: { d, gold, nah: { g, diff } nächstes offenes Gold, neu: verrät die Fahrt etwas Neues? } */
export function fahre(p, r, b) {
  const d = tiefe(p.lage, r, b),
    neu = !eindeutig(p) && !p.gefahren.some((f) => f.r * b === f.b * r),
    gold = p.offen.includes(d),
    nah = p.offen.reduce((a, g) => (a === null || Math.abs(g - d) < Math.abs(a - d) ? g : a), null);
  p.fahrten--;
  p.gefahren.push({ r, b, d, gold, neu });
  if (gold) {
    p.offen = p.offen.filter((g) => g !== d);
    p.geholt.push(d);
  }
  return { r, b, d, gold, neu, nah: gold || nah === null ? null : { g: nah, diff: nah - d } };
}
export const fehlen = (p) => Math.max(0, p.lage.ziel - p.geholt.length);
/** "sieg" | "aus" | null */
export const ausgang = (p) => (fehlen(p) === 0 ? "sieg" : fehlen(p) > p.fahrten ? "aus" : null);

// ---------- Was man wissen kann ----------
/** Zwei Fahrten mit verschiedener Mischung (oder das Schild) legen beide Gewichte fest */
export function eindeutig(p) {
  const f = p.gefahren;
  return p.lage.kennt ? f.length > 0 : f.some((a) => f.some((b) => a.r * b.b !== b.r * a.b));
}
/** Alle Gewichtspaare, die zu den bisherigen Fahrten passen */
export function paare(p) {
  const l = [];
  for (let x = LEICHT; x <= SCHWER; x++)
    for (let y = LEICHT; y <= SCHWER; y++)
      if ((!p.lage.kennt || x === p.lage.x) && p.gefahren.every((f) => f.r * x + f.b * y === f.d)) l.push([x, y]);
  return l;
}
/**
 * Beste nächste Ladung für jemanden, der nur die Paare K kennt: { wert: Wahrscheinlichkeit zu gewinnen, r, b }.
 */
export function plane(K, korb, offen, fehlt, fahrten, gefahren = []) {
  if (fehlt <= 0) return { wert: 1 };
  if (fehlt > fahrten || !K.length) return { wert: 0 };
  const L = ladungen(korb);
  if (K.length === 1) {
    const [x, y] = K[0],
      gut = offen.map((g) => L.find(([r, b]) => r * x + b * y === g)).filter(Boolean);
    return gut.length >= fehlt ? { wert: 1, r: gut[0][0], b: gut[0][1] } : { wert: 0 };
  }
  let best = { wert: -1 };
  for (const [r, b] of L) {
    if (gefahren.some((f) => f[0] === r && f[1] === b)) continue;
    const nach = new Map();
    for (const k of K) {
      const d = r * k[0] + b * k[1];
      nach.has(d) ? nach.get(d).push(k) : nach.set(d, [k]);
    }
    let s = 0;
    for (const [d, k] of nach) {
      const trifft = offen.includes(d);
      s += k.length * plane(k, korb, trifft ? offen.filter((g) => g !== d) : offen, fehlt - (trifft ? 1 : 0), fahrten - 1,
        [...gefahren, [r, b]]).wert;
    }
    s /= K.length;
    if (s > best.wert + 1e-9) best = { wert: s, r, b };
    if (best.wert > 1 - 1e-9) break;
  }
  return best;
}
export const planeWeiter = (p) => plane(paare(p), p.lage.korb, p.offen, fehlen(p), p.fahrten, p.gefahren.map((f) => [f.r, f.b]));

// ---------- Zufallslagen ----------
const ggT = (a, b) => (b ? ggT(b, a % b) : a);
/** Trifft jemand, der alle Monster für gleich schwer hält, ein Goldstück zu leicht? */
function gleichTrifft(l) {
  const [r0, b0] = l.marken[0] ?? [1, 1],
    m = tiefe(l, r0, b0) / (r0 + b0);
  return l.gold.filter((g) => ladungen(l.korb).some(([r, b]) => r + b === Math.round(g / m) && tiefe(l, r, b) === g && Math.abs(r - b) <= 1)).length;
}
/** Goldprobe: Eine Ladung trifft bei jedem Paar, das zur alten Zeile passt, und auch ohne Plan trifft gut die Hälfte der Messungen */
function sicher(l) {
  const p = neuePartie(l), K = paare(p), [m] = p.gefahren;
  if (K.length < 3 || K.length > 6 || planeWeiter(p).wert < 1 - 1e-9) return false;
  const L = ladungen(l.korb).filter(([r, b]) => r + b <= 5 && r * m.b !== b * m.r);
  return L.filter(([r, b]) => l.gold.includes(tiefe(l, r, b))).length >= 0.55 * L.length;
}
/**
 * art: { ziel, gold (Anzahl im Schacht), fahrten, korb, tief, marken: [[r, b]], niete: ein Goldstück ist nicht zu erreichen, sicher:
 * Goldprobe }
 */
export function erzeuge(art, saat) {
  const z = wuerfel(saat),
    dicht = art.sicher ? 3 : 4,
    gewichte = [];
  for (let x = 3; x <= SCHWER; x++) for (let y = 3; y <= SCHWER; y++)
    if (Math.abs(x - y) >= 3 && x % y && y % x && Math.max((art.korb - 1) * x + y, (art.korb - 1) * y + x) <= art.tief - 2) gewichte.push([x, y]);
  let [x, y] = z.wahl(gewichte);
  for (let versuch = 1; versuch < 6000; versuch++) {
    if (versuch % 300 === 0) [x, y] = z.wahl(gewichte); // erst nach vielen Versuchen andere Monster, sonst kämen immer dieselben Gewichte
    const marken = art.marken ? z.wahl(art.marken) : [],
      l = { x, y, ziel: art.ziel, fahrten: art.fahrten, korb: art.korb, tief: art.tief, marken, gold: [] },
      alt = marken.map(([r, b]) => tiefe(l, r, b)),
      orte = z.mische([...new Set(ladungen(art.korb).filter(([r, b]) => r + b > 2).map(([r, b]) => tiefe(l, r, b)))]);
    for (const g of orte) {
      if (l.gold.length === art.gold - (art.niete ? 1 : 0)) break;
      if (alt.includes(g) || l.gold.some((h) => Math.abs(h - g) < dicht)) continue;
      l.gold.push(g);
    }
    if (art.niete) {
      const frei = [];
      for (let g = 14; g < art.tief - 3; g++) if (!wege(l, g).length && !alt.includes(g) && l.gold.every((h) => Math.abs(h - g) >= 4)) frei.push(g);
      if (!frei.length) continue;
      l.gold.push((l.niete = z.wahl(frei)));
    }
    if (l.gold.length < art.gold || (!art.sicher && gleichTrifft(l) > 0)) continue;
    if (Math.max(...l.gold) - Math.min(...l.gold) < 18) continue;
    l.gold.sort((a, b) => a - b);
    if (art.sicher && !sicher(l)) continue;
    return l;
  }
  throw new Error("keine Lage gefunden");
}
export { ggT };
