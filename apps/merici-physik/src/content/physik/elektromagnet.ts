// Elektromagnet (Format „elektromagnet“, Klasse 5): Physik, Prüfung der Lücke (gap: "elektromagnet"), Leer- und Lösungseingabe, Text.
// Spule mit Eisenkern (an- und abwählbar), 1 bis 3 Batterien, Schalter und Büroklammern. Die Zahl der angezogenen Büroklammern wird
// qualitativ gerechnet: Sie wächst mit der Zahl der Windungen und der Zahl der Batterien (mehr Strom), mit Eisenkern ist sie viel größer, bei
// offenem Schalter fließt kein Strom und es hängt nichts. Die Kinder sehen die Büroklammern und zählen; geprüft wird ein Bereich, nie ein Pixel.
import type { ElektromagnetGap, ElektromagnetRegler, ElektromagnetSzene, GapInput, GapVerdict } from "../types";

type EmInput = Extract<GapInput, { kind: "elektromagnet" }>;

export const WINDUNGEN = [50, 100, 150, 200, 250, 300, 350, 400] as const;
export const W_MIN = 50, W_MAX = 400, W_SCHRITT = 50;
export const B_MIN = 1, B_MAX = 3;
/** Höchstzahl der Büroklammern, die überhaupt angezogen werden können (so viele liegen bereit) */
export const KLAMMERN_MAX = 12;

/** Zahl der angezogenen Büroklammern: mit Eisenkern Windungen mal Batterien, ohne Kern nur ein Viertel davon; Schalter offen = 0 */
export function klammern(windungen: number, batterien: number, kern: boolean, an: boolean): number {
  if (!an) return 0;
  const stark = (windungen * batterien) / 100;
  return Math.min(KLAMMERN_MAX, kern ? Math.round(stark) : Math.floor(stark / 4));
}

export const anStart = (szene: ElektromagnetSzene) => szene.an ?? true;

/** Die Werte, die gerade gelten (nicht verstellte Werte fallen auf die Startwerte der Szene zurück) */
export function werte(szene: ElektromagnetSzene, input: EmInput | null) {
  return {
    windungen: input?.windungen ?? szene.windungen,
    batterien: input?.batterien ?? szene.batterien,
    kern: input?.kern ?? szene.kern,
    an: input?.an ?? anStart(szene),
  };
}

export function klammernFuer(szene: ElektromagnetSzene, input: EmInput | null): number {
  const w = werte(szene, input);
  return klammern(w.windungen, w.batterien, w.kern, w.an);
}

export const elektromagnetLeer = (): EmInput => ({ kind: "elektromagnet", windungen: null, batterien: null, kern: null, an: null, antwort: null });

/** Wer darf verstellt werden (Standard bei „einstellen“: alles außer dem Schalter, bei „aus“ nur der Schalter) */
export function reglerVon(gap: ElektromagnetGap): ElektromagnetRegler[] {
  if (gap.modus === "ablesen") return [];
  return gap.regler ?? (gap.ziel === "aus" ? ["schalter"] : ["windungen", "batterien", "kern", "schalter"]);
}

/** Alle Einstellungen, die das Ziel erfüllen (mindestens n Klammern, Grenzen und Kern beachtet) */
function loesungen(gap: ElektromagnetGap): { windungen: number; batterien: number; kern: boolean }[] {
  const n = gap.n ?? 1;
  const regler = reglerVon(gap);
  const out: { windungen: number; batterien: number; kern: boolean }[] = [];
  const start = gap.szene;
  for (const w of regler.includes("windungen") ? WINDUNGEN : [start.windungen]) {
    if (gap.maxWindungen !== undefined && w > gap.maxWindungen) continue;
    for (let b = B_MIN; b <= B_MAX; b++) {
      if (!regler.includes("batterien") && b !== start.batterien) continue;
      if (gap.maxBatterien !== undefined && b > gap.maxBatterien) continue;
      for (const kern of [true, false]) {
        if (!regler.includes("kern") && kern !== start.kern) continue;
        if (gap.kern !== undefined && kern !== gap.kern) continue;
        if (klammern(w, b, kern, true) >= n) out.push({ windungen: w, batterien: b, kern });
      }
    }
  }
  return out;
}

