// Kleine Helfer für die Spiele Rechenpfad, Eckenjäger, Zaunbauer, Bruch-Labyrinth, Kennwert-Jäger, Mandala-Maler,
// Winkel-Detektiv und Zahlenmaschine: verzögerte Schritte (Animationen), eigenes Ziffernfeld, Figur.
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { Delete } from "lucide-react";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import "./a1-teile.css";

/** Schritte nacheinander ausführen; beim Verlassen wird alles abgebrochen. Bei „weniger Bewegung“ sofort. */
export function useSpaeter() {
  const uhren = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => uhren.current.forEach(clearTimeout), []);
  return useCallback((ms: number, tu: () => void) => { uhren.current.push(setTimeout(tu, wenigBewegung() ? 0 : ms)); }, []);
}

/** Ziffernfeld statt Bildschirmtastatur (die würde am iPad die Zeichnung verdecken). Tasten der Tastatur gehen auch. */
export function Ziffernfeld({ wert, onWert, onFertig, gesperrt, max = 4, knopf = "Prüfen", komma, nochGesperrt }: {
  wert: string; onWert: (w: string) => void; onFertig: () => void; gesperrt: boolean; max?: number; knopf?: string; /** zusätzlich eine Komma-Taste */ komma?: boolean; /** nur den Prüfknopf sperren (dieselbe Antwort war schon falsch) */ nochGesperrt?: boolean;
}) {
  const tipp = (z: string) => { if (!gesperrt && wert.length < max) onWert(wert + z); };
  const stand = useRef({ wert, gesperrt, onWert, onFertig, max });
  stand.current = { wert, gesperrt, onWert, onFertig, max };
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const s = stand.current;
      if (s.gesperrt || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^\d$/.test(e.key) && s.wert.length < s.max) s.onWert(s.wert + e.key);
      else if (komma && (e.key === "," || e.key === ".") && s.wert && !s.wert.includes(",") && s.wert.length < s.max) s.onWert(s.wert + ",");
      else if (e.key === "Backspace") s.onWert(s.wert.slice(0, -1));
      else if (e.key === "Enter" && s.wert && !(e.target instanceof HTMLButtonElement)) s.onFertig();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, []);
  return (
    <div className="a1-feld" role="group" aria-label="Ziffernfeld">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((z) => <button key={z} type="button" className="a1-taste" onClick={() => tipp(z)} disabled={gesperrt}>{z}</button>)}
      <button type="button" className="a1-taste" onClick={() => onWert(wert.slice(0, -1))} disabled={gesperrt || !wert} aria-label="Letzte Ziffer löschen"><Delete size={22} aria-hidden="true" /></button>
      <button type="button" className="a1-taste" onClick={() => tipp("0")} disabled={gesperrt}>0</button>
      {komma && <button type="button" className="a1-taste" onClick={() => { if (wert && !wert.includes(",")) tipp(","); }} disabled={gesperrt || !wert || wert.includes(",")} aria-label="Komma">,</button>}
      <button type="button" className={"a1-taste a1-ok" + (komma ? " breit" : "")} onClick={onFertig} disabled={gesperrt || !wert || nochGesperrt}>{knopf}</button>
    </div>
  );
}

/** Forscherin mit Hut, in SVG; Ursprung zwischen den Füßen, etwa 40 hoch */
export function Figur() {
  return (
    <g className="a1-figur" aria-hidden="true">
      <ellipse cx="0" cy="1" rx="11" ry="3" fill="#000" opacity=".22" />
      <path d="M-5 -2 L-4 -10 M5 -2 L4 -10" stroke="#4a2f1c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
      <path d="M-8 -9 Q-8 -24 0 -24 Q8 -24 8 -9 Z" fill="#e0662f" />
      <path d="M-7 -18 L-12 -12 M7 -18 L12 -12" stroke="#e0662f" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <circle cx="0" cy="-29" r="7" fill="#f0bd8f" />
      <circle cx="-2.6" cy="-29" r="1.1" fill="#2b1a10" /><circle cx="2.6" cy="-29" r="1.1" fill="#2b1a10" />
      <path d="M-2.5 -26 Q0 -24.4 2.5 -26" stroke="#2b1a10" strokeWidth="1" fill="none" />
      <ellipse cx="0" cy="-34" rx="12" ry="3.2" fill="#8a6a2f" />
      <path d="M-7 -34 Q-6 -43 0 -43 Q6 -43 7 -34 Z" fill="#a9853d" />
    </g>
  );
}

