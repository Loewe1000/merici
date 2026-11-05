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
    case "erde": return "Die Feldlinien laufen außen vom magnetischen Nordpol zum magnetischen Südpol. Der Nordpol der Erde ist ein magnetischer Südpol.";
    case "leiter": return "Rechte-Hand-Regel für den geraden Leiter: Der Daumen zeigt in die Stromrichtung, die Finger zeigen die Richtung der Feldlinien.";
    case "kondensator": return "Elektrische Feldlinien verlaufen von der positiven zur negativen Platte.";
    case "ladungen": return "Elektrische Feldlinien beginnen an positiven Ladungen und enden an negativen Ladungen.";
  }
}

export function checkFeldGap(gap: FeldGap, input: FeldInput): GapVerdict {
  if (gap.modus === "bild") {
    if (input.index === null) return { status: "empty" };
    if (input.index === gap.richtig) return { status: "ok" };
    const bilder = gap.bilder ?? [];
    const soll = bilder[gap.richtig ?? 0];
    const wahl = bilder[input.index];
    if (soll && wahl && wahl.art === soll.art && wahl.umgekehrt) {
      return { status: "error", message: `Die Form stimmt, aber die Pfeile zeigen in die falsche Richtung. ${gap.regel ?? feldRegel(soll)}`, code: "feld.richtung-umgekehrt", tag: "Richtung umgekehrt" };
    }
    if (soll && wahl && wahl.art === soll.art) {
      return { status: "error", message: `Die Form stimmt, aber die Richtung der Feldlinien nicht. ${gap.regel ?? feldRegel(soll)}`, code: "feld.richtung-umgekehrt", tag: "Richtung umgekehrt" };
    }
    return { status: "error", message: "Dieses Bild gehört zu einer anderen Quelle. Schau, wo die Feldlinien beginnen, enden und wie sie verlaufen.", code: "feld.andere-quelle", tag: "andere Quelle" };
  }
  if (gap.modus === "richtung") {
    const soll = gap.soll ?? [];
    if (input.richtung.every((r) => r === 0)) return { status: "empty" };
    if (input.richtung.some((r) => r === 0)) return { status: "remark", message: "Tippe noch alle Richtungsmarken an.", code: "feld.unfertig", tag: "Marke fehlt" };
    const falsch = soll.filter((s, i) => input.richtung[i] !== s).length;
    if (falsch === 0) return { status: "ok" };
    const regel = gap.regel ?? (gap.quelle ? feldRegel(gap.quelle) : "");
    if (falsch === soll.length) return { status: "error", message: `Alle Richtungen sind umgekehrt. ${regel}`.trim(), code: "feld.alle-umgekehrt", tag: "alle umgekehrt" };
    return { status: "error", message: `${falsch === 1 ? "An einer Feldlinie" : "An einigen Feldlinien"} stimmt die Richtung nicht. Feldlinien eines Bildes laufen gleichsinnig. ${regel}`.trim(), code: "feld.richtung", tag: "Richtung" };
  }
  // kompass
  const soll = gap.sollWinkel ?? [];
  if (input.winkel.every((w) => w === null)) return { status: "empty" };
  if (input.winkel.some((w) => w === null)) return { status: "remark", message: "Dreh noch alle Nadeln in die Feldrichtung.", code: "kompass.unfertig", tag: "Nadel fehlt" };
  const tol = gap.tol ?? 30;
  for (let i = 0; i < soll.length; i++) {
    const d = winkelAbstand(input.winkel[i]!, soll[i]!);
    if (d <= tol) continue;
    const wen = soll.length > 1 ? `Nadel ${i + 1}` : "Die Nadel";
    if (d >= 180 - tol) return { status: "error", message: `${wen} zeigt verkehrt herum. Der Nordpol der Nadel (rot) zeigt in Richtung der Feldlinien. ${gap.regel ?? (gap.quelle ? feldRegel(gap.quelle) : "")}`.trim(), code: "kompass.umgekehrt", tag: "verkehrt herum" };
    return { status: "error", message: `${wen} liegt nicht entlang der Feldlinie. Die Nadel richtet sich in Richtung des Feldes aus, also parallel zur Feldlinie an ihrem Ort.`, code: "kompass.richtung", tag: "Richtung" };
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
