// Ablesen statt Übernehmen: reine Rechnung, ohne Darstellung, läuft in Node.
//   1. Prüfung einer Ablesung gegen Sollwert und Toleranz (`pruefeAblesung`): nennt die Art des Fehlers, nie den Sollwert
//   2. Geometrie einer linearen Skala mit Lupe (`lupenFenster`, `lupeStriche`, `lupeX`), die Darstellung steht in ui/AbleseLupe.tsx
//   3. Kleinigkeiten: Rundung auf Skalenteile, Parallaxe, Toleranz je Niveau
// Die Striche kommen aus dem Baustein der Aufgabenwelt (content/physik/skalaGeo.ts), damit beide Skalen dasselbe meinen.
import { striche, type Strich } from "../../content/physik/skalaGeo";
import type { AblesArt } from "./typen";

export type { Strich } from "../../content/physik/skalaGeo";

/** Fehlerart einer falschen Ablesung (für Tests und für Anzeigen, die nach Art unterscheiden) */
export type AbleseFehler =
  | "keine-zahl"
  | "vorzeichen"
  | "durchmesser"
  | "halb"
  | "einheit-gross"
  | "einheit-klein"
  | "zaehler"
  | "etwas-gross"
  | "etwas-klein"
  | "weit-gross"
  | "weit-klein";

export interface AbleseUrteil {
  ok: boolean;
  /** nur bei ok = false */
  fehler?: AbleseFehler;
  /** genau getroffen (innerhalb eines Drittels der Toleranz), nur bei ok = true */
  genau?: boolean;
  /** kurze Rückmeldung für das Kind (Du-Form); enthält nie den Sollwert */
  hinweis: string;
}

/** Wert mit relativer Rundungsreserve gegen Gleitkomma-Reste (0,1 + 0,2) */
const EPS = 1e-9;

/** Wie nahe liegt `v` an einer Zehnerpotenz 10^k (k ≠ 0, |k| ≤ 3)? Liefert k oder null. */
function zehnerPotenz(verhaeltnis: number, spiel: number): number | null {
  if (!(verhaeltnis > 0)) return null;
  const l = Math.log10(verhaeltnis);
  const k = Math.round(l);
  if (k === 0 || Math.abs(k) > 3) return null;
  return Math.abs(l - k) <= spiel ? k : null;
}

/** Rückmeldung bei doppeltem oder halbem Wert: Von einer Skala ist nur die Rede, wo es eine gibt (nicht bei Ziffernanzeigen oder gerechneten Werten) */
const faktorZwei = (wie: "doppelt" | "halb", art: AblesArt): string => {
  const wert = `Dein Wert ist ungefähr ${wie} so groß`;
  if (art === "digital") return `${wert} wie die Zahl in der Anzeige. Lies die Anzeige neu ab.`;
  return art === "laenge" || art === "nonius" || art === "instrument" ? `${wert} wie die Stelle auf der Skala. Prüfe, wo du abgelesen hast.` : `${wert}. Prüfe, wo du abgelesen hast.`;
};

/**
 * Ablesung prüfen. `soll` und `tol` in derselben Einheit wie `eingabe` (SI oder Anzeige, gleichgültig). `art` bestimmt die Rückmeldungen:
 * „radius“ erkennt den Durchmesser, „zaehler“ meldet Zählfehler, „laenge“ und „allgemein“ nur Faktor und Richtung.
 * Liefert nie den Sollwert und keinen Abstand in Zahlen, nur die Art des Fehlers.
 */
