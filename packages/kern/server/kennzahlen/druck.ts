// Druck der Verwaltung und der Ansichten „Alle Fächer“ als PDF (Typst, packages/kern/typst/uebersicht-*.typ): Begrenzung der gleichzeitigen Läufe, Lauf mit
// Zeitlimit (typst-lauf.ts: eigenes Verzeichnis, immer gelöscht) und die Antwort ohne Zwischenspeicher. Was auf dem Papier steht, baut druck-daten.ts.
import type { Context } from "hono";
import { HttpError } from "../errors.ts";
import { typstPdf } from "../typst-lauf.ts";

export type DruckVorlage = "bogen" | "elternabend" | "ansicht";

/** 60 Bögen brauchen je nach Server einige Sekunden */
const FRIST_MS = 40_000;
const MAX_PARALLEL = 2;
let laufend = 0;

export async function druckPdf(vorlage: DruckVorlage, daten: unknown): Promise<Buffer> {
  if (laufend >= MAX_PARALLEL) throw new HttpError(503, "Gerade entstehen schon andere PDFs. Bitte gleich noch einmal drucken.", { code: "ueberlastet" });
  laufend++;
  try {
    return await typstPdf({
      kennung: "uebersichtdruck", vorlagen: [`uebersicht-${vorlage}.typ`, "uebersicht-basis.typ"], daten, fristMs: FRIST_MS,
      texte: {
        fehlt: "Das Drucken ist auf diesem Server nicht eingerichtet (Typst fehlt).", fehler: "Das PDF konnte nicht erstellt werden. Bitte später noch einmal versuchen.",
        zuLang: "Das PDF hat zu lange gebraucht. Bitte noch einmal versuchen, bei vielen Bögen mit weniger Kindern.",
      },
    });
  } finally {
    laufend--;
  }
}

/** `datei` nennt nie ein Kind (druckDatei) */
export const pdfAntwort = (c: Context, pdf: Buffer, datei: string): Response =>
  c.body(new Uint8Array(pdf), 200, { "Content-Type": "application/pdf", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": `inline; filename="${datei}"` });
