// Gedachte Kinder, die eine ganze Partie spielen, mit Hinsehen, Irrtümern und Nachbessern. Nur für regeln.test.mjs und Messungen.
// Auf dem Leuchttisch sehen sie nach jedem Falz alle Lagen. Ohne ihn verlieren sie bei jedem Druck mit einer kleinen Wahrscheinlichkeit den Platz.
import { wuerfel } from "../../spielwerk/zufall.js";
import { bewerte, falte, falteBlatt, kaestchen, kannFalten, leuchtet, linien, loche, neuePartie, nr, pack, seite, spiegle, zurueck } from "./regeln.js";

const name = (f) => f.art + f.c;
/** Was man auf dem Leuchttisch sieht: Plätze mit Klecksen und Sternen */
function sicht(pa, p = pack(pa)) {
  const kl = new Map(),
    st = new Set(pa.lage.sterne.filter((s) => !pa.loecher.has(nr(s))).map((s) => nr(p.wo[nr(s)])));
  for (const k of pa.lage.kleckse) if (!pa.loecher.has(nr(k))) kl.set(nr(p.wo[nr(k)]), (kl.get(nr(p.wo[nr(k)])) ?? 0) + 1);
  return { kl, st, heikel: [...kl.keys()].filter((q) => st.has(q)), stapel: kl.size };
}
/** Linien, die mindestens zwei sichtbare Kleckse aufeinanderlegen: { f, n (Zahl der Paare) } */
function mitten(pa) {
  const { kl, st } = sicht(pa),
    orte = [...kl.keys()].map(kaestchen);
  return linien(pack(pa), pa.lage.arten)
    .map((f) => ({ f, n: orte.filter((q) => seite(f, q) < 0 && !st.has(nr(q)) && kl.has(nr(spiegle(f, q))) && !st.has(nr(spiegle(f, q)))).length }))
    .filter((x) => x.n);
}
function gewichtet(w, liste, gewicht) {
  let z = w.zahl() * liste.reduce((s, x) => s + gewicht(x), 0);
  return liste.find((x) => (z -= gewicht(x)) <= 0) ?? liste.at(-1);
}
/**
 * o: { raet: nimmt irgendeine Linie, verzaehlt: Wahrscheinlichkeit, um ein Kästchen danebenzuliegen, vergisst: je Druck ohne Leuchttisch,
 *   schaut: vergleicht alle Paare (sonst nimmt es eher zufällig eines), bessert: öffnet misslungene Falze wieder }
 */
