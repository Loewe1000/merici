// Karten oder Schritte der Reihe nach auf nummerierte Plätze stecken, in einer oder mehreren Reihen. Ein neuer Schritt kommt ans Ende oder in die gewählte Lücke.
// Antippen nimmt einen Schritt heraus, die Lücke bleibt gewählt. Mit useZiehen auch durch Ziehen (Fach = Reihe · 10 + Platz).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { useZiehen } from "./useZiehen";
import "./steckreihe.css";

export interface ReihenAngaben { spielt: boolean; reihen: readonly (readonly number[])[]; /** Plätze je Reihe */ hoechstens: readonly number[]; setze: (reihen: number[][]) => void }
export function useReihen({ spielt, reihen, hoechstens, setze }: ReihenAngaben) {
  const [an, setAn] = useState<{ r: number; p: number | null }>({ r: 0, p: null });
  useEffect(() => { if (!spielt) setAn((a) => ({ ...a, p: null })); }, [spielt]);
  // nach „Leeren“ geht es wieder bei der ersten Reihe los; wer die letzte Karte selbst herausnimmt, bleibt in seiner Reihe
  const selbst = useRef(false), leer = reihen.every((f) => !f.length);
  useEffect(() => { if (leer && !selbst.current) setAn({ r: 0, p: null }); selbst.current = false; }, [leer]);
  const frei = reihen.findIndex((f, i) => f.length < hoechstens[i]), voll = frei < 0, r = reihen[an.r] && reihen[an.r].length < hoechstens[an.r] ? an.r : Math.max(0, frei);
  const luecke = r === an.r && an.p !== null && an.p < reihen[r].length ? an.p : null, offen = voll ? -1 : luecke ?? reihen[r].length;
  const mit = (i: number, neu: number[]) => reihen.map((f, j) => (j === i ? neu : [...f]));
  return {
    voll,
    /** Reihe, in die der nächste Schritt kommt */
    reihe: r,
    druecke: (k: number) => { if (!spielt || voll) return; setze(mit(r, [...reihen[r].slice(0, offen), k, ...reihen[r].slice(offen)])); setAn({ r, p: null }); },
    nimm: (i: number, bei: number) => { selbst.current = true; setze(mit(i, reihen[i].filter((_, j) => j !== bei))); setAn({ r: i, p: bei < reihen[i].length - 1 ? bei : null }); },
    waehle: (i: number, p: number) => setAn({ r: i, p: p < reihen[i].length ? p : null }),
    /** gezogene Karte (jede gibt es einmal) auf einen Platz: einfügen, bei voller Reihe tauschen; fach null = zurück in den Vorrat */
    ablegen: (k: number, fach: number | null) => {
      const ohne = reihen.map((f) => f.filter((x) => x !== k)), i = fach === null ? -1 : Math.floor(fach / 10);
      if (i >= 0 && ohne[i]) {
        const p = Math.min(fach! % 10, ohne[i].length), [vonR, vonP] = [reihen.findIndex((f) => f.includes(k)), Math.max(-1, ...reihen.map((f) => f.indexOf(k)))];
        if (ohne[i].length < hoechstens[i]) ohne[i].splice(p, 0, k);
        else { const q = Math.min(p, ohne[i].length - 1), [weg] = ohne[i].splice(q, 1, k); if (vonR >= 0) ohne[vonR].splice(vonP, 0, weg); }
      } else if (fach !== null) return;
      setze(ohne);
      setAn({ r: Math.max(0, i), p: null });
    },
    /** letzten Schritt löschen (Rücktaste) */
    zurueck: (): boolean => { const i = reihen[r].length ? r : reihen.findIndex((f) => f.length > 0); if (i < 0) return false; setze(mit(i, reihen[i].slice(0, -1))); setAn({ r: i, p: null }); return true; },
    /** je Platz die Stelle in der Reihe, null = frei */
    felder: (i: number): { bei: number | null; offen: boolean }[] => { const l = i === r ? luecke : null; return Array.from({ length: hoechstens[i] }, (_, p) => { const bei = l === null || p < l ? p : p === l ? null : p - 1; return { bei: bei !== null && bei < reihen[i].length ? bei : null, offen: spielt && i === r && p === offen }; }); },
  };
}

interface Props {
  steck: ReturnType<typeof useReihen>;
  reihe: readonly number[];
  /** Nummer der Reihe */
  nr?: number;
  /** Plätze je Zeile */
  je?: number;
  spielt: boolean;
  inhalt: (karte: number, bei: number) => ReactNode;
  /** zum Vorlesen */
  name: (karte: number, bei: number) => string;
  was?: string;
  klasse?: (karte: number, bei: number) => string;
  /** unter jedem Platz, z. B. eine Uhrzeit */
  unter?: (karte: number | null, bei: number | null) => ReactNode;
  ziehen?: ReturnType<typeof useZiehen>;
}
export function Steckreihe({ steck, reihe, nr = 0, je, spielt, inhalt, name, was = "Schritt", klasse, unter, ziehen }: Props) {
  const felder = steck.felder(nr), zeile = je ?? felder.length;
  return (
    <div className="skr-reihe" style={{ "--je": zeile } as CSSProperties}>
      {felder.map(({ bei, offen }, p) => {
        const k = bei === null ? null : reihe[bei], ueber = ziehen?.zug?.fach === nr * 10 + p, art = `skr-platz ${k === null ? "leer" : "da"}${offen ? " offen" : ""}${ueber ? " ueber" : ""}${k !== null ? ` ${klasse?.(k, bei!) ?? ""}` : ""}`, titel = `${was} ${p + 1}: ${k === null ? "frei" : name(k, bei!)}`, fach = nr * 10 + p;
        return (
          <span key={k !== null && ziehen ? `k${k}` : p} className="skr-feld" data-fach={fach}>
            {spielt && k !== null
              ? <button type="button" className={art} data-keep-enter aria-label={`${titel}, herausnehmen`} {...ziehen?.greife(k)} style={ziehen?.stil(k)} onClick={ziehen ? ziehen.klick(() => steck.nimm(nr, bei!)) : () => steck.nimm(nr, bei!)}>{inhalt(k, bei!)}</button>
              : spielt ? <button type="button" className={art} data-keep-enter aria-label={titel} aria-pressed={offen} onClick={() => steck.waehle(nr, p)}><i>{p + 1}</i></button>
                : <span className={art} role="img" aria-label={titel}>{k === null ? <i>{p + 1}</i> : inhalt(k, bei!)}</span>}
            {unter?.(k, bei)}
          </span>
        );
      })}
    </div>
  );
}
