import { useMemo, useState } from "react";
import { zufall } from "../../../content/kodier/zufall";
import "./kodier.css";

interface Wahl {
  text: string;
  richtig?: boolean;
  antwort: string;
}

const WAHLEN: readonly Wahl[] = [
  {
    text: "Weil der erste Rest sagt, ob ein Einer in der Zahl steckt.",
    richtig: true,
    antwort: "Genau. Teilst du durch 2, bleibt 0 oder 1 übrig. Das ist die Einerstelle, also die Stelle ganz rechts. Alle anderen Stellen stecken schon im Quotienten.",
  },
  {
    text: "Weil Computer Zahlen immer von rechts nach links lesen.",
    antwort: "Nicht ganz. Es kommt nicht auf das Lesen an, sondern darauf, was der Rest bedeutet. Überlege: Welche Stelle zählt nur 1 oder 0?",
  },
  {
    text: "Weil der erste Rest immer der größte Rest ist.",
    antwort: "Nein, jeder Rest ist nur 0 oder 1. Überlege: Welche Stelle gehört zu dem, was beim ersten Teilen übrig bleibt?",
  },
];

/** Die Denkfrage nach dem gelösten Programm als Auswahl, damit sie nicht übersprungen wird. Zählt nicht als Versuch. */
export default function Denkfrage({ seed }: { seed: number }) {
  const reihenfolge = useMemo(() => zufall(seed).mischen([0, 1, 2]), [seed]);
  const [gewaehlt, setGewaehlt] = useState<number | undefined>();
  const wahl = gewaehlt === undefined ? undefined : WAHLEN[gewaehlt];
  return (
    <div className="kd-programm__denkfrage">
      <p>
        <strong>Denkfrage:</strong> Warum gehört der erste Rest zur Stelle 0, also ganz rechts?
      </p>
      <ul className="kd-auswahl" role="radiogroup" aria-label="Denkfrage: Antwort wählen">
        {reihenfolge.map((index) => (
          <li key={index} role="none">
            <button
              type="button"
              role="radio"
              aria-checked={gewaehlt === index}
              className="kd-option"
              data-stand={gewaehlt === index ? (WAHLEN[index].richtig ? "richtig" : "falsch") : undefined}
              onClick={() => setGewaehlt(index)}
            >
              {WAHLEN[index].text}
            </button>
          </li>
        ))}
      </ul>
      {wahl && (
        <p className="kd-klein" role="status">
          {wahl.antwort}
        </p>
      )}
    </div>
  );
}
