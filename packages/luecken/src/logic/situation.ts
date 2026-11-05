// Situation (Einleitung) einer Aufgabe: reine Textsituationen stehen in der Karte von Schritt 1, ab Schritt 2 erinnert eine Kurzzeile daran.
import { type Content } from "@app/src/content";

/** Einleitung nur aus Text (keine Bilder, Tabellen, Simulationen): gehört in die Karte von Schritt 1 */
export function introInCard(intro: readonly Content[] | undefined): boolean {
  return !!intro?.length && intro.every((item) => item.t === "text");
}

const MAX = 110;

/**
 * Erster Satz des ersten Textes der Einleitung (nur der Text vor dem ersten Feld oder Baustein), höchstens etwa MAX Zeichen.
 * Leer, wenn die Einleitung mit keinem Text beginnt.
 */
export function situationLine(intro: readonly Content[] | undefined): string {
  const first = intro?.find((item) => item.t === "text");
  if (!first || first.t !== "text") return "";
  let raw = "";
  let cutOff = false;
  for (const part of first.parts) {
    if (typeof part !== "string") { cutOff = true; break; }
    raw += part;
  }
  raw = raw.replace(/\s+/g, " ").trim();
  // Formeln ($…$) maskieren, damit Satzende und Kürzen nie in einer Formel liegen
  const masked = raw.replace(/\$[^$]*\$/g, (m) => "x".repeat(m.length));
  // Satzende: Punkt, Ausrufe- oder Fragezeichen vor Großbuchstabe oder Textende
  const end = /[.!?](?=\s+[A-ZÄÖÜ„]|$)/.exec(masked);
  // ohne Satzende vor einem Baustein (Zahl, Formel, Feld) wäre die Zeile ein Bruchstück; „…:“ verweist auf Folgendes
  if (!end && cutOff) return "";
  let line = end ? raw.slice(0, end.index + 1) : raw;
  if (/:$/.test(line)) return "";
  if (line.length > MAX) {
    const cut = masked.lastIndexOf(" ", MAX);
    line = line.slice(0, cut > 40 ? cut : MAX).replace(/[,;:]$/, "") + " …";
    if ((line.match(/\$/g)?.length ?? 0) % 2) return "";
  }
  return line;
}
