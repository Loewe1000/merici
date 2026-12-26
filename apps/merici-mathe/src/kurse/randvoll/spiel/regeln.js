// Regeln der Saftbude, ohne DOM und three.js. Mengen zählen in 120steln Liter: Halbe bis Zwölftel und Zehntel gehen darin genau auf.
import { wuerfel } from "../../spielwerk/zufall.js";

export const GANZ = 120;
const ggt = (a, b) => (b ? ggt(b, a % b) : a);
export const kgv = (a, b) => (a / ggt(a, b)) * b;

/** Kelle aus "3/8" oder "0,25" (Schreibweise bleibt erhalten) */
export function kelle(text) {
  if (text.includes(",")) {
    const nach = text.split(",")[1].length,
      n = 10 ** nach,
      z = Math.round(Number(text.replace(",", ".")) * n),
      g = ggt(z, n);
    return { text, dezimal: true, z: z / g, n: n / g, w: (z / n) * GANZ };
  }
  const [z, n] = text.split("/").map(Number);
  return { text, dezimal: false, z, n, w: (z * GANZ) / n };
}
export const summe = (kellen) => kellen.reduce((s, k) => s + k.w, 0);
/** Kleinster gemeinsamer Nenner aller Kellen */
export const hauptnenner = (kellen) => kellen.reduce((n, k) => kgv(n, k.n), 1);
/** Menge w (120stel) als Bruch mit dem Nenner n, ungekürzt */
export const alsBruch = (w, n) => ({ z: (w * n) / GANZ, n });
/** Menge w als Dezimalzahl */
export const alsDezimal = (w) => String(Math.round((w / GANZ) * 1000) / 1000).replace(".", ",");
export function gekuerzt(w) {
  const g = ggt(w, GANZ);
  return { z: w / g, n: GANZ / g };
}

/**
 * Was auf dem Krug steht: { glieder: [Kellen, die schon zusammengezählt sind, …], summe: steht das Ergebnis dabei? }.
 * modus: undefined (Ergebnis immer), "spaeter" (erst beim nächsten Guss in diesen Krug), "nie"
 */
export function anschrieb(kellen, modus) {
  const n = kellen.length, einzeln = modus === "nie" ? 3 : 1; // so viele der letzten Kellen stehen für sich
  return { glieder: n > einzeln + 1 ? [kellen.slice(0, -einzeln), ...kellen.slice(-einzeln).map((k) => [k])] : kellen.map((k) => [k]),
    summe: !modus && n > 1 };
}

/** Neue Partie. level: { kruege: [Fassungsvermögen als Text oder 1], folge: [Texte], ziel, sicht, haken } */
export function neuePartie(level) {
  return {
    kruege: level.kruege.map((f) => ({ fasst: f === 1 ? GANZ : kelle(f).w, inhalt: [] })),
    folge: level.folge.map(kelle),
    i: 0,
    haken: null,
    mitHaken: !!level.haken,
    ziel: level.ziel,
    sicht: level.sicht ?? 3,
    voll: 0,
    kaputt: 0,
    zuege: [], // { krug, art: "passt" | "voll" | "ueber" | "haken", kellen, vomHaken }
    tot: 0, // Nummer des Zugs, nach dem das Ziel nicht mehr zu schaffen war (siehe pruefeZiel)
  };
}
export const dran = (p) => p.folge[p.i] ?? null;
/** Was das Kind sieht: die Kelle, die dran ist, und die nächsten */
export const sichtbar = (p) => p.folge.slice(p.i, p.i + 1 + p.sicht);
/** Kellen, die noch zu gießen sind, die am Haken zählt mit */
export const rest = (p) => p.folge.length - p.i + (p.haken ? 1 : 0);
export const fuellung = (krug) => summe(krug.inhalt);

/** Gießt die Kelle (oder die vom Haken) in Krug nr. Rückgabe: { art, kellen, summe, fasst } oder null */
export function giesse(p, nr, vomHaken = false) {
  const k = vomHaken ? p.haken : dran(p),
    krug = p.kruege[nr];
  if (!k || !krug) return null;
  if (vomHaken) p.haken = null;
  else p.i++;
  krug.inhalt.push(k);
  const kellen = [...krug.inhalt],
    s = summe(kellen),
    art = s === krug.fasst ? "voll" : s > krug.fasst ? "ueber" : "passt";
  if (art !== "passt") krug.inhalt = [];
  if (art === "voll") p.voll++;
  if (art === "ueber") p.kaputt++;
  p.zuege.push({ krug: nr, art, kellen, vomHaken });
  return { art, kellen, summe: s, fasst: krug.fasst };
}
export const hakenFrei = (p) => p.mitHaken && !p.haken && !!dran(p);
export function haenge(p) {
  if (!hakenFrei(p)) return false;
  p.haken = p.folge[p.i++];
  p.zuege.push({ krug: -1, art: "haken", kellen: [p.haken] });
  return true;
}

