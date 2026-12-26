// knobel-volumen-bemalter-wuerfel: so bauen, dass beim Anmalen genau so viele Würfel wie verlangt keine Farbe abbekommen.
import { knobelAufgabe, versteckte } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, raetselBlock } from "../util-knobel5";
import { bilder, stellen, ziehe } from "./felder";
import { hoehenAus, tuermeSatz, turmOrte } from "./tuerme";

/** Höhenplan einer Lösung mit der kleinsten Zahl von Würfeln, T Baum. Höchster Turm = erlaubte Höhe. */
export const PLAENE: Record<Level, string[]> = {
  1: bilder(`..T./.T2./.232/..2T ..../.2../232T/.2TT .T../..2T/.232/.T2. .T../T2../232T/.2.. ..T./..2./.232/TT2. .2../232./.2T./T..T ..T./..2./.232/T.2T .2.T/232./.2T./...T T.T./.2../232./.2T.
    ..../..2T/.232/TT2. ..TT/..2T/.232/..2. ..T./..2./.232/.T2T .2../232./.2T./.TT. T.2./.232/.T2./...T ..T./.2../232T/T2.. ..../TT2T/.232/..2. ..../T.2T/T232/..2. TT../..2./.232/..2T
    .2../232T/.2T./..T. ..2./.232/.T2T/..T. .T../TT2./.232/..2. T.../.T2./T232/..2. ..T./.2T./232./.2T. .T../.T2./.232/.T2.`),
  2: bilder(`T.../..3./.343/..3. ..../..3./.343/.T3. .3../343./.3T./.... ..../.3T./343./.3.. .T../..3./.343/..3. ..../T.3./.343/..3. ..../.3../343./.3T. ..3./.343/.T3./.... ..../..3./.343/..3T
    ..../..3T/.343/..3. ..../T3T./343./.3.. ...T/.T3./.343/..3. ..../.3../343./T3T. ..../.3.T/343T/.3.. ..../.3.T/343./.3T. ..3./.343/TT3./.... ...T/T.3./.343/..3. .T../.T3./.343/..3.
    ..3./.343/T.3./..T. ..../..3./T343/.T3. ...../..22./.2332/T.22T T..../..22T/.2332/..22. T..../T.22./.2332/..22. ...T./..22T/.2332/..22. .T.../.22../2332./.22T. ...2./.T232/..232/..T2.
    ...../.22.T/2332T/.22.. .22../2332./T22T./..... .T.../.22T./2332./.22.. ...2./..232/TT232/...2.`),
  3: bilder(`..../.23./2343/.23T ..2./.232/T343/..3. ..../T23./2343/.23. .2../232./343T/.3.. ...T/.23./2343/.23. .2../232./343./.3T. ..2.T/.232./2332T/.22.. ..2../.232T/.2332/..22T
    ..2../.232T/2332./.22T. ...2./.T232/.2332/.T22. ..2T./.232./2332./.22T. .22../2332T/232T./.2... .22T./2332./232T./.2... T..2./..232/T2332/..22. ..2../.232T/2332T/.22..
    T..2./T.232/.2332/..22. ...2T/..232/.2332/T.22. ..22./T2332/.T232/...2. ..2./.232/2332/.22. .TT../..2T./.232T/.2332/..22. ...TT/T.2../.232./2332T/.22.. ...../TT2../.232./2332./T22T.
    T...T/...2T/T.232/.2332/..22. T..../.22../2332./232TT/T2... .22../2332T/232../.2T../TT... .22.T/2332T/232../.2T../...T. ...../.2.TT/232T./2332./T22.. ...TT/.22../2332./232T./.2T..
    ..22./.2332/.232./.T2T./T..T. ..22./.2332/.232T/.T2../.TT.. T.T../..2T./.232./T2332/..22. ...../.T33./.3443/..33. ...3./..343/..343/..T3. ...3./..343/.T343/...3. ...../.33T./3443./.33..
    ..3../.343./343T./.3... ..T../..33./.3443/..33. .22./2332/2332/.22. ..2../.232./23332/.232./..2..`),
};
/** So viele Würfel mehr als nötig sind erlaubt */
const SPIELRAUM: Record<Level, number> = { 1: 3, 2: 1, 3: 0 };

const WUERFEL = { m: "wuerfel" };

