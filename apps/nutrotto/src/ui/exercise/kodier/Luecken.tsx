import { useState, type CSSProperties } from "react";
import { Check, CircleAlert, Eraser } from "lucide-react";
import "./kodier.css";

const SATZZEICHEN_VORN = /^\s*[.,;:!?)”“"]+/;
/** Eine Rechenkette („2 · 2 · 2 =“) darf nicht mitten in der Rechnung umbrechen: Leerzeichen um Rechenzeichen werden fest. */
const haltZusammen = (t: string) => t.replace(/(Hex|Braille)-(?=[A-Za-zÄÖÜäöü])/g, "$1\u2011").replace(/ ([·×=:]) ?/g, "\u00a0$1\u00a0").replace(/ ([·×=+−*]) /g, "\u00a0$1\u00a0");

/** Spaltenzahl, bei der die Reihen gleich voll sind (7 Wörter, höchstens 4 je Reihe: 4+3 → 4 Spalten; 5 → 3+2 → 3 Spalten; 8 → 4+4) */
const gleichmaessig = (n: number, max: number) => Math.max(1, Math.ceil(n / Math.ceil(n / max)));

/**
 * Lückentext mit fester Wortliste (Format B). Eine Lücke antippen macht sie zur aktiven Lücke (▶), ein Wort aus der
 * Liste füllt sie, danach ist die nächste leere Lücke an der Reihe. Ein Wort darf mehrfach vorkommen. Eine gefüllte
 * Lücke antippen wählt sie nur aus; „Alle Lücken leeren“ räumt auf. Nach dem Prüfen tragen Lücken ein Symbol und einen
 * Text für Screenreader, nicht nur eine Farbe.
 */
export default function Luecken({
  teile,
  wortliste,
  antworten,
  onChange,
  gesperrt,
  ergebnis,
}: {
  teile: readonly (string | { luecke: number })[];
  wortliste: readonly string[];
  /** Index der Lücke → gewähltes Wort ("" = leer) */
  antworten: readonly string[];
  onChange: (antworten: string[]) => void;
  gesperrt?: boolean;
  /** Nach dem Prüfen: Lücke → richtig */
  ergebnis?: readonly boolean[];
}) {
  const anzahl = teile.filter((t) => typeof t !== "string").length;
  const [aktiv, setAktiv] = useState(0);
  const [ansage, setAnsage] = useState("");
  const voll = Array.from({ length: anzahl }, (_, i) => antworten[i] ?? "");
  const naechsteLeere = (liste: readonly string[], ab: number) => {
    for (let k = 1; k <= anzahl; k++) {
      const i = (ab + k) % anzahl;
      if (!liste[i]) return i;
    }
    return ab;
  };
  const setzeWort = (wort: string) => {
    if (gesperrt) return;
    const neu = [...voll];
    neu[aktiv] = wort;
    onChange(neu);
    const weiter = naechsteLeere(neu, aktiv);
    setAktiv(weiter);
    setAnsage(
      neu.every(Boolean)
        ? `${wort} in Lücke ${aktiv + 1} gesetzt. Alle Lücken sind gefüllt.`
        : `${wort} in Lücke ${aktiv + 1} gesetzt. Lücke ${weiter + 1} ist jetzt aktiv.`,
    );
  };
  return (
    <div className="kd-comp kd-luecken">
      <p className="kd-visually-hidden" role="status" aria-live="polite">
        {ansage}
      </p>
      <p className="kd-luecken__text">
        {teile.map((t, i) => {
          if (typeof t === "string") {
            // Satzzeichen direkt nach einer Lücke gehören zur Lücke (siehe unten); Rechenketten brechen nicht um.
            const nachLuecke = i > 0 && typeof teile[i - 1] !== "string";
            const rest = haltZusammen(nachLuecke ? t.replace(SATZZEICHEN_VORN, "") : t);
            // Das Wort direkt vor einer Lücke bleibt mit ihr zusammen (sonst steht „[Lücke].“ allein in der letzten Zeile)
            if (typeof teile[i + 1] === "string" || i + 1 >= teile.length) return <span key={i}>{rest}</span>;
            const m = rest.match(/^([\s\S]*?)([^ \n]*)( *)$/);
            if (!m || !m[2]) return <span key={i}>{rest}</span>;
            return (
              <span key={i}>
                {m[1]}
                <span className="kd-luecken__wort">{m[2]}{m[3] ? "\u00a0" : ""}</span>
              </span>
            );
          }
          const n = t.luecke;
          const stand = ergebnis ? (ergebnis[n] ? "richtig" : "nochmal") : undefined;
          const istAktiv = aktiv === n && !gesperrt;
          const folgt = teile[i + 1];
          const satzzeichen = typeof folgt === "string" ? (folgt.match(SATZZEICHEN_VORN)?.[0].trim() ?? "") : "";
          return (
            <span key={i} className="kd-luecke-mit-zeichen">
              <button
                type="button"
                className="kd-luecke"
                data-aktiv={istAktiv ? "ja" : undefined}
                data-voll={voll[n] ? "ja" : "nein"}
                data-stand={stand}
                aria-current={istAktiv ? "step" : undefined}
                aria-label={`Lücke ${n + 1} von ${anzahl}: ${voll[n] || "leer"}${stand === "nochmal" ? ", noch nicht richtig" : stand === "richtig" ? ", richtig" : ""}${istAktiv ? ", aktiv" : ""}`}
                onClick={() => {
                  if (gesperrt) return;
                  setAktiv(n);
                  setAnsage(`Lücke ${n + 1} ist aktiv.`);
                }}
                disabled={gesperrt}
              >
                {istAktiv && <span className="kd-luecke__pfeil" aria-hidden="true">▶</span>}
                {voll[n] || "     "}
                {stand === "richtig" && <Check size={16} aria-hidden="true" />}
                {stand === "nochmal" && <CircleAlert size={16} aria-hidden="true" />}
              </button>
              {satzzeichen && <span className="kd-luecke__zeichen">{satzzeichen}</span>}
            </span>
          );
        })}
      </p>
      <ul
        className="kd-luecken__woerter"
        style={{ "--sp-klein": gleichmaessig(wortliste.length, 4), "--sp-gross": gleichmaessig(wortliste.length, 8) } as CSSProperties}
        // Gleichmäßiges Raster nur bei kurzen Wörtern (Zahlen); lange Wörter brechen frei um, sonst würden sie gequetscht.
        data-raster={wortliste.every((w) => w.length <= 4) ? "ja" : undefined}
        aria-label={`Wortliste, Wörter für Lücke ${aktiv + 1}`}>
        {wortliste.map((w, i) => (
          <li key={`${w}-${i}`}>
            <button
              type="button"
              className="kd-chip"
              disabled={gesperrt}
              aria-label={`${w} in Lücke ${aktiv + 1} setzen`}
              onClick={() => setzeWort(w)}
            >
              {w}
            </button>
          </li>
        ))}
      </ul>
      {!gesperrt && (
        <button
          type="button"
          className="kd-knopf kd-knopf--leise"
          disabled={!voll.some(Boolean)}
          onClick={() => {
            onChange(new Array(anzahl).fill(""));
            setAktiv(0);
            setAnsage("Alle Lücken sind leer. Lücke 1 ist aktiv.");
          }}
        >
          <Eraser size={16} aria-hidden="true" /> Alle Lücken leeren
        </button>
      )}
    </div>
  );
}
