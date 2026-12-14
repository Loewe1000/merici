// Lädt eine Ansicht und fragt bei „wird gerechnet“ erneut (mit ?nachfrage=1, das zählt nicht gegen die Drosselung und nicht im Zugriffsprotokoll).
// Zwischenstände (Teile fertig, ein Fach rechnet noch) werden sofort gezeigt; nach 40 Nachfragen hört die Oberfläche auf und zeigt den Stand.
import { useCallback, useEffect, useRef, useState } from "react";
import { fehlerArt, wartezeitSek, wirdGerechnet, type UebersichtFehlerArt } from "../../uebersicht-api";
import type { UebersichtFach } from "../../shared/kennzahlen";

export const MAX_NACHFRAGEN = 40;
export const NACHFRAGE_PAUSE_MS = 1500;

export interface AnsichtZustand<T> {
  daten: T | null;
  fehler: UebersichtFehlerArt | null;
  /** Mindestens ein Fach rechnet noch */
  rechnet: boolean;
  neuLaden: () => void;
}

export function useAnsicht<T>(laden: (nachfrage: boolean, signal: AbortSignal) => Promise<T>, faecherVon: (daten: T) => readonly Pick<UebersichtFach, "status">[], schluessel: string): AnsichtZustand<T> {
  const [daten, setDaten] = useState<T | null>(null);
  const [fehler, setFehler] = useState<UebersichtFehlerArt | null>(null);
  const [rechnet, setRechnet] = useState(false);
  const [zaehler, setZaehler] = useState(0);
  const ladenRef = useRef(laden);
  ladenRef.current = laden;
  const faecherRef = useRef(faecherVon);
  faecherRef.current = faecherVon;

  useEffect(() => {
    const abbruch = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gestoppt = false;
    setDaten(null);
    setFehler(null);
    setRechnet(false);
    const lauf = async (nachfrage: boolean, runde: number) => {
      try {
        const antwort = await ladenRef.current(nachfrage, abbruch.signal);
        if (gestoppt) return;
        setDaten(antwort);
        setFehler(null);
        const weiter = wirdGerechnet(faecherRef.current(antwort)) && runde < MAX_NACHFRAGEN;
        setRechnet(weiter);
        if (weiter) timer = setTimeout(() => void lauf(true, runde + 1), NACHFRAGE_PAUSE_MS);
      } catch (e) {
        if (gestoppt || (e instanceof DOMException && e.name === "AbortError")) return;
        const art = fehlerArt(e);
        // gedrosselt: nach der genannten Zeit noch einmal, ohne die Anzeige zu leeren
        if (art === "gedrosselt" && runde < MAX_NACHFRAGEN) { timer = setTimeout(() => void lauf(nachfrage, runde + 1), wartezeitSek(e) * 1000); return; }
        setFehler(art);
        setRechnet(false);
      }
    };
    void lauf(false, 0);
    return () => { gestoppt = true; abbruch.abort(); if (timer) clearTimeout(timer); };
  }, [schluessel, zaehler]);

  const neuLaden = useCallback(() => setZaehler((n) => n + 1), []);
  return { daten, fehler, rechnet, neuLaden };
}
