// Feldlinien (Format „feldlinien“): Prüfung der Lücke (gap: "feldlinien"), Lösung und Aufgabenbau.
// bild: richtiges Bild wählen · richtung: Richtungsmarken an markierten Feldlinien setzen · kompass: Nadeln in Feldrichtung drehen.
// Die Rückmeldung nennt den Grund (Richtung umgekehrt, andere Quelle, Nadel verkehrt herum) und die Regel der Quelle.
import type { FeldGap, FeldQuelle, GapInput, GapVerdict } from "../types";
import { feldLinien, feldWinkel, linienLaenge, linienMarke, nadelPlaetze } from "./feldGeo";
import { winkelAbstand } from "./pfeile";

type FeldInput = Extract<GapInput, { kind: "feldlinien" }>;

export function feldLeer(gap: FeldGap): FeldInput {
  return { kind: "feldlinien", index: null, richtung: (gap.markiert ?? []).map(() => 0), winkel: (gap.nadeln ?? []).map(() => null) };
}

export function feldSolution(gap: FeldGap): FeldInput {
  return {
    kind: "feldlinien",
    index: gap.modus === "bild" ? gap.richtig ?? 0 : null,
    richtung: gap.modus === "richtung" ? [...(gap.soll ?? [])] : (gap.markiert ?? []).map(() => 0),
    winkel: gap.modus === "kompass" ? [...(gap.sollWinkel ?? [])] : (gap.nadeln ?? []).map(() => null),
  };
}

/** Regeln für die Rückmeldung je Quelle */
export function feldRegel(q: FeldQuelle): string {
  switch (q.art) {
    case "stab": case "hufeisen": return "Außerhalb des Magneten verlaufen die Feldlinien vom Nordpol zum Südpol.";
    case "spule": return "Rechte-Hand-Regel für die Spule: Die Finger zeigen in die Stromrichtung, der Daumen zeigt zum Nordpol. Außen verlaufen die Feldlinien vom Nordpol zum Südpol.";
    case "paar": return q.mitte === "SN" || q.mitte === "NS"
      ? "Liegen sich ungleichnamige Pole gegenüber, laufen die Feldlinien vom Nordpol des einen Magneten zum Südpol des anderen. Die Magnete ziehen sich an."
      : "Liegen sich gleichnamige Pole gegenüber, laufen keine Feldlinien von einem Magneten zum anderen. Die Linien weichen einander aus. Die Magnete stoßen sich ab.";
    case "erde": return "Die Feldlinien laufen außen vom magnetischen Nordpol zum magnetischen Südpol. Der Nordpol der Erde ist ein magnetischer Südpol.";
    case "leiter": return "Rechte-Hand-Regel für den geraden Leiter: Der Daumen zeigt in die Stromrichtung, die Finger zeigen die Richtung der Feldlinien.";
    case "kondensator": return "Elektrische Feldlinien verlaufen von der positiven zur negativen Platte.";
    case "ladungen": return "Elektrische Feldlinien beginnen an positiven Ladungen und enden an negativen Ladungen.";
  }
}

/** Wer ist die Quelle (für den Lösungsweg „Bild 2 zeigt …“): Genitiv mit Artikel */
const QUELLE_GENITIV: Record<FeldQuelle["art"], string> = {
  stab: "eines Stabmagneten", hufeisen: "eines Hufeisenmagneten", spule: "einer Spule", erde: "der Erde", leiter: "eines geraden Leiters",
  kondensator: "eines Plattenkondensators", ladungen: "von Punktladungen", paar: "von zwei Magneten",
};
const POLE_MITTE: Record<"SN" | "NS" | "NN" | "SS", string> = {
  SN: "ein Südpol und ein Nordpol", NS: "ein Nordpol und ein Südpol", NN: "zwei Nordpole", SS: "zwei Südpole",
};

