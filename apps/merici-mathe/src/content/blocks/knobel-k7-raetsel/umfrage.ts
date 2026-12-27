// knobel-proz-falle: Die kleinste Umfrage. Aus gerundeten Prozenten auf die kleinste Zahl von Leuten schließen.
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/** „43,57=3,4:14“: Prozente, Leute je Antwort, dahinter Stufe 1 die nächste passende Umfrage, Stufe 2 die Nummern der zwei verglichenen Antworten */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [prozent, muster, dazu = ""] = e.split(/[=:]/); return { prozent: prozent.split(",").map(Number), muster: muster.split(",").map(Number), dazu: dazu.split(",").map(Number) }; });
const ZWEI = liste(`43,57=3,4:14 77,23=10,3:22 31,69=4,9:16 27,73=3,8:15 64,36=7,4:14 6,94=1,15:17 8,92=1,11:13 86,14=6,1:14 62,38=8,5:21 46,54=6,7:24 29,71=2,5:14 79,21=11,3:19 55,45=6,5:20
  22,78=2,7:18 53,47=8,7:17 42,58=5,7:19 44,56=4,5:16 83,17=5,1:12 91,9=10,1:22 15,85=2,11:20 82,18=9,2:17 19,81=3,13:21 13,87=2,13:23 7,93=1,13:15 89,11=8,1:18`);
const DREI = liste(`43,29,29=3,2,2:1,0 29,41,29=5,7,5:0,1 67,27,7=10,4,1:2,1 58,33,8=7,4,1:1,0 87,7,7=13,1,1:1,0 24,18,59=4,3,10:1,0 14,14,71=1,1,5:0,2 17,42,42=2,5,5:0,1 85,8,8=11,1,1:1,0
  33,53,13=5,8,2:2,0 64,14,21=9,2,3:1,2 8,31,62=1,4,8:0,1 11,44,44=1,4,4:0,1 45,45,9=5,5,1:2,0 27,27,47=4,4,7:0,2 57,21,21=8,3,3:1,0 15,46,38=2,6,5:2,1 47,7,47=7,1,7:1,0
  36,36,27=4,4,3:2,0 8,8,83=1,1,10:0,2 33,22,44=3,2,4:1,0 27,27,45=3,3,5:0,2 29,36,36=4,5,5:0,1 17,67,17=1,4,1:0,1 36,18,45=4,2,5:0,2 71,12,18=12,2,3:1,2 73,13,13=11,2,2:1,0
  38,23,38=5,3,5:1,0 71,7,21=10,1,3:1,2 15,15,69=2,2,9:0,2`);
const KLASSEN = liste(`60,25,50=6,4,1,3 75,25,35=3,1,4,12 60,10,20=3,2,2,18 50,25,30=1,1,2,6 80,20,60=8,2,1,4 50,20,25=1,1,2,8 80,50,75=8,2,1,1 40,60,55=2,3,9,6 80,25,50=8,2,3,9 80,40,70=12,3,2,3
  30,60,50=3,7,12,8 70,10,50=14,6,1,9 25,90,50=4,12,9,1 30,90,50=6,14,9,1 70,20,60=14,6,1,4 20,80,35=3,12,4,1 60,80,65=9,6,4,1 75,50,70=6,2,1,1 80,20,40=4,1,2,8 50,75,60=3,3,3,1
  25,50,35=3,9,4,4 90,50,75=9,1,3,3 10,40,30=1,9,8,12 40,60,45=6,9,3,2 90,60,70=9,1,12,8 90,40,60=9,1,6,9 40,75,50=4,6,3,1 70,25,50=7,3,2,6 75,20,50=9,3,2,8 20,60,30=3,12,3,2`);

const JA_NEIN = ["Gehört Ananas auf die Pizza?", "Sind Katzen klüger als Hunde?", "Schmeckt Lakritz?", "Gibt es Außerirdische?", "Soll Montag frei sein?"];
const AUSWAHL: [string, string[]][] = [["zum liebsten Haustier", ["Hund", "Katze", "Fisch"]], ["zum liebsten Eis", ["Schoko", "Vanille", "Erdbeer"]], ["zur liebsten Jahreszeit", ["Sommer", "Herbst", "Winter"]], ["zur besten Superkraft", ["Fliegen", "Beamen", "Unsichtbar"]]];
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a), summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);
const personen = (n: number) => (n === 1 ? "eine Person" : `${n} Personen`);
const etwa = (teil: number, ganz: number) => { const q = (100 * teil) / ganz; return `${teil} : ${ganz} ${Number.isInteger(q) ? "=" : "≈"} ${fmt(Math.floor((200 * teil + ganz) / (2 * ganz)) / 100)}`; };

