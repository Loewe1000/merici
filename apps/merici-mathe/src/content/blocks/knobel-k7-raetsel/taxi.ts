// knobel-zuo-taxi: Ein Taxi für alle. Fähnchen so stellen, dass alle Gruppen rechtzeitig am Bahnhof sind.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { fahre, gehzeit, gruppenName, minuten, type TaxiBrett, type TaxiStand } from "@schule/luecken/src/content/knobel/art-taxi";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/** Strecke, Minuten je Kilometer zu Fuß und im Taxi, Abfahrt des Zuges, Halte einer Lösung; Stufe 3 dazu Minuten je Kilometer der langsamen Gruppe und ihre Fahrt */
const RAETSEL: Record<Level, string> = {
  1: `10.12.3.60.7 16.15.4.120.11 17.20.4.145.13 16.12.2.70.13 14.20.5.140.10 13.15.4.105.9 17.10.2.70.13 16.15.5.140.11 13.10.2.55.10 18.12.4.125.12
    14.15.5.125.9 12.15.5.105.8 9.10.3.50.6 11.12.4.80.7 10.15.4.80.7 16.20.4.140.12 10.15.5.90.7 18.12.2.80.14 15.12.2.65.12 13.15.3.85.10 13.20.5.125.9
    17.12.2.75.13 10.10.3.55.7 18.20.5.175.13 14.10.3.80.10 18.15.5.155.12 15.15.5.130.10 11.12.3.65.8 15.12.4.105.10 14.15.3.90.11`,
  2: `10.10.2.55.6.8 8.15.4.80.4.6 17.12.3.125.9.13 8.12.3.60.4.6 9.15.4.90.5.7 10.15.3.85.6.8 14.15.5.145.7.11 13.20.5.160.7.10 17.20.5.205.9.13
    15.20.5.180.9.12 16.12.4.135.8.12 16.10.3.105.8.12 18.20.4.195.11.15 15.15.4.140.8.12 8.12.2.50.5.7 12.15.3.100.7.10 16.20.4.175.10.13 12.10.3.80.6.9
    16.15.3.130.10.13 8.15.3.70.5.7 12.10.2.65.7.10 10.15.4.95.6.8 17.15.4.160.9.13 14.15.3.115.8.11 13.20.4.145.8.11 11.20.5.140.6.9 15.15.5.155.7.11
    12.15.4.115.7.10 18.12.3.130.10.14 17.20.4.185.10.14`,
  3: `13.12.2.80.8.10.20.3 12.20.5.155.6.9.30.3 14.15.5.150.9.11.20.1 8.20.5.105.4.7.30.2 10.15.4.100.5.7.24.3 11.15.5.120.8.9.24.1 10.12.3.75.7.8.15.1
    10.10.3.70.7.8.15.1 8.12.3.65.4.6.24.3 14.15.3.115.8.12.20.2 12.12.3.90.7.10.15.2 13.10.3.90.6.11.15.2 9.15.5.100.4.8.30.2 12.15.5.135.5.11.30.2
    14.12.3.110.7.10.24.3 11.15.3.95.9.9.30.1 11.12.4.95.5.9.15.2 10.15.5.110.8.8.30.1 11.10.3.80.5.7.20.3 10.20.4.115.6.9.30.2 8.15.3.70.5.7.20.2
    9.15.3.80.5.7.30.3 14.20.5.175.10.11.30.1 10.12.4.85.6.8.15.1 12.15.4.115.6.10.20.2 12.12.2.75.10.10.24.1 12.15.3.105.10.10.30.1 13.15.4.130.7.9.24.3
    8.15.4.80.4.6.20.3 14.15.3.120.8.11.24.3`,
};
const zehntel = (x: number) => Math.round(x * 10) / 10;
/** „33,6“ oder „etwa 27,4“ */
const etwa = (x: number) => `${Math.abs(zehntel(x) - x) < 1e-6 ? "" : "etwa "}${fmt(zehntel(x))}`;
/** Rechnung mit Ergebnis, bei gerundeten Zahlen mit ≈. Der zweite Summand ist so gerundet, dass die Zeile aufgeht. */
const summe = (a: number, b: number) => `${fmt(zehntel(a))} + ${fmt(zehntel(zehntel(a + b) - zehntel(a)))} ${[a, b].every((x) => Math.abs(zehntel(x) - x) < 1e-6) ? "=" : "≈"} ${fmt(zehntel(a + b))}`;
const ORDNUNG = ["Die erste", "Die zweite", "Die dritte"];