/** Regel des Blocks: eine Frage wird „So kommst du weiter“, eine Aussage die Regel (grüne Box); beides erst auf „Warum?“, nie im ersten Satz */
function regelFelder(regel: string): { next?: string; rule?: string } {
  return regel.trim().endsWith("?") ? { next: regel } : regel ? { rule: regel } : {};
}

export function checkFeldGap(gap: FeldGap, input: FeldInput): GapVerdict {
  if (gap.modus === "bild") {
    if (input.index === null) return { status: "empty" };
    if (input.index === gap.richtig) return { status: "ok" };
    const bilder = gap.bilder ?? [];
    const soll = bilder[gap.richtig ?? 0];
    const wahl = bilder[input.index];
    const nr = `Bild ${input.index + 1}`;
    const regel = gap.regel ?? (soll ? feldRegel(soll) : "");
    // zwei Magnete, aber andere Pole in der Mitte: der Blick geht auf die Mitte, nicht auf die Lösung
    if (soll && wahl && soll.art === "paar" && wahl.art === "paar" && wahl.mitte !== soll.mitte && !wahl.umgekehrt) {
      return { status: "error", message: "Stimmen die beiden Pole in der Mitte deines Bildes mit denen der beiden Magnete überein?", ...regelFelder(regel),
        short: `${nr}: In der Mitte liegen sich ${POLE_MITTE[wahl.mitte]} gegenüber.`, code: "feld.andere-quelle", tag: "andere Pole in der Mitte" };
    }
    // richtige Form, aber die Pfeile laufen andersherum (umgekehrt) oder die Richtung stimmt sonst nicht
    if (soll && wahl && wahl.art === soll.art) {
      return { status: "error", message: "Prüfe die Pfeile an den Linien: Wo beginnen die Feldlinien, und wohin zeigen die Pfeile?", ...regelFelder(regel),
        short: `${nr} hat die passende Form, aber die Pfeile laufen in die Gegenrichtung.`, code: "feld.richtung-umgekehrt", tag: "Richtung umgekehrt" };
    }
    return { status: "error", message: "Passt die Form der Feldlinien in deinem Bild zu dem, was die Aufgabe zeigt?", ...regelFelder(regel),
      short: wahl ? `${nr} zeigt die Feldlinien ${QUELLE_GENITIV[wahl.art]}.` : `${nr} passt nicht zur Aufgabe.`, code: "feld.andere-quelle", tag: "andere Quelle" };
  }
  if (gap.modus === "richtung") {
    const soll = gap.soll ?? [];
    if (input.richtung.every((r) => r === 0)) return { status: "empty" };
    if (input.richtung.some((r) => r === 0)) return { status: "remark", message: "Tippe noch alle Richtungsmarken an.", code: "feld.unfertig", tag: "Marke fehlt" };
    const falsch = soll.filter((s, i) => input.richtung[i] !== s).length;
    if (falsch === 0) return { status: "ok" };
    const regel = gap.regel ?? (gap.quelle ? feldRegel(gap.quelle) : "");
    // eine Meldung für jede Zahl falscher Marken: weder die Zahl noch „alle umgekehrt“ wird verraten
    return { status: "error", message: "Prüfe die Marken noch einmal: Wo beginnt die Feldlinie, und wohin zeigt der Pfeil dann?", ...regelFelder(regel),
      short: falsch === soll.length ? "Alle Pfeile zeigen gegen die Feldrichtung." : "Mindestens ein Pfeil zeigt gegen die Feldrichtung.",
      code: falsch === soll.length ? "feld.alle-umgekehrt" : "feld.richtung", tag: falsch === soll.length ? "alle umgekehrt" : "Richtung" };
  }
  // kompass
  const soll = gap.sollWinkel ?? [];
  if (input.winkel.every((w) => w === null)) return { status: "empty" };
  const offen = input.winkel.findIndex((w) => w === null);
  if (offen >= 0) return { status: "remark", message: `Nadel ${offen + 1} hast du noch nicht gedreht. Wohin zeigt die Feldlinie an ihrem Platz?`, code: "kompass.unfertig", tag: "Nadel fehlt" };
  const tol = gap.tol ?? 30;
  const regel = gap.regel ?? (gap.quelle ? feldRegel(gap.quelle) : "");
  for (let i = 0; i < soll.length; i++) {
    const d = winkelAbstand(input.winkel[i]!, soll[i]!);
    if (d <= tol) continue;
    if (d >= 180 - tol) {
      // ohne eigene Regel des Blocks bleibt die Regel der Nadel (Oberstufe) in der grünen Box
      const felder = gap.regel ? regelFelder(gap.regel) : { rule: `Der Nordpol der Nadel (rot) zeigt in Richtung der Feldlinien. ${regel}`.trim() };
      return { status: "error", message: `Nadel ${i + 1}: Welches Ende der Nadel zeigt bei dir in die Richtung der Feldlinie?`, ...felder,
        short: `Nadel ${i + 1} zeigt verkehrt herum.`, code: "kompass.umgekehrt", tag: "verkehrt herum" };
    }
    return { status: "error", message: `Nadel ${i + 1}: Wie verläuft die Feldlinie genau an dieser Stelle, und wie liegt die Nadel dazu?`, ...regelFelder(regel),
      short: `Nadel ${i + 1} liegt schräg zur Feldlinie.`, code: "kompass.richtung", tag: "Richtung" };
  }
  return { status: "ok" };
}