const BEUTE = ["Krone", "Edelstein", "Pokal", "Ring", "Schlüssel", "Goldsack"] as const;
export const beuteName = (art: number) => BEUTE[art % BEUTE.length];

/** Ein Fundstück, um den Nullpunkt gezeichnet, etwa 36 × 32 groß */
export function Beute({ art }: { art: number }) {
  const gold = { fill: "#ffd23e", stroke: "#8a5d00", strokeWidth: 2, strokeLinejoin: "round" as const };
  switch (beuteName(art)) {
    case "Krone": return <g><path d="M-15 11 L-17 -10 L-7 -2 L0 -14 L7 -2 L17 -10 L15 11 Z" {...gold} /><circle cy="4" r="3.5" fill="#e0436f" /></g>;
    case "Edelstein": return <g stroke="#0b5e75" strokeWidth="2" strokeLinejoin="round"><path d="M-16 -4 L-8 -13 H8 L16 -4 L0 15 Z" fill="#46d0ea" /><path d="M-16 -4 H16 M-8 -13 L-4 -4 L0 15 L4 -4 L8 -13" fill="none" /></g>;
    case "Pokal": return <g {...gold}><path d="M-10 -13 H10 Q10 4 0 5 Q-10 4 -10 -13 Z" /><path d="M-10 -9 Q-18 -9 -10 0 M10 -9 Q18 -9 10 0" fill="none" /><path d="M-3 5 H3 V11 H8 V15 H-8 V11 H-3 Z" /></g>;
    case "Ring": return <g><circle cy="4" r="11" fill="none" stroke="#8a5d00" strokeWidth="7" /><circle cy="4" r="11" fill="none" stroke="#ffd23e" strokeWidth="4" /><path d="M-7 -8 L0 -16 L7 -8 L0 -2 Z" fill="#e0436f" stroke="#7d1133" strokeWidth="1.5" /></g>;
    case "Schlüssel": return <g fill="none" strokeLinecap="round"><path d="M-12 0 a7 7 0 1 0 .1 0 M2 7 H17 M11 7 V13 M16 7 V12" transform="translate(2 -6)" stroke="#8a5d00" strokeWidth="6" /><path d="M-12 0 a7 7 0 1 0 .1 0 M2 7 H17 M11 7 V13 M16 7 V12" transform="translate(2 -6)" stroke="#ffd23e" strokeWidth="3" /></g>;
    default: return <g stroke="#5a3b16" strokeWidth="2" strokeLinejoin="round"><path d="M-6 -8 Q-19 6 -13 13 H13 Q19 6 6 -8 Z" fill="#c8924a" /><path d="M-8 -14 L-4 -8 H4 L8 -14 Z" fill="#c8924a" /><circle cy="3" r="5.5" fill="#ffd23e" /></g>;
  }
}

/** Sammelregal: ein Platz je Runde, gefüllte Plätze zeigen das Fundstück, „ohne Fehler“ bekommt Goldrand */
export function Sammlung({ titel, plaetze, funde }: { titel: string; plaetze: number; funde: { bild: ReactNode; name: string; glanz?: boolean }[] }) {
  return (
    <div className="a1-sammlung" role="group" aria-label={`${titel}: ${funde.length} von ${plaetze}`}>
      <span className="a1-sammlung-titel">{titel}</span>
      {Array.from({ length: plaetze }, (_, i) => {
        const x = funde[i];
        return x
          ? <span key={i} className={"a1-fund" + (x.glanz ? " glanz" : "")} title={x.name + (x.glanz ? ", ohne Fehler" : "")}>{x.bild}</span>
          : <span key={i} className="a1-fund leer" aria-hidden="true">?</span>;
      })}
    </div>
  );
}
