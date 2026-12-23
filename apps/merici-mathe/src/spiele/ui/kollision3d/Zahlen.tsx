// Große Zahlfelder mit eigenem Tastenfeld (iPad: Minus und Ziffern ohne Systemtastatur). Tastatur geht auch.
import { useEffect, useRef } from "react";
import { Delete } from "lucide-react";

export interface FeldDef { name: string; label: string }

const TASTEN = ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", "±"];

export function tippe(alt: string, taste: string): string {
  if (taste === "⌫") return alt.slice(0, -1);
  if (taste === "±") return alt.startsWith("−") ? alt.slice(1) : "−" + alt;
  const vz = alt.startsWith("−") ? "−" : "";
  const ziffern = alt.slice(vz.length);
  return vz + (ziffern === "0" ? taste : (ziffern + taste).slice(0, 2));
}

export function leseFeld(text: string | undefined): number | null {
  if (!text || text === "−") return null;
  return Number(text.replace("−", "-"));
}

export function Zahlen({ felder, werte, aktiv, gesperrt, vektor, setze, waehle, enter }: {
  felder: FeldDef[]; werte: Record<string, string>; aktiv: string; gesperrt: boolean;
  /** als Spaltenvektor zeigen (Titel davor) */
  vektor?: string;
  setze: (name: string, wert: string) => void; waehle: (name: string) => void; enter?: () => void;
}) {
  const stand = useRef({ werte, aktiv, gesperrt, felder, setze, waehle, enter });
  stand.current = { werte, aktiv, gesperrt, felder, setze, waehle, enter };
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const s = stand.current;
      if (s.gesperrt || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = /^[0-9]$/.test(e.key) ? e.key : e.key === "-" ? "±" : e.key === "Backspace" ? "⌫" : null;
      if (k) { e.preventDefault(); s.setze(s.aktiv, tippe(s.werte[s.aktiv] ?? "", k)); }
      else if (e.key === "Enter" && s.enter && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); s.enter(); }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, []);

  return (
    <div className="kk-eingabe">
      <div className="kk-felder">
        {vektor && <span className="kk-vname">{vektor} =</span>}
        {felder.map((f) => (
          <button key={f.name} type="button" className={"kk-zfeld" + (aktiv === f.name ? " aktiv" : "")} disabled={gesperrt}
            aria-label={`${f.label}: ${werte[f.name] || "leer"}`} aria-pressed={aktiv === f.name} onClick={() => waehle(f.name)}>
            <span className="kk-zname">{f.label}</span>
            <span className="kk-zwert">{werte[f.name] || " "}</span>
          </button>
        ))}
      </div>
      <div className="kk-tasten" role="group" aria-label="Zahlentasten">
        {TASTEN.map((t) => (
          <button key={t} type="button" className="kk-taste" disabled={gesperrt} aria-label={t === "⌫" ? "Löschen" : t === "±" ? "Vorzeichen wechseln" : t}
            onClick={() => setze(aktiv, tippe(werte[aktiv] ?? "", t))}>
            {t === "⌫" ? <Delete size={22} aria-hidden="true" /> : t === "±" ? "+/−" : t}
          </button>
        ))}
      </div>
    </div>
  );
}
