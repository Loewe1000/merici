// TEST: Ziffernblock für die Maßzahl (ohne Systemtastatur), für Varianten, die einen brauchen. Verrät nichts: immer dieselben Tasten.
import "./ziffern.css";

export type ZiffernTaste = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "," | "minus" | "pot10" | "weg";

/** Maßzahl nach einem Tastendruck; Ergebnis liest parseNumber aus si.ts („−6,6·10^-34“) */
export function zifferTaste(value: string, taste: ZiffernTaste): string {
  const teile = value.split("·10^");
  const mantisse = teile[0]!;
  const hoch = teile[1];
  const setze = (m: string, h: string | undefined) => (h === undefined ? m : `${m}·10^${h}`);
  if (taste === "weg") {
    if (hoch === undefined) return mantisse.slice(0, -1);
    return hoch === "" ? mantisse : setze(mantisse, hoch.slice(0, -1));
  }
  if (taste === "pot10") return hoch === undefined && /\d/.test(mantisse) ? `${mantisse}·10^` : value;
  if (taste === "minus") {
    const um = (t: string) => (/^[-−]/.test(t) ? t.slice(1) : `−${t}`);
    return hoch === undefined ? um(mantisse) : setze(mantisse, um(hoch));
  }
  if (taste === ",") return hoch !== undefined || mantisse.includes(",") ? value : /\d$/.test(mantisse) ? `${mantisse},` : `${mantisse}0,`;
  if (value.length >= 24) return value;
  return hoch === undefined ? mantisse + taste : setze(mantisse, hoch + taste);
}

const HOCH = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** Maßzahl fürs Eingabefeld: die Zehnerpotenz hochgestellt („6,6·10⁻³⁴“); ohne Hochzahl steht „ⁿ“ wie auf der Taste */
export function zahlAnzeige(value: string): string {
  return value.replace(/·10\^([-−]?)(\d*)$/, (_, minus: string, n: string) => `·10${minus ? "⁻" : ""}${n ? [...n].map((c) => HOCH[Number(c)]).join("") : minus ? "" : "ⁿ"}`);
}

/** zurück zur gespeicherten Schreibweise („·10^-34“), auch wenn hinter der Hochzahl weitergetippt wurde */
export function zahlAusAnzeige(text: string): string {
  return text.replace(/10([ⁿ⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, hoch: string) => `10^${[...hoch].map((c) => (c === "ⁿ" ? "" : c === "⁻" ? "−" : String(HOCH.indexOf(c)))).join("")}`);
}

const TASTEN: { t: ZiffernTaste; label: string; name: string }[] = [
  ...(["7", "8", "9", "4", "5", "6", "1", "2", "3"] as const).map((t) => ({ t, label: t, name: t })),
  { t: "minus", label: "−", name: "Vorzeichen: Minus" },
  { t: "0", label: "0", name: "0" },
  { t: ",", label: ",", name: "Komma" },
  { t: "pot10", label: "·10ⁿ", name: "mal zehn hoch" },
  { t: "weg", label: "⌫", name: "Löschen" },
];

export function ZiffernBlock({ onTaste, className = "" }: { onTaste: (taste: ZiffernTaste) => void; className?: string }) {
  return (
    <div className={"eh-ziffern " + className} role="group" aria-label="Zahl eingeben">
      {TASTEN.map((k) => (
        // pointerdown/mousedown verhindern: der Fokus bleibt im Feld
        <button key={k.t} type="button" className={"eh-ziffer" + (k.t === "weg" ? " eh-ziffer-weg" : "")} aria-label={k.name} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => onTaste(k.t)}>{k.label}</button>
      ))}
    </div>
  );
}
