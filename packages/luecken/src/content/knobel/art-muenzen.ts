// Brettart „muenzen“: Münzen aus dem Geldbeutel in einen oder zwei Automaten werfen. Jeder gibt den Rest in möglichst wenigen Münzen zurück.
import { knobelArt } from "./arten";
import { draussen, faecherNachbarn, faecherPassen, faecherTeile, istFaecher } from "./verteilen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface MuenzBrett {
  art: "muenzen";
  /** Geldbeutel in Cent */
  muenzen: number[];
  /** ware = was der Automat verkauft (zugleich sein Bild), preis in Cent */
  automaten: { ware: "Saft" | "Brezeln"; preis: number }[];
  /** höchstens so viele Münzen je Automat */
  schlitze: number;
}
export interface MuenzStand { art: "muenzen"; faecher: number[][] }
declare module "./typen" {
  interface BrettArten { muenzen: MuenzBrett }
  interface StandArten { muenzen: MuenzStand }
}

const SORTEN = [200, 100, 50, 20, 10, 5];
/** Betrag in möglichst wenigen Münzen, von groß nach klein */
export function wechselgeld(cent: number): number[] {
  const raus: number[] = [];
  for (const s of SORTEN) while (cent >= s) { raus.push(s); cent -= s; }
  return raus;
}
/** „1,65 €“, „2 €“ */
export const euro = (cent: number): string => (cent % 100 === 0 ? `${cent / 100} €` : `${(cent / 100).toFixed(2).replace(".", ",")} €`);
/** „2 €“, „50 Cent“ */
export const muenze = (cent: number): string => (cent >= 100 ? `${cent / 100} €` : `${cent} Cent`);

export interface Bezahlung { eingeworfen: number; preis: number; /** null = es ist zu wenig */ zurueck: number[] | null }
export const bezahlungen = (brett: MuenzBrett, stand: MuenzStand): Bezahlung[] => brett.automaten.map(({ preis }, i) => {
  const eingeworfen = stand.faecher[i].reduce((summe, k) => summe + brett.muenzen[k], 0);
  return { eingeworfen, preis, zurueck: eingeworfen < preis ? null : wechselgeld(eingeworfen - preis) };
});

knobelArt("muenzen", {
  leer: (brett) => ({ art: "muenzen", faecher: brett.automaten.map(() => []) }),
  istStand: (w) => istFaecher(w.faecher),
  passt: (brett, s) => faecherPassen(s, brett.automaten.length, brett.muenzen.length, brett.schlitze),
  fehlt: (brett, s) => { const leer = s.faecher.filter((f) => !f.length).length; return !leer ? null : leer === brett.automaten.length ? "Wirf zuerst Münzen ein." : "Ein Automat ist noch leer."; },
  brettText: (brett) => `Geldbeutel: ${brett.muenzen.map(muenze).join(", ")}. ${brett.automaten.map((a) => `Automat mit ${a.ware} für ${euro(a.preis)}`).join(", ")}, je höchstens ${brett.schlitze} Münzen.`,
  standText: (brett, s) => s.faecher.map((f, i) => `${brett.automaten[i].ware}: ${f.map((k) => muenze(brett.muenzen[k])).join(" + ") || "nichts"}`).join(" / "),
  nachbarn: (brett, l) => faecherNachbarn(l, brett.muenzen.length, brett.schlitze),
  teile: faecherTeile,
});

const zahlung = (v: Versuch): Bezahlung[] => (v.brett.art === "muenzen" && v.stand.art === "muenzen" ? bezahlungen(v.brett, v.stand) : []);
/** Zahl der Münzen nach dem Bezahlen; null, solange ein Automat zu wenig hat */
knobelMessung("muenzen.danach", (v) => {
  const z = zahlung(v);
  if (v.brett.art !== "muenzen" || v.stand.art !== "muenzen" || z.some((b) => !b.zurueck)) return null;
  return draussen(v.stand, v.brett.muenzen.length).length + z.reduce((n, b) => n + b.zurueck!.length, 0);
});
/** Überall ist genug eingeworfen */
knobelRegel("muenzen.bezahlt", (v) => {
  const z = zahlung(v), i = z.findIndex((b) => !b.zurueck);
  if (i < 0 || v.brett.art !== "muenzen") return null;
  const verb = z[i].eingeworfen === 100 ? "ist" : "sind";
  return `${z.length > 1 ? `Bei ${v.brett.automaten[i].ware === "Saft" ? "Saft" : "den Brezeln"} ${verb} ${euro(z[i].eingeworfen)} eingeworfen.` : `Eingeworfen ${verb} ${euro(z[i].eingeworfen)}.`} Der Automat braucht ${euro(z[i].preis)}.`;
});
/** Mindestens ein Automat hat mehr bekommen als nötig (für den Satz nach dem Lösen) */
knobelRegel("muenzen.zuviel", (v) => (zahlung(v).some((b) => b.zurueck?.length) ? null : "Überall ist passend bezahlt."));
