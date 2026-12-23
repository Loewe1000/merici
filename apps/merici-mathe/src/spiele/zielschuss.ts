// Baustein „Zielschuss“: eine Größe auf einer Skala treffen (Zahlenstrahl oder Winkel). Reine Logik ohne React, damit sie
// testbar ist. Oberfläche: ui/Zielschuss.tsx. Einzelspiele, die den Baustein nutzen: zahlenstrahl-zielschuss.ts,
// bruch-zielschuss.ts, winkel-schaetzmeister.ts, wurzel-zielschuss.ts.
//
// Ablauf einer Runde: Die Aufgabe nennt die Zielgröße (Text oder Formel). Das Kind tippt die Stelle an (oder dreht den
// Schenkel) und gibt den Schuss ab. Danach zeigt die App die richtige Stelle, den Abstand und Punkte nach Nähe
// (3, 2, 1 oder 0 Punkte). Geschafft heißt: in allen Runden zusammen mindestens `mindest` Punkte. Keine Uhr.

export type ZielArt = "strahl" | "winkel";

export interface Marke { wert: number; text: string }

/** Zoom für Strahl-Runden: Erst grob tippen, dann zeigt die App einen Ausschnitt der Breite `breite` mit feinerer Skala. */
export interface ZoomSpec {
  breite: number;
  /** Abstand der beschrifteten Marken im Ausschnitt */
  markenAbstand: number;
  /** Abstand der unbeschrifteten Striche im Ausschnitt */
  strichAbstand: number;
  text: (wert: number) => string;
  /** Plus/Minus-Schritte im Ausschnitt: klein, groß */
  schritt: [number, number];
}

export interface ZielRunde {
  art: ZielArt;
  /** Aufgabentext für das Kind; `$…$` darf Formeln enthalten */
  aufgabe: string;
  ziel: number;
  /** Beschriftung der richtigen Stelle nach dem Schuss (reiner Text, z. B. „730 000“) */
  zielText: string;
  /** sichtbarer Bereich (Winkel: 0 bis 360) */
  von: number;
  bis: number;
  marken: Marke[];
  striche: number[];
  /** Striche, die erst nach dem Schuss erscheinen (Kontrolle, sonst wäre es bloßes Abzählen) */
  stricheDanach?: number[];
  /** Plus/Minus-Schritte: klein, groß. Die kleine Schrittweite ist auch das Raster beim Antippen. */
  schritt: [number, number];
  /** größter Abstand für 3, 2 und 1 Punkt(e) */
  toleranz: [number, number, number];
  zoom?: ZoomSpec;
  /** Nachkommastellen bei der Abstandsangabe */
  stellen: number;
  /** „°“ bei Winkeln, sonst leer */
  einheit: string;
  /** Denkanstoß nach dem Schuss (mit Bezug zu den Zahlen der Aufgabe) */
  tipp: string;
  // nur Winkel
  /** Richtung des festen Schenkels in Grad (mathematisch, 0 = nach rechts, gegen den Uhrzeigersinn) */
  basis?: number;
  /** 1 = der bewegliche Schenkel dreht gegen den Uhrzeigersinn, −1 = im Uhrzeigersinn */
  drehsinn?: 1 | -1;
  hilfslinien?: Marke[];
  /** Winkel bis 180°: Der bewegliche Schenkel darf auf beiden Seiten des festen liegen (Winkel und Spiegelwert 360° minus Winkel zählen gleich) */
  spiegel?: boolean;
  // Bilder nach dem Schuss (Erklärung)
  /** so viele gleiche Teile zählt die Zeichnung ab, ab `von` (davor liegen `ganze` ganze Einheiten) */
  teilung?: { von: number; schritt: number; anzahl: number; ganze?: number };
  /** Nachbarmarken, zwischen denen das Ziel liegt: werden nach dem Schuss markiert */
  nachbarn?: [number, number];
  /** Quadrate k², n, (k+1)² zur Wurzel aus n */
  quadrate?: { k: number; n: number };
  /** Entscheidungsfrage vor dem Platzieren (nur Zoom-Runden): erzwingt die Probe mit einer Zwischenstelle */
  vorfrage?: Vorfrage;
}