/** "gewonnen", "verloren" oder "laeuft". Verloren, sobald es mit den Kellen, die das Kind sieht, sicher nicht mehr geht. */
export function stand(p) {
  if (p.voll >= p.ziel) return "gewonnen";
  const fehlt = p.ziel - p.voll,
    n = rest(p);
  if (fehlt > n) return "verloren"; // jede Kelle macht höchstens einen Krug voll
  if (p.folge.length - p.i <= p.sicht + 1 && n <= 5 && !schafft(p, fehlt)) return "verloren";
  return "laeuft";
}
/** Werden mit den übrigen Kellen noch `fehlt` Krüge voll? Volle Suche. Wirft einen Fehler, wenn es mehr als `grenze` Lagen sind */
export function schafft(p, fehlt, grenze = 200000, bis = p.folge.length) {
  const f = p.kruege.map((k) => k.fasst),
    klein = Math.min(...f),
    w = p.folge.slice(0, bis).map((k) => k.w),
    nach = [...w, 0], // Saft, der ab Kelle i noch kommt
    da = new Set();
  for (let i = w.length - 1; i >= 0; i--) nach[i] += nach[i + 1];
  const suche = (s, i, h, noch) => {
    if (!noch) return true;
    if (w.length - i + (h ? 1 : 0) < noch || s.reduce((a, b) => a + b, h) + nach[i] < noch * klein) return false;
    const key = [i, h, noch, ...s.map((x, j) => f[j] * 1000 + x).sort((a, b) => a - b)].join();
    if (da.has(key)) return false;
    if (da.add(key).size > grenze) throw new Error("zu viele Lagen");
    for (const [m, ni, nh] of [[w[i] ?? 0, i + 1, h], [h, i, 0]]) {
      if (!m) continue;
      const reihe = s.map((_, j) => j).sort((a, b) => (s[b] + m === f[b]) - (s[a] + m === f[a]));
      if (reihe.some((j) => suche(s.with(j, s[j] + m >= f[j] ? 0 : s[j] + m), ni, nh, noch - (s[j] + m === f[j] ? 1 : 0)))) return true;
    }
    return p.mitHaken && !h && i < w.length && suche(s, i + 1, w[i], noch);
  };
  return suche(p.kruege.map(fuellung), p.i, p.haken?.w ?? 0, fehlt);
}
/** Nach jedem Zug rufen: merkt sich in p.tot, wann das Ziel unerreichbar wurde. true: schon seit drei Zügen, dann hört die Partie auf */
export function pruefeZiel(p) {
  try {
    if (!p.tot && p.voll < p.ziel && !schafft(p, p.ziel - p.voll)) p.tot = p.zuege.length;
  } catch { /* zu viele Lagen: gilt als erreichbar */ }
  return !!p.tot && p.zuege.length - p.tot >= 3;
}

// ---------- Löser ----------
/** Wie gut lässt sich eine Lücke später noch schließen? Aus den Kellen des Levels: Anteil, der genau passt oder hineingeht */
export function lueckenwert(folge) {
  const n = folge.length,
    wert = new Map();
  return (l) => {
    if (!wert.has(l)) {
      let genau = 0, rein = 0;
      for (const k of folge) (genau += k.w === l ? 1 : 0), (rein += k.w <= l ? 1 : 0);
      wert.set(l, genau / n + 0.35 * (rein / n));
    }
    return wert.get(l);
  };
}
/**
 * Strahlsuche über `tiefe` Kellen: { voll, zuege, kellen (verbraucht bis zum Ziel) }. Mit tiefe = Infinity kennt sie die ganze Folge (Bestwert).
 * Zug: { krug, vomHaken } oder { haken: true }
 */
