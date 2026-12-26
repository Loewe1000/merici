// Spiellogik ohne DOM und three.js: Gleichung lösen, Sprung, Drache, Erzeuger, Löser, gedachte Kinder.
//
// Lage (Level):
//   form      { l: Seite, r: Seite }, Seite = { k, n, klammer }: k · x + n oder k · (x + n). „?“ ist eine Lücke, 0 fehlt
//   steine    so viele Steine, gezählt ab 0
//   start     Stein der Heldin
//   drache    Stein des Drachen (negativ: noch vor dem ersten Stein), null: Er schläft
//   edel      Steine mit Edelsteinen
//   ziel      so viele Edelsteine reichen
//   spruenge  so viele Sprünge sind erlaubt
//   karten    der ganze Stapel in Reihenfolge, die ersten `hand` liegen auf der Hand
import { wuerfel } from "../../spielwerk/zufall.js";

const ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));

// ---------- Gleichung ----------
/** Plätze der Lücken in Leserichtung: [["l", "k"], …] */
export function luecken(form) {
  const aus = [];
  for (const s of ["l", "r"]) for (const t of ["k", "n"]) if (form[s][t] === "?") aus.push([s, t]);
  return aus;
}
/** Zahlen in die Lücken setzen (null bleibt Lücke) */
export function fuelle(form, zahlen) {
  const neu = { l: { ...form.l }, r: { ...form.r } };
  luecken(form).forEach(([s, t], i) => (neu[s][t] = zahlen[i] ?? "?"));
  return neu;
}
/** Seite als [Vorfaktor von x, feste Zahl] */
export const seite = ({ k, n, klammer }) => [k, klammer ? k * n : n];
/** Lösung: { art: "zahl", z, n } gekürzt mit n > 0, { art: "keine" } oder { art: "alle" } */
export function loese(g) {
  const [a, b] = seite(g.l),
    [c, d] = seite(g.r),
    n = a - c,
    z = d - b;
  if (!n) return { art: z ? "keine" : "alle" };
  const t = ggt(z, n) * Math.sign(n);
  return { art: "zahl", z: z / t || 0, n: n / t };
}
/**
 * Umformungszeilen, x am Ende links. Zeile: { l: Seite, r: Seite, um } mit um = { art: "+" | ":", k (Vorfaktor von x), n (Zahl) } oder null.
 * Die letzte Zeile hat statt eines Befehls `ende`: die Lösung.
 */
export function zeilen(g) {
  const aus = [],
    [a, b] = seite(g.l),
    [c, d] = seite(g.r),
    s = (k, n) => ({ k, n }),
    loesung = loese(g);
  const krumm = ["l", "r"].some((q) => (g[q].klammer && g[q].k) || (g[q].k && g[q].n < 0));
  if (krumm) aus.push({ l: g.l, r: g.r, um: null });
  let k = a,
    n = b,
    m = d;
  if (c) {
    aus.push({ l: s(k, n), r: s(c, m), um: { art: "+", k: -c, n: 0 } });
    k -= c;
  }
  if (n && k) {
    aus.push({ l: s(k, n), r: s(0, m), um: { art: "+", k: 0, n: -n } });
    m -= n;
    n = 0;
  }
  if (k && k !== 1) {
    aus.push({ l: s(k, 0), r: s(0, m), um: { art: ":", k: 0, n: k } });
    k = 1;
  }
  aus.push({ l: s(k, n), r: loesung.art === "zahl" ? { bruch: [loesung.z, loesung.n] } : s(0, m), um: null, ende: loesung });
  return aus;
}

// ---------- Partie ----------
export const HAND = 6;
export function beginne(lage) {
  const h = lage.hand ?? HAND;
  return {
    stein: lage.start,
    drache: lage.drache ?? null,
    edel: [...lage.edel],
    hand: lage.karten.slice(0, h),
    zieh: h,
    spruenge: 0,
    gesammelt: 0,
    ende: null,
  };
}
/** Karte Nummer i des Stapels. Ist er leer, geht es von vorn los */
const vom = (lage, i) => lage.karten[i % lage.karten.length];
/** Steine, die beim Freisprung zur Wahl stehen */
export const frei = (lage, p) =>
  Array.from({ length: lage.steine }, (_, i) => i).filter((i) => i !== p.stein && (p.drache === null || i > p.drache));