export interface Vorfrage {
  /** Fragetext, `$…$` erlaubt */
  frage: string;
  /** richtige Antwort: ist die Zielgröße kleiner oder größer als die Zwischenstelle? */
  antwort: "kleiner" | "groesser";
  /** Rückmeldung bei richtiger Antwort, mit den Zahlen der Probe */
  richtig: string;
  /** Rückmeldung bei falscher Antwort (nennt die Probe, nicht die Antwort) */
  falsch: string;
  /** Zündcode vor dem Vergleich: die Probe selbst ausrechnen (Quadrat der Mitte) */
  code: { frage: string; wahl: string[]; loesung: string; hilfe: string };
}

// ---------- Zahlen und Zufall (ohne React) ----------

const SCHMAL = " ";

/** Zahl so zeigen wie die App: Komma, Minuszeichen, Tausender mit schmalem Abstand */
export function zahlText(n: number, stellen?: number): string {
  const s = stellen == null ? String(Math.round(n * 1e9) / 1e9) : n.toFixed(stellen);
  const [ganz, rest] = s.replace("-", "").split(".");
  const g = ganz.length > 3 ? ganz.replace(/\B(?=(\d{3})+(?!\d))/g, SCHMAL) : ganz;
  return (n < 0 ? "−" : "") + g + (rest ? "," + rest : "");
}

export type Zufall = () => number;