export function pruefeAblesung(soll: number, tol: number, eingabe: number, art: AblesArt = "allgemein"): AbleseUrteil {
  if (typeof eingabe !== "number" || !Number.isFinite(eingabe)) return { ok: false, fehler: "keine-zahl", hinweis: "Trag eine Zahl ein, zum Beispiel 4,5." };
  const t = Math.max(0, tol);
  const abw = eingabe - soll;
  // relative Reserve nur gegen Gleitkomma-Reste (nicht absolut: bei kleinen SI-Werten wie Ladungen in C wäre sie sonst größer als die Toleranz)
  const reserve = EPS * Math.max(Math.abs(soll), t);
  if (Math.abs(abw) <= t + reserve) {
    return Math.abs(abw) <= t / 3 + reserve
      ? { ok: true, genau: true, hinweis: "Genau abgelesen." }
      : { ok: true, genau: false, hinweis: art === "instrument" || art === "perioden" || art === "digital" ? "Das passt. Mit genauem Hinsehen geht es noch genauer." : "Das geht noch genauer: Schau senkrecht auf die Skala." };
  }
  if (soll > 0 && eingabe < 0) return { ok: false, fehler: "vorzeichen", hinweis: art === "laenge" || art === "radius" || art === "nonius" ? "Hier liest du eine Länge ab, die Zahl ist positiv." : "Der Messwert ist hier positiv. Lass das Minuszeichen weg." };
  if (art === "zaehler") return { ok: false, fehler: "zaehler", hinweis: "Die Mitte ist die Ordnung 0. Zähle von dort nach außen bis zu der Stelle, an der du misst." };
  if (soll !== 0) {
    const v = eingabe / soll;
    const spiel = Math.min(0.15, 0.08 + t / Math.abs(soll));
    const k = zehnerPotenz(v, 0.1);
    if (k !== null) return { ok: false, fehler: k > 0 ? "einheit-gross" : "einheit-klein", hinweis: `Prüfe die Einheit: Dein Wert ist ungefähr um den Faktor ${10 ** Math.abs(k)} ${k > 0 ? "zu groß" : "zu klein"}.` };
    if (Math.abs(v / 2 - 1) <= spiel) return { ok: false, fehler: "durchmesser", hinweis: art === "radius" ? "Du hast wahrscheinlich den Durchmesser statt des Radius eingetragen." : art === "perioden" ? "Dein Wert ist ungefähr doppelt so groß. Hast du durch die Zahl der Perioden geteilt?" : faktorZwei("doppelt", art) };
    if (Math.abs(v * 2 - 1) <= spiel) return { ok: false, fehler: "halb", hinweis: art === "radius" ? "Dein Wert ist ungefähr halb so groß wie der Radius. Prüfe, ob du den Radius schon halbiert hast." : faktorZwei("halb", art) };
  }
  const gross = abw > 0;
  // Ziffernanzeige: Die Toleranz ist kaum größer als eine Ziffer, „weit daneben“ erst ab 5 % Abweichung
  const weitAb = art === "digital" ? Math.max(3 * t, 0.05 * Math.abs(soll)) : 3 * t;
  const genauer: Record<AblesArt, string> = {
    laenge: "Schau genau von vorn auf die Skala.", radius: "Schau genau von vorn auf die Skala.", allgemein: "Schau genau hin, wo du abliest.",
    nonius: "Welcher Strich des Nonius liegt genau in einer Linie mit einem Strich der Hauptskala?", zaehler: "Zähle noch einmal.",
    perioden: "Lies über mehrere Perioden ab und teile durch ihre Zahl.", instrument: "Zähle die Teilstriche genau und beachte den Messbereich.",
    digital: "Lies alle Ziffern der Anzeige noch einmal, auch die letzte.",
  };
  const weit: Record<AblesArt, string> = {
    laenge: "Schau, wo die Marke die Skala trifft.", radius: "Schau, wo der Strahl die Skala trifft.", allgemein: "Schau, wo du abliest.",
    nonius: "Lies zuerst die ganzen Millimeter links vom Nullstrich des Nonius ab.", zaehler: "Zähle noch einmal von der Mitte aus.",
    perioden: "Zähle die Kästchen für eine Periode und beachte die Zeit je Kästchen.", instrument: "Beachte den Messbereich und den Wert eines Teilstrichs.",
    digital: "Lies die Anzeige neu ab und beachte Komma und Einheit.",
  };
  if (Math.abs(abw) <= weitAb + reserve) return { ok: false, fehler: gross ? "etwas-gross" : "etwas-klein", hinweis: `Etwas zu ${gross ? "groß" : "klein"}. ${genauer[art]}` };
  return { ok: false, fehler: gross ? "weit-gross" : "weit-klein", hinweis: `Das liegt weit daneben (zu ${gross ? "groß" : "klein"}). ${weit[art]}` };
}

