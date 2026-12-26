// Regeln des Hubwerks, ohne DOM und three.js. Zeiten in s, Höhen in m.
// Eine Schiene schwingt nach h(t) = a · sin(b · (t − c)) + d mit b = π/n, ihre Periode ist also 2n.
// Der Roboter rollt mit festem Tempo nach rechts: Zur Zeit t ist er an der Stelle t und auf der Höhe seiner Schiene.
import { wuerfel } from "../../spielwerk/zufall.js";

export const DECKE = 6, // höchste Stelle einer Schiene, tiefste ist 0
  FASST = 0.35, // so nah kommt die Mitte des Roboters einem Rad, das er mitnimmt
  STREIFT = 0.75, // bis hierhin zittert das Rad nur
  STUFE = 0.3, // so viel Unterschied verträgt das Umsteigen
  KOPF = 0.5, // so viel tiefer als die Unterkante des Hammers muss die Mitte des Roboters sein, wenn er unter ihm ist
  TEMPO = 1; // Strecke je Sekunde beim Messen des Abstands
export const WAHL = {
  a: [1, 1.5, 2, 2.5, 3],
  n: [8, 6, 5, 4, 3],
  c: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  d: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5],
};
export const WERTE = ["a", "n", "c", "d"];

export const hoehe = (s, t) => s.a * Math.sin((Math.PI / s.n) * (t - s.c)) + s.d;
export const periode = (s) => 2 * s.n;

/** Lage aus den Leveldaten: schienen [{ bis, fest: {a, n, c, d} (nur die festen Werte), start (Einstellung am Anfang) }] */
export function baueLage(l) {
  let von = 0;
  const schienen = l.schienen.map((s) => {
    const neu = { von, bis: s.bis, fest: s.fest ?? {}, start: { a: 1, n: 6, c: 0, d: 3, ...s.start, ...s.fest } };
    von = s.bis;
    return neu;
  });
  return {
    schienen,
    T: von,
    tuer: l.tuer,
    ziel: l.ziel,
    robos: l.robos,
    raeder: l.raeder.map(([t, h], i) => ({ nr: i, t, h })),
    haemmer: (l.haemmer ?? []).map((h) => ({ ...h })),
  };
}
export const schieneBei = (lage, t) => lage.schienen.findIndex((s) => t <= s.bis);

/** kleinster Abstand der Schiene s zum Rad, dazu wie weit sie zur Zeit des Rades daneben liegt (positiv: zu hoch) */
export function abstand(s, rad, von = 0, bis = 99) {
  let best = 9;
  for (let i = -20; i <= 20; i++) {
    const t = rad.t + i * 0.04;
    if (t < von || t > bis) continue;
    best = Math.min(best, Math.hypot((t - rad.t) * TEMPO, hoehe(s, t) - rad.h));
  }
  return { weit: best, daneben: hoehe(s, rad.t) - rad.h };
}
/** Bleibt die Schiene zwischen Boden und Decke? null = ja, sonst { art, h } mit der Höhe, die sie erreichen würde */
export function anschlag(s) {
  if (s.d + s.a > DECKE + 1e-6) return { art: "decke", h: s.d + s.a };
  if (s.d - s.a < -1e-6) return { art: "boden", h: s.d - s.a };
  return null;
}
/**
 * Eine Fahrt mit der Einstellung e (je Schiene {a, n, c, d}).
 * → { raeder: [nr] in der Reihenfolge der Fahrt, gestreift: [{nr, daneben}],
 *     ende: { t, art: "tuer" | "luecke" (nächste Schiene) | "wand" (Tür verfehlt) | "hammer", hier, dort } }
 */
export function fahre(lage, e, da = null) {
  let ende = { t: lage.T, art: "tuer", hier: hoehe(e.at(-1), lage.T), dort: lage.tuer };
  for (const [i, s] of lage.schienen.entries()) {
    const letzte = i + 1 === e.length,
      dort = letzte ? lage.tuer : hoehe(e[i + 1], s.bis),
      hier = hoehe(e[i], s.bis);
    if (Math.abs(hier - dort) <= STUFE) continue;
    ende = { t: s.bis, art: letzte ? "wand" : "luecke", schiene: i, hier, dort };
    break;
  }
  for (const [i, h] of lage.haemmer.entries()) {
    const x = stoss(h, (t) => hoehe(e[schieneBei(lage, t)], t));
    if (x && x.t < ende.t) ende = { ...x, art: "hammer", nr: i };
  }
  const raeder = [],
    gestreift = [];
  for (const r of lage.raeder) {
    if (r.t > ende.t || (da && !da.has(r.nr))) continue;
    const x = abstandAuf(lage, e, r);
    if (x.weit <= FASST) raeder.push(r.nr);
    else if (x.weit <= STREIFT) gestreift.push({ nr: r.nr, daneben: x.daneben });
  }
  raeder.sort((p, q) => lage.raeder[p].t - lage.raeder[q].t);
  return { raeder, gestreift, ende };
}
/**
 * Passt der Roboter unter dem Hammer h durch? Es zählt nur die Zeit h.t, zu der er genau darunter ist.
 * null = ja, sonst { t, hier, dort }. Etwas Spiel, damit gerundete Höhen in der Meldung der Regel nie widersprechen
 */
