// knobel-uhrzeiger: Die Uhr ohne Zahlen. Eine verdrehte Uhr ablesen, nur aus der Lage der Zeiger; zuletzt einen Winkel genau einstellen.
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { zeigerVon, zeitText, zwischenwinkel, type Uhrzeit } from "@schule/luecken/src/content/knobel/form-zeigeruhr";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „8:50+180“: Uhrzeit und Verdrehung in Grad */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [stunde, minute, verdreht] = e.split(/[:+]/).map(Number); return { stunde, minute, verdreht }; });
const RUND = liste(`8:50+180 1:30+120 12:50+270 10:40+60 12:10+330 6:10+330 12:45+300 3:30+120 11:20+330 9:20+60 10:20+120 10:15+330 11:30+30 1:10+240 7:15+300 7:45+330 4:45+150
  3:40+300 11:15+150 7:20+330 8:30+270 12:40+30 3:50+60 5:10+270 1:45+180 4:50+270 5:50+300 11:10+30 10:10+330 12:20+60 1:50+210 10:30+30 11:50+270 3:10+180 5:15+30
  9:30+30 2:45+120 9:10+120 7:10+210 9:15+60 5:45+90 4:30+60 7:30+330 11:40+270 2:30+270 10:45+240 8:10+330 3:45+240`);
const GLEICH = liste(`7:12+330 12:36+90 7:48+210 5:12+120 3:24+210 1:12+330 7:24+120 4:12+150 2:36+180 12:24+240 6:48+300 5:48+60 12:48+60 5:36+180 12:12+210 3:36+150 1:36+300 8:24+150
  6:24+90 2:24+270 9:36+210 2:48+90 3:48+180 11:36+180 9:24+90 9:12+120 11:24+60 11:12+150 8:36+210 10:12+120 4:36+90 10:48+90 6:12+240 8:12+180 10:24+270 4:48+270
  1:48+240 10:36+270 11:48+210 1:24+240`);
const WINKEL = `1 2 3 4 6 7 8 9 11 12 13 14 16 17 18 19 21 22 23 24 26 27 28 29 31 32 33 34 36 37 38 39 41 42 43 44`.trim().split(/\s+/).map(Number);

const stand = (z: Uhrzeit): StandVon<ZahlenBrett> => ({ art: "zahlen", texte: [String(z.stunde), String(z.minute)] });
const brett = (zeigeruhr: ZahlenBrett["zeigeruhr"]): ZahlenBrett => ({ art: "zahlen", form: "zeigeruhr", zeigeruhr, start: ["12", "0"], felder: [{ name: "h", titel: "Stunde", stell: "stufen", stellen: 2, von: 1, bis: 12 }, { name: "min", titel: "Minute", stell: "stufen", stellen: 2, von: 0, bis: 59 }] });
const kuerze = (minuten: number): string => { for (const t of [30, 20, 15, 10, 12, 5]) if (minuten % t === 0) return `${minuten / t}/${60 / t}`; return `${minuten}/60`; };
const striche = (n: number, art: string) => (n === 1 ? `einen ${art}en Strich` : `${n} ${art}e Striche`);

