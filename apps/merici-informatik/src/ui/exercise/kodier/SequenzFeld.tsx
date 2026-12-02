import { ARM_NAMEN, type BraillePunkte, type Winkerpaar } from "../../../content/kodier/codes";
import BrailleZelle from "./BrailleZelle";
import WinkerFigur from "./WinkerFigur";
import { MorseAnzeige, morseLesbar } from "./Morse";
import "./kodier.css";
import "./codebuch.css";

/**
 * Eine Folge (Morsezeichen, Buchstaben, Zahlen) mit genau einer falschen Stelle. Jedes Glied ist ein Knopf; nach dem
 * Lösen markiert die Ansicht die wirklich falsche Stelle. Wird für „Fehler finden“ bei Codes und Verfahren benutzt.
 */
export default function SequenzFeld({
  tokens,
  gewaehlt,
  onWaehle,
  gesperrt,
  aufloesung,
  punkte,
  morseTokens,
  morseUeber,
  kopf,
  oben,
  winker,
  untereinander,
}: {
  tokens: readonly string[];
  gewaehlt?: number;
  onWaehle?: (index: number) => void;
  gesperrt?: boolean;
  aufloesung?: { fehlerIndex: number };
  /** Braille-Zellen statt Text (gleiche Länge wie `tokens`) */
  punkte?: readonly BraillePunkte[];
  /** Die Tokens sind Morsegruppen und werden als Punkte und Striche gezeigt */
  morseTokens?: boolean;
  /** Morsegruppen, die über den Tokens (Buchstaben) stehen, eine je Stelle */
  morseUeber?: readonly string[];
  /** Kleiner Text über jedem Token, z. B. der Buchstabe, der gemeint ist */
  kopf?: readonly string[];
  /** Über jedem Glied ein Zeichen (z. B. das Code-Zeichen), damit Code und Decodierung Stelle für Stelle untereinander stehen */
  oben?: readonly string[];
  /** Winkerfiguren statt Text (gleiche Länge wie `tokens`); `kopf` nennt den Buchstaben, der gemeint ist */
  winker?: readonly Winkerpaar[];
  /** Rechenschritte: eine Spalte, jede Kachel gleich breit mit ihrem Namen darüber */
  untereinander?: boolean;
}) {
  const beschreibung = (i: number, token: string) => {
    if (oben?.[i] !== undefined) return `Code ${oben[i]}, ${token}`;
    if (winker?.[i]) return `${kopf?.[i] ? `Buchstabe ${kopf[i]}, ` : ""}Figur mit Arm links im Bild ${ARM_NAMEN[winker[i][0]]}, Arm rechts im Bild ${ARM_NAMEN[winker[i][1]]}`;
    if (punkte) return `Braille-Punkte ${token}`;
    if (morseTokens) return `${kopf?.[i] ? `Buchstabe ${kopf[i]}, ` : ""}${morseLesbar(token)}`;
    if (morseUeber?.[i]) return `Buchstabe ${token}, Morsegruppe ${morseLesbar(morseUeber[i])}`;
    return token;
  };
  return (
    <ol className={`kd-comp kd-sequenz${untereinander ? " kd-sequenz--rechnung" : ""}`} data-zeilen={kopf && !oben && !winker && !punkte && !morseTokens && !morseUeber ? "ja" : undefined} aria-label={`Folge mit ${tokens.length} Stellen`}>
      {tokens.map((token, i) => {
        const fehler = aufloesung?.fehlerIndex === i;
        return (
          <li key={i} className={oben?.[i] !== undefined ? "kd-sequenz__spalte" : undefined}>
            {oben?.[i] !== undefined && <span className="kd-sequenz__oben" aria-hidden="true">{oben[i]}</span>}
            <button
              type="button"
              className="kd-sequenz__token"
              aria-pressed={gewaehlt === i}
              aria-label={`Stelle ${i + 1}: ${beschreibung(i, token)}${fehler ? ", hier liegt der Fehler" : ""}`}
              data-gewaehlt={gewaehlt === i ? "ja" : undefined}
              data-fehler={fehler ? "ja" : undefined}
              disabled={gesperrt}
              onClick={() => onWaehle?.(i)}
            >
              {kopf?.[i] && <span className="kd-sequenz__kopf" aria-hidden="true">{kopf[i]}</span>}
              {morseUeber?.[i] && <MorseAnzeige code={morseUeber[i]} klein />}
              {winker?.[i] ? (
                <WinkerFigur links={winker[i][0]} rechts={winker[i][1]} breite={130} schlicht />
              ) : punkte?.[i] ? (
                <BrailleZelle punkte={punkte[i]} breite={88} maxBreite="calc((100vw - 150px) / 4)" zeigeNummern={false} />
              ) : morseTokens ? (
                <MorseAnzeige code={token} klein />
              ) : (
                <span className="kd-num">{token}</span>
              )}
              {fehler && <span className="kd-sequenz__marke">Hier liegt der Fehler</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
