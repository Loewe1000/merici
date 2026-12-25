// Rahmen für ein Kursspiel (Ordner spiel, in sich geschlossen, läuft in einem Shadow DOM): Es füllt den Schirm.
// Auch die Murmelbahn benutzt ihn.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { profil } from "@schule/kern/src/shared/profil";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import type { Rahmen } from "./spiel/index.js";
import "./term-transporter.css";

const TON = (spiel: string) => `${profil.storage.dot}.${spiel}.stumm`;
const istStumm = (spiel: string) => { try { return localStorage.getItem(TON(spiel)) === "1"; } catch { return false; } };
const merkeStumm = (spiel: string, stumm: boolean) => { try { localStorage.setItem(TON(spiel), stumm ? "1" : "0"); } catch { /* gilt dann nur bis zum Schließen */ } };

export function Halle<T extends { beende(): void }>({ name = "term-transporter", starte, onSpiel, zurueckText, zurueck, children }: {
  /** Name des Spiels, unter dem sich das Gerät „Ton aus“ merkt */
  name?: string;
  /** lädt das Spiel in das Element; zählt nur beim Einsetzen */
  starte(element: HTMLElement, rahmen: Rahmen): Promise<T>;
  /** das geladene Spiel, null beim Abbauen */
  onSpiel(spiel: T | null): void;
  zurueckText: string;
  zurueck(): void;
  children?: ReactNode;
}) {
  const platz = useRef<HTMLDivElement>(null);
  const [zustand, setZustand] = useState<"laedt" | "da" | "fehler">("laedt");
  const [anlauf, setAnlauf] = useState(0);
  const jetzt = useRef({ starte, onSpiel, zurueck });
  jetzt.current = { starte, onSpiel, zurueck };

  useEffect(() => {
    let weg = false;
    let laeuft: T | null = null;
    // eigenes Element je Start: React setzt Effekte im Entwicklungsmodus doppelt ein, ein Shadow DOM lässt sich nicht abnehmen
    const halle = document.createElement("div");
    platz.current!.append(halle);
    setZustand("laedt");
    jetzt.current.starte(halle, { hinaus: { zeichen: "zurueck", text: zurueckText, tu: () => jetzt.current.zurueck() }, stumm: istStumm(name), ton: (stumm) => merkeStumm(name, stumm) }).then((spiel) => {
      if (weg) spiel.beende();
      else { laeuft = spiel; setZustand("da"); jetzt.current.onSpiel(spiel); }
    }, (e: unknown) => { console.error(e); if (!weg) setZustand("fehler"); });
    return () => { weg = true; laeuft?.beende(); jetzt.current.onSpiel(null); halle.remove(); };
  }, [anlauf, zurueckText, name]);

  return (
    <main className="term-transporter">
      <div ref={platz} className="term-transporter-halle" />
      {zustand === "laedt" && <Loading />}
      {zustand === "fehler" && (
        <>
          <ErrorBox message="Das Spiel konnte nicht geladen werden." onRetry={() => setAnlauf((n) => n + 1)} />
          <button type="button" className="button secondary" onClick={zurueck}>{zurueckText}</button>
        </>
      )}
      {children}
    </main>
  );
}