/** Eine Einstellung, die das Ziel erfüllt: mit möglichst wenig Windungen und Batterien */
export function einstellungFuer(gap: ElektromagnetGap) {
  const alle = loesungen(gap).sort((a, c) => a.windungen * a.batterien - c.windungen * c.batterien || a.windungen - c.windungen);
  return alle[0] ?? null;
}

export function elektromagnetSolution(gap: ElektromagnetGap): EmInput {
  if (gap.modus === "ablesen") return { ...elektromagnetLeer(), antwort: klammernFuer(gap.szene, null) };
  if (gap.ziel === "aus") return { ...elektromagnetLeer(), an: false };
  const e = einstellungFuer(gap);
  return { kind: "elektromagnet", windungen: e?.windungen ?? null, batterien: e?.batterien ?? null, kern: e?.kern ?? null, an: true, antwort: null };
}

const kurz = (n: number) => String(n);
const wort = (n: number, eins: string, viele: string) => (n === 1 ? eins : viele);

export function checkElektromagnetGap(gap: ElektromagnetGap, input: EmInput): GapVerdict {
  const fehler = (v: { message: string; code: string; tag: string }): GapVerdict => ({ status: "error", ...v });
  if (gap.modus === "ablesen") {
    if (input.antwort === null) return { status: "empty" };
    const soll = klammernFuer(gap.szene, null);
    if (input.antwort === soll) return { status: "ok" };
    return input.antwort > soll
      ? fehler({ message: "Zähle noch einmal nach. Zählst du nur die Büroklammern, die wirklich am Elektromagneten hängen?", code: "elektromagnet.zu-viele-gezaehlt", tag: "zu viele Büroklammern gezählt" })
      : fehler({ message: "Zähle noch einmal nach. Hängen auch Büroklammern an anderen Büroklammern?", code: "elektromagnet.zu-wenige-gezaehlt", tag: "zu wenige Büroklammern gezählt" });
  }
  const sz = gap.szene;
  if (input.windungen === null && input.batterien === null && input.kern === null && input.an === null) return { status: "empty" };
  const w = werte(sz, input);
  const k = klammern(w.windungen, w.batterien, w.kern, w.an);
  if (gap.ziel === "aus") {
    return !w.an && k === 0
      ? { status: "ok" }
      : fehler({ message: "Hängen noch Büroklammern am Elektromagneten? Was braucht eine Spule, damit sie ein Magnet ist?", code: "elektromagnet.noch-an", tag: "Strom noch an" });
  }
  const n = gap.n ?? 1;
  if (!w.an) {
    return fehler({ message: "Fließt Strom, wenn der Schalter offen ist? Was braucht die Spule, damit sie eine Büroklammer hält?", code: "elektromagnet.schalter-offen", tag: "Schalter offen" });
  }
  if (gap.maxWindungen !== undefined && w.windungen > gap.maxWindungen) {
    return fehler({ message: `Du darfst höchstens ${kurz(gap.maxWindungen)} Windungen nehmen. Wie könntest du den Elektromagneten sonst noch stärker machen?`, code: "elektromagnet.zu-viele-windungen", tag: "zu viele Windungen" });
  }
  if (gap.maxBatterien !== undefined && w.batterien > gap.maxBatterien) {
    return fehler({ message: `Du darfst höchstens ${kurz(gap.maxBatterien)} ${wort(gap.maxBatterien, "Batterie", "Batterien")} nehmen. Wie könntest du den Elektromagneten sonst noch stärker machen?`, code: "elektromagnet.zu-viele-batterien", tag: "zu viele Batterien" });
  }
  if (gap.kern !== undefined && w.kern !== gap.kern) {
    return gap.kern
      ? fehler({ message: "Schau noch einmal in die Aufgabe. Soll die Spule mit oder ohne Eisenkern arbeiten?", code: "elektromagnet.kern-fehlt", tag: "Eisenkern fehlt" })
      : fehler({ message: "Schau noch einmal in die Aufgabe. Soll die Spule mit oder ohne Eisenkern arbeiten?", code: "elektromagnet.kern-nicht-erlaubt", tag: "Eisenkern nicht erlaubt" });
  }
  if (k >= n) return { status: "ok" };
  const regler = reglerVon(gap);
  // Denkanstoß als Frage: nennt weder die Zahl der Klammern noch die Mittel, die den Magneten stärker machen
  const message = k === 0 ? "Der Elektromagnet hält noch keine Büroklammer. Was könntest du ändern, damit er stärker wird?" : "Die Büroklammern am Elektromagneten reichen noch nicht. Was könntest du ändern, damit er stärker wird?";
  return !w.kern && gap.kern !== false && regler.includes("kern")
    ? fehler({ message, code: "elektromagnet.ohne-kern", tag: "ohne Eisenkern zu schwach" })
    : fehler({ message, code: "elektromagnet.zu-schwach", tag: "Elektromagnet zu schwach" });
}

