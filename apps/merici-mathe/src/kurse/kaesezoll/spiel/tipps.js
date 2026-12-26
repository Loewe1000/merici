// Tipps in Stufen, aus dem jetzigen Stand berechnet: 2. ein Blick auf diese Lage, 3. ein Teil der Lösung.
import { formel, mit, zahl } from "../../spielwerk/satz.js";
import { KOFFER, istHund, rangliste, rechne, tafel } from "./regeln.js";
import { NAMEN, astName } from "./worte.js";

const n = (x) => formel(zahl(x)),
  pr = (x) => formel(mit(x, "%"));

/** Die gute Anlage, die der jetzigen am ähnlichsten ist. noetig: So viel muss der Tag bringen */
export function vorbild(tag, anlage, noetig) {
  const l = rangliste(tag),
    gut = l.filter((x) => x.wert >= Math.min(noetig, l[0].wert)),
    gleich = (x) => (x.anlage[""] === anlage[""] ? 4 : 0) + ["b", "s"].reduce((s, p) => s + (x.anlage[p] === anlage[p] ? 1 : 0), 0);
  return gut.reduce((a, b) => (gleich(b) > gleich(a) ? b : a)).anlage;
}
/** Erster Unterschied zum Vorbild: Platz oder null */
export const unterschied = (soll, ist) => ["", "b", "s", "bb", "bs", "sb", "ss"].find((p) => soll[p] !== undefined && soll[p] !== ist[p]) ?? null;

/**
 * lage: { tag, anlage, noetig, gestern (Aushang oder null), kennt (Käsezahl steht schon in der Tafel des Kindes) } →
 * { text, ring } mit ring: { hund } oder { platz, kissen (leeres Kissen statt Schild) } oder { feld } oder null
 */
export function tipp(stufe, { tag, anlage, noetig, gestern, kennt, spaeter }) {
  const K = tag.kaese,
    A = KOFFER - K;
  if (tag.geheim && !kennt) {
    if (gestern) {
      const [p, q] = tag.hunde[gestern.hund],
        N = NAMEN[gestern.hund];
      if (stufe === 3) return { text: `Es sind ${n(K)} Käsekoffer. Trag die Zahl unten in die Tafel ein, dann kannst du für heute rechnen.`,
        ring: { feld: "K" } };
      if (gestern.bk !== null) return {
        text: `${N} bellt bei ${pr(p)} der Käsekoffer. Gestern waren das ${n(gestern.bk)} Stück. Wie viele Käsekoffer gab es also?`,
        ring: { feld: "bk" },
      };
      const h = ((K / 100) % 2 ? 2 : 1) * 100,
        x = (h * p) / 100 + ((KOFFER - h) * q) / 100;
      return { text: `Angenommen, es wären ${n(h)} Käsekoffer. Dann würde ${N} ${n(x)} Mal bellen. Gestern waren es ${n(gestern.b)} Mal.`,
        ring: { feld: "b" } };
    }
    if (!spaeter) return {
      text: "Heute kannst du nur schätzen. Nimm einen Hund, der gut trennt, und mach nur einen Ast auf. Die Tafel verrät danach mehr.",
      ring: null,
    };
    if (stufe === 3) return { text: `Es sind jeden Tag ${n(K)} Käsekoffer. Trag die Zahl unten in die Tafel ein.`, ring: { feld: "K" } };
    return { text: "Sieh in die Tafel von Tag 1. Du kennst die Funde in einem Ast und den Prozentsatz des Hundes. Daraus folgt die Käsezahl.",
      ring: null };
  }
  const soll = vorbild(tag, anlage, noetig),
    p = unterschied(soll, anlage);
  if (p === null) return { text: "Diese Anlage passt. Starte das Band.", ring: null };
  if (p === "") {
    if (stufe === 3) return { text: `An den Anfang gehört ${NAMEN[soll[""]]}.`, ring: { hund: soll[""] } };
    const da = anlage[""];
    if (!istHund(da)) {
      const [, q] = tag.hunde[soll[""]];
      return { text: `Es gibt ${n(K)} Käsekoffer und ${n(A)} andere. ${pr(10)} mehr Gebell bei den anderen sind ${n(A / 10)} Koffer. ${q > 50
        ? "Achte auch auf den stillen Ast." : "Vergleiche damit die Hunde."}`, ring: null };
    }
    const t = tafel(tag.hunde[da], K, A);
    return {
      text: `Bei ${NAMEN[da]} kommen ${n(t.bk)} Käse und ${n(t.ba)} andere Koffer in den Ast „bellt“, im stillen Ast sind es ${n(t.sk)} und ${n(t.sa)}. Vergleiche mit einem anderen Hund.`,
      ring: null,
    };
  }
  // Der Anfang stimmt, ein Ast noch nicht
  const [k, a] = strom(tag, anlage, p);
  if (stufe === 2) return { text: `Auf diesen Ast kommt es an. Dort kommen ${n(k)} Käse und ${n(a)} andere Koffer an.`, ring: { platz: p } };
  if (istHund(soll[p])) return { text: `Im Ast ${astName(anlage,
    p)} lohnt sich ein zweiter Hund. Dort bringt ${NAMEN[soll[p]]} mehr, als das Schnuppern kostet.`, ring: { platz: p, kissen: true } };
  if (istHund(anlage[p])) return { text: `Im Ast ${astName(anlage,
    p)} ist der zweite Hund zu teuer. Dort reicht eine Entscheidung für alle Koffer.`, ring: { platz: p } };
  return { text: soll[p] === "auf" ? `Im Ast ${astName(anlage, p)} lohnt sich das Aufmachen.`
    : `Im Ast ${astName(anlage, p)} kostet das Aufmachen mehr, als der Käse bringt.`, ring: { platz: p } };
}
/** Wie viele Käse und andere kommen an diesem Platz an? */
export function strom(tag, anlage, p) {
  let k = tag.kaese,
    a = KOFFER - k;
  for (let i = 0; i < p.length; i++) {
    const t = tafel(tag.hunde[anlage[p.slice(0, i)]], k, a);
    [k, a] = p[i] === "b" ? [t.bk, t.ba] : [t.sk, t.sa];
  }
  return [k, a];
}
export const bringt = (tag, anlage) => rechne(tag, anlage).summe;
