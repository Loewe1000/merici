import { useEffect, useRef, useState } from "react";
import { BUCHSTABEN, MORSE } from "../../../content/kodier/codes";
import "./kodier.css";


/** Eine Morsegruppe zum Vorlesen: „kurz kurz lang“ statt „..-“. */
export function morseLesbar(code: string): string {
  return code.replace(/\./g, "kurz ").replace(/-/g, "lang ").trim();
}

/** Teilt die Buchstaben an den Wortgrenzen („/“) in Wörter; jeder Buchstabe behält seinen Index. */
function gruppiere(buchstaben: string[]): (readonly [string, number])[][] {
  if (buchstaben.length === 1 && buchstaben[0] === "/") return [[["/", 0]]];
  const woerter: (readonly [string, number])[][] = [[]];
  buchstaben.forEach((b, i) => {
    if (b === "/") woerter.push([]);
    else woerter[woerter.length - 1].push([b, i] as const);
  });
  return woerter.filter((w) => w.length > 0);
}

/** Ein Morsezeichen als Punkte und Striche. Buchstaben sind durch Leerzeichen getrennt, Wörter durch „/“. */
export function MorseAnzeige({
  code,
  markiert,
  beschriftung,
  klein,
  kopf,
}: {
  code: string;
  /** Eine Beschriftung über jeder Gruppe (z. B. die Ziffer) */
  kopf?: readonly string[];
  /** Kleinere Zeichen, z. B. auf Karten */
  klein?: boolean;
  /** Index des Buchstabens, der hervorgehoben wird */
  markiert?: number;
  beschriftung?: string;
}) {
  const buchstaben = code.split(" ");
  const lesbar = buchstaben
    .map((b, i) => `${kopf?.[i] ? `${kopf[i]}: ` : ""}${b === "/" ? "Wortende" : b.replace(/\./g, "kurz ").replace(/-/g, "lang ").trim()}`)
    .join(", ");
  return (
    <div className={`kd-comp kd-morse${klein ? " kd-morse--klein" : ""}`} role="img" aria-label={`${beschriftung ? `${beschriftung}: ` : ""}${lesbar || "leer"}`}>
      {(kopf ? [buchstaben.map((b, i) => [b, i] as const)] : gruppiere(buchstaben)).map((wort, w) => (
        <span key={w} className="kd-morse__wortgruppe" aria-hidden="true">
          {w > 0 && <span className="kd-morse__wort" />}
          {wort.map(([b, i]) =>
            b === "/" ? (
              <span key={i} className="kd-morse__wort" />
            ) : kopf?.[i] ? (
              <span key={i} className="kd-morse__spalte">
                <span className="kd-morse__kopf kd-num">{kopf[i]}</span>
                <span className="kd-morse__buchstabe" data-markiert={markiert === i ? "ja" : undefined}>
                  {b.split("").map((z, k) => (
                    <span key={k} className={z === "." ? "kd-morse__punkt" : "kd-morse__strich"} />
                  ))}
                </span>
              </span>
            ) : (
              <span key={i} className="kd-morse__buchstabe" data-markiert={markiert === i ? "ja" : undefined}>
                {b.split("").map((z, k) => (
                  <span key={k} className={z === "." ? "kd-morse__punkt" : "kd-morse__strich"} />
                ))}
              </span>
            ),
          )}
        </span>
      ))}
    </div>
  );
}

/** Blinklicht: spielt einen Morsecode als Licht (und Klang entfällt). Ohne bewegte Darstellung bei „reduzierte Bewegung“. */
export function MorseLicht({ code, einheitMs = 220 }: { code: string; einheitMs?: number }) {
  const [an, setAn] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const timer = useRef<number[]>([]);
  const reduziert = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => () => timer.current.forEach(clearTimeout), []);
  const abspielen = () => {
    timer.current.forEach(clearTimeout);
    timer.current = [];
    let t = 0;
    const plane = (leuchten: boolean, dauer: number) => {
      timer.current.push(window.setTimeout(() => setAn(leuchten), t));
      t += dauer;
    };
    for (const z of code) {
      if (z === ".") {
        plane(true, einheitMs);
        plane(false, einheitMs);
      } else if (z === "-") {
        plane(true, einheitMs * 3);
        plane(false, einheitMs);
      } else if (z === " ") {
        plane(false, einheitMs * 2);
      } else if (z === "/") {
        plane(false, einheitMs * 4);
      }
    }
    setLaeuft(true);
    timer.current.push(
      window.setTimeout(() => {
        setAn(false);
        setLaeuft(false);
      }, t),
    );
  };
  return (
    <div className="kd-comp kd-morse-licht">
      <span className="kd-morse-licht__lampe" data-an={an ? "ja" : "nein"} aria-hidden="true" />
      <button type="button" className="kd-knopf" onClick={abspielen} disabled={laeuft || reduziert}>
        {laeuft ? "Blinkt …" : "Als Licht abspielen"}
      </button>
      {reduziert && <span className="kd-klein">Bewegung ist reduziert, darum blinkt nichts.</span>}
    </div>
  );
}