/** Satz zu den Einstellungen für Text und Protokoll */
const einstellText = (w: { windungen: number; batterien: number; kern: boolean; an: boolean }) =>
  `${w.windungen} Windungen, ${w.batterien} ${wort(w.batterien, "Batterie", "Batterien")}, ${w.kern ? "mit" : "ohne"} Eisenkern, Schalter ${w.an ? "geschlossen" : "offen"}`;

/** Text der Aufgabe (Lehrkraft, KI, Protokoll); mark umschließt eine Antwort */
export function elektromagnetText(c: { draw?: ElektromagnetGap; szene?: ElektromagnetSzene; regler?: ElektromagnetRegler[] }, mark: (answer: string) => string): string {
  const basis = "Elektromagnet-Szene (Spule, Eisenkern, Batterien, Schalter, Büroklammern)";
  const g = c.draw;
  if (g) {
    const start = einstellText(werte(g.szene, null));
    if (g.modus === "ablesen") return `${basis}: Zahl der hängenden Büroklammern ablesen (${start}); ${mark(String(klammernFuer(g.szene, null)))}`;
    if (g.ziel === "aus") return `${basis}: Elektromagnet ausschalten, bis alle Büroklammern abfallen (Start: ${start}); ${mark("Schalter offen")}`;
    const grenzen = [
      g.maxWindungen !== undefined ? `höchstens ${g.maxWindungen} Windungen` : null,
      g.maxBatterien !== undefined ? `höchstens ${g.maxBatterien} ${wort(g.maxBatterien, "Batterie", "Batterien")}` : null,
      g.kern === true ? "mit Eisenkern" : g.kern === false ? "ohne Eisenkern" : null,
    ].filter((x): x is string => !!x);
    const e = einstellungFuer(g);
    return `${basis}: so einstellen, dass mindestens ${g.n ?? 1} ${wort(g.n ?? 1, "Büroklammer", "Büroklammern")} hängen${grenzen.length ? ` (${grenzen.join(", ")})` : ""} (Start: ${start}); ${mark(e ? einstellText({ ...e, an: true }) : "keine Lösung")}`;
  }
  const s = c.szene;
  return s ? `${basis}: Versuch zum Ausprobieren (Start: ${einstellText(werte(s, null))})` : basis;
}

/** Eingabetext (Lehrkraft-Auswertung) */
export function elektromagnetEingabeText(gap: ElektromagnetGap, input: EmInput): string | null {
  if (gap.modus === "ablesen") return input.antwort === null ? null : `${input.antwort} ${wort(input.antwort, "Büroklammer", "Büroklammern")} abgelesen`;
  if (input.windungen === null && input.batterien === null && input.kern === null && input.an === null) return null;
  return einstellText(werte(gap.szene, input));
}
