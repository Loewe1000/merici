// Brettart „hotel“: Hotel mit den Zimmern 1, 2, 3 … ohne Ende. Eine Durchsage „gerade · 2“ gilt für alle Gäste, deren Zimmernummer in diesem Augenblick
// passt. Bei zwei Reihen ziehen zwei volle Hotels (Rot und Blau) in ein leeres. Gerechnet wird mit den ersten tausend Zimmern.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import { faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";

/** belegt (X) oder frei (.), nach dem Vorlauf wiederholt sich der Rest */
export interface Zimmermuster { vorlauf: number; muster: string }
export interface HotelBrett {
  art: "hotel";
  /** Durchsagen „wer Rechnung“ */
  karten: string[];
  /** Plätze je Reihe */
  hoechstens: number;
  /** 2 = Rot und Blau */
  reihen: 1 | 2;
  /** Belegung am Anfang; fehlt = alles belegt */
  start?: Zimmermuster;
  /** Belegung am Ende; fehlt = alles belegt */
  ziel?: Zimmermuster;
}
export interface HotelStand { art: "hotel"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { hotel: HotelBrett }
  interface StandArten { hotel: HotelStand }
}

const BIS = 1000;
export const imMuster = (m: Zimmermuster | undefined, zimmer: number): boolean => !m || m.muster[zimmer <= m.vorlauf ? zimmer - 1 : m.vorlauf + ((zimmer - m.vorlauf - 1) % (m.muster.length - m.vorlauf))] === "X";
/** neues Zimmer nach einer Durchsage */
export function zieheUm(karte: string, zimmer: number): number {
  const [wer, was, zahl] = karte.split(" "), n = Number(zahl);
  if (wer !== "alle" && (wer === "gerade") !== (zimmer % 2 === 0)) return zimmer;
  return was === "+" ? zimmer + n : was === "−" ? zimmer - n : was === "·" ? zimmer * n : zimmer / n;
}
export type Umzugsfehler = { was: "doppelt" | "null"; /** nach dieser Durchsage, ab 0 */ nach: number; zimmer: number };
export interface Umzug { /** je Gast die Zimmer vor der ersten und nach jeder Durchsage, bis zum Fehler */ gaeste: number[][]; fehler: Umzugsfehler | null }
/** Umzug einer Farbe */
export function umzug(brett: HotelBrett, reihe: readonly number[], bis = BIS): Umzug {
  const gaeste = Array.from({ length: bis }, (_, i) => i + 1).filter((z) => imMuster(brett.start, z)).map((z) => [z]);
  for (let j = 0; j < reihe.length; j++) {
    const da = new Set<number>();
    let doppelt = Infinity, tief = Infinity;
    for (const g of gaeste) {
      const neu = zieheUm(brett.karten[reihe[j]], g[g.length - 1]);
      g.push(neu);
      if (neu < 1) tief = Math.min(tief, neu);
      if (da.has(neu)) doppelt = Math.min(doppelt, neu);
      da.add(neu);
    }
    if (tief < 1) return { gaeste, fehler: { was: "null", nach: j, zimmer: tief } };
    if (doppelt < Infinity) return { gaeste, fehler: { was: "doppelt", nach: j, zimmer: doppelt } };
  }
  return { gaeste, fehler: null };
}
/** Zimmer, bis zu denen das Ergebnis sicher stimmt */
const sicherBis = (brett: HotelBrett, reihe: readonly number[]) => BIS / 2 ** reihe.filter((k) => brett.karten[k].includes(":")).length - 12;
export interface Hotelergebnis { umzuege: Umzug[]; /** Farbe mit dem ersten Fehler */ farbe?: number; /** Rot und Blau im selben Zimmer */ beide?: number; /** kleinstes falsches Zimmer */ falsch?: { zimmer: number; belegt: boolean } }
export function hotelErgebnis(brett: HotelBrett, stand: HotelStand): Hotelergebnis {
  const umzuege = stand.faecher.map((r) => umzug(brett, r)), farbe = umzuege.findIndex((u) => u.fehler);
  if (farbe >= 0) return { umzuege, farbe };
  const ende = umzuege.map((u) => new Set(u.gaeste.map((g) => g[g.length - 1]))), bis = Math.min(...stand.faecher.map((r) => sicherBis(brett, r)));
  for (let z = 1; z <= bis; z++) if (ende.length > 1 && ende[0].has(z) && ende[1].has(z)) return { umzuege, beide: z };
  for (let z = 1; z <= bis; z++) { const belegt = ende.some((e) => e.has(z)); if (belegt !== imMuster(brett.ziel, z)) return { umzuege, falsch: { zimmer: z, belegt } }; }
  return { umzuege };
}
export const FARBEN = ["Rot", "Blau"];
const NACH = ["ersten", "zweiten", "dritten", "vierten"], DIE = ["erste", "zweite", "dritte", "vierte"];
const musterText = (m: Zimmermuster | undefined): string => { const da = Array.from({ length: 16 }, (_, i) => i + 1).filter((z) => imMuster(m, z)); return da.length === 16 ? "alle Zimmer belegt" : `belegt: ${da.join(", ")} …`; };

