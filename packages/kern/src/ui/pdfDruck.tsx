// Drucken über ein PDF vom Server (Druck der Verwaltung und der Ansichten „Alle Fächer“), Muster wie beim Gesprächsbogen im Fach (lernstand/TalkSheet.tsx):
// Das PDF geht in einem neuen Tab auf, gedruckt oder gesichert wird dort. Safari erlaubt den Tab nur direkt beim Klick, deshalb öffnet er sich sofort und
// bekommt das PDF später. Ohne Tab (Sperre) wird die Datei heruntergeladen. In der installierten App auf iPad und iPhone gibt es keine Tabs und keinen
// Zurück-Knopf: Dort bleibt die Seite stehen, und ein zweiter Knopf öffnet das Teilen-Menü des Geräts mit „Drucken“ und „In Dateien sichern“.
import { useState, type ReactNode } from "react";
import { userHeaders } from "../api-basis";
import "./pdfDruck.css";

export const PDF_WIRD_ERSTELLT = "PDF wird erstellt …";
const BLOB_MS = 10 * 60_000;

interface FertigesPdf { url: string; datei: File; wie: "tab" | "datei" | "app"; knopf: string; /** die Angaben, aus denen es entstand */ stand: string }

/** Vom Home-Bildschirm geöffnete App auf iPad und iPhone (das Feld gibt es nur dort) */
const alsIosApp = (): boolean => (navigator as { standalone?: boolean }).standalone === true;

async function holePdf(adresse: string, body: string): Promise<File> {
  const antwort = await fetch(adresse, {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { Accept: "application/pdf", "Content-Type": "application/json", ...userHeaders() }, body,
  }).catch(() => { throw new Error("Keine Verbindung zum Server. Bitte später noch einmal drucken."); });
  if (!antwort.ok) {
    const text = await antwort.json().then((d: { error?: unknown }) => (typeof d.error === "string" ? d.error : ""), () => "");
    throw new Error(text || `Das PDF konnte nicht erstellt werden (Fehler ${antwort.status}).`);
  }
  const name = /filename="([^"]+)"/.exec(antwort.headers.get("Content-Disposition") ?? "")?.[1] ?? "Druck.pdf";
  return new File([await antwort.arrayBuffer()], name, { type: "application/pdf" });
}

function ladeHerunter(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
}

/**
 * `angaben` liefert je Knopf, was jetzt gedruckt würde (Körper der Anfrage). Angeboten wird ein fertiges PDF nur, solange das noch dasselbe ist: Nach einem Wechsel
 * zum nächsten Kind oder einer Änderung am Text gäbe die Seite sonst den Bogen eines anderen Kindes oder einen alten Stand aus.
 * `drucke` muss direkt im Klick aufgerufen werden. `laeuft` nennt den Knopf, dessen PDF gerade entsteht (Beschriftung PDF_WIRD_ERSTELLT, Knöpfe gesperrt);
 * `meldung` gehört neben die Knöpfe.
 */
export function usePdfDruck(angaben: (knopf: string) => unknown): { laeuft: string | null; drucke: (adresse: string, knopf?: string) => Promise<void>; meldung: ReactNode } {
  const [laeuft, setLaeuft] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [fertig, setFertig] = useState<FertigesPdf | null>(null);

  const drucke = async (adresse: string, knopf = "druck") => {
    if (laeuft) return;
    const stand = JSON.stringify(angaben(knopf));
    const app = alsIosApp();
    const tab = app ? null : window.open("", "_blank");
    if (tab) {
      tab.document.title = PDF_WIRD_ERSTELLT;
      tab.document.body.textContent = PDF_WIRD_ERSTELLT;
    }
    setLaeuft(knopf);
    setFehler(null);
    setFertig(null);
    try {
      const datei = await holePdf(adresse, stand);
      const url = URL.createObjectURL(datei);
      window.setTimeout(() => { URL.revokeObjectURL(url); setFertig((f) => (f?.url === url ? null : f)); }, BLOB_MS);
      const wie = app ? "app" : tab && !tab.closed ? "tab" : "datei";
      if (wie === "tab") tab!.location.href = url;
      if (wie === "datei") ladeHerunter(url, datei.name);
      setFertig({ url, datei, wie, knopf, stand });
    } catch (e) {
      tab?.close();
      setFehler(e instanceof Error ? e.message : String(e));
    } finally {
      setLaeuft(null);
    }
  };

  const veraltet = !!fertig && JSON.stringify(angaben(fertig.knopf)) !== fertig.stand;
  const meldung = fehler
    ? <p className="pdf-meldung fehler" role="alert">{fehler}</p>
    : laeuft
      ? <p className="pdf-meldung sr-only" role="status">{PDF_WIRD_ERSTELLT}</p>
      : fertig && !veraltet ? <Fertig {...fertig} />
        // in der App ist sonst nicht zu sehen, warum das bestellte PDF nicht da ist
        : fertig?.wie === "app" ? <p className="pdf-meldung" role="status">Auswahl oder Texte sind jetzt anders als im letzten PDF. Bitte noch einmal drucken.</p> : null;
  return { laeuft, drucke, meldung };
}

function Fertig({ url, datei, wie }: FertigesPdf) {
  const teilbar = wie === "app" && !!navigator.canShare?.({ files: [datei] });
  // Abbrechen im Teilen-Menü ist kein Fehler
  const teilen = () => void navigator.share({ files: [datei] }).catch(() => undefined);
  return (
    <p className="pdf-meldung" role="status">
      <span>{wie === "tab" ? "Das PDF ist in einem neuen Tab geöffnet." : wie === "datei" ? "Das PDF ist heruntergeladen." : "Das PDF ist fertig."}</span>
      {teilbar ? <button type="button" className="button small primary" onClick={teilen}>Drucken oder sichern</button> : <a href={url} download={datei.name}>{wie === "datei" ? "Noch einmal sichern" : "Als Datei sichern"}</a>}
    </p>
  );
}
