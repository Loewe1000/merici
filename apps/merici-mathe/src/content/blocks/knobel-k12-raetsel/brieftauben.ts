// knobel-bin-mindestens: Brieftauben. Jede Taube kommt mit der Wahrscheinlichkeit 1/2 an, trotzdem soll möglichst oft alles da sein.
// Fassungen: Seiten und Tauben mischen; bei den Zetteln die Geheimzahlen umbenennen (danach stehen die einfachen Zettel wieder vorn).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { angekommen, type BrieftaubenStand, morgenListe, SEITE, ueberfluessig, vorfaktoren } from "@schule/luecken/src/content/knobel/art-brieftauben";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, retry, shuffle } from "../util-knobel5";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { auswahlen, teilTipp } from "../knobel-k10-raetsel/teil-tipp";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Stufe 1: Seiten, Plätze der Tauben, bestmögliche Zahl guter Morgen; Stufe 2 und 3: die Zettel
const LISTEN = [
  eintraege("3:2211:9 3:2111:7 3:22111:21 4:2222:9 4:3322:10 4:3221:8 4:3311:9 4:22222:21 4:3222:9 4:3211:7 4:22211:15 5:3322:9 5:3332:9 5:3333:9 5:4322:9 5:4321:8 5:4432:10 5:4332:9 6:3333:9 6:4422:9 6:4332:8 6:5331:8 6:4433:9"),
  eintraege("a/c/a-c/2b+c/2a+c/b+2c/2a-c/a+2c/2a-b-c c/b/a+2b/2a+b/2a-b/a-b+c/a+2b-c/a+2b+c a/b/a-c/2a+b/b+2c/a-b-c/a+b-c/a+2b-c a/b/b-c/b+c/a+b/2a-b/a+2b/a+b+c b/c/b+c/2b-c/2b+c/a-b-c/a+b-c/2a-b-c b/c/b+c/2b-c/2a-c/2b+c/2a+c/2a-b+c b/a/a-b/b+c/a+2b/2a-b/2b+c/2b-c/2a+b+c b/c/b-c/a-b/b+c/a+2b/b+2c/2a-b+c b/c/a+c/b-c/a+b/2b-c/a-b+c/a-b+2c/a+2b-c c/a/b+c/b+2c/2b+c/2a+c/a+b+c/a-b-c c/b/a+c/b+c/a-c/a+b/a+2b/a+2b+c b/a/c/b-c/2a-b/2b+c/2b-c/a+2b-c a/b/b-c/a-c/2a-c/a+b-c/a+2b-c/2a+b-c b/c/a-c/a+c/2a-b/b+2c/a-b-c/a+b-c b/c/a+c/a+b/b-c/a+2b/2b+c/b+2c/a+2b-c c/a/b+c/a-c/2a-c/2a+c/a+2c/a+b-c/a-b-c c/b/b+c/a-b/2b-c/2a+c/2b+c/a+b+2c a/b/b-c/a+b/a+c/b+c/a-b/2a-b-c b/a/c/b-c/b+c/a-c/2b-c/a+b-c/a+2b-c c/b/b-c/a+b/b+2c/2a+b+c/a-b+2c/a+b+2c b/c/b+c/2a-c/2a+b/a+2c/b+2c/2b-c a/b/b+c/a+c/a-c/2a+c/a+b+c/a+2b+c c/b/a-b/b-c/2b-c/2a+b/b+2c/2b+c/2a+b-c a/b/a-b/2a+c/2a-c/a+2c/a+2b/a+b+c c/b/b-c/a+c/b+c/a-c/b+2c/a+2b+c b/c/a/b-c/b+2c/2b-c/2a-b+c/a+2b-c c/a/b+c/a+c/a-b/a+2c/a-b-c/2a-b-c b/c/b-c/a+b/b+c/2b+c/a+2b-c/a-b+2c/a+b+2c b/c/a/a-b/a-c/2a-c/a+b-c/2a+b-c b/c/b+c/a+b/a-c/a+c/a+2c/a+b+2c/a+2b+c"),
  eintraege("a/b/c/d/b+c/b+d/c+d/a+b+c/a+b+d/a+c+d a/b/a+b/a+c/a+d/b+c/c+d/a+b+c/a+c+d/b+c+d a/c/d/a-b/a+c/a+d/b+c/b-c/b-d/c+d a/b/a+b/a+c/a+d/b+d/c+d/a+b+c/a+b+d/b+c+d b/c/d/a+b/a+d/b+c/c+d/a+b+d/a+c+d/b+c+d a/b/c/a+b/a+c/a+d/b+d/a+b+c/a+c+d/b+c+d b/d/a+b/a+d/b+c/b+d/c+d/a+b+c/a+b+d/b+c+d a/b/c/d/a+b/a+d/b+c/a+b+d/a+c+d/b+c+d b/c/d/a+c/a+d/b+c/c+d/a+b+c/a+c+d/b+c+d a/b/c/d/a+b/b+c/c+d/a+b+c/a+b+d/b+c+d a/c/d/a+d/b+c/b+d/c+d/a+b+d/a+c+d/b+c+d a/b/c/d/a+c/a+d/b+c/b+d/a+b+c/b+c+d a/b/c/d/a+b/a+d/c+d/a+b+c/a+b+d/a+c+d a/b/c/d/a+b/b+d/c+d/a+b+c/a+b+d/b+c+d b/c/a+b/a+c/b+c/b+d/c+d/a+b+c/a+c+d/b+c+d a/d/a-b/a+c/a+d/b+c/b-c/b+d/b-d/c-d a/b/a-b/a+c/a+d/a-d/b+c/b-c/b-d/c+d a/b/c/d/a+b/a+d/b+c/b+d/a+c+d/b+c+d a/c/a-b/a+c/a+d/b+c/b+d/b-d/c+d/c-d a/b/c/a+b/a+c/a+d/b+d/c+d/a+b+c/a+b+d a/c/a+b/a+c/a+d/b+c/c+d/a+b+c/a+c+d/b+c+d a/b/c/d/a+b/a+c/a+d/c+d/a+b+d/b+c+d a/b/c/a+b/a+c/a+d/b+d/c+d/a+b+c/a+c+d a/d/a+b/a+c/a+d/b+c/b+d/a+b+c/a+b+d/b+c+d a/c/a+b/a-b/a+c/a+d/b-c/b+d/c+d/c-d a/c/d/a+b/a+c/a+d/b+d/a+b+c/a+b+d/a+c+d a/b/c/d/a+b/a+c/a+d/b+c/b+d/c+d a/b/d/a+b/a+c/a+d/b+c/b+d/a+b+c/a+c+d a/b/c/a+c/a+d/b+c/b+d/a+b+d/a+c+d/b+c+d a/c/d/a+b/a+c/b+c/c+d/a+b+c/a+c+d/b+c+d"),
];
const gekuerzt = (z: number, n: number): string => { let a = z, b = n; while (a % 2 === 0) { a /= 2; b /= 2; } return `${a}/${b}`; };
const JEDE = "Jede Taube kommt mit der Wahrscheinlichkeit 1/2 an.";