knobelArt("hotel", {
  leer: (b) => ({ art: "hotel", faecher: Array.from({ length: b.reihen }, () => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (b, s) => faecherPassen(s, b.reihen, b.karten.length, b.hoechstens),
  fehlt: (b, s) => (s.faecher.every((f) => !f.length) ? "Lege zuerst eine Durchsage." : b.reihen > 1 && s.faecher.some((f) => !f.length) ? `Für ${FARBEN[s.faecher.findIndex((f) => !f.length)]} liegt noch keine Durchsage.` : null),
  brettText: (b) => `Hotel mit Zimmern 1, 2, 3 … ohne Ende. ${b.reihen > 1 ? "Zwei volle Hotels (Rot und Blau) ziehen in ein leeres." : `Am Anfang ${musterText(b.start)}.`} Am Ende ${musterText(b.ziel)}. Durchsagen${b.reihen > 1 ? " je Farbe" : ""} (höchstens ${b.hoechstens}, der Reihe nach): ${b.karten.join("; ")}.`,
  standText: (b, s) => s.faecher.map((f, i) => `${b.reihen > 1 ? `${FARBEN[i]}: ` : ""}${f.map((k) => b.karten[k]).join(", ") || "leer"}`).join("; "),
  nachbarn: (b, l) => faecherNachbarn(l, b.karten.length, b.hoechstens),
  teile: faecherTeile,
  verraet: (b, l, tipp) => l.faecher.flat().every((k) => tipp.replace(/\u00a0/g, " ").includes(`„${b.karten[k]}“`)),
  maengel: (b) => b.karten.filter((k) => !/^(alle|gerade|ungerade) [+−·:] \d$/.test(k)).map((k) => `Hotel: Die Durchsage „${k}“ ist unbekannt.`),
});

knobelRegel("hotel.passt", (v: Versuch) => {
  if (v.brett.art !== "hotel" || v.stand.art !== "hotel") return "Das Hotel fehlt.";
  const b = v.brett, e = hotelErgebnis(b, v.stand), bei = b.reihen > 1 && e.farbe !== undefined ? `Bei ${FARBEN[e.farbe]} ` : "";
  if (e.farbe !== undefined) {
    const f = e.umzuege[e.farbe].fehler!;
    if (f.was === "null") return `${bei ? `${bei}schickt die` : "Die"} ${DIE[f.nach]} Durchsage ${bei ? "" : "schickt "}jemanden in Zimmer ${f.zimmer < 0 ? `−${-f.zimmer}` : f.zimmer}. Das gibt es nicht.`;
    return `${bei ? `${bei}wollen nach` : "Nach"} der ${NACH[f.nach]} Durchsage ${bei ? "" : "wollen "}zwei Gäste in Zimmer ${f.zimmer}.`;
  }
  if (e.beide !== undefined) return `Rot und Blau wollen beide in Zimmer ${e.beide}. Es passt nur einer hinein.`;
  if (e.falsch) return e.falsch.belegt ? `Am Ende ist Zimmer ${e.falsch.zimmer} belegt. Es sollte frei sein.` : `Am Ende ist Zimmer ${e.falsch.zimmer} frei. Es sollte belegt sein.`;
  return null;
});
