// „Rad-Rennen“ (Kl. 10, Kap. 4 Kreisberechnungen): Ein Rad rollt eine Strecke ab. Das Kind bestimmt Radius oder Umdrehungen so,
// dass das Rad genau am Ziel stehen bleibt. Die App zeigt das Rollen und meldet die Abweichung. Rein rechnerisch (ohne React).
//   Stufe 1: Radius gegeben, Umdrehungen gesucht (ganze Zahl).
//   Stufe 2: Umdrehungen gegeben, Radius gesucht.
//   Stufe 3: Zwei Räder auf einer Achse (drehen sich gleich oft): das große Rad rollt die erste Bahn, das kleine soll auf der
//            zweiten Bahn gleichzeitig ankommen. Gesucht: der Radius des kleinen Rades.
export type RadStufe = 1 | 2 | 3;

export const RAD_RUNDEN = 5;
export const RAD_FEHLER = 2;

export interface RadRunde {
  stufe: RadStufe;
  /** gesuchte Größe: Umdrehungen oder Radius (cm) */
  gesucht: "umdrehungen" | "radius";
  /** Radius des (ersten) Rades in cm, falls gegeben */
  r: number | null;
  /** Umdrehungen, falls gegeben */
  n: number | null;
  /** Zielstrecke in m (Bahn 1) */
  s: number;
  /** nur Stufe 3: Radius des großen Rades (cm) und Zielstrecke der zweiten Bahn (m) */
  r1: number | null;
  s2: number | null;
  /** die richtige Lösung (für Tests und die Rückmeldung nach dem Erfolg) */
  loesung: number;
}

export const umfangM = (rCm: number) => (2 * Math.PI * rCm) / 100;
/** Strecke in m, die ein Rad mit Radius rCm bei n Umdrehungen rollt */
export const rollstrecke = (rCm: number, n: number) => umfangM(rCm) * n;

const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const rund2 = (x: number) => Math.round(x * 100) / 100;

export function radRunde(stufe: RadStufe, rnd: () => number = Math.random): RadRunde {
  if (stufe === 1) {
    const r = ganz(rnd, 4, 10) * 5;
    const n = ganz(rnd, 3, 14);
    return { stufe, gesucht: "umdrehungen", r, n: null, s: rund2(rollstrecke(r, n)), r1: null, s2: null, loesung: n };
  }
  if (stufe === 2) {
    const n = ganz(rnd, 3, 12);
    const r = ganz(rnd, 12, 60);
    return { stufe, gesucht: "radius", r: null, n, s: rund2(rollstrecke(r, n)), r1: null, s2: null, loesung: r };
  }
  const r1 = ganz(rnd, 5, 10) * 5;
  const r2 = ganz(rnd, 6, r1 - 4);
  const n = ganz(rnd, 4, 10);
  return { stufe, gesucht: "radius", r: null, n: null, s: rund2(rollstrecke(r1, n)), r1, s2: rund2(rollstrecke(r2, n)), loesung: r2 };
}

export interface RadErgebnis {
  /** Strecke, die das Rad des Kindes zurücklegt (m); Stufe 3: Bahn 2 */
  strecke: number;
  /** Zielstrecke (m) */
  ziel: number;
  /** Umdrehungen, die das Rad dabei macht */
  umdrehungen: number;
  /** Abweichung in m (positiv: zu weit) */
  abweichung: number;
  ok: boolean;
}

/** Eingabe des Kindes (Umdrehungen bei Stufe 1, sonst Radius in cm) auswerten */
export function radErgebnis(r: RadRunde, eingabe: number): RadErgebnis {
  let strecke: number, ziel: number, umdr: number;
  if (r.stufe === 1) { strecke = rollstrecke(r.r ?? 0, eingabe); ziel = r.s; umdr = eingabe; }
  else if (r.stufe === 2) { strecke = rollstrecke(eingabe, r.n ?? 0); ziel = r.s; umdr = r.n ?? 0; }
  else {
    // beide Räder drehen sich gleich oft; die Umdrehungen ergeben sich aus dem großen Rad auf Bahn 1
    umdr = r.s / umfangM(r.r1 ?? 1);
    strecke = rollstrecke(eingabe, umdr);
    ziel = r.s2 ?? 0;
  }
  const abweichung = strecke - ziel;
  return { strecke, ziel, umdrehungen: umdr, abweichung, ok: Math.abs(abweichung) <= Math.max(0.01 * ziel, 0.02) };
}

/** Ist die Eingabe überhaupt sinnvoll (positive Zahl, nicht absurd groß)? Sonst Hinweis, sonst null. */
export function radEingabeFehler(r: RadRunde, eingabe: number | null): string | null {
  if (eingabe == null) return r.gesucht === "umdrehungen" ? "Gib die Zahl der Umdrehungen ein." : "Gib den Radius in cm ein.";
  if (r.gesucht === "umdrehungen" && !Number.isInteger(eingabe)) return "Das Rad soll am Ziel mit einer ganzen Umdrehung enden. Die Zahl der Umdrehungen ist hier ganz.";
  if (eingabe <= 0) return "Das Rad muss sich drehen und einen Radius haben. Gib eine Zahl größer als 0 ein.";
  if (r.gesucht === "radius" && eingabe > 200) return "So ein großes Rad ist kein Fahrrad. Der Radius steht in Zentimetern.";
  if (r.gesucht === "umdrehungen" && eingabe > 1000) return "So oft dreht sich das Rad nicht. Prüfe die Einheiten.";
  return null;
}


/** Hinweis nach einem Fehlversuch: Denkanstoß mit den Zahlen der Aufgabe, ohne das Ergebnis zu nennen */
export function radHinweis(r: RadRunde, e: RadErgebnis): string {
  // unter 1 m auf Zentimeter genau, sonst stünde bei knappen Fehlversuchen „0 m“ da
  const grobM = (x: number) => String(Math.abs(x) < 1 ? Math.round(Math.abs(x) * 100) / 100 : Math.round(Math.abs(x) * 10) / 10).replace(".", ",");
  const wo = e.abweichung > 0 ? `etwa ${grobM(e.abweichung)} m hinter dem Ziel` : `etwa ${grobM(e.abweichung)} m vor dem Ziel`;
  const quotient = e.strecke / e.ziel;
  let ursache = "";
  if (Math.abs(quotient - 2) < 0.06) ursache = r.stufe === 1 ? " Hast du für eine Umdrehung den ganzen Umfang des Rades genommen?" : " Gibst du den Radius an und nicht den Durchmesser?";
  else if (Math.abs(quotient - 0.5) < 0.03) ursache = r.stufe === 1 ? " Hast du den Umfang richtig berechnet?" : " Gibst du den Radius an und nicht den Durchmesser?";
  else if (Math.abs(quotient - 100) < 3 || Math.abs(quotient - 0.01) < 0.0004) ursache = " Achte auf die Einheiten: Der Radius steht in cm, die Strecke in m.";
  else if (r.stufe === 3 && Math.abs(quotient - 1) > 0.01) ursache = " Wie oft dreht sich das große Rad?";
  else ursache = r.stufe === 1 ? " Wie oft passt der Umfang in die Strecke?" : " Wie weit rollt eine Umdrehung, wenn du die Umdrehungen kennst?";
  return `Dein Rad bleibt ${wo} stehen.${ursache}`;
}
