/**
 * Zeichenleiste für das Mehrzeichen-Einstellen (content/kodier/mehrzeichen.ts): ein Knopf je Zeichen des Wortes.
 * Zeigt, welches Zeichen gerade dran ist und welche schon eingestellt wurden; ein Tipp springt zu jedem Zeichen (auch zurück).
 * Gilt für Winker, Morse und Braille gleich.
 */
interface Props {
  /** Beschriftung je Zeichen, meist der Buchstabe */
  namen: readonly string[];
  aktuell: number;
  /** schon eingestellt (berührt) */
  gesetzt: readonly boolean[];
  /** nach dem Prüfen: stimmt das Zeichen? (sonst nicht gesetzt) */
  richtig?: readonly boolean[];
  onWaehle?: (index: number) => void;
}

export default function ZeichenLeiste({ namen, aktuell, gesetzt, richtig, onWaehle }: Props) {
  return (
    <div className="kd-zeichenleiste" role="group" aria-label={`Zeichen ${aktuell + 1} von ${namen.length}`}>
      <p className="kd-zeichenleiste__stand kd-klein" aria-live="polite">
        Zeichen {aktuell + 1} von {namen.length}
      </p>
      <div className="kd-zeichenleiste__reihe" data-n={namen.length}>
        {namen.map((name, i) => (
          <button
            key={i}
            type="button"
            className="kd-zeichenleiste__knopf"
            data-aktuell={i === aktuell ? "ja" : undefined}
            data-gesetzt={gesetzt[i] ? "ja" : undefined}
            data-ok={richtig ? (richtig[i] ? "ja" : "nein") : undefined}
            aria-current={i === aktuell ? "step" : undefined}
            aria-label={`Zeichen ${i + 1}, ${name}${gesetzt[i] ? ", eingestellt" : ", noch nicht eingestellt"}`}
            disabled={!onWaehle}
            onClick={() => onWaehle?.(i)}
          >
            <span className="kd-zeichenleiste__nr kd-klein">{i + 1}</span>
            <span className="kd-zeichenleiste__name kd-num" data-leer={name === "␣" ? "ja" : undefined}>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
