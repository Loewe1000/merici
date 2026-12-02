// „Erst vermuten, dann beobachten“ (fachneutral, Mathe und Physik): baut die Schritte einer Aufgabe aus Vermutung, optionalem Versuch und Erklärung.
// 1. Vermutung: Auswahl ohne Wertung (choice free); jede Wahl ist richtig, sie steuert nur, welcher Erklär-Schritt folgt.
// 2. Versuch (optional): ein Schritt mit eigener Lücke, z. B. eine Szene, in der das Kind selbst ausprobiert.
// 3. Erklärung: zwei bedingte Schritte (showIf) mit derselben Beobachtung und derselben Erklär-Frage; der eine lobt die richtige Vermutung,
//    der andere nennt als „Überraschung“, was stattdessen passiert. Bewertet wird nur die Erklärung (und der Versuch).
import type { Content, Step } from "@app/src/content/types";

export interface VorhersageSpec {
  /** Frage der Vermutung, z. B. „Was passiert mit dem Schatten, wenn die Lampe näher rückt?“ */
  frage: string;
  /** Bild der Ausgangslage (ohne Lücken) */
  situation?: Content[];
  /** mögliche Vermutungen in natürlicher Reihenfolge (nicht gemischt) */
  vermutungen: string[];
  /** Index der Vermutung, die im Versuch eintritt */
  richtig: number;
  /** optionaler Versuch-Schritt mit eigener Lücke (wird vor der Erklärung gezeigt) */
  versuch?: Step;
  /** was man im Versuch sieht, als Satz („Der Schatten wird größer.“) */
  beobachtung: string;
  /** Bild der Beobachtung (ohne Lücken), steht über der Erklär-Frage */
  beobachtungBild?: Content[];
  /** Erklär-Frage („Warum ist das so?“) */
  warum: string;
  /** Lücke der Erklärung, meist eine Auswahl mit Gründen */
  erklaerung: Content;
  hint: string;
  explanation: string;
}

/** Schritte der Aufgabe; ab = Nummer des Vermutungs-Schritts in der ganzen Aufgabe (Standard 0, wenn nichts davor steht) */
export function vorhersageSchritte(spec: VorhersageSpec, ab = 0): Step[] {
  const vermutung: Step = {
    instruction: `Vermute zuerst: ${spec.frage}`,
    content: [...(spec.situation ?? []), { t: "choice", options: spec.vermutungen, answer: [spec.richtig], free: true }],
    hint: "Denk an ähnliche Versuche. Was hast du dabei beobachtet?",
    explanation: "Der Versuch im nächsten Schritt zeigt, was wirklich passiert.",
  };
  const andere = spec.vermutungen.map((_, i) => i).filter((i) => i !== spec.richtig);
  const bild = spec.beobachtungBild ?? [];
  const erklaer = (instruction: string, equals: number[]): Step => ({
    instruction,
    showIf: { step: ab, equals },
    content: [...bild, spec.erklaerung],
    hint: spec.hint,
    explanation: spec.explanation,
  });
  return [
    vermutung,
    ...(spec.versuch ? [spec.versuch] : []),
    erklaer(`Gut vermutet: ${spec.beobachtung} ${spec.warum}`, [spec.richtig]),
    erklaer(`Überraschung: ${spec.beobachtung} ${spec.warum}`, andere),
  ];
}
