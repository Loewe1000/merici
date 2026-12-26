// Tippstufen 2 und 3 aus dem jetzigen Bau, ohne Bild und Bedienung. Stufe 1 ist das Feld tipp im Level.
// Genannt wird die nächste Kante, der ungefähre Ort des Gelenks und höchstens einer der beiden Stäbe oder beide ohne ihre Enden. Was schon gehalten wird, bewertet kein Tipp.
import { baue, geschafft, kanten, kopie, neuerBau, stueck, suche, zuege } from "./regeln.js";
import { grad, laenge, m } from "./texte.js";

export const RING = 0.8; // so weit darf das Gelenk vom gemeinten Punkt weg sein, in Metern

/**
 * Züge, die in möglichst wenigen Dreiecken zum Ziel führen: { n (Dreiecke bis dahin), gut: Map(Name → Zahl der Lösungen) } oder null.
 * Zuerst mit einem Dreieck, dann mit mehr, bis der Kasten leer ist. Das Ergebnis wird je Bau gemerkt
 */
export function plane(p) {
  const g = vorab(p);
  for (;;) {
    const { done, value } = g.next();
    if (done) return value;
  }
}
const merk = new WeakMap(); // Lage → Map(Bau → Ergebnis von plane)
/** Alles, was die Tipps zu diesem Bau brauchen, in kleinen Schritten: Das Spiel rechnet damit nach jedem Zug nebenbei vor */
export function* denke(p) {
  if (geschafft(p) || (yield* vorab(p))) return;
  yield* vorab(neuerBau(p.lage));
  const q = nachErstem(p);
  if (q) yield* vorab(q);
}
/** plane in kleinen Schritten */
function* vorab(bau) {
  const p = kopie(bau),
    name = nameVon(p),
    key = JSON.stringify([p.kasten, p.punkte, p.stangen.map((s) => [s.a, s.b, s.art])]);
  if (!merk.has(p.lage)) merk.set(p.lage, new Map());
  const da = merk.get(p.lage);
  if (da.has(key)) return da.get(key);
  let plan = null;
  for (let n = 1; n <= Math.max(p.kasten.length, 1) && !plan; n++) {
    const gut = new Map();
    for (const { z } of zuege(p)) {
      const q = kopie(p),
        zaehle = () => (gut.set(name(z), (gut.get(name(z)) ?? 0) + 1), false);
      baue(q, z);
      if (geschafft(q)) zaehle();
      if (n > 1 && q.kasten.length) suche(q, n - 1, zaehle);
      yield;
    }
    if (gut.size) plan = { n, gut };
  }
  da.set(key, plan);
  return plan;
}
const nameVon = (p) => (z) => [z.s, ...[z.a, z.b].map((i) => (i === null ? "" : p.lage.kasten[i]))].join("/");

/** Passt ein Zug { z, e } zu dem, was Stufe 3 gesagt hat? Für Tests, gedachte Kinder und die Wahl des Tipps */
export function folgt(p, { z, e }, h) {
  const an = (ende) => z[ende] !== null && p.lage.kasten[z[ende]] === h.stab;
  return e.ok && z.s === h.s && (h.ende ? an(h.ende) : an("a") || an("b")) && Math.hypot(e.punkt[0] - h.punkt[0], e.punkt[1] - h.punkt[1]) <= RING;
}
/** Bester nächster Zug: { n, hilft: { s, stab (Eintrag im Kasten), ende: "a" | "b" | null, punkt } } oder null */
export function naechster(p, kante = null) {
  const plan = plane(p);
  if (!plan) return null;
  const alle = zuege(p),
    name = nameVon(p);
  let best = null;
  for (const x of alle) {
    const wege = plan.gut.get(name(x.z));
    if (!wege) continue;
    for (const ende of ["a", "b"]) {
      if (x.z[ende] === null) continue;
      const stab = p.lage.kasten[x.z[ende]],
        h = { s: x.z.s, stab, ende: stueck(stab).art === "winkel" ? null : ende, punkt: x.e.punkt },
        treu = alle.filter((y) => folgt(p, y, h)),
        wert = (treu.filter((y) => plan.gut.has(name(y.z))).length / treu.length) * 100 + Math.min(wege, 9) + (kante === h.s ? 12 : 0);
      if (!best || wert > best.wert + 1e-9) best = { wert, hilft: h, z: x.z };
    }
  }
  return { n: plan.n, ...best };
}

/** Wo eine Kante liegt, in Worten. Dativ mit „der“, sonst mit „die“ */
function welche(p, s, dativ) {
  const l = kanten(p),
    hoch = (k) => p.punkte[k.a][1] + p.punkte[k.b][1],
    k = l.find((x) => x.s === s),
    sortiert = [...l].sort((x, y) => hoch(y) - hoch(x)),
    i = sortiert.indexOf(k),
    wo = i === 0 ? "obere" : i === l.length - 1 ? "untere" : "mittlere";
  return l.length < 2 ? "" : `${dativ ? "der" : "die"} ${wo}${dativ ? "n" : ""} Kante mit ${laenge(k.l)}`;
}
/** Ort eines Gelenks in Worten */
function ort(lage, [x, y]) {
  const weit = x < lage.breite * 0.36 ? "nah am linken Fels" : x < lage.breite * 0.68 ? "in der Mitte der Schlucht" : "nah am rechten Fels",
    hoch = y > lage.basis + 0.7 ? "höher als der Start" : y > lage.basis * 0.62 ? "weit oben" : y > lage.basis * 0.25 ? "auf halber Höhe" : "weit unten";
  return x >= lage.breite ? "am rechten Fels" : `${weit}, ${hoch}`;
}
const stabName = (k) => {
  const x = stueck(k);
  return x.art === "stab" ? `Stab mit ${m(x.l)}` : x.art === "winkel" ? `Winkelstab mit ${m(x.l)} und ${grad(x.w)}` : `Teleskopstab mit ${grad(x.w)}`;
};
const REST = ["", "kommst du mit einem Dreieck ans Ziel", "sind es noch zwei Dreiecke bis ins Ziel", "sind es noch drei Dreiecke bis ins Ziel"];

