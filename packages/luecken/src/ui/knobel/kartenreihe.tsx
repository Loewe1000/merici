// Eine Reihe Karten mit Vorrat, gemeinsam für Bretter mit Stand { faecher: [Reihe] }: Antippen hängt an oder füllt die gewählte Lücke, eine gelegte Karte
// antippen nimmt sie heraus, Ziehen fügt an jeder Stelle ein. Tasten: 1 bis 9 = Karte, Entf = letzte zurück. Maße in „Handypixeln“ (40 = eine Einheit --u).
import type { CSSProperties, ReactNode } from "react";
import { Steckreihe, useReihen } from "./Steckreihe";
import { useTasten, useZiehen } from "./useZiehen";
import "./kartenreihe.css";

/** Maß in Handypixeln: Das Brett ist am iPhone 366 breit und wird als Ganzes größer */
export const em = (px: number): string => `calc(var(--u) * ${px / 40})`;
interface Vorgabe {
  folge: readonly number[];
  /** Zahl der Karten und der Plätze */
  karten: number;
  plaetze: number;
  /** fehlt = nur ansehen */
  onFolge?: (neu: number[]) => void;
  bild: (karte: number) => ReactNode;
  name: (karte: number) => string;
  /** Höhe einer Karte in Handypixeln (Standard 46) */
  hoch?: number;
}
export function useKartenreihe({ folge, karten, plaetze, onFolge, bild, name, hoch = 46 }: Vorgabe) {
  const spielt = !!onFolge, da = new Set(folge);
  const steck = useReihen({ spielt, reihen: [folge], hoechstens: [plaetze], setze: ([neu]) => onFolge?.(neu) });
  const ziehen = useZiehen(spielt, ({ stueck, fach }) => { if (fach !== null || da.has(stueck)) steck.ablegen(stueck, fach); });
  useTasten(spielt, (taste) => {
    if (taste === "Backspace" || taste === "Delete") return steck.zurueck();
    const k = Number(taste) - 1;
    if (!/^[1-9]$/.test(taste) || k >= karten) return false;
    if (!da.has(k)) steck.druecke(k);
    return true;
  });
  const mass = { "--platz": em(hoch) } as CSSProperties;
  return {
    /** je = Plätze in einer Zeile, unter = Zeile unter jedem Platz */
    reihe: ({ je, klasse, unter, sagt }: { je?: number; klasse?: (karte: number, bei: number) => string; unter?: (karte: number | null, bei: number | null) => ReactNode; /** zum Vorlesen, zusätzlich zum Namen */ sagt?: (bei: number) => string } = {}) => (
      <div className="krr krr-reihe" style={mass}>
        <Steckreihe steck={steck} reihe={folge} je={je} spielt={spielt} ziehen={ziehen} was="Platz" inhalt={(k) => bild(k)} name={(k, i) => `${name(k)}${sagt ? `, ${sagt(i)}` : ""}`} klasse={klasse} unter={unter} />
      </div>
    ),
    vorrat: (je: number) => (
      <div className="krr krr-vorrat" style={{ ...mass, "--je": je } as CSSProperties} role="group" aria-label="Karten">
        {Array.from({ length: karten }, (_, k) => (
          <span key={k} className="krr-fach">
            {!da.has(k) && <button type="button" className="knb-karte krr-karte" data-keep-enter disabled={!spielt} aria-label={name(k)} {...ziehen.greife(k)} style={ziehen.stil(k)} onClick={ziehen.klick(() => steck.druecke(k))}>{bild(k)}</button>}
          </span>
        ))}
      </div>
    ),
  };
}
