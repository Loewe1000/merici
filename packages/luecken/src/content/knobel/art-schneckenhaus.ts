// Brettart „schneckenhaus“: rechtwinklige Dreiecke rund um einen Punkt M. Jedes liegt an der letzten Seite an und macht die nächste länger oder kürzer.
// Gerechnet wird exakt: Jeder Faktor ist √2^zwei · √3^drei. Ohne ziel soll sich der Kranz schließen.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import { draussen, faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";

/** „30+“: Winkel in M 30°, die nächste Seite ist die lange (1 : cos), „30-“ die kurze (cos). 90 = rechter Winkel in M: „90+“ mal √3, „90-“ durch √3, „90=“ gleich lang */
export type DreieckCode = keyof typeof DREIECKE;
export const DREIECKE = {
  "30+": { grad: 30, zwei: 2, drei: -1, faktor: "2/√3", rechnung: "1 : cos(30°)" }, "30-": { grad: 30, zwei: -2, drei: 1, faktor: "√3/2", rechnung: "cos(30°)" },
  "45+": { grad: 45, zwei: 1, drei: 0, faktor: "√2", rechnung: "1 : cos(45°)" }, "45-": { grad: 45, zwei: -1, drei: 0, faktor: "1/√2", rechnung: "cos(45°)" },
  "60+": { grad: 60, zwei: 2, drei: 0, faktor: "2", rechnung: "1 : cos(60°)" }, "60-": { grad: 60, zwei: -2, drei: 0, faktor: "1/2", rechnung: "cos(60°)" },
  "90+": { grad: 90, zwei: 0, drei: 1, faktor: "√3", rechnung: "tan(60°)" }, "90-": { grad: 90, zwei: 0, drei: -1, faktor: "1/√3", rechnung: "tan(30°)" },
  "90=": { grad: 90, zwei: 0, drei: 0, faktor: "1", rechnung: "tan(45°)" },
} as const;
export type Laenge = readonly [zwei: number, drei: number];

export interface SchneckenhausBrett {
  art: "schneckenhaus";
  karten: DreieckCode[];
  /** so viele Mittelpunkte; bei zwei müssen alle Karten liegen */
  kraenze: 1 | 2;
  /** so lang soll die letzte Seite im Vergleich zur ersten sein: √2^zwei · √3^drei; fehlt = gleich lang */
  ziel?: Laenge;
}
export interface SchneckenhausStand { art: "schneckenhaus"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { schneckenhaus: SchneckenhausBrett }
  interface StandArten { schneckenhaus: SchneckenhausStand }
}
export const lang = ([zwei, drei]: Laenge): number => 2 ** (zwei / 2) * 3 ** (drei / 2);
/** Winkelsumme und Länge der letzten Seite */
export function kranz(b: SchneckenhausBrett, fach: readonly number[]): { grad: number; ende: Laenge } {
  return fach.reduce<{ grad: number; ende: Laenge }>(({ grad, ende: [p, q] }, k) => { const d = DREIECKE[b.karten[k]]; return { grad: grad + d.grad, ende: [p + d.zwei, q + d.drei] }; }, { grad: 0, ende: [0, 0] });
}
/** „√3 ≈ 1,73“ oder „etwa 4,62“; kurze Wurzeln exakt, sonst gerundet */
export function laengeText(l: Laenge): string {
  const wert = lang(l), quadrat = 2 ** l[0] * 3 ** l[1], rund = formatNumber(Math.round(wert * 100) / 100);
  return Number.isInteger(wert) ? String(wert) : [2, 3, 6].includes(quadrat) ? `√${quadrat} ≈ ${rund}` : `etwa ${rund}`;
}
const ZIEL: Record<string, string> = { "2,0": "doppelt so lang", "-2,0": "halb so lang", "0,2": "dreimal so lang", "0,-2": "ein Drittel so lang", "4,0": "viermal so lang", "-4,0": "ein Viertel so lang", "0,0": "gleich lang" };
export const zielText = (z: Laenge = [0, 0]): string => ZIEL[z.join(",")] ?? `${laengeText(z)}-mal so lang`;
const kartenText = (c: DreieckCode): string => { const d = DREIECKE[c]; return `${d.grad}°, nächste Seite ${c.endsWith("+") ? "länger" : c.endsWith("-") ? "kürzer" : "gleich lang"} (mal ${d.faktor})`; };

knobelArt("schneckenhaus", {
  leer: (b) => ({ art: "schneckenhaus", faecher: Array.from({ length: b.kraenze }, () => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, b.kraenze, b.karten.length),
  fehlt: (b, s) => {
    const rest = draussen(s, b.karten.length).length;
    return rest === b.karten.length ? "Leg zuerst ein Dreieck." : b.kraenze > 1 && rest ? (rest === 1 ? "Es ist noch 1 Karte übrig." : `Es sind noch ${rest} Karten übrig.`) : null;
  },
  brettText: (b) => `Karten mit rechtwinkligen Dreiecken: ${b.karten.map(kartenText).join("; ")}. ${b.kraenze > 1 ? "Zwei Mittelpunkte, alle Karten liegen." : `Gesucht: 360° und die letzte Seite ${zielText(b.ziel)} wie die erste.`}`,
  standText: (b, s) => s.faecher.map((f) => f.map((k) => b.karten[k]).join(" ") || "leer").join(" / "),
  nachbarn: (b, l) => faecherNachbarn(l, b.karten.length),
  teile: faecherTeile,
});

/** Jeder Kranz ergibt 360° und hat die gesuchte letzte Seite; stellen = [[Kranz]] */
knobelRegel("schneckenhaus.schliesst", (v: Versuch) => {
  const b = v.brett as SchneckenhausBrett, alle = (v.stand as SchneckenhausStand).faecher.map((f) => kranz(b, f)), soll = b.ziel ?? [0, 0], vor = (i: number) => (b.kraenze > 1 ? `Kranz ${i + 1}: ` : "");
  const schief = alle.findIndex((k) => k.grad !== 360);
  if (schief >= 0) return { text: `${vor(schief)}${b.kraenze > 1 ? "Die" : "Deine"} Winkel ergeben ${alle[schief].grad}°. Eine Runde hat 360°.`, stellen: [[schief]] };
  const i = alle.findIndex(({ ende: [p, q] }) => p !== soll[0] || q !== soll[1]);
  if (i < 0) return null;
  const { ende } = alle[i], wie = ZIEL[ende.join(",")] ?? `${laengeText(ende)}-mal so lang`;
  return { text: `${vor(i)}Die letzte Seite ist ${wie === "gleich lang" ? "gleich lang wie die erste" : `${wie} wie die erste`}. Gesucht ist ${zielText(soll)}.`.replace("ist gleich lang wie die erste", "ist so lang wie die erste"), stellen: [[i]] };
});