export function plane(p, { tiefe = Infinity, breite = 400 } = {}) {
  const f = p.kruege.map((k) => k.fasst),
    ende = Math.min(p.folge.length, p.i + tiefe),
    lw = lueckenwert(p.folge),
    note = (z) => z.voll * 3 + z.s.reduce((a, x, j) => a + lw(f[j] - x) + 0.25 * (x / f[j]), 0) + (z.h ? 0.15 : p.mitHaken ? 0.45 : 0);
  let strahl = [{ s: p.kruege.map(fuellung), i: p.i, h: p.haken?.w ?? 0, voll: p.voll, weg: null }],
    best = null,
    ziel = null;
  const besser = (z) => { if (!best || note(z) > note(best)) best = z; };
  for (let runde = 0; strahl.length && runde < 200; runde++) {
    const neu = new Map();
    for (const z of strahl) {
      const k = z.i < ende ? p.folge[z.i].w : 0,
        dazu = (n) => {
          if (n.voll >= p.ziel && (!ziel || n.i < ziel.i)) ziel = n;
          const key = n.i + "|" + n.h + "|" + n.s.map((x, j) => f[j] * 1000 + x).sort((a, b) => a - b).join();
          const alt = neu.get(key);
          if (!alt || alt.voll < n.voll) neu.set(key, n);
        };
      if (!k) besser(z);
      for (const [w, i, h, vomHaken] of [[k, z.i + 1, z.h, false], [z.h, z.i, 0, true]]) {
        if (!w) continue;
        const da = new Set();
        for (let j = 0; j < f.length; j++) {
          if (da.has(f[j] * 1000 + z.s[j])) continue; // gleiche Krüge nur einmal
          da.add(f[j] * 1000 + z.s[j]);
          const s = [...z.s],
            x = s[j] + w;
          s[j] = x >= f[j] ? 0 : x;
          dazu({ s, i, h, voll: z.voll + (x === f[j] ? 1 : 0), weg: { zug: { krug: j, vomHaken }, vor: z.weg } });
        }
      }
      if (p.mitHaken && !z.h && k) dazu({ s: z.s, i: z.i + 1, h: k, voll: z.voll, weg: { zug: { haken: true }, vor: z.weg } });
    }
    if (ziel && tiefe === Infinity) break;
    strahl = [...neu.values()].sort((a, b) => note(b) - note(a)).slice(0, breite);
  }
  const z = ziel ?? best,
    zuege = [];
  for (let w = z?.weg; w; w = w.vor) zuege.unshift(w.zug);
  return { voll: z?.voll ?? p.voll, zuege, kellen: z?.i ?? p.i, geschafft: !!ziel };
}
export const spieleZug = (p, z) => (z.haken ? haenge(p) : giesse(p, z.krug, z.vomHaken));
/** So wenige Kellen reichen, wenn man die ganze Folge kennt (volle Suche, wirklich der Bestwert). null: nicht schaffbar oder zu viele Lagen */
export function bestwert(level, grenze = 400000) {
  const p = neuePartie(level);
  try {
    for (let t = p.ziel; t <= p.folge.length; t++) if (schafft(p, p.ziel, grenze, t)) return t;
  } catch { /* zu viele Lagen */ }
  return null;
}

/** Rechnet richtig, plant aber nicht: füllt, was genau passt, sonst irgendwohin, wo es hineingeht. Maß für die Schwierigkeit. */
export function rechnerZug(p, w) {
  const alle = p.kruege.map((_, i) => i),
    geht = (k) => alle.filter((i) => fuellung(p.kruege[i]) + k.w < p.kruege[i].fasst),
    genau = (k) => alle.find((i) => fuellung(p.kruege[i]) + k.w === p.kruege[i].fasst),
    k = dran(p);
  if (p.haken) {
    const i = genau(p.haken);
    if (i !== undefined || !k) return { krug: i ?? w.wahl(geht(p.haken).concat(geht(p.haken).length ? [] : alle)), vomHaken: true };
  }
  const i = genau(k);
  if (i !== undefined) return { krug: i };
  if (geht(k).length) return { krug: w.wahl(geht(k)) };
  if (hakenFrei(p)) return { haken: true };
  return { krug: alle.reduce((a, b) => (fuellung(p.kruege[b]) < fuellung(p.kruege[a]) ? b : a)) };
}
/** Anteil der Partien (0 bis 1), die der Rechner gewinnt */
export function rechnerQuote(level, n = 20) {
  let siege = 0;
  for (let s = 0; s < n; s++) {
    const p = neuePartie(level),
      w = wuerfel(s * 7 + 1);
    while (stand(p) === "laeuft") spieleZug(p, rechnerZug(p, w));
    if (stand(p) === "gewonnen") siege++;
  }
  return siege / n;
}

