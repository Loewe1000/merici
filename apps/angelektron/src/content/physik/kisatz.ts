// KI-Freitext mit Satz (A „Sag es in einem Satz“, B „Wo ist die Energie geblieben?“): Prüfung der Lücke (läuft synchron und liest nur das Urteil
// `ruling` der Eingabe), Eingaben aus den Satzbausteinen (Rückfall ohne KI) und Musterlösung. Wie das Urteil bei Freitext entsteht (Browser-Vorfilter,
// Server, KI), regelt ui/kisatzResolve.ts; der Vergleich mit der Musterlösung steht in satz-wissen.ts.
import type { GapInput, GapVerdict, KisatzGap } from "../types";
import { merkmaleAusWahl, musterWahl, rulingAusMerkmalen, satzAusWahl, type SatzRuling, type Wahl } from "./satz-wissen";

type KisatzInput = Extract<GapInput, { kind: "kisatz" }>;

export const TEXT_UNKLAR = "Ich konnte deinen Satz gerade nicht lesen. Stell ihn mit den Satzbausteinen zusammen.";
export const TEXT_FALSCH_SATZ = "Das passt noch nicht zur Aufgabe.";

/** Urteil zur Eingabe: das gespeicherte; fehlt es, aus den vollständig gewählten Satzbausteinen; sonst null */
export function urteilDerSatzEingabe(node: KisatzGap, input: KisatzInput): SatzRuling | null {
  if (input.ruling) return input.ruling;
  if (input.wahl) {
    const merkmale = merkmaleAusWahl(node.aufgabe, input.wahl);
    if (merkmale) return rulingAusMerkmalen(node.aufgabe, merkmale, "auswahl");
  }
  return null;
}

export function checkKisatz(node: KisatzGap, input: GapInput): GapVerdict {
  if (input.kind !== "kisatz") return { status: "error" };
  const ruling = urteilDerSatzEingabe(node, input);
  const hatWahl = !!input.wahl && input.wahl.some((w) => w !== null);
  if (!ruling && !input.text.trim() && !hatWahl) return { status: "empty" };
  if (!ruling) return { status: "empty", message: input.wahl ? "Fülle alle Lücken im Satz." : undefined };
  // richtig, aber mit Hinweis (Wortwahl „Man sagt: elektrische Energie.“, „Er macht außerdem …“)
  if (ruling.v === "richtig") return { status: "ok", ...(ruling.text ? { note: ruling.text } : {}) };
  if (ruling.v === "falsch") return { status: "error", message: ruling.text ?? TEXT_FALSCH_SATZ };
  // unklar: nichts gewertet, kein Versuch; das Kind bekommt gleich den Rückfall mit den Satzbausteinen
  return { status: "open", message: TEXT_UNKLAR };
}

/** Eingabe, die eine (teilweise) Wahl der Satzbausteine ergibt; Urteil sofort, sobald alle Lücken gefüllt sind (Quelle „auswahl“) */
export function wahlEingabe(node: KisatzGap, wahl: Wahl): KisatzInput {
  const merkmale = merkmaleAusWahl(node.aufgabe, wahl);
  return {
    kind: "kisatz",
    text: satzAusWahl(node.aufgabe, wahl),
    wahl,
    ...(merkmale ? { ruling: rulingAusMerkmalen(node.aufgabe, merkmale, "auswahl") } : {}),
  };
}

/** Musterlösung („Lösung zeigen“, Selbsttests): die richtigen Bausteine */
export function kisatzLoesung(node: KisatzGap): KisatzInput {
  return wahlEingabe(node, musterWahl(node.aufgabe));
}