// ---------------------------------------------------------------------------
// Aufgabenbau

/** n Linien mit ausreichender Länge für Richtungsmarken; die Marken (Mitte der Linie) liegen mindestens 60 Einheiten auseinander */
export function waehleMarken(q: FeldQuelle, n: number): number[] {
  const linien = feldLinien(q);
  const gut = linien.map((l, i) => ({ i, len: linienLaenge(l.pts), m: linienMarke(l.pts) })).filter((x) => x.len >= 70);
  const gewaehlt: typeof gut = [];
  // von den längsten Linien aus nehmen, solange die Marke Platz hat; danach nach Linienindex sortiert (stabil)
  for (const x of [...gut].sort((a, b) => b.len - a.len || a.i - b.i)) {
    if (gewaehlt.length >= n) break;
    if (gewaehlt.every((y) => Math.hypot(x.m.x - y.m.x, x.m.y - y.m.y) >= 60)) gewaehlt.push(x);
  }
  return gewaehlt.map((x) => x.i).sort((a, b) => a - b);
}

/** Lücke „Richtung ergänzen“: soll folgt aus der Speicherrichtung der Linien */
export function richtungGap(q: FeldQuelle, anzahl = 3, regel?: string): FeldGap {
  const markiert = waehleMarken(q, anzahl);
  const linien = feldLinien(q);
  return { gap: "feldlinien", modus: "richtung", quelle: q, markiert, soll: markiert.map((i) => linien[i]!.dir), regel: regel ?? feldRegel(q) };
}

/** Lücke „Kompassnadeln drehen“: Nadelplätze der Quelle (erste n), Sollwinkel aus dem Feld */
export function kompassGap(q: FeldQuelle, plaetze?: [number, number][], regel?: string): FeldGap {
  const nadeln = (plaetze ?? nadelPlaetze(q)).map(([x, y]) => ({ x, y }));
  return { gap: "feldlinien", modus: "kompass", quelle: q, nadeln, sollWinkel: nadeln.map((p) => Math.round(feldWinkel(q, p.x, p.y))), tol: 30, regel: regel ?? feldRegel(q) };
}

/** Lücke „Bild wählen“ */
export function bildGap(bilder: (FeldQuelle & { umgekehrt?: boolean })[], richtig: number, regel?: string): FeldGap {
  return { gap: "feldlinien", modus: "bild", bilder, richtig, regel: regel ?? feldRegel(bilder[richtig]!) };
}