// ---------- Erzeuger ----------
/** vorrat: { "1/2": Gewicht, … } */
export function ziehe(vorrat, anzahl, saat) {
  const w = wuerfel(saat),
    namen = Object.keys(vorrat),
    gesamt = namen.reduce((s, n) => s + vorrat[n], 0),
    folge = [];
  while (folge.length < anzahl) {
    let x = w.zahl() * gesamt;
    const n = namen.find((m) => (x -= vorrat[m]) < 0) ?? namen[0];
    if (folge.length > 1 && folge.at(-1) === n && folge.at(-2) === n) continue; // nie dreimal dasselbe
    folge.push(n);
  }
  return folge;
}

const ACHTEL = { "1/2": 2, "1/4": 3, "3/4": 2, "1/8": 3, "3/8": 3, "5/8": 2 },
  SECHSTEL = { "1/2": 3, "1/3": 3, "2/3": 2, "1/6": 3, "5/6": 1 },
  ZWOELFTEL = { "1/2": 2, "1/3": 3, "2/3": 2, "1/4": 3, "3/4": 1, "1/6": 3, "1/12": 2, "5/12": 2, "7/12": 1 },
  ZEHNTEL = { "1/2": 2, "0,5": 2, "1/5": 2, "0,2": 1, "2/5": 2, "0,1": 2, "0,3": 3, "3/5": 1, "0,7": 1, "0,4": 1, "7/10": 1 },
  GEMISCHT = { "1/2": 2, "1/3": 2, "2/3": 1, "1/4": 3, "3/4": 1, "1/6": 2, "1/8": 2, "3/8": 2, "5/8": 1, "1/12": 1, "5/12": 2 };
export const VORRAT = { ACHTEL, SECHSTEL, ZWOELFTEL, ZEHNTEL, GEMISCHT };
const ABENDE = [
  { vorrat: ACHTEL, kruege: [1, 1, 1], n: 16, ziel: 5 },
  { vorrat: SECHSTEL, kruege: [1, 1, 1], n: 16, ziel: 5 },
  { vorrat: ZWOELFTEL, kruege: [1, 1, 1, 1], n: 18, ziel: 5 },
  { vorrat: ZEHNTEL, kruege: [1, 1, 1, 1], n: 18, ziel: 5 },
  { vorrat: ZWOELFTEL, kruege: ["3/4", 1, "5/4"], n: 20, ziel: 5 },
  { vorrat: GEMISCHT, kruege: [1, 1, 1, 1], n: 20, ziel: 4 },
];
/**
 * Kommt in der zweiten Hälfte das kleinste Teilstück vor (bei Zwölfteln 1/12)? Sonst kann ein Krug bis zum Ende blockiert sein.
 * Achtel und Zwölftel gemischt: Dort gehört es zur Aufgabe, 24stel zu vermeiden.
 */
export function schliessbar(folge) {
  const k = folge.map(kelle), n = hauptnenner(k);
  return n === 24 || k.slice(k.length >> 1).some((x) => x.w === GANZ / n);
}
/** Zufallsabend: schaffbar, aber nicht geschenkt. `nicht` = Art des letzten Abends, damit es Abwechslung gibt */
export function zufallsabend(saat, nicht = -1) {
  const w = wuerfel(saat);
  let art = w.ganz(0, ABENDE.length - 1);
  if (art === nicht) art = (art + 1) % ABENDE.length;
  const a = ABENDE[art];
  for (let versuch = 0; ; versuch++) {
    const l = { kruege: w.mische(a.kruege), folge: ziehe(a.vorrat, a.n, w.ganz(1, 1e9)), ziel: a.ziel, haken: true, sicht: 3, summe: "spaeter", art };
    if (!schliessbar(l.folge) && versuch < 200) continue;
    const e = plane(neuePartie(l), { breite: 60 }),
      q = e.geschafft && e.kellen <= a.n - 2 ? rechnerQuote(l, 12) : 0;
    if (q >= 0.35 && (q <= 0.85 || versuch > 40)) return l;
  }
}