/** alle Pläne, mit denen es klappt */
function plaene(brett: TaxiBrett): TaxiStand[] {
  const km = Array.from({ length: brett.strecke }, (_, i) => i + 1), halte = brett.gruppen === 2 ? km.map((a) => [a]) : km.flatMap((a) => km.map((b) => [a, b])), staende: TaxiStand[] = brett.langsam ? [1, 2, 3].flatMap((platz) => halte.map((h): TaxiStand => ({ art: "taxi", halte: h, platz }))) : halte.map((h) => ({ art: "taxi", halte: h }));
  return staende.filter((s) => { const v = fahre(brett, s); return v.vorbei === null && v.fahrten.every((f) => f.ankunft <= brett.zeit + 1e-6); });
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [strecke, fuss, taxi, zeit, ...rest] = pick(rng, RAETSEL[level].split(/\s+/)).split(".").map(Number), halte = rest.slice(0, level === 1 ? 1 : 2), [langsam, platz] = rest.slice(2);
  const brett: TaxiBrett = { art: "taxi", strecke, fuss, taxi, gruppen: level === 1 ? 2 : 3, zeit, ...(level === 3 ? { langsam } : {}) }, loesung: TaxiStand = { art: "taxi", halte, ...(level === 3 ? { platz } : {}) };
  const alle = plaene(brett), eine = alle.length === 1, { fahrten } = fahre(brett, loesung), B = fahrten[1], ganz = fahre(brett, { ...loesung, halte: halte.map(() => strecke) }), wann = `in höchstens ${zeit} Minuten da sind`;
  const gelaufen = (i: number) => (strecke - fahrten[i].ausstieg[1]) * gehzeit(brett, fahrten[i].gruppe), gefahren = (i: number) => fahrten[i].ausstieg[0] - fahrten[i].einstieg[0], bei = (i: number) => `nach ${etwa(fahrten[i].einstieg[0])} Minuten bei Kilometer ${etwa(fahrten[i].einstieg[1]).replace("etwa ", "")}`;
  const erste = (name: string) => ({ titel: name, text: `${name} fährt ${halte[0]} km und geht ${strecke - halte[0]} km:`, rechnung: [`${halte[0]} · ${taxi} + ${strecke - halte[0]} · ${gehzeit(brett, fahrten[0].gruppe)} = ${fmt(fahrten[0].ankunft)}`] });
  return knobelAufgabe({
    frage: level === 1 ? `Zwei Gruppen müssen zum Bahnhof, ins Taxi passt nur eine. Wo steigt Gruppe A aus, damit alle ${wann}?`
      : level === 2 ? `Drei Gruppen müssen zum Bahnhof, ins Taxi passt nur eine. Wo steigen A und B aus, damit alle ${wann}?`
        : `Gruppe C ist zu Fuß langsamer. Wer fährt wann und bis wohin, damit alle ${wann}?`,
    regelzeile: level === 3 ? `Minuten je Kilometer: Gruppe C ${langsam}, die anderen ${fuss}, das Taxi ${taxi}.` : `Zu Fuß dauert ein Kilometer ${fuss} Minuten, mit dem Taxi ${taxi}. Wer nicht fährt, geht.`,
    brett, loesung, regeln: [{ r: "taxi.rechtzeitig" }], formeln: true, ablauf: { dauer: 4 },
    tipps: level === 1 ? [
      "Schau auf Gruppe B. Was macht sie, während das Taxi fährt?", "Gruppe A darf ein Stück laufen. Beide sollen fast zugleich ankommen.",
      `${eine ? "Gruppe B steigt" : "Bei einer Lösung steigt Gruppe B"} etwa bei Kilometer ${fmt(zehntel(B.einstieg[1]))} ein.`,
    ] : level === 2 ? [
      "Schau, welche Gruppe zuletzt ankommt. Sie braucht mehr Taxi.", "Am besten fahren alle Gruppen ungefähr gleich weit mit.", `Bei einer Lösung steigt Gruppe A bei Kilometer ${halte[0]} aus.`,
    ] : ["Schau, wo die langsame Gruppe viel zu Fuß geht.", "Die langsame Gruppe soll weiter fahren als die anderen.", `Bei einer Lösung nimmt die langsame Gruppe die ${platz}. Fahrt.`],
    weg: level === 1 ? [
      erste("Gruppe A"),
      { titel: "Gruppe B", text: `Gruppe B geht los, bis das Taxi zurückkommt. Sie wird ${bei(1)} abgeholt und fährt den Rest:`, rechnung: [summe(B.einstieg[0], gefahren(1))] },
      { titel: "Der Zug", text: `Beide sind vor ${zeit} Minuten da.`.replace("vor", fahrten.some((f) => Math.abs(f.ankunft - zeit) < 1e-6) ? "nach höchstens" : "vor Ablauf von") },
    ] : [
      level === 2 ? erste("Gruppe A") : { ...erste(`${ORDNUNG[0]} Gruppe`), titel: `1. Fahrt: Gruppe ${gruppenName(fahrten[0].gruppe)}` },
      ...[1, 2].map((i) => {
        const wer = level === 2 ? `Gruppe ${gruppenName(i)}` : `${ORDNUNG[i]} Gruppe`, geht = strecke - fahrten[i].ausstieg[1];
        return { titel: level === 2 ? wer : `${i + 1}. Fahrt: Gruppe ${gruppenName(fahrten[i].gruppe)}`, text: `${wer} steigt ${bei(i)} ein und fährt bis Kilometer ${fahrten[i].ausstieg[1]}. ${geht ? `Dann geht sie noch ${geht} km. ` : ""}Sie ist nach ${etwa(fahrten[i].einstieg[0] + gefahren(i) + gelaufen(i))} Minuten da.` };
      }),
    ],
    ...(level === 1 ? { ueberraschung: `Wird Gruppe A ganz hingebracht, ist Gruppe B erst nach ${minuten(Math.max(...ganz.fahrten.map((f) => f.ankunft)))} Minuten da.` }
      : level === 2 ? { ueberraschungen: [{ text: "Alle drei Gruppen kommen auf die Minute genau zugleich an.", wenn: [{ r: "taxi.zugleich" }] }] }
        : { ueberraschungen: [{ text: "Es klappt auch, wenn die langsame Gruppe die {1}. Fahrt nimmt.", werte: [{ m: "taxi.andererPlatz", plaetze: [...new Set(alle.map((s) => s.platz!))] }] }] }),
  });
}

export const taxi = raetselBlock("knobel-zuo-taxi", erzeuge);