/** Ob jemand nach `fehlversuche` Fehlversuchen an derselben Einstellung den Lupen-Tipp bekommt (der Sollwert bleibt verborgen) */
export const lupenTipp = (fehlversuche: number, art: AblesArt = "laenge"): string | null => (fehlversuche >= 3 && (art === "laenge" || art === "radius" || art === "nonius") ? "Die Lupe zeigt die Stelle." : null);

// ---------------------------------------------------------------------------------------------------------------------------------
// Rechnen an der Skala

const clean = (v: number) => Number(v.toPrecision(12));

/** Wert auf ganze Skalenteile gerundet (Ablesung an einer Skala mit Teilung `teil`) */
export const aufSkala = (wert: number, teil: number): number => clean(Math.round(wert / teil) * teil);

/** Scheinbare Verschiebung durch Parallaxe: Das Lineal steht um `abstand` vor dem Objekt, der Blick fällt um `winkelGrad` schräg ein */
export const parallaxe = (abstand: number, winkelGrad: number): number => abstand * Math.tan((winkelGrad * Math.PI) / 180);

export type AbleseNiveau = "grundlegend" | "erhoeht";

/** Toleranz einer Ablesung aus dem Skalenteil: grundlegend 1 Teil, erhöht ein halbes Teil (Ablesen zwischen den Strichen), mindestens `min` */
export const tolFuer = (skalenteil: number, niveau: AbleseNiveau = "grundlegend", min = 0): number => Math.max(min, niveau === "erhoeht" ? skalenteil / 2 : skalenteil);

// ---------------------------------------------------------------------------------------------------------------------------------
// Lupe: ein Fenster auf eine lineare Skala (Werte in Anzeigeeinheit, z. B. cm; Teilung z. B. 0,1 cm = 1 mm)

export interface LupenFenster { von: number; bis: number }

/**
 * Fenster der Breite `breite`, das `marke` mittig zeigt, aber nicht über die Skala `[skalaVon, skalaBis]` hinausragt.
 * Liegt die Marke außerhalb der Skala, zeigt das Fenster den nächsten Rand. Die Fenstergrenzen liegen auf ganzen Skalenteilen `teil`.
 */
export function lupenFenster(marke: number, breite: number, skalaVon: number, skalaBis: number, teil: number): LupenFenster {
  const b = Math.min(breite, skalaBis - skalaVon);
  let von = marke - b / 2;
  von = Math.max(skalaVon, Math.min(skalaBis - b, von));
  von = aufSkala(von - skalaVon, teil) + skalaVon;
  von = Math.max(skalaVon, Math.min(skalaBis - b, von));
  return { von: clean(von), bis: clean(von + b) };
}

/** Striche im Fenster (groß = Zahl, mittel = halbe Zahl, klein = Teilung); `zahlenJe` Teile je Zahl (mm-Teilung in cm: 10) */
export function lupeStriche(f: LupenFenster, teil: number, zahlenJe: number, skalaVon = f.von): Strich[] {
  // Raster an der Skala ausrichten, nicht am Fenster: i zählt ab skalaVon, damit „gross“ immer auf ganze Zahlen fällt
  const ersterIdx = Math.ceil((f.von - skalaVon) / teil - 1e-9);
  const letzterIdx = Math.floor((f.bis - skalaVon) / teil + 1e-9);
  const alle = striche(skalaVon, clean(skalaVon + letzterIdx * teil), teil, zahlenJe);
  return alle.filter((s) => s.i >= ersterIdx);
}

/** x-Lage (0 bis `breite`) eines Wertes im Fenster; außerhalb liegende Werte liefern Zahlen außerhalb von 0 bis `breite` */
export const lupeX = (wert: number, f: LupenFenster, breite: number): number => ((wert - f.von) / (f.bis - f.von)) * breite;

/** Liegt der Wert im Fenster? */
export const imFenster = (wert: number, f: LupenFenster): boolean => {
  // Reserve relativ zur Fensterbreite: absolut wäre sie bei sehr kleinen Größen (Q in C) größer als die Skala
  const reserve = EPS * (f.bis - f.von);
  return wert >= f.von - reserve && wert <= f.bis + reserve;
};