function erzeuge(level: Level, rng: Rng): Draft {
  const bild = ziehe(rng, PLAENE[level]), hoehen = hoehenAus(bild), spalten = bild[0].length, zeilen = bild.length, baeume = stellen(bild, "T");
  const hoch = Math.max(...hoehen), min = hoehen.reduce((a, b) => a + b, 0), erlaubt = min + SPIELRAUM[level], v = versteckte(hoehen, spalten).length;
  const hoechste = hoehen.flatMap((h, i) => (h === hoch ? [i] : [])).slice(0, 3), stern = level === 3 && v === 5;
  const zahlwort = ["", "ein Würfel", "zwei Würfel", "drei Würfel", "vier Würfel", "fünf Würfel"][v];
  return knobelAufgabe({
    frage: level === 1 ? `Baue mit höchstens ${fmt(erlaubt)} Würfeln. Wird alles angemalt, soll genau ein Würfel ohne Farbe bleiben.`
      : `Baue mit höchstens ${fmt(erlaubt)} Würfeln, kein Turm höher als ${fmt(hoch)}. Genau ${zahlwort} sollen beim Anmalen ohne Farbe bleiben.`,
    regelzeile: `Das Gebäude wird von allen Seiten angemalt, auch von unten.${baeume.length ? " Auf den Bäumen darf nichts stehen." : ""}`,
    brett: { art: "bauen", spalten, zeilen, hoch, bemalt: true, hoehenwahl: true, ...(baeume.length ? { baeume } : {}) },
    regeln: [
      { r: "versteckt", anzahl: v },
      { r: "hoechstens", wert: WUERFEL, ziel: erlaubt, satz: `${v === 1 ? "Ein Würfel bleibt" : `Alle ${fmt(v)} Würfel bleiben`} ohne Farbe. Du hast {ist} Würfel verbaut, erlaubt sind höchstens {soll}.` },
    ],
    anzeige: [{ name: "Würfel", wert: WUERFEL, ziel: `bis ${erlaubt}` }, { name: "Ohne Farbe", wert: { m: "versteckt" }, ziel: v }],
    loesung: { art: "bauen", hoehen },
    tipps: [
      level === 1 ? "Wo kommt überall Farbe hin? Schau dir einen Würfel mitten in deinem Gebäude an, auch von unten." : level === 2 ? "Muss jeder versteckte Würfel seine eigene Hülle haben?" : "Schau dir deine Hülle an. Welcher Turm schützt nur einen einzigen versteckten Würfel?",
      level === 1 ? "Der versteckte Würfel braucht Nachbarn auf allen sechs Seiten. Er kann nicht ganz unten liegen."
        : level === 2 ? (hoch === 4 ? "Zwei versteckte Würfel dürfen Nachbarn sein. Probiere übereinander und nebeneinander." : "Zwei versteckte Würfel dürfen Nachbarn sein. Übereinander passt hier nicht, dafür müsste ein Turm 4 hoch sein.")
          : "Am besten schützt ein Turm gleich zwei versteckte Würfel. Versuche es über Eck.",
      hoechste.length === 1 ? `In einer Lösung steht ${turmOrte(hoechste, spalten)} ein Turm mit ${fmt(hoch)} Würfeln.`
        : `In einer Lösung stehen Türme mit ${fmt(hoch)} Würfeln ${turmOrte(hoechste, spalten)}.`,
    ],
    weg: [
      { titel: "Rundum bedeckt", text: "Ein Würfel bleibt nur ohne Farbe, wenn an allen sechs Seiten ein anderer liegt. Er liegt also nie ganz unten und nie ganz oben." },
      { titel: "Hülle teilen", text: v === 1 ? "Der mittlere Würfel im höchsten Turm soll versteckt sein. Die vier Nachbartürme müssen dafür 2 hoch sein." : level === 2 && hoch === 4 ? "Zwei Würfel übereinander im mittleren Turm teilen sich ihre Hülle. Die vier Nachbartürme müssen dafür 3 hoch sein." : "Liegen versteckte Würfel nebeneinander oder über Eck, schützt mancher Turm gleich zwei davon. Das spart Würfel." },
      { titel: "Würfel zählen", text: tuermeSatz(hoehen), rechnung: [rechnung(hoehen)] },
    ],
    ueberraschung: level === 1 ? `Mit weniger als ${fmt(min)} Würfeln geht es auf diesem Brett nicht.`
      : level === 2 ? (hoch === 4 ? "Nebeneinander hättest du 18 Würfel gebraucht." : "Mit einem Turm aus 4 Würfeln in der Mitte würden schon 16 Würfel reichen.")
        : stern ? "Es gibt nur diese eine Lösung. Sie sieht aus wie ein Stern." : `Mit ${fmt(v)} einzelnen Verstecken wären es ${fmt(11 * v)} Würfel gewesen.`,
  });
}

/** Türme nach Höhe zusammengefasst: „3 + 4 · 2 = 11“ */
function rechnung(hoehen: readonly number[]): string {
  const teile = [4, 3, 2, 1].flatMap((h) => { const n = hoehen.filter((q) => q === h).length; return n === 0 ? [] : [n === 1 ? `${h}` : `${n} · ${h}`]; });
  return `${teile.join(" + ")} = ${hoehen.reduce((a, b) => a + b, 0)}`;
}

export const ohneFarbe = raetselBlock("knobel-volumen-bemalter-wuerfel", erzeuge);
