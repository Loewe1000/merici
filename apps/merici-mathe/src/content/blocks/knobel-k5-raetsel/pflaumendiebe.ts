// knobel-anteil-bonbons: Die Pflaumendiebe. Bruchteil-Diebe und Stück-Diebe in die richtige Reihenfolge bringen.
import { dieb, diebeBrett, diebeLegung, karteAuf, knobelAufgabe, knobelRegel, korbKette } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { aufzaehlung, reihenfolgen, zahlwort } from "./suche-c";

type Dieb = ["b" | "s", number];
/** „66 b2 b3 s2 s9“: 66 Pflaumen, Hälfte, Drittel, 2 Stück, 9 Stück. In Stufe 2 und 3 steht am Ende der Rest. */
const liste = (text: string) => text.split("|").map((s) => s.trim().split(/\s+/));
const lies = ([start, ...rest]: string[]) => ({ start: Number(start), diebe: rest.filter((t) => /^[bs]/.test(t)).map((t): Dieb => [t[0] as "b" | "s", Number(t.slice(1))]), rest: Number(rest[rest.length - 1]) });

const MOEGLICHST_VIELE = liste(`66 b2 b3 s2 s9 | 68 b3 b4 s6 s8 | 72 b2 b3 s7 s9 | 50 b2 b5 s2 s10 | 30 b2 b5 s2 s4 | 48 b2 b4 s6 s8 | 39 b2 b3 s4 s8 | 63 b2 b3 s2 s3
  | 34 b3 b4 s4 s10 | 54 b2 b3 s6 s7 | 78 b2 b3 s7 s9 | 42 b2 b3 s3 s6 | 69 b2 b3 s2 s9 | 60 b2 b5 s3 s5 | 45 b2 b3 s6 s8 | 75 b2 b5 s2 s6 | 56 b2 b3 s2 s8 | 35 b2 b5 s2 s5
  | 65 b2 b5 s2 s8 | 52 b3 b4 s3 s9 | 80 b4 b5 s5 s8 | 55 b2 b5 s8 s10 | 36 b2 b3 s3 s8 | 32 b3 b4 s6 s9 | 40 b2 b3 s7 s10 | 76 b2 b3 s7 s10 | 64 b3 b4 s3 s6 | 74 b3 b4 s2 s8
  | 46 b3 b4 s6 s10 | 57 b2 b3 s6 s10`);
const FUENF = liste(`76 b2 b3 b4 s3 s9 14 | 96 b2 b4 b5 s5 s6 24 | 92 b2 b3 b4 s2 s6 15 | 100 b2 b3 b4 s2 s9 21 | 80 b3 b4 b5 s3 s10 26 | 60 b2 b3 b4 s6 s10 11 | 68 b2 b3 b4 s2 s8 13
  | 96 b3 b4 b5 s3 s6 32 | 60 b2 b3 b4 s3 s7 9 | 92 b2 b3 b4 s3 s9 19 | 72 b2 b4 b5 s2 s10 16 | 60 b2 b3 b4 s2 s9 8 | 44 b2 b3 b4 s2 s6 8 | 60 b2 b3 b4 s4 s5 11
  | 48 b2 b3 b4 s3 s6 5 | 52 b2 b3 b4 s2 s9 3 | 84 b2 b3 b4 s8 s10 5 | 92 b2 b3 b4 s2 s5 17 | 96 b3 b4 b5 s6 s8 30 | 96 b2 b3 b4 s5 s8 16 | 76 b2 b3 b4 s9 s10 8
  | 80 b2 b3 b4 s8 s10 6 | 80 b3 b4 b5 s6 s9 20 | 68 b2 b3 b4 s8 s9 12 | 92 b2 b3 b4 s3 s10 10 | 72 b2 b3 b4 s5 s8 7 | 80 b2 b4 b5 s4 s5 16 | 52 b2 b3 b4 s3 s7 3
  | 84 b2 b3 b4 s5 s8 12 | 60 b2 b3 b4 s2 s8 12`);
const SECHS = liste(`104 b2 b3 b4 s2 s4 s10 28 | 64 b2 b3 b4 s3 s6 s10 23 | 100 b2 b3 b5 s4 s6 s8 22 | 72 b2 b3 b5 s3 s8 s9 7 | 76 b2 b4 b5 s2 s3 s8 39 | 48 b2 b3 b4 s5 s9 s10 10
  | 96 b2 b3 b4 s4 s6 s10 19 | 52 b2 b4 b5 s2 s6 s9 17 | 92 b2 b3 b4 s5 s9 s10 13 | 120 b2 b3 b4 s2 s8 s10 37 | 76 b3 b4 b5 s3 s6 s7 32 | 60 b2 b3 b5 s5 s8 s10 5
  | 92 b2 b3 b4 s2 s4 s6 19 | 68 b2 b4 b5 s2 s4 s9 32 | 104 b3 b4 b5 s2 s4 s7 46 | 108 b2 b4 b5 s6 s7 s10 32 | 56 b2 b3 b5 s6 s8 s10 14 | 80 b2 b3 b5 s2 s6 s9 25
  | 68 b2 b4 b5 s2 s3 s5 34 | 104 b2 b4 b5 s6 s9 s10 31 | 116 b2 b4 b5 s6 s8 s9 34 | 120 b2 b4 b5 s2 s3 s4 69 | 108 b2 b3 b5 s2 s4 s10 31 | 104 b3 b4 b5 s2 s5 s6 56
  | 56 b2 b3 b4 s2 s3 s8 18 | 52 b2 b3 b4 s2 s6 s7 20 | 116 b2 b4 b5 s3 s7 s8 56 | 48 b2 b3 b5 s8 s9 s10 7 | 60 b2 b4 b5 s3 s4 s9 23 | 88 b2 b3 b4 s4 s6 s9 13`);

