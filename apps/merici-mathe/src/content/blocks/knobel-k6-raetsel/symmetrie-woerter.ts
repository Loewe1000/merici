// knobel-symmetrie-woerter: einen Buchstaben nur durch Spiegeln auf seinen Umriss bringen.
import { knobelAufgabe, type Zelle } from "@schule/luecken/src/content/knobel";
import { spiegelWeg, type Achse, type SpiegelnBrett } from "@schule/luecken/src/content/knobel/art-spiegeln";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „Buchstabe, Mitte der Karte : Achsen der Lösung : Teich“; x3 senkrecht bei 3, y2 waagerecht bei 2, −1 und +9 schräg (x − y = 1, x + y = 9). + am Ende: mehrere Lösungen */
export const WEGE: Record<Level, string> = {
  1: `J71:y2,x4:00.10 J11:y1,y3:13.16.23.26.36+ P16:y4,y2:03.13.23+ F35:x4,y4:10.11.12.13.22.23 J16:y5,x3:35.45 J64:x4,x2:15.16.17.42.43+
    G73:y5,x6:32.40.41.42.52 L36:y5,x5:43.53.56.57.66.67 J41:y1,y4:33.34.42.43.44+ P75:y4,x5:24.25.26.34.35 F36:y4,x2:14.15.16 P55:x3,y4:52.53
    R57:y4,y1:52.53.54.60.70+ F26:y4,y2:03.13.23.56.57.66.67+ P63:y2,x4:12.22 R57:x3,y4:23.24.31.33.34.41.51 R51:y1,y4:53.54.63.64+ G14:x1,x4:34.44.54+
    G31:y3,x2:00.10.50.51.52 R11:x3,y4:03.04.05.06 R77:y4,x4:05.06.30.40 J67:y4,x4:27.37.43.47.53 F76:y4,y2:14.15.16.54.64+ L52:y2,y4:04.14.44.54.64+
    L61:y2,x5:11.21.30.31.40 F46:y4,x5:00.01.55.56.57 L75:y3,x6:54.55.56 G44:y5,x5:00.01.10.11.63.73 L75:y6,x6:24.34.44.45.55 G41:y4,x5:03.04.05.50.51
    L15:x2,y4:01.02 G66:x4,x2:13.14.33.34.35+ L67:x4,x2:45.46.50.51.60.61+ G72:x5,y3:64.65.66 F13:x2,y5:14.15.16.72.73.74 P55:y3,x6:72.73.74
    R36:y4,y2:24.34.44.65.75+ P22:x2,x4:31.32.41.42.65.66+ J65:x4,x2:20.30.33.34.43.44+ F23:x2,x4:17.27.32.42+`,
  2: `R65:+9,-0:56.57.61.62 J22:y4,+9:55.56+ R33:x4,-4:26.36+ J32:x5,-1:64.65.75+ F36:y6,+7:41.42+ J52:+8,-1:33.43 R77:y6,+8:24.25.43.44+ J24:x3,-1:65.66+
    R71:x7,-2:62.72+ J43:x5,--1:56.66+ L27:y4,+3:55.56+ P77:x4,--5:13.23+ J45:x4,+6:13.14.65.66+ L66:+11,x3:64.74 P13:x1,-0:41.42.43.44+ P17:x3,+12:62.72+
    L22:+5,x5:35.45 J43:y3,+9:34.44+ R11:x1,+4:13.14.44.54+ F42:+8,-1:13.23.26.36 P77:x6,+8:25.35+ F75:y3,-0:24.34+ J56:-0,+7:16.26.51.52+
    G47:y5,+5:25.26.41.51 P35:y4,+5:41.51.61.71+ R56:+9,y3:66.67 F34:--3,+8:44.45 R23:+7,-2:64.74 G24:-0,+7:44.45.63.73+ P76:+12,y3:31.41
    R46:x3,--5:31.41.63.73+ F62:-3,+6:35.45 J54:-1,+6:24.25+ G13:x2,-1:34.35.54.64 R31:y2,--1:51.61 F62:x4,--1:35.36.56.57+ J24:x4,-1:15.25+
    R55:x4,--4:52.53.63.64+ F16:--3,+6:25.35 L52:-4,x4:22.32`,
  3: `J76:x7,+8,+5:16.17+ G63:x4,--2,+5:44.45+ F47:x3,y4,+3:22.23+ P66:x6,+7,+4:15.16.61.62+ R57:x3,x4,+10:24.25.35.45.52.53+ F57:y4,+8,-3:22.32.36.37.42+
    F54:x6,+8,+5:13.23+ R26:x2,--1,y2:34.44+ G72:x4,x1,+6:65.66+ F61:x4,y4,+9:56.57+ F77:y4,-4,+7:35.36+ G71:x4,x3,-0:31.32.33.34+
    P11:x1,x4,-1:14.23.24.34.44+ J57:x3,--3,y3:53.62.63+ J21:x2,+7,-2:24.32.34.41.42+ G41:x3,y4,--5:35.36.53.54+ F63:x4,x2,y2:66.67+
    R63:x4,y2,+8:16.17.25.35+ G75:x7,-0,--2:24.25.44.54+ J53:x3,x2,--1:51.61.62.63.71+ L34:x2,x3,-2:36.46.55.65+ R63:x4,x2,-1:15.16+ P77:x4,--2,+7:64.74+
    G11:x1,y2,+8:65.75+ J15:x1,x3,-1:66.67+ R57:x5,--2,-0:26.27.45.55.66.76+ G26:x2,--2,y3:62.72+ P16:x1,y5,-0:36.46.53.54.65.66+ R11:x1,y2,+8:34.35+
    J13:x1,y2,+7:24.25.43.53.63.64+ P11:x1,x2,+5:63.73+ F13:x1,y4,+7:23.24.41.51.52.53+ R37:x3,-0,+9:15.16.65.66+ P47:x3,y6,+6:64.74+
    J44:x3,-1,+6:12.15.22.25.36.46+ J16:x3,+7,+4:62.66.72.76+ F43:x3,x2,+9:53.54.63.64+ P44:x3,+5,+4:32.42+ R37:x2,y6,+6:24.25.34.35+ R71:x4,x3,y4:33.43+`,
};
const GROSS = 8;
const kaestchen = (n: number) => (n === 1 ? "1 Kästchen" : `${n} Kästchen`);
function beschreibe([art, k]: Achse): string {
  if (art === "x") return k === 4 ? "senkrecht durch die Mitte des Feldes" : `senkrecht, ${kaestchen(Math.min(k, GROSS - k))} vom ${k < 4 ? "linken" : "rechten"} Rand`;
  if (art === "y") return k === 4 ? "waagerecht durch die Mitte des Feldes" : `waagerecht, ${kaestchen(Math.min(k, GROSS - k))} vom ${k < 4 ? "unteren" : "oberen"} Rand`;
  return art === "-" ? "schräg von links unten nach rechts oben" : "schräg von links oben nach rechts unten";
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [wer, weg, wasser] = pick(rng, WEGE[level].split(/\s+/)).split(":"), mehrere = wasser.endsWith("+"), zelle = (t: string): Zelle => [Number(t[0]), Number(t[1])];
  const achsen = weg.split(",").map((t): Achse => [t[0] as Achse[0], Number(t.slice(1))]), teich = wasser.replace("+", "").split(".").filter(Boolean).map(zelle), n = achsen.length;
  const ohne: SpiegelnBrett = { art: "spiegeln", buchstabe: wer[0] as SpiegelnBrett["buchstabe"], groesse: GROSS, start: zelle(wer.slice(1)), ziel: [0, 0], lage: [1, 0, 0, 1], hoechstens: n };
  const ende = spiegelWeg(ohne, achsen).at(-1)!, kippt = ende.lage[0] * ende.lage[3] - ende.lage[1] * ende.lage[2] < 0;
  const gerade = ende.lage[0] === 1 && ende.lage[3] === 1;
  const brett: SpiegelnBrett = { ...ohne, ziel: [ende.bei[0], ende.bei[1]], lage: ende.lage, ...(level > 1 ? { schraeg: true } : {}), ...(teich.length ? { teich } : {}), tipp: achsen[0] };
  return knobelAufgabe({
    frage: `Spiegele den Buchstaben mit höchstens ${n} Achsen genau auf den Umriss.${teich.length ? " In den Teich darf er nicht." : ""}`,
    regelzeile: level === 1 ? "Achsen liegen waagerecht oder senkrecht." : "Achsen liegen waagerecht, senkrecht oder diagonal.",
    brett, regeln: [{ r: "spiegeln.liegt" }], loesung: { art: "spiegeln", achsen }, formeln: true, ablauf: { dauer: n === 2 ? 1.8 : 2.6 },
    tipps: [
      level === 1 ? "Vergleiche: Steht der Umriss auf dem Kopf oder genauso wie der Buchstabe?" : level === 2 ? "Bei einer schrägen Achse kippt der Buchstabe zur Seite." : "Der Umriss ist seitenverkehrt. Wie viele Achsen können es dann sein?",
      level === 1 ? gerade ? "Steht er genauso, brauchst du zwei Achsen in dieselbe Richtung." : "Eine Achse liegt in der Mitte zwischen altem und neuem Platz." : level === 2 ? "Überlege rückwärts: Wo kann er vor der letzten Spiegelung liegen?" : "Bring den Buchstaben zuerst irgendwo in die richtige Lage. Dann verschiebe ihn.",
      mehrere ? "Bei einer Lösung ist die gestrichelte Linie die erste Achse." : "Die gestrichelte Linie ist die erste Achse.",
    ],
    weg: [
      { titel: "Zahl der Achsen", text: kippt ? "Der Umriss ist seitenverkehrt. Also braucht es eine ungerade Zahl von Achsen, hier drei." : "Der Umriss ist nicht seitenverkehrt. Also braucht es eine gerade Zahl von Achsen, hier zwei." },
      ...achsen.map((a, i) => ({ titel: `Achse ${i + 1}`, text: `Sie liegt ${beschreibe(a)}.${i === n - 1 ? " Danach liegt der Buchstabe genau auf dem Umriss." : ""}` })),
    ],
    ueberraschung: level === 3 ? "Ein seitenverkehrtes Bild braucht immer eine ungerade Zahl von Achsen." : "Nach zwei Spiegelungen ist der Buchstabe nicht mehr seitenverkehrt.",
  });
}

export const symmetrieWoerter = raetselBlock("knobel-symmetrie-woerter", erzeuge);