function ablesen(level: Level, rng: Rng): Draft {
  const { verdreht, ...zeit } = pick(rng, level === 1 ? RUND : GLEICH), [h, m] = zeigerVon(zeit), dreh = (x: number): number => (x + verdreht * 2) % 720, { stunde, minute } = zeit, a = minute / 12, b = minute % 5, zurueck = minute / 5;
  return knobelAufgabe({
    brett: brett({ gefunden: [dreh(h), dreh(m)], ...(level === 2 ? { gleich: true } : {}) }), loesung: stand(zeit), regeln: [{ r: "zeigeruhr.wieGefunden" }], ablauf: { dauer: 3 }, formeln: true,
    frage: level === 1 ? "Eine stehen gebliebene Uhr ohne Zahlen liegt verdreht auf dem Tisch. Welche Uhrzeit zeigt sie?" : "Bei dieser verdrehten Uhr sind beide Zeiger gleich lang, und Zahlen gibt es auch nicht. Welche Uhrzeit zeigt sie?",
    tipps: level === 1 ? ["Sieh dir den kleinen Zeiger an. Zwischen welchen großen Strichen steht er?", "Auf halbem Weg ist es halb. Nach einem Drittel ist es 20 nach.", `Die Uhr zeigt ${minute} Minuten.`]
      : ["Beide Zeiger stehen auf Strichen. Zähle, wie weit hinter dem großen Strich.", "Der Stundenzeiger braucht für einen kleinen Strich 12 Minuten.", `Die Uhr zeigt ${minute} Minuten.`],
    weg: level === 1
      ? [
        { titel: "Der kleine Zeiger", text: `Er hat ${kuerze(minute)} des Weges bis zum nächsten großen Strich geschafft. Also sind ${minute} Minuten vorbei.` },
        { titel: "Wo ist die 12?", text: `Bei ${minute} Minuten steht der große Zeiger ${striche(zurueck, "groß")} hinter der 12. So weit zählt man zurück.` },
        { titel: "Die Stunde", text: `Von der 12 aus steht der kleine Zeiger ${stunde === 12 ? "gleich dahinter" : `hinter dem ${stunde}. großen Strich`}. Es ist ${zeitText(zeit)} Uhr.` },
      ]
      : [
        { titel: "Striche zählen", text: `Ein Zeiger steht ${striche(a, "klein")} hinter einem großen, der andere ${striche(b, "klein")}.` },
        { titel: "Welcher ist es?", text: `Wäre der zweite der Stundenzeiger, wären es ${b * 12} Minuten. Dann stünde der andere ${striche((b * 12) % 5, "klein")} hinter einem großen, das passt nicht.` },
        { titel: "Die Uhrzeit", text: `Also ist der erste der Stundenzeiger, und es sind ${minute} Minuten. Vom Minutenzeiger zurück zur 12 gezählt ist es ${zeitText(zeit)} Uhr.` },
      ],
    ueberraschung: level === 1 ? "In zwölf Stunden stehen die Zeiger in jeder Minute anders zueinander." : "Auch mit gleich langen Zeigern sind nur zehn der 720 Uhrzeiten nicht zu erkennen, lauter volle Stunden.",
  });
}

function winzig(rng: Rng): Draft {
  const grad = pick(rng, WINKEL), alle = Array.from({ length: 720 }, (_, t): Uhrzeit => ({ stunde: Math.floor(t / 60) || 12, minute: t % 60 })).filter((z) => zwischenwinkel(zeigerVon(z)) === grad * 2);
  const voraus = (z: Uhrzeit) => (z.stunde % 12) * 30 - z.minute * 5.5, zeit = alle.find((z) => Math.abs(voraus(z)) === grad) ?? alle[0], stunden = zeit.stunde % 12, geholt = zeit.minute * 5.5, abstand = Math.abs(voraus(zeit));
  const verrat = (z: Uhrzeit): string => `Bei einer Lösung ist es zwischen ${z.stunde} und ${(z.stunde % 12) + 1} Uhr.`;
  return knobelAufgabe({
    brett: brett({ winkel: true }), loesung: stand(zeit), regeln: [{ r: "zeigeruhr.winkel", grad }], ablauf: { dauer: 1.5 }, formeln: true,
    frage: `Stelle die Uhr so, dass zwischen den Zeigern genau ${grad}° ${grad === 1 ? "liegt" : "liegen"}.`,
    verlauf: { titel: "Deine Versuche", hoechstens: 4, zeile: { m: "zeigeruhr.zeile" }, erst: "geprueft" },
    tipps: ["Suche zuerst eine Uhrzeit, bei der die Zeiger fast übereinander stehen.", "In einer Minute läuft der große Zeiger 6° weiter, der kleine nur ein halbes Grad.", verrat(zeit)],
    tippJeLoesung: alle.map((z) => ({ loesung: stand(z), tipp: verrat(z) })),
    weg: [
      { titel: "Volle Stunde", text: stunden ? `Um ${zeit.stunde} Uhr ist der kleine Zeiger ${stunden * 30}° vor dem großen.` : "Um 12 Uhr stehen beide Zeiger übereinander." },
      { titel: "Aufholen", text: "Alle 2 Minuten holt der große Zeiger 11° auf, denn er läuft 12° und der kleine 1°." },
      { titel: "Passende Minute", text: `Nach ${zeit.minute} Minuten sind es ${geholt}°. ${stunden ? `Das ${abstand === 1 ? "ist" : "sind"} ${abstand}° ${geholt > stunden * 30 ? "mehr" : "weniger"} als ${stunden * 30}°. ` : ""}${abstand === grad ? "" : `Andersherum gemessen sind ${abstand}° nur ${grad}°. `}Um ${zeitText(zeit)} Uhr passt es.`, rechnung: [`${zeit.minute / 2} · 11 = ${geholt}`] },
    ],
    ueberraschung: "Jeden Winkel aus ganzen Grad von 1° bis 179° gibt es in zwölf Stunden genau zweimal.",
  });
}

export const uhrOhneZahlen = raetselBlock("knobel-uhrzeiger", (level, rng) => (level === 3 ? winzig(rng) : ablesen(level, rng)));