const karte = ([art, n]: Dieb) => dieb(art, n);
/** „ein Drittel“, „9 Stück“ */
const name = (d: Dieb): string => karte(d).text.replace("nimmt ", "");
const der = (d: Dieb): string => `der mit „${name(d)}“`;
/** Bestand nach jedem Dieb; null, wenn es irgendwo nicht aufgeht */
const mengen = (start: number, reihe: readonly Dieb[]): number[] | null => { const k = korbKette(start, reihe.map(karte)); return k.grund ? null : k.mengen; };
const ende = (m: readonly number[]): number => m[m.length - 1];

/** Zwei Bruchteil-Diebe liegen nebeneinander und dürfen tauschen: Auch andersherum geht alles auf. Daten: start, a, b (die beiden Teile) */
knobelRegel("bonbons.tauschbar", (v, d) => {
  const alle = Array.from({ length: v.plaetze }, (_, i) => karteAuf(v, i)), teil = (i: number) => { const n = alle[i]?.nimmt; return n && "teil" in n ? n.teil : 0; };
  const i = alle.findIndex((_, k) => (teil(k) === d.a && teil(k + 1) === d.b) || (teil(k) === d.b && teil(k + 1) === d.a));
  if (i < 0) return "Die beiden liegen nicht nebeneinander.";
  const andersherum = [...alle.slice(0, i), alle[i + 1], alle[i], ...alle.slice(i + 2)];
  return korbKette(Number(d.start), andersherum).grund;
});
const WORT: Record<number, string> = { 2: "Hälfte", 3: "Drittel", 4: "Viertel", 5: "Fünftel" };