/**
 * Ein Sprung. plaetze: Nummern der Handkarten je Lücke. wahl: Stein beim Freisprung (alle Zahlen lösen die Gleichung).
 * Gibt { p: neue Partie, e: was geschah } zurück, die alte Partie bleibt.
 * e.wo: "stein" | "stelle" (x = 0) | "lava" (zwischen zwei Steinen) | "daneben" (vor dem Anfang oder hinter dem Ende) | "drache" | "keine"
 * Wer weiter zurück springt, als der Pfad lang ist, fliegt über den Drachen hinweg in die Lava ("daneben").
 */
export function springe(lage, p, plaetze, wahl = null) {
  const g = fuelle(lage.form, plaetze.map((i) => p.hand[i])),
    x = loese(g),
    q = { ...p, edel: [...p.edel], hand: [...p.hand], spruenge: p.spruenge + 1 },
    e = { g, x, von: p.stein, nach: null, wo: "keine", edel: false, drache: null, gefressen: 0 };
  if (x.art === "alle" && wahl === null) return { p, e: { ...e, wo: "frei" } };
  if (x.art !== "keine") {
    e.nach = x.art === "alle" ? wahl : p.stein + x.z / x.n;
    if (p.drache !== null && e.nach <= p.drache && e.nach >= Math.min(0, p.drache)) e.wo = "drache";
    else if (e.nach < 0 || e.nach > lage.steine - 1) e.wo = "daneben";
    else if (x.art === "zahl" && x.n > 1) e.wo = "lava";
    else if (e.nach === p.stein) e.wo = "stelle";
    else {
      e.wo = "stein";
      q.stein = e.nach;
    }
  }
  if (e.wo === "stein" && q.edel.includes(q.stein)) {
    e.edel = true;
    q.gesammelt++;
    q.edel = q.edel.filter((i) => i !== q.stein);
  }
  // neue Karten auf dieselben Plätze der Hand
  for (const i of [...plaetze].sort((a, b) => a - b)) q.hand[i] = vom(lage, q.zieh++);
  if (e.wo === "drache") q.ende = { sieg: false, grund: "sprung" };
  else if (q.gesammelt >= lage.ziel) q.ende = { sieg: true };
  else {
    if (p.drache !== null) {
      e.drache = e.wo === "lava" || e.wo === "daneben" ? 2 : 1;
      q.drache += e.drache;
      e.gefressen = q.edel.filter((i) => i <= q.drache).length;
      q.edel = q.edel.filter((i) => i > q.drache);
    }
    const fehlt = lage.ziel - q.gesammelt;
    if (q.drache !== null && q.drache >= q.stein) q.ende = { sieg: false, grund: "eingeholt" };
    else if (q.edel.length < fehlt) q.ende = { sieg: false, grund: "edel", fehlt };
    else if (lage.spruenge - q.spruenge < fehlt) q.ende = { sieg: false, grund: "spruenge", fehlt };
  }
  return { p: q, e };
}

// ---------- Alle Legungen ----------
const legungen = new Map();
/** alle geordneten Auswahlen von n aus m Plätzen */
export function auswahlen(m, n) {
  const s = m + "," + n;
  if (!legungen.has(s)) {
    const aus = [];
    (function geh(da) {
      if (da.length === n) return aus.push(da);
      for (let i = 0; i < m; i++) if (!da.includes(i)) geh([...da, i]);
    })([]);
    legungen.set(s, aus);
  }
  return legungen.get(s);
}
/** Alle Legungen der Hand mit Lösung: [{ plaetze, x }] */
export const alle = (lage, p) =>
  auswahlen(p.hand.length, luecken(lage.form).length).map((plaetze) => ({
    plaetze,
    x: loese(fuelle(lage.form, plaetze.map((i) => p.hand[i]))),
  }));
/** Legungen, die auf einem Edelstein landen */
export const treffer = (lage, p) =>
  alle(lage, p).filter(({ x }) => x.art === "alle" || (x.art === "zahl" && x.n === 1 && p.edel.includes(p.stein + x.z)));

/** Treffer, nach denen die Partie weitergeht oder gewonnen ist: Ein Edelstein direkt vor dem Drachen gehört nicht dazu */
export const guteTreffer = (lage, p) =>
  treffer(lage, p).filter(({ plaetze, x }) => x.art === "alle" || springe(lage, p, plaetze).p.ende?.sieg !== false);

