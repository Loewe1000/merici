// Bedienung für Bretter mit einer Höhe je Spalte: irgendwo in der Spalte aufsetzen und ziehen, der Punkt rastet auf ganze Höhen. Antippen setzt ihn dorthin.
// In der Zeile darunter: Spalte wechseln, einen Schritt hoch oder runter. Tasten: Pfeile. Feste Punkte lassen sich nur ansehen.
import { useRef, useState, type ReactNode } from "react";
import { useFinger, type Stelle } from "./finger";
import { useTasten } from "./useZiehen";
import "./schieber.css";
import "./profil.css";

export interface ProfilWerte {
  spielt: boolean; hoehen: readonly (number | null)[]; fest: (spalte: number) => boolean; von: number; bis: number;
  gib: (hoehen: (number | null)[], mit?: boolean) => void;
  /** Spalte unter x, -1 = keine; Höhe zu y, noch nicht gerundet */
  spalte: (x: number) => number; hoehe: (y: number) => number;
  /** „Stütze 3“ */
  name: (spalte: number) => string;
  /** steht da, solange keine Spalte gewählt ist */
  anfang: string;
}
const PFEIL = { links: "M15 5L8 12L15 19", rechts: "M9 5L16 12L9 19", hoch: "M5 15L12 8L19 15", runter: "M5 9L12 16L19 9" };

export function useProfil(w: ProfilWerte): { svg: ReturnType<typeof useFinger>["svg"]; griff: ReturnType<typeof useFinger>["griff"] | object; /** gewählte Spalte */ wahl: number | null; /** wird gerade gezogen */ zieht: boolean; leiste: ReactNode } {
  const { spielt, hoehen, fest, von, bis } = w, [gewaehlt, setWahl] = useState<number | null>(null), [zieht, setZieht] = useState(false), zug = useRef<{ i: number; dy: number; nah: boolean; schon: boolean } | null>(null);
  const wahl = spielt && gewaehlt !== null && gewaehlt < hoehen.length ? gewaehlt : null;
  const setze = (i: number, h: number, mit = false) => { const neu = Math.max(von, Math.min(bis, h)); if (hoehen[i] === neu || fest(i)) return false; w.gib(hoehen.map((x, j) => (j === i ? neu : x)), mit); return true; };
  const fuehre = (p: Stelle) => { const z = zug.current; if (z && setze(z.i, Math.round(w.hoehe(p.y) + z.dy), z.schon)) z.schon = true; };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      const i = w.spalte(p.x);
      if (i < 0) { zug.current = null; setWahl(null); return; }
      const h = hoehen[i], y = w.hoehe(p.y), nah = h !== null && Math.abs(h - y) < 0.75;
      zug.current = fest(i) ? null : { i, dy: nah ? h - y : 0, nah, schon: false };
      setWahl(i); setZieht(!fest(i));
    },
    fahr: (p) => { if (p.weit) fuehre(p); },
    hoch: (p) => { if (zug.current && !p.weit && !zug.current.nah) fuehre(p); zug.current = null; setZieht(false); },
    ab: () => { zug.current = null; setZieht(false); },
  });
  const da = wahl === null ? null : hoehen[wahl], mitte = Math.round((von + bis) / 2);
  const schritt = (d: 1 | -1) => (wahl === null || fest(wahl) || (da !== null && (da + d > bis || da + d < von)) ? null : () => { setze(wahl, da === null ? mitte : da + d); });
  const weiter = (d: 1 | -1) => { const i = wahl === null ? (d > 0 ? 0 : hoehen.length - 1) : wahl + d; return i < 0 || i >= hoehen.length ? null : () => setWahl(i); };
  useTasten(spielt, (taste) => {
    if (taste === "ArrowLeft" || taste === "ArrowRight") { weiter(taste === "ArrowLeft" ? -1 : 1)?.(); return true; }
    if ((taste === "ArrowUp" || taste === "ArrowDown") && wahl !== null) { schritt(taste === "ArrowUp" ? 1 : -1)?.(); return true; }
    return false;
  });
  const knopf = (tun: (() => void) | null, was: string, d: string) => <button type="button" data-keep-enter disabled={!tun} aria-label={was} onClick={() => tun?.()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>;
  const name = wahl === null ? "" : w.name(wahl);
  return {
    svg, griff: spielt ? griff : {}, wahl, zieht,
    leiste: wahl === null ? <p className="knb-profilanfang">{w.anfang}</p> : (
      <div className="knb-schieber knb-profilleiste" role="group" aria-label={name}>
        {knopf(weiter(-1), "Spalte weiter links", PFEIL.links)}
        {knopf(schritt(-1), `${name} einen Schritt tiefer`, PFEIL.runter)}
        <span className="wo"><small>{name}</small>{fest(wahl) ? "fest" : da === null ? "leer" : `Höhe ${String(da).replace("-", "−")}`}</span>
        {knopf(schritt(1), `${name} einen Schritt höher`, PFEIL.hoch)}
        {knopf(weiter(1), "Spalte weiter rechts", PFEIL.rechts)}
      </div>
    ),
  };
}

/** Fläche hinter der gewählten Spalte, bleibt am Rand innerhalb des Blatts der Breite blatt */
export const Spalte = ({ x, breite, blatt, y, hoch }: { x: number; breite: number; blatt: number; y: number; hoch: number }) => { const von = Math.max(4, x - breite / 2 + 1); return <rect className="spalte" x={von} y={y} width={Math.min(blatt - 4, x + breite / 2 - 1) - von} height={hoch} rx={9} />; };
/** kleines Schloss, Mitte bei x, y */
export const Schloss = ({ x, y }: { x: number; y: number }) => <g className="knb-pschloss" transform={`translate(${x} ${y})`} aria-hidden="true"><path d="M-3,-1V-3.4A3,3 0 0 1 3,-3.4V-1" /><rect x={-4.6} y={-1} width={9.2} height={7} rx={1.6} /></g>;
