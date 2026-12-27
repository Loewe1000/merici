// knobel-winkelfaecher: Die Schablone. Mit zwei groben Schablonen feine Winkel legen; in Stufe 3 wird aus einer Schablone ein Stern.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import "@schule/luecken/src/content/knobel/art-faecher";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/**
 * Stufe 1 und 2: zwei Schablonen : gesuchter Winkel : höchstens : wie oft die erste und die zweite angelegt wird (minus = rechts herum).
 * Stufe 3: Zacken : feste zweite Schablone oder leer : eine Lösung : Umläufe dabei; ! = einzige Lösung
 */
const SCHABLONEN: Record<Level, string[]> = {
  1: "45:80:25:5:3:-2 35:50:5:5:3:-2 35:90:15:4:3:-1 35:85:20:4:3:-1 25:65:10:4:3:-1 30:65:25:4:3:-1 55:90:15:5:3:2 30:55:20:5:3:-2 25:30:15:5:3:-2 35:60:15:5:3:-2 25:80:5:4:3:-1 25:70:5:4:3:-1 20:55:5:4:3:-1 20:65:5:4:3:-1 30:35:20:5:3:-2 40:95:25:4:3:-1 30:100:10:4:3:-1 30:70:20:4:3:-1 45:55:25:5:3:-2 60:85:10:5:3:2 20:65:15:5:4:-1 55:75:15:5:3:-2 50:80:10:5:3:-2 25:80:20:5:4:-1 50:65:20:5:3:-2 25:35:5:5:3:-2 30:95:5:4:3:-1 45:65:5:5:3:-2 25:85:15:5:4:-1 55:95:25:5:3:-2 30:100:20:5:4:-1 30:85:5:4:3:-1 65:85:25:5:3:-2 25:60:15:4:3:-1 55:70:25:5:3:-2 25:85:10:4:3:-1 20:85:5:5:4:-1 25:40:5:5:3:-2 35:55:5:5:3:-2 40:65:10:5:3:-2".split(" "),
  2: "45:95:25:5:1:-4 130:155:5:5:4:-1 55:85:10:6:1:-5 40:155:15:6:3:-3 125:165:25:5:4:-1 130:135:25:5:4:-1 35:95:15:5:1:-4 125:165:20:6:1:-5 45:145:15:5:2:-3 75:115:25:5:1:-4 65:165:5:5:2:-3 45:170:15:6:3:-3 105:170:5:6:5:-1 105:145:20:6:5:-1 115:150:10:6:2:-4 155:170:25:6:1:-5 115:125:25:5:4:-1 125:150:10:5:4:-1 90:95:25:6:1:-5 155:160:30:6:2:-4 95:140:10:6:2:-4 35:150:20:5:2:-3 95:110:5:6:5:-1 125:135:5:5:4:-1 135:155:10:6:2:-4 115:120:20:5:4:-1 85:105:25:5:1:-4 50:95:30:5:1:-4 115:140:5:6:5:1 145:150:15:5:3:2 125:170:5:5:3:2 140:155:5:5:4:1 40:125:10:5:3:2 65:70:30:5:4:1 45:85:30:6:3:3 130:145:10:5:1:4 85:140:10:6:2:4 135:155:15:5:2:3 35:155:30:6:5:1 50:95:15:6:5:1".split(" "),
  3: "5::144:2! 8::135:3! 9::80:2 10::108:3! 12::150:5! 15::48:2 18::100:5 20::54:3 10:160:56:3 8:100:170:3! 16:20:115:3! 6:110:130:2! 10:90:54:2 6:130:110:2! 8:130:140:3! 8:140:130:3! 8:170:100:3! 6:70:170:2! 10:40:104:2 10:170:46:3 10:60:84:2 18:60:20:2 6:150:90:2! 12:160:140:5! 16:80:55:3 12:170:130:5! 6:160:80:2! 18:90:70:4 18:20:60:2 18:30:50:2 8:110:160:3! 16:120:15:3 16:70:65:3 16:30:105:3! 12:140:160:5! 12:130:170:5! 18:70:10:2".split(" "),
};
const oft = (n: number): string => `${Math.abs(n)}-mal`, herum = (n: number): string => (n > 0 ? "links herum" : "rechts herum");