/** Kürzester Weg zum Ziel bei bekanntem Stapel, auf Wunsch ohne Freisprung: Liste von Zügen { plaetze, wahl } oder null */
export function loeser(lage, p0 = beginne(lage), freisprung = true) {
  let reihe = [{ p: p0, weg: null }];
  const gesehen = new Set(),
    schluessel = (p) => [p.stein, p.drache, p.edel.join(), p.gesammelt, p.zieh, [...p.hand].sort((a, b) => a - b).join()].join("|");
  while (reihe.length) {
    const neu = [];
    for (const k of reihe) {
      const da = new Set();
      for (const { plaetze, x } of alle(lage, k.p)) {
        if (x.art === "keine" || (x.art === "zahl" && x.n > 1) || (x.art === "alle" && !freisprung)) continue;
        for (const wahl of x.art === "alle" ? frei(lage, k.p) : [null]) {
          const kurz = (wahl ?? x.z + k.p.stein) + "/" + k.p.hand.filter((_, i) => !plaetze.includes(i)).sort().join();
          if (da.has(kurz)) continue;
          da.add(kurz);
          const { p } = springe(lage, k.p, plaetze, wahl),
            weg = { davor: k.weg, plaetze, wahl };
          if (p.ende?.sieg) {
            const aus = [];
            for (let q = weg; q; q = q.davor) aus.unshift({ plaetze: q.plaetze, wahl: q.wahl });
            return aus;
          }
          if (p.ende) continue;
          const s = schluessel(p);
          if (!gesehen.has(s)) (gesehen.add(s), neu.push({ p, weg }));
        }
      }
    }
    reihe = neu;
  }
  return null;
}

// ---------- Neue Seen ----------
/** Neuer See nach Bauplan art (level.js, ARTEN). Schaffbar, mehrere Edelsteine schon mit der ersten Hand erreichbar */
export function erzeuge(saat, art) {
  const z = wuerfel(saat);
  for (let versuch = 0; ; versuch++) {
    const [von, bis] = art.werte,
      start = z.ganz(4, 6),
      drache = z.ganz(-1, 1),
      n = HAND + 4 * art.spruenge,
      karten = Array.from({ length: n }, () => {
        let k = 0;
        while (!k) k = z.ganz(von, bis);
        return k;
      }),
      edel = z
        .mische(Array.from({ length: art.steine }, (_, i) => i).filter((i) => i !== start && i > drache + 2))
        .slice(0, art.edel)
        .sort((a, b) => a - b),
      lage = { form: art.form, steine: art.steine, start, drache, edel, ziel: art.ziel, spruenge: art.spruenge, karten },
      p = beginne(lage),
      nah = new Set(treffer(lage, p).map(({ x }) => x.z));
    if (edel[0] > start || edel.at(-1) < art.steine - 3) continue; // vorn und hinten etwas zu holen
    if (new Set(p.hand).size < 5 || nah.size < 2) continue;
    if (gierig(lage) > art.spruenge) continue;
    // nicht einfach ohne Teilen zu schaffen
    if ([1, 2, 3, 4].some(() => gierig(lage, z) <= art.spruenge)) continue;
    return lage;
  }
}
/**
 * Sprünge, die eine einfache gute Spielweise braucht: stets zum Edelstein, der dem Drachen am nächsten ist.
 * Unendlich, wenn es nicht klappt. eins (Würfel): legt nur Vorfaktoren mit Abstand 1, muss also nie teilen, und springt sonst irgendwohin
 */
function gierig(lage, eins = null) {
  let p = beginne(lage);
  while (!p.ende) {
    const l = alle(lage, p).filter(({ plaetze, x }) => {
      if (x.art !== "zahl" || x.n > 1 || !x.z) return false;
      const g = fuelle(lage.form, plaetze.map((i) => p.hand[i]));
      return !eins || Math.abs(seite(g.l)[0] - seite(g.r)[0]) === 1;
    });
    let best = null;
    for (const { plaetze } of l) {
      const { p: q, e } = springe(lage, p, plaetze);
      if (q.ende && !q.ende.sieg) continue;
      if (e.wo !== "stein") continue;
      const wert = (q.ende ? 1e4 : 0) + (e.edel ? 100 - e.nach : 0) + (eins ? eins.ganz(0, 99) / 100 : Math.min(3, q.stein - q.drache));
      if (!best || wert > best.wert) best = { wert, q };
    }
    if (!best && !eins) return Infinity;
    p = best?.q ?? springe(lage, p, eins.wahl(alle(lage, p)).plaetze, p.edel[0]).p;
  }
  return p.ende.sieg ? p.spruenge : Infinity;
}