function seiten(rng: Rng): Draft {
  const [a, b, c] = pick(rng, LISTEN[0]).split(":"), s = Number(a), je = shuffle(rng, [...b].map(Number)), ziel = Number(c), n = je.length, voll = 2 ** s - 1, muster = morgenListe(n).map((m) => angekommen(m, n)), namen = [...SEITE.slice(0, s)];
  // erste Lösung bei zufälliger Reihenfolge; die Seiten der ersten Taube sind frei wählbar, weil man die Seiten umbenennen darf
  const wahl = je.map((k) => shuffle(rng, auswahlen(s, k)).map((l) => l.reduce((x, q) => x | (1 << q), 0))), trage = je.map(() => 0);
  const geh = (t: number): boolean => (t === n ? muster.filter((da) => da.reduce((x, i) => x | trage[i], 0) === voll).length >= ziel : (t ? wahl[t] : wahl[t].slice(0, 1)).some((w) => { trage[t] = w; return geh(t + 1); }));
  geh(0);
  const roh = trage.map((w) => Array.from({ length: s }, (_, q) => q).filter((q) => w & (1 << q))), um = (p: number[]) => roh.map((l) => l.map((q) => p[q]).sort((x, y) => x - y)), alle = [...new Map(Array.from({ length: 24 }, () => um(shuffle(rng, [...Array(s).keys()]))).map((l) => [l.join("|"), l])).values()], eigen = alle[0];
  const paar = (() => { const v = je.indexOf(Math.max(...je)), rest = roh.map((_, i) => i).filter((i) => i !== v && roh[i].join() !== roh[v].join()); return [v, pick(rng, rest)].sort((x, y) => x - y); })(), stand = (l: number[][]): BrieftaubenStand => ({ art: "brieftauben", plaetze: [], kopien: l.flatMap((x) => namen.map((_, q) => (x.includes(q) ? 1 : 0))) }), traegt = (l: number[]) => `${l.length === 1 ? "die Seite" : "die Seiten"} ${reihung(l.map((q) => namen[q]))}`, N = 2 ** n;
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, (l) => [`trägt Taube\u00a0${paar[0] + 1} ${traegt(l[paar[0]])} und Taube\u00a0${paar[1] + 1} ${traegt(l[paar[1]])}`]);
  return knobelAufgabe({
    frage: `${JEDE} Verteile Kopien der Seiten ${reihung(namen)} so, dass mit mindestens ${gekuerzt(ziel, N)} Wahrscheinlichkeit keine Seite fehlt.`,
    regelzeile: "Jede Taube trägt genau so viele Seiten, wie in ihrer Zeile steht.",
    brett: { art: "brieftauben", je, ziel, seiten: s }, regeln: [{ r: "brieftauben.genug" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: ["Welche Tauben müssen mindestens ankommen? Suche kleine Gruppen, die zusammen schon alles haben.", "Zähle die Morgen, an denen eine Seite fehlt. Verteile so, dass bei möglichst vielen Paaren von Tauben nichts fehlt.", tipp],
    ...mehr,
    weg: [
      { titel: "Fälle zählen", text: `Bei ${n} Tauben gibt es ${N} gleich wahrscheinliche Morgen. Gut ist ein Morgen, an dem keine Seite fehlt.` },
      { titel: "Kleine Teams", text: "Schon zwei Tauben sollen zusammen möglichst oft den ganzen Brief haben. Tauben mit genau denselben Seiten sind kein Fehler, sie ersetzen einander." },
      { titel: "Eine Lösung", text: `${eigen.map((l, i) => `Taube ${i + 1}: ${l.map((q) => namen[q]).join(", ")}`).join("\n")}\nDas geht an ${ziel} von ${N} Morgen gut.` },
    ],
    ueberraschung: `Besser als ${gekuerzt(ziel, N)} geht es mit diesen Tauben nicht.`,
  });
}

/** Term aus Vorfaktoren, der erste ist positiv */
function term(v: readonly number[]): string {
  const vz = Math.sign(v.find((x) => x !== 0)!);
  return v.map((x, i) => [x * vz, "abcd"[i]] as const).filter(([x]) => x !== 0).map(([x, q], i) => `${i ? (x < 0 ? " − " : " + ") : ""}${Math.abs(x) === 1 ? "" : Math.abs(x)}${q}`).join("");
}
function zettelwahl(level: Level, rng: Rng): Draft {
  const zwei = level === 3, zahlen = zwei ? 4 : 3, ziel = zwei ? 26 : 16;
  const { zettel, alle, zuwenig } = retry(() => {
    const p = shuffle(rng, [...Array(zahlen).keys()]), zettel = pick(rng, LISTEN[level - 1]).split("/").map((x) => { const v = vorfaktoren(x.replace(/-/g, "−"), zahlen); return term(p.map((q) => v[q])); }).sort((x, y) => x.length - y.length || (x < y ? -1 : 1)), v = zettel.map((x) => vorfaktoren(x, zahlen));
    const reicht = (l: readonly number[]) => !ueberfluessig(l.map((k) => v[k])).length, m = zettel.length, gruppen = auswahlen(m, zahlen), zuwenig = gruppen.filter((g) => !reicht(g)), alle: number[][] = [];
    if (!zwei) { const weg = new Set(zuwenig.map((g) => g.join())); alle.push(...auswahlen(m, 5).filter((l) => auswahlen(5, 3).every((d) => !weg.has(d.map((i) => l[i]).join())))); }
    else {
      const weg = new Set(zuwenig.map((g) => g.join())), geht = (a: number[], b: number[]) => !weg.has([...a, ...b].sort((x, y) => x - y).join());
      const geh = (rest: number[], da: number[][]) => { if (!rest.length) { alle.push(da.flat()); return; } for (const y of rest.slice(1)) { const neu = [rest[0], y]; if (da.every((q) => geht(q, neu))) geh(rest.filter((x) => x !== rest[0] && x !== y), [...da, neu]); } };
      geh([...Array(m).keys()], []);
    }
    // einfach der Reihe nach getippt darf es nicht stimmen
    return !alle.length || alle.some((l) => l.every((k, i) => k === i)) ? null : { zettel, alle, zuwenig };
  });
  const eigen = pick(rng, alle), wort = (k: number) => `„${zettel[k]}“`, stand = (l: number[]): BrieftaubenStand => ({ art: "brieftauben", kopien: [], plaetze: l }), teile = (l: number[]) => (zwei ? shuffle(rng, [0, 1, 2, 3, 4]).map((i) => `trägt eine Taube ${wort(l[2 * i])} und ${wort(l[2 * i + 1])}`) : shuffle(rng, auswahlen(5, 2)).map(([i, j]) => `fliegen ${wort(l[i])} und ${wort(l[j])} mit`));
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, teile), v = zettel.map((x) => vorfaktoren(x, zahlen)), kern = zuwenig.filter((g) => auswahlen(zahlen, zahlen - 1).every((d) => !ueberfluessig(d.map((i) => v[g[i]])).length)), bsp = kern[0] ?? zuwenig[0], buchstaben = reihung([..."abcd"].slice(0, zahlen));
  return knobelAufgabe({
    frage: `${JEDE} ${zwei ? "Verteile die zehn Zettel" : "Gib jeder einen Zettel mit"}, sodass du mit mindestens ${gekuerzt(ziel, 32)} Wahrscheinlichkeit die Geheimzahlen ${buchstaben} kennst.`,
    regelzeile: `${zwei ? "Alle Zettel fliegen mit. " : ""}Auf jedem Zettel steht auch der Wert, zum Beispiel a + b = 12.`,
    brett: { art: "brieftauben", je: Array.from({ length: 5 }, () => (zwei ? 2 : 1)), ziel, zettel, zahlen }, regeln: [{ r: "brieftauben.genug" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: zwei
      ? ["Eine Taube allein verrät nie alle vier Zahlen. Wie viele Tauben müssen dann reichen, damit du auf 13/16 kommst?", `Beliebige zwei Tauben müssen reichen. Tragen zwei zusammen zum Beispiel nur ${reihung(bsp.map(wort))}, fehlt noch etwas.`, tipp]
      : ["Du darfst rechnen. Was weißt du, wenn „a“ und „a + b“ ankommen?", `Beliebige drei Zettel müssen reichen. Bei ${reihung(bsp.map(wort))} sagt zum Beispiel der dritte nichts Neues.`, tipp],
    ...mehr,
    weg: zwei
      ? [
        { titel: "Zwei müssen reichen", text: "Mindestens zwei von fünf Tauben kommen an mit", rechnung: ["$P(X\\ge 2) = \\frac{26}{32} = \\frac{13}{16}$"] },
        { titel: "Verbotene Vierer", text: "Also muss jedes Paar von Tauben alle vier Zahlen verraten. Vier Zettel reichen nicht, wenn einer schon aus den anderen folgt. Solche Vierer dürfen nicht auf zwei Tauben sitzen. Fang mit den Zetteln an, die in vielen verbotenen Vierern stecken." },
        { titel: "Eine Lösung", text: [0, 1, 2, 3, 4].map((i) => `Taube ${i + 1}: ${wort(eigen[2 * i])} und ${wort(eigen[2 * i + 1])}`).join("\n") },
      ]
      : [
        { titel: "Drei müssen reichen", text: "Drei unbekannte Zahlen brauchen mindestens drei Zettel. Gut ist eine Auswahl, bei der jede Dreiergruppe reicht, also keiner der drei schon aus den beiden anderen folgt." },
        { titel: "Wahrscheinlichkeit", text: "Dann genügt es, dass mindestens drei der fünf Tauben ankommen.", rechnung: ["$P(X\\ge 3) = \\frac{16}{32} = \\frac{1}{2}$"] },
        { titel: alle.length > 1 ? "Eine Lösung" : "Die Lösung", text: reihung(eigen.map(wort)) },
      ],
    ueberraschung: zwei ? "Mehr als 13/16 geht mit zwei Zetteln je Taube nie. Rechenzentren verteilen ihre Daten nach demselben Prinzip auf Festplatten." : "So arbeiten QR-Codes: Fehlt ein Teil, lässt sich der Rest ausrechnen.",
  });
}
export const brieftauben = raetselBlock("knobel-bin-mindestens", (level, rng) => (level === 1 ? seiten(rng) : zettelwahl(level, rng)));