export function spieleWie(lage, o, saat) {
  const w = wuerfel(saat),
    pa = neuePartie(lage),
    hell = leuchtet(lage),
    versucht = [new Set(), new Set()],
    fest = [null, null]; // Falz, den das Kind nach einem Druck auf dem offeneren Blatt noch einmal machen will
  let vorrat = hell ? Infinity : 2; // auch ohne Vorrat sieht man nicht endlos nach
  const auf = () => o.bessert && vorrat-- > 0 && zurueck(pa);
  for (let zuege = 0; zuege < 30 && kannFalten(pa); zuege++) {
    const s = pa.packs.length - 1,
      alle = linien(pack(pa), lage.arten).filter((f) => !versucht[s].has(name(f)));
    if (!alle.length) break;
    let f = fest[s],
      geplant = f;
    fest[s] = null;
    if (!f) {
      const m = mitten(pa).filter((x) => !versucht[s].has(name(x.f))),
        max = Math.max(0, ...m.map((x) => x.n));
      if (o.raet || !m.length) f = geplant = w.wahl(alle);
      else {
        f = geplant = o.schaut ? w.wahl(m.filter((x) => x.n === max)).f : gewichtet(w, m, (x) => x.n ** 2).f;
        if (w.zahl() < o.verzaehlt) f = { ...f, c: f.c + (w.zahl() < 0.5 ? 1 : -1) };
        if (!falte(pack(pa), f)) f = geplant;
      }
    }
    const vorher = sicht(pa);
    if (!falteBlatt(pa, f)) break;
    const nach = sicht(pa),
      daneben = o.raet ? nach.stapel === vorher.stapel : f !== geplant && name(f) !== name(geplant);
    if (!hell && !o.raet) continue; // sieht nicht, was verdeckt liegt
    if (daneben) {
      versucht[s].add(name(f));
      if (auf() && !o.raet) fest[s] = geplant;
      continue;
    }
    // Ein Klecks liegt auf einem Stern: wieder öffnen, ihn vorher lochen, noch einmal falten
    const neu = nach.heikel.filter((q) => !vorher.heikel.includes(q));
    if (neu.length && !o.raet) {
      const p = pack(pa),
        vor = pa.packs.at(-2),
        betroffen = pa.lage.kleckse.map(nr).filter((k) => !pa.loecher.has(k) && neu.includes(nr(p.wo[k]))),
        einzeln = [...new Set(betroffen.map((k) => nr(vor.wo[k])))];
      if (pa.drucke.length + einzeln.length + (nach.stapel - neu.length > 0) <= lage.drucke && auf()) {
        for (const q of einzeln) loche(pa, kaestchen(q));
        fest[s] = f;
        continue;
      }
    }
    if (!kannFalten(pa) && nach.stapel > lage.drucke - pa.drucke.length) {
      // Reicht nicht: nur den letzten Falz ändern oder gleich beide
      versucht[s].add(name(f));
      const erster = pa.packs[1].falze[0];
      if (auf() && s && w.zahl() < 0.5 && auf()) (versucht[0].add(name(erster)), versucht[1].clear());
    }
  }
  // Ohne Leuchttisch: Was auf einen Stern fällt, muss das Kind vorhergesehen haben. Hier zählt das Ende
  const s = sicht(pa),
    ziele = [...s.kl].sort((a, b) => b[1] - a[1]).map(([q]) => kaestchen(q));
  for (const q of ziele) {
    if (s.st.has(nr(q))) continue;
    const irrt = !hell && w.zahl() < (o.vergisst ?? 0);
    loche(pa, irrt ? [Math.min(8, q[0] + 1), q[1]] : q);
  }
  return bewerte(pa).geschafft;
}
/** Vorher lochen, was der Falz auf einen Stern legte, dann falten: So gelingt es auch ohne Hinsehen */
export function sorgfaeltig(lage, o, saat) {
  const w = wuerfel(saat),
    pa = neuePartie(lage),
    m = mitten(pa),
    max = Math.max(...m.map((x) => x.n));
  let { f } = o.schaut ? w.wahl(m.filter((x) => x.n === max)) : gewichtet(w, m, (x) => x.n ** 2);
  if (w.zahl() < o.verzaehlt) f = { ...f, c: f.c + 1 };
  const p = falte(pack(pa), f);
  if (!p) return false;
  const st = new Set(lage.sterne.map((s) => nr(p.wo[nr(s)])));
  for (const k of lage.kleckse) if (st.has(nr(p.wo[nr(k)])) && w.zahl() > o.vergisst) loche(pa, k);
  falteBlatt(pa, f);
  const ziele = new Map();
  for (const k of lage.kleckse) if (!pa.loecher.has(nr(k))) ziele.set(nr(p.wo[nr(k)]), (ziele.get(nr(p.wo[nr(k)])) ?? 0) + 1);
  for (const [q] of [...ziele].sort((a, b) => b[1] - a[1])) loche(pa, w.zahl() < o.vergisst ? [Math.max(1, kaestchen(q)[0] - 1), kaestchen(q)[1]] : kaestchen(q));
  return bewerte(pa).geschafft;
}
export const LEUTE = {
  /** faltet irgendwo, schaut und öffnet, wenn nichts aufeinanderliegt */
  probiert: { raet: true, bessert: true },
  /** bestimmt jede Mitte richtig, nimmt aber irgendein Paar, das ihm auffällt, und merkt sich nichts */
  mitte: { verzaehlt: 0, bessert: true, vergisst: 0.06 },
  /** dasselbe, verzählt sich aber bei jedem vierten Falz und bessert nach */
  verzaehlt: { verzaehlt: 0.25, bessert: true, vergisst: 0.06 },
  /** vergleicht vorher, welcher Falz die meisten Paare hat */
  vergleicht: { verzaehlt: 0.1, schaut: true, bessert: true, vergisst: 0.03 },
};
/** Anteil der gewonnenen Partien */
export function quote(lage, wer, n = 300) {
  let gut = 0;
  const spiele = leuchtet(lage) || LEUTE[wer].raet ? spieleWie : sorgfaeltig;
  for (let i = 0; i < n; i++) gut += spiele(lage, LEUTE[wer], i * 7 + 1);
  return gut / n;
}