export function stoss(h, bahn) {
  const hier = bahn(h.t),
    dort = hoehe(h, h.t);
  return hier <= dort - KOPF + 0.05 ? null : { t: h.t, hier, dort };
}
function abstandAuf(lage, e, r) {
  const i = schieneBei(lage, r.t),
    s = lage.schienen[i];
  return abstand(e[i], r, s.von, s.bis);
}

// ---------- Löser ----------
const liste = (fest, k) => (k in fest ? [fest[k]] : WAHL[k]);
export function einstellungen(fest) {
  const aus = [];
  for (const n of liste(fest, "n"))
    for (const d of liste(fest, "d"))
      for (const a of liste(fest, "a")) {
        if (anschlag({ a, d })) continue;
        for (const c of liste(fest, "c")) if ("c" in fest || c < 2 * n) aus.push({ a, n, c, d });
      }
  return aus;
}
const zaehl = (m) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};
/** alle verschiedenen Fahrten, die durch die Tür führen: [{ maske, e: [Einstellungen …] }], ohne die leeren */
export function fahrten(lage) {
  // je Schiene: nach Höhe am Anfang und am Ende geordnet, gleiche Masken zusammengelegt
  let bisher = [{ h: null, maske: 0, e: [[]] }];
  lage.schienen.forEach((s, i) => {
    const letzte = i === lage.schienen.length - 1,
      raeder = lage.raeder.filter((r) => (r.t > s.von && r.t <= s.bis) || (r.t === 0 && !i)),
      haemmer = lage.haemmer.filter((h) => h.t > s.von && h.t <= s.bis),
      teile = new Map();
    for (const x of einstellungen(s.fest)) {
      const ende = hoehe(x, s.bis);
      if (letzte && Math.abs(ende - lage.tuer) > STUFE) continue;
      if (haemmer.some((h) => stoss(h, (t) => hoehe(x, t)))) continue;
      let m = 0;
      for (const r of raeder) if (abstand(x, r, s.von, s.bis).weit <= FASST) m |= 1 << r.nr;
      const k = [m, Math.round(hoehe(x, s.von) * 1e4), letzte ? 0 : Math.round(ende * 1e4)].join();
      if (!teile.has(k)) teile.set(k, { von: hoehe(x, s.von), h: ende, maske: m, e: [] });
      teile.get(k).e.push(x);
    }
    const neu = new Map();
    for (const p of bisher)
      for (const q of teile.values()) {
        if (p.h !== null && Math.abs(p.h - q.von) > STUFE) continue;
        const m = p.maske | q.maske,
          k = m + "," + (letzte ? 0 : q.h);
        if (!neu.has(k)) neu.set(k, { h: q.h, maske: m, e: [] });
        const z = neu.get(k).e;
        for (const u of p.e) for (const v of q.e) if (z.length < 60) z.push([...u, v]);
      }
    bisher = [...neu.values()];
  });
  return bisher.filter((x) => x.maske).map(({ maske, e }) => ({ maske, e, n: zaehl(maske) }));
}
/** Bester Plan: höchstens k Fahrten, möglichst viele Räder aus der Maske `da`. → { n, plan: [Fahrt …] } */
export function besterPlan(alle, da, k) {
  let best = { n: 0, plan: [] };
  const such = (rest, k, n, plan) => {
    if (n > best.n || (n === best.n && plan.length < best.plan.length)) best = { n, plan };
    if (!k || !rest) return;
    const w = new Map();
    for (const f of alle) {
      const m = f.maske & rest;
      if (m && !w.has(m)) w.set(m, f);
    }
    const l = [...w].map(([m, f]) => ({ m, f, n: zaehl(m) })).sort((p, q) => q.n - p.n);
    for (const x of l) {
      if (n + Math.min(x.n * k, zaehl(rest)) <= best.n) break;
      such(rest & ~x.m, k - 1, n + x.n, [...plan, x.f]);
    }
  };
  such(da, k, 0, []);
  return best;
}
export const alleRaeder = (lage) => (1 << lage.raeder.length) - 1;
export { zaehl };

