// Karten auf Plätze legen, gemeinsam für alle Bretter mit Stand { plaetze }: Antippen legt auf den gewählten oder den nächsten freien Platz, eine
// liegende Karte antippen nimmt sie zurück und wählt ihren Platz, Ziehen geht auch, Karte auf Karte tauscht. Tasten: 1 bis 9 = Karte aus dem
// Vorrat, Pfeile = anderer freier Platz, Entf = letzte Karte zurück. Größe und Lage bestimmt das Brett, hier steht nur das Verhalten.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Darf } from "../../content/knobel/plaetze";
import { useTasten, useZiehen } from "./useZiehen";
import "./plaetze.css";

interface Vorgabe {
  plaetze: readonly (number | null)[];
  /** Zahl der Karten */
  karten: number;
  /** fehlt = nur ansehen */
  onPlaetze?: (neu: (number | null)[]) => void;
  darf?: Darf;
  /** in dieser Reihenfolge füllt Antippen die Plätze (fehlt = der Nummer nach) */
  folge?: readonly number[];
  /** so sieht eine Karte aus */
  bild: (karte: number, platz: number | null) => ReactNode;
  /** so heißt sie beim Vorlesen */
  name: (karte: number) => string;
}

export function usePlaetze({ plaetze, karten, onPlaetze, darf = () => true, folge, bild, name }: Vorgabe) {
  const spielt = !!onPlaetze, [wahl, setWahl] = useState<number | null>(null), leer = plaetze.every((k) => k === null), reihe = folge ?? plaetze.map((_, i) => i);
  useEffect(() => { if (leer) setWahl(null); }, [leer]);
  const gewaehlt = wahl !== null && plaetze[wahl] === null ? wahl : null;
  /** dorthin legt Antippen; ohne Karte: der Platz, der gerade leuchtet */
  const ziel = (karte?: number): number | null => (gewaehlt !== null && (karte === undefined || darf(karte, gewaehlt)) ? gewaehlt : reihe.find((p) => plaetze[p] === null && (karte === undefined || darf(karte, p))) ?? null);
  const lege = (karte: number, platz: number) => {
    const alt = plaetze.indexOf(karte);
    if (alt === platz || !darf(karte, platz)) return;
    onPlaetze?.(plaetze.map((k, i) => (i === platz ? karte : i === alt ? plaetze[platz] : k)));
    setWahl(null);
  };
  const nimm = (karte: number) => { setWahl(plaetze.indexOf(karte)); onPlaetze?.(plaetze.map((k) => (k === karte ? null : k))); };
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach }) => { if (fach !== null) lege(stueck, fach); else if (plaetze.includes(stueck)) nimm(stueck); });
  const antippen = (karte: number) => { const p = ziel(karte); if (p !== null) lege(karte, p); };
  useTasten(spielt, (taste) => {
    if (/^[1-9]$/.test(taste)) { const k = Array.from({ length: karten }, (_, i) => i).filter((i) => !plaetze.includes(i))[Number(taste) - 1]; if (k !== undefined) antippen(k); return true; }
    if (taste === "ArrowLeft" || taste === "ArrowRight") { const frei = reihe.filter((p) => plaetze[p] === null), hier = frei.indexOf(ziel() ?? -1); if (frei.length) setWahl(frei[(hier + (taste === "ArrowLeft" ? -1 : 1) + frei.length) % frei.length]); return true; }
    if (taste === "Backspace" || taste === "Delete") { const p = [...reihe].reverse().find((q) => plaetze[q] !== null); if (p !== undefined) nimm(plaetze[p]!); return true; }
    return false;
  });
  const karte = (k: number, platz: number | null, klasse: string, sagt: string) => (spielt
    ? <button type="button" className={`knb-karte pl-karte ${klasse}`} data-keep-enter aria-label={sagt} style={stil(k)} onClick={klick(() => (platz === null ? antippen(k) : nimm(k)))} {...greife(k)}>{bild(k, platz)}</button>
    : <span className={`knb-karte pl-karte ${klasse}`} role="img" aria-label={sagt}>{bild(k, platz)}</span>);
  const leuchtet = spielt ? ziel() : null;
  return {
    spielt,
    /** Platz p mit seiner Karte; sagt = „Reihe 1, Platz 2“ */
    platz: (p: number, sagt: string, { klasse = "", karteKlasse = "", style, leerBild }: { klasse?: string; karteKlasse?: string; style?: CSSProperties; leerBild?: ReactNode } = {}) => {
      const k = plaetze[p], unterwegs = zug && zug.fach === p && darf(zug.stueck, p);
      return (
        <span key={p} className={`pl-platz ${klasse}` + (k === null ? " leer" : "") + (unterwegs ? " ziel" : "") + (leuchtet === p ? " gewaehlt" : "")} data-fach={p} style={style}>
          {k !== null ? karte(k, p, karteKlasse, `${name(k)}, ${sagt}${spielt ? ", zurücknehmen" : ""}`) : <>{leerBild}{spielt && <button type="button" className="pl-lueck" data-keep-enter aria-label={`${sagt} wählen`} aria-pressed={leuchtet === p} onClick={() => setWahl(p)} />}</>}
        </span>
      );
    },
    /** Karte k im Vorrat; liegt sie auf dem Brett, bleibt eine helle Fläche */
    vorrat: (k: number, klasse = "", style?: CSSProperties) => <span key={k} className={`pl-fach ${klasse}`} style={style}>{!plaetze.includes(k) && karte(k, null, "", name(k))}</span>,
  };
}