function erzeuge(level: Level, rng: Rng): Draft {
  const { prozent, muster, dazu } = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI : KLASSEN), leute = summe(muster);
  const [thema, namen]: [string, string[]] = level === 1 ? [pick(rng, JA_NEIN), ["Ja", "Nein"]] : level === 2 ? pick(rng, AUSWAHL) : ["", ["7a ja", "7a nein", "7b ja", "7b nein"]];
  const brett: ZahlenBrett = {
    art: "zahlen", form: "umfrage", umfrage: { prozent, ...(level === 3 ? { klassen: ["7a", "7b"] } : {}) }, start: muster.map(() => "1"),
    felder: muster.map((_, i) => ({ name: `a${i + 1}`, titel: namen[i], stell: "stufen", stellen: 2, von: 1, bis: 40 })),
  };
  const loesung: StandVon<ZahlenBrett> = { art: "zahlen", texte: muster.map(String) }, meldung = prozent.map((p, i) => `${p}\u00a0%\u00a0${namen[i]}`).join(", ");
  const kleinste = "Stell die kleinste Umfrage ein, bei der das herauskommt.";
  const basis = {
    brett, loesung, formeln: true, ablauf: { dauer: 1.8 },
    regeln: [{ r: "umfrage.prozent" }, { r: "bestes", wert: { m: "umfrage.leute" }, ziel: leute, richtung: "klein", satz: "Die Prozente stimmen. Es geht mit weniger Leuten." }],
    verlauf: { titel: "Schon gefragt", hoechstens: 3, zeile: { m: "umfrage.zeile" }, erst: "geprueft" as const },
  };
  if (level === 1) {
    const eine = 100 / leute;
    return knobelAufgabe({
      ...basis, frage: `Umfrage: ${thema} ${meldung}. ${kleinste}`, regelzeile: "Die Zeitung rundet auf ganze Prozent.",
      tipps: ["Stell dir 5 Leute vor. Welche Prozente können dann herauskommen?", "Wie viel Prozent ist eine einzige Person? Geh die Zahl der Leute der Reihe nach durch.", `Es wurden ${leute} Leute gefragt.`],
      weg: [
        { titel: "Der Reihe nach", text: `Bei 2 bis ${leute - 1} Leuten kommen ${prozent[0]} % und ${prozent[1]} % nie zusammen heraus, egal wie viele Ja sagen.` },
        { titel: `${leute} Leute`, text: `Eine Person ist dann ${Number.isInteger(eine * 10) ? "" : "etwa "}${fmt(Math.round(eine * 10) / 10)} %. Mit ${muster[0]}-mal Ja passt es:`, rechnung: [etwa(muster[0], leute)] },
      ],
      ueberraschung: `Die nächste Umfrage, die auch passt, hat ${dazu[0]} Leute.`,
    });
  }
  if (level === 2) {
    const [a, b] = dazu, n = muster[b] - muster[a], abstand = prozent[b] - prozent[a];
    return knobelAufgabe({
      ...basis, frage: `Umfrage ${thema}: ${meldung}. ${kleinste}`, regelzeile: "Die Zeitung rundet auf ganze Prozent.",
      tipps: ["Zähl die Prozente zusammen. Das ist kein Druckfehler, sondern Runden.", "Der Abstand zweier Prozentzahlen besteht aus ganzen Personen.", `Zwischen ${prozent[a]} % und ${prozent[b]} % ${n === 1 ? "liegt genau eine Person" : `liegen genau ${n} Personen`}.`],
      weg: [
        { titel: "Der Abstand", text: `Zwischen ${prozent[a]} % und ${prozent[b]} % liegt so viel:`, rechnung: [`${prozent[b]} − ${prozent[a]} = ${abstand}`] },
        { titel: "Personen im Abstand", text: `Man probiert, wie viele Personen das sein können. ${n === 1 ? "Ist es eine Person, dann sind" : `Sind es ${personen(n)}, dann sind`} es im Ganzen ungefähr so viele Leute:`, rechnung: [`${100 * n} : ${abstand} ≈ ${fmt(Math.round((1000 * n) / abstand) / 10)}`] },
        { titel: `Probe mit ${leute} Leuten`, text: "Alle drei Zahlen passen:", rechnung: muster.filter((m, i) => muster.indexOf(m) === i).map((m) => etwa(m, leute)) },
      ],
      ueberraschung: `Zusammen sind es ${summe(prozent)} %, und trotzdem hat niemand falsch gerechnet.`,
    });
  }
  const [a, b] = [muster[0] + muster[1], muster[2] + muster[3]], [ka, kb] = [prozent[0], prozent[1]].map((p) => 100 / ggt(100, p)), ja = (ka * prozent[0] + kb * prozent[1]) / 100;
  return knobelAufgabe({
    ...basis, frage: `Wer will ins Kino? In der 7a sind es ${prozent[0]} %, in der 7b ${prozent[1]} %, zusammen genau ${prozent[2]} %. Stell die kleinste Umfrage ein, bei der das stimmt.`,
    regelzeile: "Diesmal ist nichts gerundet.",
    tipps: ["Zusammen ist nicht die Mitte. Welche Klasse ist dann größer?", `${prozent[0]} % geht nur bei manchen Kinderzahlen auf. Schreib sie für beide Klassen auf.`, `In der 7a wurden ${a} Kinder gefragt.`],
    weg: [
      { titel: "Welche Klassen gehen auf?", text: `${prozent[0]} % geht nur bei ${ka}, ${2 * ka}, ${3 * ka} … Kindern auf, ${prozent[1]} % nur bei ${kb}, ${2 * kb}, ${3 * kb} … Kindern.` },
      { titel: "Die kleinsten reichen nicht", text: `Mit ${ka} und ${kb} Kindern wären es ${ja} von ${ka + kb}. Das sind nicht ${prozent[2]} %.` },
      { titel: "Größer werden", text: `Mit ${a} und ${b} Kindern sind es ${muster[0] + muster[2]} von ${leute}, genau ${prozent[2]} %:`, rechnung: [`${muster[0] + muster[2]} : ${leute} = ${fmt(prozent[2] / 100)}`] },
    ],
    ueberraschung: "Die größere Klasse zieht den gemeinsamen Prozentsatz zu sich.",
  });
}

export const umfrage = raetselBlock("knobel-proz-falle", erzeuge);