function sternRaetsel(eintrag: string): Draft {
  const [zacken, fest, eigene, umlaeufe] = eintrag.replace("!", "").split(":").map(Number), eine = eintrag.endsWith("!"), mitFest = fest > 0, paare = zacken / 2, voll = 360 * umlaeufe;
  return knobelAufgabe({
    frage: `Lege ${mitFest ? `immer abwechselnd die ${fest}°-Schablone und deine eigene` : "deine Schablone immer wieder"} links herum an und verbinde die Enden der Linien. Es soll ein Stern mit genau ${zacken} Zacken entstehen.`,
    regelzeile: "Bei einem Stern kreuzen sich die Verbindungen.",
    brett: { art: "zahlen", felder: [{ name: "w", titel: "Deine Schablone", einheit: "°", stellen: 3, von: 1, bis: 179 }], bild: { art: "stern", zacken, ...(mitFest ? { fest } : {}) } },
    formeln: true, weiterspielen: true, ablauf: { dauer: 3 }, loesung: { art: "zahlen", texte: [String(eigene)] }, regeln: [{ r: "stern.zacken", zacken }],
    tipps: ["Die letzte Schablone endet genau auf der ersten Linie.", "Einmal herum gibt nur ein Vieleck. Für einen Stern musst du mehrmals herum.", `${eine ? "Es geht dabei" : "Bei einer Lösung geht es"} ${umlaeufe}-mal ganz herum.`],
    weg: mitFest
      ? [
        { titel: "Paare bilden", text: `${zacken} Zacken sind ${paare} Paare aus der ${fest}°-Schablone und deiner eigenen.` },
        { titel: `${umlaeufe} Umläufe verteilen`, text: `Bei ${umlaeufe} Umläufen gehören zu jedem Paar ${voll / paare}°. Was nach der festen Schablone übrig ist, ist deine.`, rechnung: [`${umlaeufe} · 360° = ${voll}°`, `${voll}° : ${paare} = ${voll / paare}°`, `${voll / paare}° − ${fest}° = ${eigene}°`] },
      ]
      : [
        { titel: "Einmal herum reicht nicht", text: `${zacken} gleiche Schablonen in einem Umlauf geben nur ein Vieleck, dort kreuzt sich nichts.` },
        { titel: "Mehrere Umläufe", text: `Bei ${umlaeufe} Umläufen verteilt sich mehr auf die ${zacken} Schablonen, und die Verbindungen kreuzen sich.`, rechnung: [`${umlaeufe} · 360° = ${voll}°`, `${voll}° : ${zacken} = ${eigene}°`] },
      ],
    ueberraschungen: [{ text: "Dein Stern ist {1}-mal ganz herumgelaufen.", werte: [{ m: "stern.umlaeufe" }] }],
  });
}

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, SCHABLONEN[level]);
  if (level === 3) return sternRaetsel(eintrag);
  const [a, b, ziel, hoechstens, na, nb] = eintrag.split(":").map(Number), teile = ([[a, na], [b, nb]] as const).filter(([, n]) => n !== 0), folge = teile.flatMap(([w, n]) => Array.from({ length: Math.abs(n) }, () => (n > 0 ? w : -w)));
  const summen = teile.map(([w, n]) => w * Math.abs(n)), gesamt = Math.abs(a * na + b * nb), gegen = na * nb < 0, runden = Math.round(gesamt / 360), viel = [...teile].sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))[0];
  const zusammen = teile.length === 1 ? [] : [gegen ? `${Math.max(...summen)}° − ${Math.min(...summen)}° = ${gesamt}°` : `${summen[0]}° + ${summen[1]}° = ${gesamt}°`];
  return knobelAufgabe({
    frage: `Du hast zwei Schablonen mit ${a}° und ${b}°. Lege sie höchstens ${hoechstens}-mal an, sodass irgendwo zwei Linien genau ${ziel}° auseinander liegen.`,
    regelzeile: "Dazwischen dürfen andere Linien liegen.",
    brett: { art: "faecher", schablonen: [a, b], hoechstens, ziel }, formeln: true, ablauf: { dauer: 1 }, loesung: { art: "faecher", folge }, regeln: [{ r: "faecher.winkel", ziel }],
    tipps: [
      level === 1 ? "Du darfst links herum und rechts herum legen." : "Was passiert, wenn du über eine volle Drehung hinauslegst?",
      level === 1 ? `Schreibe die Vielfachen beider Winkel auf. Welche liegen ${ziel} auseinander?` : "Eine volle Drehung hat 360°. Zähle sie zu den Vielfachen dazu.",
      `Bei einer Lösung legst du die ${viel[0]}°-Schablone ${oft(viel[1])} an.`,
    ],
    weg: [
      { titel: "Vielfache aufschreiben", text: `Lege ${teile.map(([w, n]) => `${oft(n)} ${w}° ${herum(n)}`).join(" und ")}.`, rechnung: teile.map(([w, n], i) => `${Math.abs(n)} · ${w}° = ${summen[i]}°`) },
      runden === 0
        ? { titel: "Hin und zurück", text: "Beides zusammen führt fast zur ersten Linie zurück.", rechnung: zusammen }
        : { titel: "Mit der vollen Drehung vergleichen", text: `Zusammen ist das fast ${runden === 1 ? "eine volle Drehung" : `${runden}-mal eine volle Drehung`}. Die letzte Linie liegt genau ${ziel}° neben der ersten.`, rechnung: [...zusammen, gesamt > 360 * runden ? `${gesamt}° − ${360 * runden}° = ${ziel}°` : `${360 * runden}° − ${gesamt}° = ${ziel}°`] },
    ],
    ueberraschung: level === 1 ? "Aus zwei groben Winkeln werden feine, wenn man hin und zurück legt." : "Nach 360° geht alles wieder von vorne los. Genau das hilft hier.",
  });
}

export const schablone = raetselBlock("knobel-winkelfaecher", erzeuge);