// ---------- Partie ----------
export function neuePartie(l) {
  const lage = baueLage(l);
  return { lage, alle: fahrten(lage), da: alleRaeder(lage), geholt: 0, uebrig: lage.robos, stand: "spielt", fahrten: [] };
}
/** Nächster Roboter fährt. Räder zählen nur, wenn er durch die Tür kommt */
export function zug(p, e) {
  if (!p.uebrig || p.stand === "verloren") return null;
  const f = fahre(p.lage, e, new Set(p.lage.raeder.filter((r) => p.da & (1 << r.nr)).map((r) => r.nr)));
  p.uebrig--;
  if (f.ende.art === "tuer") {
    for (const nr of f.raeder) p.da &= ~(1 << nr);
    p.geholt += f.raeder.length;
  }
  p.fahrten.push({ e, ...f });
  p.moeglich = besterPlan(p.alle, p.da, p.uebrig).n;
  if (p.geholt >= p.lage.ziel) p.stand = "gewonnen";
  else if (p.geholt + p.moeglich < p.lage.ziel) p.stand = "verloren";
  return f;
}

// ---------- Erzeuger ----------
/** Stellen der Schiene mit glatten Werten: Höhe ein Vielfaches von 0,5, Zeit ganz oder ein halber Takt */
function schoeneStellen(s, von, bis) {
  const aus = [];
  for (let t = Math.max(1, von); t <= bis; t += 0.5) {
    const h = hoehe(s, t),
      viertel = (t - s.c) / (s.n / 2);
    if (t > bis - 0.75 || (von && t < von + 0.75)) continue; // nicht hinter einem Mast
    if (Math.abs(h * 2 - Math.round(h * 2)) < 1e-6 && (Number.isInteger(t) || Number.isInteger(viertel))) aus.push([t, Math.round(h * 2) / 2]);
  }
  return aus;
}
/** genug Abstand, übereinander mehr als nebeneinander: Eine steile Schiene soll nie zwei Räder auf einmal erwischen */
const fern = (r, liste) => liste.every(([t, h]) => Math.hypot(t - r[0], (h - r[1]) / 1.6) >= 0.9);
/**
 * Lage aus einer Vorlage { schienen, tueren: [Höhen], wellen, raeder, robos,
 * luft (so viele Räder weniger als möglich verlangt das Ziel), hammer: [Zeiten] }.
 * Alle Räder liegen auf `wellen` Musterfahrten, die durch die Tür führen. Gibt null, wenn der Wurf nichts taugt
 */