/** Zufall mit Startwert (für Tests); im Spiel reicht Math.random */
export function zufallsfolge(seed: number): Zufall {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ganzZwischen = (rnd: Zufall, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
export const waehle = <T>(rnd: Zufall, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
export function mische<T>(rnd: Zufall, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const sauber = (x: number) => Number(x.toFixed(9));

/** Werte von `von` bis `bis` im Abstand `abstand` (Vielfache von `abstand`) */
export function werteReihe(von: number, bis: number, abstand: number): number[] {
  const out: number[] = [];
  for (let k = Math.ceil(von / abstand - 1e-9); k * abstand <= bis + abstand * 1e-6; k++) out.push(sauber(k * abstand));
  return out;
}

export function reihe(von: number, bis: number, abstand: number, text: (w: number) => string): Marke[] {
  return werteReihe(von, bis, abstand).map((wert) => ({ wert, text: text(wert) }));
}

export const rastern = (x: number, raster: number) => sauber(Math.round(x / raster) * raster);
export const begrenzen = (x: number, von: number, bis: number) => Math.min(bis, Math.max(von, x));

// ---------- Auswertung ----------

export const MAX_PUNKTE = 3;
/** Geschafft: in allen Runden zusammen mindestens so viele Punkte (5 Runden, höchstens 15) */
export const MINDEST_PUNKTE = 9;
export const ZS_RUNDEN = 5;
/** Feinschritte (kleiner Schritt) je Runde. Mehr würden erlauben, die Stelle von 0 aus abzuzählen statt zu schätzen. */
export const FEINSCHRITTE = 3;

/** Fehler vor dem Start (Lupe, Zündcode, Vergleich). So viel, dass Raten mit Nachbessern nicht zum Ziel reicht. */
export const ABZUG = 2;
/** Punkte der Runde: Ein Fehler vor dem Start kostet `ABZUG` Punkte. */
export const rundenPunkte = (punkte: number, fehlerVorher: boolean) => Math.max(0, punkte - (fehlerVorher ? ABZUG : 0));

/** Gold in der Schatzkammer (nur Zahlenstrahl, zählt nicht für das Ziel): die letzte Truhe ist doppelt so viel wert */
export const muenzen = (punkte: number, letzte: boolean) => (punkte > MAX_PUNKTE ? 200 : [0, 20, 50, 100][punkte]) * (letzte ? 2 : 1);

/** Goldschuss (einmal je Spiel): Ein Volltreffer zählt doppelt, alles andere gibt 0 Punkte. */
export const goldPunkte = (punkte: number) => (punkte === MAX_PUNKTE ? 2 * MAX_PUNKTE : 0);

/** Winkel mit `spiegel`: ein Schenkel unterhalb des festen Schenkels (über 180° gemessen) zählt als 360° minus Wert */
export function wirksam(r: ZielRunde, tipp: number): number {
  return r.spiegel && tipp > 180 ? 360 - tipp : tipp;
}

export function bewerte(r: ZielRunde, tippRoh: number): { punkte: number; abstand: number } {
  const tipp = wirksam(r, tippRoh);
  const abstand = Math.abs(tipp - r.ziel);
  const e = 1e-9;
  const punkte = abstand <= r.toleranz[0] + e ? 3 : abstand <= r.toleranz[1] + e ? 2 : abstand <= r.toleranz[2] + e ? 1 : 0;
  return { punkte, abstand };
}

export const punkteWort = (p: number) => (p === 1 ? "1 Punkt" : `${p} Punkte`);

/** Angetippte Stelle auf dem Strahl. Der grobe Tipp vor dem Zoomen wird nicht gerastet: Sonst springt eine Stelle knapp vor
 *  einer Ausschnittsgrenze auf die Grenze und das Nachbarfenster öffnet sich. */
export function strahlTipp(x: number, raster: number, von: number, bis: number, grob: boolean): number {
  return begrenzen(grob ? x : rastern(x, raster), von, bis);
}

/** Linker Rand des Zoom-Ausschnitts, in dem `wert` liegt (Ausschnitte sind Vielfache der Breite ab `von`) */
export function ausschnittVon(wert: number, r: ZielRunde): number {
  const z = r.zoom;
  if (!z) return r.von;
  const k = Math.floor((wert - r.von) / z.breite + 1e-9);
  return begrenzen(sauber(r.von + k * z.breite), r.von, r.bis - z.breite);
}

export function zielImAusschnitt(r: ZielRunde, fv: number): boolean {
  const z = r.zoom;
  if (!z) return true;
  return r.ziel >= fv - 1e-9 && r.ziel <= fv + z.breite + 1e-9;
}

/** Abstand zum Ziel, gerundet wie angezeigt. Bild (Klammer) und Text nutzen denselben Wert. */
export function abstandGerundet(r: ZielRunde, tipp: number): number {
  const f = 10 ** r.stellen;
  return Math.round(Math.abs(wirksam(r, tipp) - r.ziel) * f + 1e-7) / f;
}

/** Wurzel-Runden mit Probe: passt die gewählte Lupe nicht, erklären diese Zeilen, warum (ohne die richtige zu nennen) */
export function lupeFalschText(r: ZielRunde, fv: number): string[] {
  const z = r.zoom;
  if (!z || zielImAusschnitt(r, fv)) return [];
  const term = r.zielText.split(" ≈")[0];
  const kopf = `Die Lupe passt nicht. ${term} liegt nicht zwischen ${z.text(fv)} und ${z.text(fv + z.breite)}.`;
  const n = r.quadrate?.n;
  if (n == null) return [kopf];
  if (term !== `√${n}`) return [kopf, `Schätze zuerst √${n}. Welche Quadratzahlen liegen neben ${n}?`];
  const zuGross = fv * fv > n;
  const g = zuGross ? fv : fv + z.breite;
  return [kopf, `${zahlText(g)}² = ${zahlText(g * g)}`, `Das ist ${zuGross ? "mehr" : "weniger"} als ${n}.`];
}

/** Rückmeldung nach dem Schuss, Zeile für Zeile (je Zeile ein kurzer Satz, mit Bezug zur Aufgabe).
 *  Die letzte Zeile ist immer der Denkanstoß der Runde. */
export function rueckmeldung(r: ZielRunde, tippRoh: number, punkte: number, fv?: number | null, abzug: boolean | "lupe" | "code" = false, gold = false): string[] {
  const tipp = wirksam(r, tippRoh);
  const zeilen: string[] = [];
  const betrag = abstandGerundet(r, tippRoh);
  const abw = tipp < r.ziel ? -betrag : betrag;
  const naehe = bewerte(r, tippRoh).punkte;
  const kopf = ["Leider daneben.", "Knapp daneben.", "Sehr nah!", abw === 0 ? "Voll getroffen!" : "Treffer!"][naehe];
  const sicher = rundenPunkte(naehe, !!abzug);
  if (gold) zeilen.push(sicher === MAX_PUNKTE ? `Goldschuss sitzt! ${punkteWort(goldPunkte(sicher))}.` : `Goldschuss nicht im Gold. 0 Punkte.`);
  else zeilen.push(`${kopf} ${punkteWort(sicher)}.`);
  if (abzug && punkte < naehe) {
    const was = abzug === "lupe" ? "Die erste Lupe passte nicht." : abzug === "code" ? "Der erste Zündcode war falsch." : "Die Probe war zuerst falsch.";
    zeilen.push(`${was} Das kostet ${punkteWort(ABZUG)}.`);
  }
  if (r.zoom && fv != null && !zielImAusschnitt(r, fv)) {
    const t = r.zoom.text;
    const richtig = ausschnittVon(r.ziel, r);
    zeilen.push(`Du hast von ${t(fv)} bis ${t(fv + r.zoom.breite)} gezoomt. Richtig war ${t(richtig)} bis ${t(richtig + r.zoom.breite)}.`);
  }
  if (abw === 0) {
    zeilen.push(r.art === "winkel" ? "Dein Winkel stimmt fast genau." : "Du lagst fast genau auf dem Ziel.");
  } else {
    const d = zahlText(Math.abs(abw), r.stellen) + r.einheit;
    if (r.art === "winkel") zeilen.push(`Dein Winkel misst ${zahlText(tipp)}°. Das ist ${d} ${abw > 0 ? "zu groß" : "zu klein"}.`);
    else zeilen.push(`Du lagst ${d} ${abw > 0 ? "zu weit rechts" : "zu weit links"}.`);
  }
  zeilen.push(r.tipp);
  return zeilen;
}

// ---------- Winkel ----------

export const norm360 = (x: number) => ((x % 360) + 360) % 360;

/**
 * Winkel (0 bis 360) des beweglichen Schenkels aus der Richtung (dx, dy) vom Scheitelpunkt zum Finger (dy zeigt nach unten).
 * `vorher`: bisheriger Winkel, damit der Schenkel beim Ziehen an 0° und 360° nicht überspringt.
 */
export function winkelAusRichtung(dx: number, dy: number, basis: number, drehsinn: 1 | -1, vorher: number | null): number {
  const theta = (Math.atan2(-dy, dx) * 180) / Math.PI;
  let w = norm360((theta - basis) * drehsinn);
  if (vorher != null) {
    if (vorher > 270 && w < 90) w = 360;
    else if (vorher < 90 && w > 270) w = 0;
  }
  return w;
}

// ---------- Prüfung einer Runde (für Tests) ----------

const GEDANKENSTRICH = /—| – |–/;

/** Liste von Problemen einer Runde; leer = in Ordnung */
export function pruefeRunde(r: ZielRunde): string[] {
  const p: string[] = [];
  const e = 1e-9;
  if (!(r.ziel >= r.von && r.ziel <= r.bis)) p.push("Ziel außerhalb der Skala");
  if (!(r.toleranz[0] > 0 && r.toleranz[0] < r.toleranz[1] && r.toleranz[1] < r.toleranz[2])) p.push("Toleranzen nicht aufsteigend");
  if (!(r.schritt[0] > 0 && r.schritt[0] < r.schritt[1])) p.push("Schritte nicht aufsteigend");
  const fein = r.zoom ? r.zoom.schritt : r.schritt;
  // Ein Treffer muss mit der Rastung möglich sein (halbe Rasterbreite höchstens die Treffer-Toleranz)
  if (fein[0] / 2 > r.toleranz[0] + e) p.push("Raster zu grob für volle Punkte");
  if (!r.aufgabe.trim() || !r.tipp.trim() || !r.zielText.trim()) p.push("Text fehlt");
  for (const t of [r.aufgabe, r.tipp, r.zielText]) if (GEDANKENSTRICH.test(t)) p.push(`Gedankenstrich in „${t}“`);
  for (const m of r.marken) if (m.wert < r.von - e || m.wert > r.bis + e) p.push("Marke außerhalb");
  if (r.zoom) {
    const z = r.zoom;
    const n = (r.bis - r.von) / z.breite;
    if (Math.abs(n - Math.round(n)) > 1e-6) p.push("Skala ist kein Vielfaches der Zoom-Breite");
    const fv = ausschnittVon(r.ziel, r);
    if (!zielImAusschnitt(r, fv)) p.push("Ziel liegt nicht in seinem Ausschnitt");
    const rest = (r.ziel - r.von) / z.breite;
    if (Math.abs(rest - Math.round(rest)) < 1e-6) p.push("Ziel liegt genau auf einer Ausschnittsgrenze");
    if (z.schritt[0] <= 0 || z.schritt[0] >= z.schritt[1]) p.push("Zoom-Schritte nicht aufsteigend");
    if (r.toleranz[2] >= z.breite / 2) p.push("Toleranz größer als der halbe Ausschnitt");
  }
  if (r.art === "winkel") {
    if (r.basis == null || r.drehsinn == null) p.push("Winkel ohne Lage");
    if (r.von !== 0 || r.bis !== 360) p.push("Winkelskala muss 0 bis 360 sein");
  }
  return p;
}

/** Längster Satz (Wörter) in einem Text, für die Altersregel der Texte */
export function laengsterSatz(text: string): number {
  return Math.max(...text.split(/[.!?]\s+|[.!?]$/).map((s) => s.trim().split(/\s+/).filter(Boolean).length));
}