/** Neuer Bau, in dem nur das erste Dreieck von p steht, oder null */
function nachErstem(p) {
  const q = neuerBau(p.lage),
    g = p.punkte[2],
    erst = g && zuege(q).find(({ e }) => Math.hypot(e.punkt[0] - g[0], e.punkt[1] - g[1]) < 1e-6);
  if (!erst) return null;
  baue(q, erst.z);
  return q;
}
/** Verloren: wo das nächste Gelenk im neuen Bau besser liegt. War das erste schon gut, geht es um das zweite */
function naechsterBau(p) {
  const q = nachErstem(p),
    zweites = q && naechster(q),
    punkt = (zweites || naechster(neuerBau(p.lage)))?.hilft.punkt;
  if (!punkt) return { text: "Das Ziel ist mit den übrigen Stäben nicht mehr zu schaffen. Tippe auf „Neu bauen“.", punkt: null };
  const wo = `landet beim nächsten Bau besser ${ort(p.lage, punkt)}, etwa im Ring.`;
  return { punkt, text: zweites ? `Dein erstes Gelenk lag gut. Das zweite ${wo}` : `Das erste Gelenk ${wo}` };
}

/** Tipp zur Stufe 2 oder 3: { text (HTML), kante (Stange oder null), punkt (Mitte des Rings oder null), stab: [Stellen im Kasten], hilft } */
export function rat(p, stufe, kante = null) {
  const leer = { kante: null, punkt: null, stab: [] };
  if (geschafft(p)) return { ...leer, text: "Die Brücke reicht, und genug Bananen sind in Reichweite. Schick den Affen los." };
  const plan = naechster(p, kante);
  if (!plan && stufe === 3) return { ...leer, ...naechsterBau(p) };
  if (!plan) return { ...leer, text: "Mit den übrigen Stäben ist das Ziel nicht mehr zu schaffen. Tippe auf „Neu bauen“." };
  const { n, hilft } = plan,
    eine = kanten(p).length < 2;
  if (stufe === 2)
    return eine
      ? { ...leer, punkt: hilft.punkt, text: `Das erste Gelenk landet am besten ${ort(p.lage, hilft.punkt)}, etwa im Ring. Danach ${REST[n - 1] || "ist die Brücke fertig"}.` }
      : { ...leer, kante: hilft.s, text: `Bau an ${welche(p, hilft.s, true)} weiter. Von dort ${REST[n]}.` };
  const x = stueck(hilft.stab),
    an = welche(p, hilft.s),
    // Passt nur noch ein anderer dazu, wäre mit dem Ende alles verraten: Dann stehen beide da, und das Kind sucht die Enden
    andere = p.kasten.filter((i) => stueck(p.lage.kasten[i]).art === x.art).map((i) => p.lage.kasten[i]);
  andere.splice(andere.indexOf(hilft.stab), 1);
  if (hilft.ende && new Set(andere).size === 1) {
    const [i, j] = [hilft.stab, andere[0]].sort((a, b) => (stueck(a).l ?? stueck(a).w) - (stueck(b).l ?? stueck(b).w)),
      mass = (k) => (x.art === "tele" ? grad(stueck(k).w) : m(k)),
      name = x.art === "tele" ? "Teleskopstäbe" : "Stäbe",
      fuer = an ? ` für ${an}` : "";
    return { kante: hilft.s, punkt: hilft.punkt, stab: [i, j].map((k, q) => p.kasten.filter((s) => p.lage.kasten[s] === k)[i === j ? q : 0]), n,
      hilft: { ...hilft, ende: null },
      text: i === j ? `Nimm die zwei ${name} mit ${mass(i)}${fuer}. Das Gelenk landet im Ring.`
        : `Nimm die ${name} mit ${mass(i)} und ${mass(j)}${fuer}. Welcher muss ans orange Ende, damit das Gelenk im Ring landet?` };
  }
  const text = x.art === "winkel"
      ? `Nimm den ${stabName(hilft.stab)}${an ? ` für ${an}` : ""}. An welchem Ende bringt er das Gelenk in den Ring?`
      : `Setze den ${stabName(hilft.stab)} ans ${hilft.ende === "a" ? "orange" : "blaue"} Ende${an ? ` ${an.replace("die ", "der ").replace(/(obere|untere|mittlere) /, "$1n ")}` : ""}. `
        + `Mit welchem zweiten landet das Gelenk im Ring?`;
  return { text, kante: hilft.s, punkt: hilft.punkt, stab: [p.kasten.find((i) => p.lage.kasten[i] === hilft.stab)], hilft, n };
}
/** Der Zug, den der Tipp im Sinn hat, ausgeführt. Für Tests */
export function fuehreAus(p, kante = null) {
  const q = kopie(p),
    plan = naechster(p, kante);
  if (plan) baue(q, plan.z);
  return q;
}
