// „Kind über alle Fächer“: Zahlen und Sätze, die Bildschirm (KindGesamt.tsx) und PDF (server/kennzahlen/druck-daten.ts) gleich zeigen. Ohne React.
import type { KindGesamt } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import { wocheLaeuft } from "./text";

export interface Kachel { zahl: string; von?: string; label: string; klein: string }

export const SICHER_SATZ = "„Sicher“ heißt: Die letzten Aufgaben dieser Übung auf der Zielstufe hat das Kind fast alle geschafft, so wie es auch der Lernstand im Fach zeigt.";
export const NICHT_UEBERALL_SATZ = "Nicht in allen Fächern verknüpft: Hinweise über mehrere Fächer entfallen.";
export const UNSICHER_SATZ = "Seit dem Beginn des Schuljahres keine Anmeldung: Die Klassenzugehörigkeit kann veraltet sein.";
export const nurFachKindSatz = (fach: string): string => `Wir kennen dieses Kind nur in ${fachName(fach)}. Es ist noch nicht mit seinen anderen Fächern verbunden, deshalb fehlen Zahlen aus den anderen Fächern.`;

export function kindAuswertung(k: KindGesamt) {
  const mitDaten = k.faecher.flatMap((f) => (f.kennzahlen ? [{ fach: f.fach, kennzahlen: f.kennzahlen }] : []));
  const aktiveNamen = k.faecher.filter((f) => f.zustand === "aktiv").map((f) => fachName(f.fach));
  const ohneKonten = k.faecher.filter((f) => !f.kennzahlen && f.status !== "nicht-erreichbar").map((f) => fachName(f.fach));
  // Hausaufgaben: Kachel und Tabelle rechnen aus denselben Spalten (pünktlich, spät, versäumt; offene stehen daneben)
  const haSumme = (feld: "puenktlich" | "spaet" | "versaeumt" | "laufend") => mitDaten.reduce((n, f) => n + f.kennzahlen.hausaufgaben[feld], 0);
  const abgelaufen = haSumme("puenktlich") + haSumme("spaet") + haSumme("versaeumt");
  const hausaufgaben = (): Kachel => {
    const label = "Hausaufgaben pünktlich";
    const kachel = (puenktlich: number, von: number, klein: string, keine: string): Kachel => (von > 0 ? { zahl: String(puenktlich), von: `von ${von}`, label, klein } : { zahl: "0", label, klein: keine });
    if (mitDaten.length === 0) return kachel(k.kacheln.hausaufgaben.puenktlich, k.kacheln.hausaufgaben.faellig, "von den fälligen Hausaufgaben", "keine fällig");
    return kachel(haSumme("puenktlich"), abgelaufen, `von ${abgelaufen} Hausaufgaben, deren Frist vorbei ist${haSumme("laufend") > 0 ? ` (${haSumme("laufend")} noch offen)` : ""}`, "keine abgelaufen");
  };
  const kacheln: Kachel[] = [
    { zahl: String(k.kacheln.aufgabenJahr), label: "Aufgaben im Schuljahr", klein: `davon ${k.kacheln.aufgaben4Wochen} in den letzten 4 Wochen` },
    { zahl: String(k.kacheln.aktiveTage28), label: "Übungstage in 28 Tagen", klein: "alle Fächer zusammen, jeder Tag einmal" },
    { zahl: String(k.kacheln.aktiveWochen), von: "von 12", label: "Wochen mit Übung", klein: "in den letzten 12 Wochen" },
    {
      zahl: String(k.kacheln.aktiveFaecher), von: `von ${Math.max(k.kacheln.eingesetzteFaecher, k.faecher.length)}`, label: "Fächer aktiv",
      klein: `${aktiveNamen.length > 0 ? aktiveNamen.join(", ") : "kein Fach aktiv"}${ohneKonten.length > 0 ? `. ${ohneKonten.join(", ")}: kein Konto gefunden` : ""}`,
    },
    hausaufgaben(),
    ...(k.kacheln.kursLevel > 0 ? [{ zahl: String(k.kacheln.kursLevel), label: "Kurs-Level gelöst", klein: "getrennt von den Aufgaben" }] : []),
  ];
  // Stärken und Lücken je Fach ohne die Themen, die schon in einem Gesprächsanlass stehen (sonst stünde „Kette für den Körper“ zweimal da)
  const schonGenannt = (thema: string) => k.hinweise.some((h) => h.text.includes(thema));
  const staerkenLuecken = mitDaten
    .map((f) => ({ fach: f.fach, sicher: f.kennzahlen.staerken.filter((t) => !schonGenannt(t)), offen: f.kennzahlen.luecken.filter((t) => !schonGenannt(t)) }))
    .filter((z) => z.sicher.length + z.offen.length > 0)
    .map((z) => ({ fach: z.fach, text: [z.sicher.length > 0 ? `sicher in ${z.sicher.join(", ")}` : "", z.offen.length > 0 ? `noch offen: ${z.offen.join(", ")}` : ""].filter(Boolean).join(". ") }));
  const letzte = k.verlauf[k.verlauf.length - 1];
  return {
    mitDaten, haSumme, kacheln, staerkenLuecken,
    /** höchstens fünf, die auf dem Bildschirm und im PDF stehen */
    ansprechen: k.hinweise.filter((h) => !h.positiv).slice(0, 5),
    laeuftGut: k.hinweise.filter((h) => h.positiv),
    verlaufLaeuft: !!letzte && wocheLaeuft(letzte.ab, k.heute),
    verlaufMax: Math.max(5, ...k.verlauf.flatMap((w) => mitDaten.map((f) => w.tage[f.fach] ?? 0))),
    verlaufLegende: {
      ferien: k.verlauf.some((w) => w.ferien && Object.values(w.tage).every((t) => t === 0)),
      leer: k.verlauf.some((w) => !w.ferien && mitDaten.some((f) => (w.tage[f.fach] ?? 0) === 0)),
    },
  };
}

/** Karte eines Fachs: Zeilen „Bezeichnung, Wert“; leer, wenn das Fach keine Zahlen liefert oder nicht im Einsatz ist */
export function fachWerte(f: KindGesamt["faecher"][number]): [string, string][] {
  const k = f.kennzahlen;
  if (!k || f.zustand === "nicht-im-einsatz") return [];
  return [
    ["Aufgaben zugewiesen", String(k.aufgaben.zugewiesen)],
    ["Aufgaben selbst gewählt", String(k.aufgaben.frei)],
    ...(k.lerneinheiten.kursLevel > 0 || k.kurse ? [["Kurs-Level", k.kurse?.levelGesamt != null ? `${k.kurse.levelGeloest} von ${k.kurse.levelGesamt}` : String(k.lerneinheiten.kursLevel)] as [string, string]] : []),
    ["Wochenziel diese Woche", k.wochenziel.ziel > 0 ? `${k.wochenziel.erreicht} von ${k.wochenziel.ziel} Übungstagen` : "keines"],
    ...(k.wochenziel.serie > 1 ? [["Serie", `${k.wochenziel.serie} Wochen`] as [string, string]] : []),
  ];
}
export const fachOhneZahlen = (f: KindGesamt["faecher"][number]): string =>
  f.status === "ok" || f.status === "keine-daten" ? `Kein Konto gefunden. Falls das Kind in ${fachName(f.fach)} übt, könnte es dort unter anderem Namen angemeldet sein.` : "Zahlen fehlen.";