/** Eingabe mit Punkt- und Strichtaste (ohne Zeitmessung). */
export function MorseEingabe({
  wert,
  onChange,
  maxLaenge = 40,
  weiter,
}: {
  /** Die bisherige Eingabe, Buchstaben durch Leerzeichen getrennt */
  wert: string;
  onChange: (wert: string) => void;
  maxLaenge?: number;
  /** Morse-Satz (ein Zeichen nach dem anderen): statt „Buchstabe fertig“ eine Taste, die zum nächsten Zeichen springt */
  weiter?: { onClick: () => void; disabled?: boolean };
}) {
  const hinzu = (z: string) => wert.length < maxLaenge && onChange(wert + z);
  return (
    <div className="kd-comp kd-morse-eingabe">
      {wert.trim() ? (
        <MorseAnzeige code={wert.trim()} beschriftung="Deine Eingabe" />
      ) : (
        <div className="kd-comp kd-morse kd-morse--leer" role="img" aria-label="Deine Eingabe: leer">
          <span aria-hidden="true">Tippe kurz und lang</span>
        </div>
      )}
      <div className="kd-morse-eingabe__tasten" role="group" aria-label="Morsetaste">
        <button type="button" className="kd-taste" onClick={() => hinzu(".")} aria-label="Punkt, kurz">
          <span className="kd-morse__punkt" aria-hidden="true" />
          <span>kurz</span>
        </button>
        <button type="button" className="kd-taste" onClick={() => hinzu("-")} aria-label="Strich, lang">
          <span className="kd-morse__strich" aria-hidden="true" />
          <span>lang</span>
        </button>
        {weiter ? (
          <button type="button" className="kd-taste kd-taste--neu" onClick={weiter.onClick} disabled={weiter.disabled}>
            Nächstes Zeichen
          </button>
        ) : (
          <button
            type="button"
            className="kd-taste kd-taste--neu"
            onClick={() => wert && !wert.endsWith(" ") && hinzu(" ")}
            disabled={!wert || wert.endsWith(" ")}
          >
            Buchstabe fertig
          </button>
        )}
        <button
          type="button"
          className="kd-taste kd-taste--zurueck"
          onClick={() => onChange(wert.slice(0, -1))}
          disabled={!wert}
          aria-label="Letztes Zeichen löschen"
        >
          ⌫
        </button>
      </div>
    </div>
  );
}

/** Morse-Satz: das Zeichen zwischen zwei Wörtern. Eine Taste setzt die Wortgrenze (die große Lücke), noch einmal tippen nimmt sie zurück. */
export function WortgrenzeFeld({
  gesetzt,
  onSetze,
  weiter,
}: {
  gesetzt: boolean;
  /** undefined: gesperrt (nach dem Prüfen) */
  onSetze?: (gesetzt: boolean) => void;
  weiter?: { onClick: () => void; disabled?: boolean };
}) {
  return (
    <div className="kd-comp kd-morse-eingabe">
      {gesetzt ? (
        <MorseAnzeige code="/" beschriftung="Zwischen den Wörtern" />
      ) : (
        <div className="kd-comp kd-morse kd-morse--leer" role="img" aria-label="Zwischen den Wörtern: leer">
          <span aria-hidden="true">Noch keine Wortgrenze</span>
        </div>
      )}
      <div className="kd-morse-eingabe__tasten kd-morse-eingabe__tasten--grenze" role="group" aria-label="Wortgrenze">
        <button type="button" className="kd-taste kd-taste--grenze" aria-pressed={gesetzt} disabled={!onSetze} onClick={() => onSetze?.(!gesetzt)}>
          {gesetzt ? "Wortgrenze gesetzt" : "Wortgrenze setzen"}
        </button>
        {weiter && (
          <button type="button" className="kd-taste kd-taste--neu" onClick={weiter.onClick} disabled={weiter.disabled}>
            Nächstes Zeichen
          </button>
        )}
      </div>
    </div>
  );
}

/** Die Tafel zum Nachsehen. `kompakt` zeigt alle Zeichen in dichteren Spalten, ohne etwas wegzulassen. */
export function MorseTafel({ kompakt = false }: { kompakt?: boolean }) {
  return (
    <div
      className={`kd-comp kd-tafel kd-tafel--morse${kompakt ? " kd-tafel--morse-kompakt" : ""}`}
      role="list"
      aria-label="Morsecode, Buchstaben A bis Z"
    >
      {BUCHSTABEN.map((z) => (
        <div key={z} role="listitem" className="kd-tafel__zelle kd-tafel__zelle--zeile">
          <span className="kd-tafel__name">{z}</span>
          <MorseAnzeige code={MORSE[z]} beschriftung={z} klein={kompakt} />
        </div>
      ))}
    </div>
  );
}