function erzeuge(level: Level, rng: Rng): Draft {
  const { start, diebe, rest: soll } = lies(pick(rng, level === 1 ? MOEGLICHST_VIELE : level === 2 ? FUENF : SECHS)), n = level === 2 ? 5 : 4;
  const geht = reihenfolgen(diebe, n, (r) => mengen(start, r) !== null).map((reihe) => ({ reihe, m: mengen(start, reihe)! })), reste = [...new Set(geht.map((g) => ende(g.m)))];
  const rest = level === 1 ? Math.max(...reste) : soll, loesungen = geht.filter((g) => ende(g.m) === rest), { reihe, m } = loesungen[0], mehrere = loesungen.length > 1;
  const b = diebeBrett({ start, diebe, plaetze: n, ...(level === 1 ? { beste: rest } : { rest }) }), erster = (r: Dieb[]) => r[0], letzter = (r: Dieb[]) => r[r.length - 1];
  const einig = (was: (r: Dieb[]) => string) => loesungen.every((l) => was(l.reihe) === was(reihe));
  const unschuldig = (r: Dieb[]) => diebe.filter((d) => !r.includes(d));
  const mitHaelfte = diebe.some((d) => d[0] === "b" && d[1] === 2);
  const verrat = (r: Dieb[]): string => {
    if (level === 1) return `In ${mehrere ? "einer" : "der"} besten Reihenfolge kommt zuerst ${der(erster(r))}.`;
    if (level === 2) return `${einig((x) => name(letzter(x)) + name(erster(x))) ? "Der Letzte war" : "In einer Lösung war der Letzte"} ${der(letzter(r))}, der Erste ${der(erster(r))}.`;
    const frei = unschuldig(r)[1];
    return einig((x) => name(erster(x)) + unschuldig(x).map(name).join()) ? `Der Erste war ${der(erster(r))}. D${der(frei).slice(1)} war unschuldig.` : `In einer Lösung war der Erste ${der(erster(r))}, und ${der(frei)} war unschuldig.`;
  };
  const tipps: Record<Level, [string, string]> = {
    1: ["Tausche zwei Diebe, die nebeneinander stehen. Wird der Rest größer oder kleiner?", "Wer einen Bruchteil nimmt, nimmt weniger, wenn weniger im Korb liegt. Schick die Stück-Diebe darum früh, soweit alles aufgeht."],
    2: [`Fang hinten an: Wer kann der Letzte gewesen sein, wenn ${rest} Pflaumen übrig sind?`, `Geh rückwärts. ${mitHaelfte ? "Vor einem Hälfte-Dieb lag doppelt so viel im Korb." : "Nach einem Viertel-Dieb sind noch drei Viertel da."}`],
    3: ["Vergleiche Anfang und Ende. Können alle drei Bruchteil-Diebe dabei gewesen sein?", "Probiere von beiden Seiten: vorn einen Dieb, hinten rückwärts einen. Dazwischen müssen dann nur noch zwei passen."],
  };
  const rechnung = reihe.map((_, i) => `${m[i]} − ${m[i] - m[i + 1]} = ${m[i + 1]}`), folge = aufzaehlung(reihe.map((d) => `„${name(d)}“`)), brueche = diebe.filter((d) => d[0] === "b").map((d) => d[1]);
  const nichtDurch = brueche.filter((t) => start % t !== 0);
  return knobelAufgabe({
    ...b, loesung: diebeLegung(b.brett, reihe),
    frage: level === 1 ? `Heute Nacht kommen alle vier Diebe. Du bestimmst die Reihenfolge. Lass am Morgen möglichst viele der ${start} Pflaumen übrig.`
      : level === 2 ? `Im Korb lagen ${start} Pflaumen, am Morgen sind noch ${rest} da. In welcher Reihenfolge waren die fünf Diebe am Korb?`
        : `Sechs stehen unter Verdacht, aber nur vier waren am Korb. Aus ${start} Pflaumen wurden ${rest}. Wer war es und in welcher Reihenfolge?`,
    tipps: [...tipps[level], verrat(reihe)],
    tippJeLoesung: loesungen.map((l) => ({ loesung: diebeLegung(b.brett, l.reihe), tipp: verrat(l.reihe) })),
    weg: level === 1
      ? [
        { titel: "Wer nimmt wann viel?", text: "Ein Bruchteil-Dieb nimmt weniger, wenn schon weniger im Korb liegt. Darum sollen die Stück-Diebe früh kommen." },
        { titel: "Es muss aufgehen", text: reihe[0][0] === "s" && reihe[1][0] === "s" ? "Hier dürfen sogar beide Stück-Diebe zuerst kommen. Danach geht jeder Bruchteil auf." : "Kommen beide Stück-Diebe zuerst, geht danach ein Bruchteil nicht auf. Ein Bruchteil-Dieb muss also schon vorher an den Korb." },
        { titel: "Die beste Reihenfolge", text: `Zum Beispiel ${folge}.`, rechnung },
      ]
      : level === 2
        ? [
          { titel: "Vom Ende her", text: `Am Ende liegen ${rest} im Korb. Davor waren es ${aufzaehlung([...m].reverse().slice(1))}.` },
          { titel: "Reihenfolge", text: `Die Diebe kamen so: ${folge}.` },
          { titel: "Nachrechnen", text: "Von vorn geht alles auf.", rechnung },
        ]
        : [
          { titel: "Wer kann der Erste sein?", text: nichtDurch.length ? `${start} geht nicht durch ${aufzaehlung(nichtDurch)}. ${nichtDurch.length === 1 ? `Der mit „ein ${WORT[nichtDurch[0]]}“ kann` : "Diese Bruchteil-Diebe können"} also nicht der Erste sein.` : `${start} geht durch ${aufzaehlung(brueche)}. Der Erste könnte jeder sein.` },
          { titel: "Von hinten", text: `Am Ende liegen ${rest} im Korb. Vor dem letzten Dieb „${name(letzter(reihe))}“ waren es ${m[n - 1]}.` },
          { titel: "In der Mitte treffen", text: `Es passt ${mehrere ? "zum Beispiel" : "nur"} ${folge}.`, rechnung },
        ],
    ...(level === 1 ? { ueberraschung: `Dieselben vier Diebe hätten auch nur ${Math.min(...reste) === 1 ? "eine Pflaume" : `${Math.min(...reste)} Pflaumen`} übrig lassen können.` }
      : level === 2 ? {
        ueberraschung: `Dieselben Diebe, andere Reihenfolge: Es wären ${zahlwort(reste.length)} verschiedene Reste möglich gewesen.`,
        ueberraschungen: brueche.flatMap((x, i) => brueche.slice(i + 1).map((y) => ({ text: `${WORT[x]} und ${WORT[y]} nebeneinander darfst du tauschen. Der Rest bleibt gleich.`, wenn: [{ r: "bonbons.tauschbar", start, a: x, b: y }] }))),
      }
        : { ueberraschung: mehrere ? `Es gibt ${zahlwort(loesungen.length)} Abläufe, die zu diesem Rest passen. Die Pflaumen verraten nicht alles.` : `Unschuldig waren „${unschuldig(reihe).map(name).join("“ und „")}“. Anders kann es nicht gewesen sein.` }),
  });
}

export const pflaumendiebe = raetselBlock("knobel-anteil-bonbons", erzeuge);
