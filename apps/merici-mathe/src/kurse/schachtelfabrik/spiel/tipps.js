// Tippstufen 2 und 3: rechnet aus dem jetzigen Rest des Bogens, kennt weder DOM noch Szene.
import { bestwert, formAus, ort, pruefe, schonNetze, stellen, stuecke } from "./regeln.js";

/** Längste gerade Reihe eines Netzes: 4, 3 oder bei der Treppe 2 Kästchen */
function laengste(bogen, felder) {
  let best = [];
  for (const [achse, quer] of [[0, 1], [1, 0]])
    for (const i of felder) {
      const q = ort(bogen, i)[quer],
        r = felder.filter((j) => ort(bogen, j)[quer] === q).sort((a, b) => ort(bogen, a)[achse] - ort(bogen, b)[achse]),
        am = r.every((j, k) => !k || ort(bogen, j)[achse] - ort(bogen, r[k - 1])[achse] === 1);
      if (am && r.length > best.length) best = r;
    }
  return best;
}
const nebenan = (bogen, a, b) => ((p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1)(ort(bogen, a), ort(bogen, b));
/** Die beiden Kästchen mit Griff, die am Würfel gegenüberliegen */
const gegenueber = (bogen, felder) =>
  pruefe(formAus(bogen, felder)).paare.map((q) => q.map((k) => felder[k])).find((q) => q.every((i) => bogen.griffe.has(i)));
/** Kürzester Weg im Netz von a nach b */
function weg(bogen, felder, a, b) {
  const von = new Map([[a, null]]);
  for (const i of von.keys()) for (const j of felder) if (!von.has(j) && nebenan(bogen, i, j)) von.set(j, i);
  const aus = [];
  for (let i = b; i !== null; i = von.get(i)) aus.unshift(i);
  return aus;
}
/** Alle zusammenhängenden Stücke aus n Kästchen des Netzes, in denen `kern` ganz steckt */
function ausschnitte(bogen, felder, n, kern) {
  const aus = [];
  for (let m = 1; m < 64; m++) {
    const t = felder.filter((_, k) => (m >> k) & 1);
    if (t.length === n && kern.every((i) => t.includes(i)) && stuecke(bogen, new Set(t)).length === 1) aus.push(t);
  }
  return aus;
}

/**
 * Was hilft als Nächstes? { art: "fertig" | "verloren" } oder
 * { art: "netz", teil: die 3 bis 5 Kästchen für Stufe 3, form: "reihe" | "griffe" | "stueck", felder: ganzes Netz aus einem Weg zum Ziel,
 *   griffe: [zwei Kästchen] oder null, eng: Kästchen in teil, über das die wenigsten Netze passen, arten: wie viele,
 *   knapp: weniger als an den meisten anderen Stellen, sicher }.
 * sicher: Wie auch immer das Kind den Teil zu einem neuen Netz ergänzt, das Ziel bleibt erreichbar. So ein Teil findet sich fast immer.
 */
export function rat(p) {
  const { level, bogen, frei } = p,
    schon = level.verschieden ? schonNetze(p) : [],
    fehlt = level.ziel - p.punkte;
  if (fehlt <= 0) return { art: "fertig" };
  const { wert, plan } = bestwert(bogen, frei, { verschieden: level.verschieden, schon });
  if (wert < fehlt) return { art: "verloren" };
  const netze = stellen(bogen, frei).filter((s) => !schon.includes(s.nr)),
    je = new Map([...frei].map((i) => [i, 0])); // Auf wie viele Arten lässt sich jedes Kästchen noch bedecken?
  for (const s of netze) for (const i of s.felder) je.set(i, je.get(i) + 1);
  const wege = [plan], // bekannte Wege zum Ziel
    reicht = new Map(),
    getrennt = (a, b) => a.nr !== b.nr || !level.verschieden ? a.felder.every((i) => !b.felder.includes(i)) : false;
  /** Bleibt das Ziel erreichbar, wenn dieses Netz ausgeschnitten wird? */
  const geht = (s) => {
    if (reicht.has(s)) return reicht.get(s);
    const noch = fehlt - s.wert;
    let ja = wege.some((w) => w.reduce((a, z) => a + (getrennt(s, z) ? z.wert : 0), 0) >= noch); // oft klappt ein bekannter Weg weiter
    if (!ja) {
      const rest = new Set(frei);
      for (const i of s.felder) rest.delete(i);
      const e = bestwert(bogen, rest, { verschieden: level.verschieden, schon: [...schon, s.nr], genug: noch });
      if ((ja = e.wert >= noch)) wege.push(e.plan);
    }
    reicht.set(s, ja);
    return ja;
  };
  const engstes = (l) => l.reduce((a, b) => (je.get(b) < je.get(a) ? b : a)),
    dazu = (teil) => netze.filter((s) => teil.every((i) => s.felder.includes(i)));
  // Griffpaare zuerst, am liebsten nah beieinander, dann Reihen, dann andere Stücke. Zuletzt entscheidet die Stelle, an der am wenigsten geht
  const vorschlaege = (z) => {
    const griffe = z.wert === 2 ? gegenueber(bogen, z.felder) : null,
      steg = griffe ? weg(bogen, z.felder, ...griffe) : [],
      reihe = laengste(bogen, z.felder),
      kurz = steg.length && steg.length < 5,
      teile = kurz ? [[steg, "griffe", steg.length]] : reihe.length > 2 ? [[reihe, "reihe", 6]] : [];
    for (const n of [4, 5]) for (const t of ausschnitte(bogen, z.felder, n, kurz ? steg : [])) teile.push([t, "stueck", (kurz ? 1 : 7) + n * 2]);
    return teile.map(([teil, form, last]) => ({ felder: z.felder, griffe: kurz ? griffe : null, teil, form, last: last * 1e4 + je.get(engstes(teil)) }));
  };
  const suche = (l) => l.flatMap(vorschlaege).sort((a, b) => a.last - b.last).find((v) => dazu(v.teil).every(geht));
  let best = suche(plan);
  if (!best) for (const z of netze) if (geht(z) && (best = suche([z]))) break;
  const sicher = !!best;
  best ??= vorschlaege(plan[0]).at(-1); // fünf Kästchen, aber das sechste ist nicht egal
  const eng = engstes(best.teil),
    mitte = [...je.values()].sort((a, b) => a - b)[je.size >> 1];
  return { art: "netz", ...best, eng, arten: je.get(eng), knapp: je.get(eng) < mitte, sicher };
}

// ---- Texte ----
const drittel = (m, n, [a, b]) => (m + 0.5 < n / 3 ? a : m + 0.5 > (2 * n) / 3 ? b : "");
/** „oben links“, „unten in der Mitte“, „links in der Mitte“, „in der Mitte“ */
export function wo(bogen, felder) {
  const m = [0, 1].map((k) => felder.reduce((a, i) => a + ort(bogen, i)[k], 0) / felder.length),
    x = drittel(m[0], bogen.breite, ["links", "rechts"]),
    y = drittel(m[1], bogen.hoehe, ["oben", "unten"]);
  return x && y ? `${y} ${x}` : `${x || y} in der Mitte`.trim();
}
/** „Die waagerechte Reihe aus 4 Kästchen ganz oben links“ */
function reihenName(bogen, r) {
  const [a, b] = [r[0], r.at(-1)].map((i) => ort(bogen, i)),
    quer = a[1] === b[1],
    nr = quer ? a[1] : a[0],
    letzte = (quer ? bogen.hoehe : bogen.breite) - 1,
    raender = quer ? ["ganz oben", "ganz unten"] : ["ganz links", "ganz rechts"],
    lage = nr === 0 ? raender[0] : nr === letzte ? raender[1] : `in der ${nr + 1}. ${quer ? "Zeile" : "Spalte"}`,
    m = quer ? (a[0] + b[0]) / 2 : (a[1] + b[1]) / 2,
    ende = quer ? drittel(m, bogen.breite, ["links", "rechts"]) : drittel(m, bogen.hoehe, ["oben", "unten"]);
  return `Die ${quer ? "waagerechte" : "senkrechte"} Reihe aus ${r.length} Kästchen ${lage}${ende ? " " + ende : ""}`;
}
const SONST = {
  fertig: "Du hast das Ziel schon erreicht. Mit „Fertig“ hörst du auf.",
  verloren: "Mit diesem Rest ist das Ziel nicht mehr zu schaffen. Beginne mit „Von vorn“ neu.",
};
/** „Zeile 3, Spalte 2“ */
const platz = (bogen, i) => ((q) => `Zeile ${q[1] + 1}, Spalte ${q[0] + 1}`)(ort(bogen, i));
/** „in der Ecke oben links“ oder „in Zeile 3, Spalte 2“ */
function kaestchen(bogen, i) {
  const [x, y] = ort(bogen, i),
    ecke = (x === 0 || x === bogen.breite - 1) && (y === 0 || y === bogen.hoehe - 1);
  return ecke ? `in der Ecke ${y ? "unten" : "oben"} ${x ? "rechts" : "links"}` : `in ${platz(bogen, i)}`;
}
/** Stufe 2: wo anfangen */
export function tippStelle(p, t) {
  if (t.art !== "netz") return SONST[t.art];
  const { bogen } = p;
  if (t.griffe) {
    const [a, b] = t.griffe.map((i) => platz(bogen, i));
    return `Der Griff in ${a} und der in ${b} können am Würfel gegenüberliegen. Plane ein Netz mit beiden.`;
  }
  const neu = p.level.verschieden && p.schnitte.length,
    zahl = t.arten === 1 ? "eine Möglichkeit" : `${t.arten} Möglichkeiten`,
    grund =
      t.arten < 10
        ? `Es gibt nur ${zahl}, es mit einem ${neu ? "neuen Netz" : "Netz"} zu bedecken.`
        : t.knapp
          ? "Dort passen weniger Netze hin als an den meisten anderen Stellen."
          : p.level.ziel - p.punkte === 1
            ? `Dir fehlt nur noch ein ${neu ? "neues Netz" : "Netz"}.`
            : "Achte darauf, dass daneben ein großes Stück frei bleibt.";
  return `Fange beim Kästchen ${kaestchen(bogen, t.eng)} an. ${grund}`;
}
/** Stufe 3: ein Teil des nächsten guten Netzes */
export function tippTeil(p, t) {
  if (t.art !== "netz") return SONST[t.art];
  const n = t.teil.length,
    fehlt = ["Drei Kästchen fehlen", "Zwei Kästchen fehlen", "Ein Kästchen fehlt"][n - 3] + " noch.",
    lage = wo(p.bogen, t.teil);
  if (t.form === "griffe") return `Verbinde die beiden Griffe über diese ${n} Kästchen ${lage}. ${fehlt}`;
  if (t.form === "stueck")
    return (
      `Diese ${n} Kästchen ${lage} gehören zu einem guten Netz${t.griffe ? " mit beiden Griffen" : ""}. ${fehlt}` +
      (t.sicher ? "" : " Prüfe, was danach übrig bleibt.")
    );
  return `${reihenName(p.bogen, t.teil)} gehört zu einem guten Netz. ${n === 4 ? "Auf jeder Längsseite fehlt noch ein Kästchen." : fehlt}`;
}