export function erzeuge(v, w) {
  const l = { ...v, tuer: w.wahl(v.tueren), raeder: [], ziel: 1, haemmer: [] };
  if (v.hammer) {
    const t = w.wahl(v.hammer),
      n = w.wahl([3, 4, 6]),
      h = { t, a: w.wahl([1, 1.5]), n, c: 0, d: w.wahl([3.5, 4, 4.5]) };
    if (Math.abs(hoehe(h, t) * 2 - Math.round(hoehe(h, t) * 2)) > 1e-6 || hoehe(h, t) >= h.d) return null; // er soll tiefer sein als am Anfang
    l.haemmer = [h];
  }
  const lage = baueLage(l),
    auswahl = muster(lage, w, v.wellen);
  if (!auswahl) return null;
  const kandidaten = auswahl.map((e) =>
    w.mische(
      e
        .flatMap((s, i) => schoeneStellen(s, lage.schienen[i].von, lage.schienen[i].bis))
        .filter(([t]) => t < lage.T - 0.4 && !l.haemmer.some((h) => Math.abs(h.t - t) < 1)),
    ),
  );
  for (let runde = 0; runde < 12 && l.raeder.length < v.raeder; runde++)
    for (const k of kandidaten) {
      const i = k.findIndex((r) => fern(r, l.raeder));
      if (i >= 0 && l.raeder.length < v.raeder) l.raeder.push(k.splice(i, 1)[0]);
    }
  if (l.raeder.length < v.raeder) return null;
  l.raeder.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  l.muster = auswahl;
  const fertig = baueLage(l),
    alle = fahrten(fertig),
    best = besterPlan(alle, alleRaeder(fertig), l.robos).n;
  l.ziel = Math.min(best - (v.luft ?? 2), besterPlan(alle, alleRaeder(fertig), l.robos - 1).n); // ein Absturz ist immer erlaubt
  l.best = best;
  return l;
}
/** verschiedene Fahrten durch die Tür mit genug glatten Stellen */
function muster(lage, w, n) {
  let ketten = [[]];
  for (const s of lage.schienen) {
    const passt = einstellungen(s.fest).filter(
      (x) =>
        (s.bis < lage.T || Math.abs(hoehe(x, s.bis) - lage.tuer) < 0.01) &&
        !lage.haemmer.some((h) => h.t > s.von && h.t <= s.bis && stoss(h, (t) => hoehe(x, t) + 0.05)),
    );
    ketten = ketten.flatMap((e) => passt.filter((x) => !e.length || Math.abs(hoehe(e.at(-1), s.von) - hoehe(x, s.von)) < 0.01).map((x) => [...e, x]));
  }
  if (ketten.length < n) return null;
  const ganz = [];
  for (let i = 0; i < 60 && ganz.length < n; i++) {
    const e = w.wahl(ketten);
    const stellen = e.flatMap((s, j) => schoeneStellen(s, lage.schienen[j].von, lage.schienen[j].bis));
    if (stellen.length < 4 || ganz.filter((g) => g.every((s, j) => s.n === e[j].n && s.c === e[j].c)).length > (n > 2 ? 1 : 0)) continue;
    if (ganz.some((g) => JSON.stringify(g) === JSON.stringify(e))) continue;
    ganz.push(e);
  }
  return ganz.length === n ? ganz : null;
}

/** Vorlagen für „Neue Halle“, etwa so schwer wie die Level der zweiten und dritten Stufe */
const a = [1, 2, 3, 4, 5];
export const VORLAGEN = [
  { schienen: [{ bis: 12, start: { d: 3 } }], tueren: a, wellen: 3, raeder: 10, robos: 3, luft: 2 },
  { schienen: [{ bis: 12, start: { d: 2 } }], tueren: a, wellen: 3, raeder: 10, robos: 3, luft: 3, hammer: [4, 5, 6, 7, 8] },
  {
    schienen: [
      { bis: 4, fest: { a: 2, n: 4, c: 0, d: 3 } },
      { bis: 12, start: { d: 2 } },
    ],
    tueren: a,
    wellen: 3,
    raeder: 9,
    robos: 3,
    luft: 2,
  },
  {
    schienen: [
      { bis: 4, fest: { a: 2, n: 8, c: 0, d: 2 } },
      { bis: 12, start: { d: 2 } },
    ],
    tueren: a,
    wellen: 3,
    raeder: 9,
    robos: 3,
    luft: 2,
  },
  {
    schienen: [
      { bis: 6, fest: { n: 6, c: 0 } },
      { bis: 12, fest: { n: 4 } },
    ],
    tueren: a,
    wellen: 3,
    raeder: 10,
    robos: 3,
    luft: 2,
  },
];
export function zufallshalle(saat, nicht = -1) {
  const w = wuerfel(saat),
    art = w.wahl(VORLAGEN.map((_, i) => i).filter((i) => i !== nicht));
  for (let i = 0; i < 3000; i++) {
    const l = erzeuge(VORLAGEN[art], w);
    if (l) return { ...l, schienen: starthoehen(l), art };
  }
  const l = erzeuge(VORLAGEN[0], w);
  return { ...l, schienen: starthoehen(l), art: 0 };
}
/** Freie Mittellinien so voreinstellen, dass beim Start möglichst keine Schiene vor einem Rad liegt */
function starthoehen(l) {
  return baueLage(l).schienen.map((s, i) => {
    if ("d" in s.fest) return l.schienen[i];
    const raeder = l.raeder.filter(([t]) => t > s.von && t <= s.bis),
      nah = (d) => Math.min(0.5, ...raeder.map(([, h]) => Math.abs(hoehe({ ...s.start, d }, 0) - h))), // Abstand zum nächsten Rad
      d = WAHL.d.filter((x) => !anschlag({ ...s.start, d: x })).reduce((p, q) => (nah(q) > nah(p) + 1e-9 ? q : p), s.start.d);
    return { ...l.schienen[i], start: { ...l.schienen[i].start, d } };
  });
}
