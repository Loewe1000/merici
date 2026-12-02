import { useRef, type KeyboardEvent } from "react";
import { zuBasis } from "../../../content/kodier/zahlen";
import "./kodier.css";
import "./zahlen.css";

/**
 * Zwei Tabellenformen für den Rechenweg:
 * - Basis 2, Modus „lesen“: Quer wie eine Stellentafel; die Bits stehen als Binärzahl in einer Zeile, darunter tippt das Kind
 *   je Stelle den Beitrag an (0 oder der Stellenwert).
 * - Basis 16, Modus „schreiben“: Ein Hex-Byte steht da, das Kind trägt die beiden Viererblöcke ein.
 * - Basis 16, Modus „lesen“: Ein Hex-Byte steht da, das Kind trägt je Ziffer den Wert und den Beitrag (16er und 1er) ein.
 */
export default function StellenFeld({
  zahl,
  basis,
  stellen,
  modus,
  werte,
  onChange,
  summe,
  gesperrt,
}: {
  zahl: number;
  basis: 2 | 16;
  stellen: number;
  modus: "lesen" | "schreiben";
  werte: readonly string[];
  onChange: (werte: string[]) => void;
  /** Optionales Summenfeld; die Summe ist die gesuchte Dezimalzahl. */
  summe?: { wert: string; onChange: (wert: string) => void };
  gesperrt?: boolean;
}) {
  const huelle = useRef<HTMLDivElement>(null);
  /** Enter springt zum nächsten Feld (die Beitragsfelder, zuletzt die Summe). Auf dem Tablet ohne Eingabetaste helfen die Knöpfe. */
  const weiter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const felder = Array.from(huelle.current?.querySelectorAll<HTMLInputElement>("input:not(:disabled)") ?? []);
    const nach = felder[felder.indexOf(e.currentTarget) + 1];
    if (nach) {
      e.preventDefault();
      nach.focus();
    }
  };
  const setze = (index: number, wert: string) => {
    const neu = [...werte];
    neu[index] = wert;
    onChange(neu);
  };
  if (basis === 2 && modus === "lesen") {
    const bin = zuBasis(zahl, 2, stellen);
    return (
      <div ref={huelle} className="kd-stellen-block">
        <table className="kd-comp kd-stellen kd-stellen--quer">
          <caption className="kd-visually-hidden">Stellenwerttabelle für die Binärzahl {bin}</caption>
          <colgroup>
            <col className="kd-stellen__kopfspalte" />
          </colgroup>
          <tbody>
            <tr>
              <th scope="row">Stellenwert</th>
              {Array.from({ length: stellen }, (_, i) => (
                <td key={i} className="kd-num kd-stellen__gewicht">{2 ** (stellen - 1 - i)}</td>
              ))}
            </tr>
            <tr className="kd-stellen__zahl">
              <th scope="row">Binär&shy;zahl</th>
              {Array.from({ length: stellen }, (_, i) => (
                <td key={i} className="kd-num">{bin[i]}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Beitrag</th>
              {Array.from({ length: stellen }, (_, i) => {
                const gewicht = String(2 ** (stellen - 1 - i));
                const wert = werte[i] ?? "";
                // Antippen wechselt zwischen 0 und dem Stellenwert (leer: zuerst 0).
                return (
                  <td key={i}>
                    <button
                      type="button"
                      className="kd-stellen__knopf kd-num"
                      aria-label={`Beitrag der Stelle mit dem Stellenwert ${gewicht}: ${wert || "leer"}. Antippen wechselt zwischen 0 und ${gewicht}.`}
                      data-leer={wert ? undefined : "ja"}
                      data-lang={wert.length > 2 ? "ja" : undefined}
                      disabled={gesperrt}
                      onClick={() => setze(i, wert === "0" ? gewicht : "0")}
                    >
                      {wert || "?"}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
        {summe && (
        <label className="kd-ergebnis">
          <span>Summe der Beiträge</span>
          <input
            className="kd-feld kd-num"
            inputMode="numeric"
            autoComplete="off"
            aria-label="Summe der Beiträge"
            value={summe.wert}
            disabled={gesperrt}
            enterKeyHint="done"
            onChange={(e) => summe.onChange(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
          />
        </label>
        )}
      </div>
    );
  }
  if (basis === 16 && modus === "lesen") {
    // Hex nach dezimal: Je Ziffer der Wert (0 bis 15) und der Beitrag (Wert mal Stellenwert 16 oder 1), darunter die Summe.
    // Die Felder stehen in `werte` in der Reihenfolge Wert links, Beitrag links, Wert rechts, Beitrag rechts (siehe hexLesenSoll).
    const hexText = zuBasis(zahl, 16, 2);
    return (
      <div ref={huelle} className="kd-stellen-block">
        <table className="kd-comp kd-stellen kd-stellen--hex">
          <caption className="kd-visually-hidden">Stellenwerttabelle für das Hex-Byte {hexText}</caption>
          <thead>
            <tr>
              <th scope="col">Stellen&shy;wert</th>
              <th scope="col">Hex-Ziffer</th>
              <th scope="col">Wert der Ziffer</th>
              <th scope="col">Beitrag</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1].map((i) => {
              const gewicht = i === 0 ? 16 : 1;
              return (
                <tr key={i}>
                  <th scope="row" className="kd-num">{gewicht}</th>
                  <td className="kd-num kd-stellen__ziffer">{hexText[i]}</td>
                  <td>
                    <input
                      className="kd-feld kd-num"
                      inputMode="numeric"
                      enterKeyHint="next"
                      autoComplete="off"
                      aria-label={`Wert der Hex-Ziffer ${hexText[i]}`}
                      value={werte[2 * i] ?? ""}
                      disabled={gesperrt}
                      onKeyDown={weiter}
                      onChange={(e) => setze(2 * i, e.target.value.replace(/[^0-9]/g, "").slice(0, 2))}
                    />
                  </td>
                  <td>
                    <input
                      className="kd-feld kd-num"
                      inputMode="numeric"
                      enterKeyHint="next"
                      autoComplete="off"
                      aria-label={`Beitrag der Hex-Ziffer ${hexText[i]} mit dem Stellenwert ${gewicht}`}
                      value={werte[2 * i + 1] ?? ""}
                      disabled={gesperrt}
                      onKeyDown={weiter}
                      onChange={(e) => setze(2 * i + 1, e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {summe && (
          <label className="kd-ergebnis">
            <span>Summe der Beiträge</span>
            <input
              className="kd-feld kd-num"
              inputMode="numeric"
              autoComplete="off"
              aria-label="Summe der Beiträge"
              value={summe.wert}
              disabled={gesperrt}
              enterKeyHint="done"
              onChange={(e) => summe.onChange(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
            />
          </label>
        )}
      </div>
    );
  }
  const hex = zuBasis(zahl, 16, 2);
  return (
    <table className="kd-comp kd-stellen">
      <caption className="kd-visually-hidden">Viererblöcke für das Hex-Byte {hex}</caption>
      <thead>
        <tr>
          <th scope="col">Hex-Ziffer</th>
          <th scope="col">Viererblock</th>
        </tr>
      </thead>
      <tbody>
        {[0, 1].map((i) => (
          <tr key={i}>
            <th scope="row" className="kd-num">{hex[i]}</th>
            <td>
              <span className="kd-stellen__gewichte">Stellenwerte<span className="kd-stellen__ziffern kd-num" aria-hidden="true"><span>8</span><span>4</span><span>2</span><span>1</span></span></span>
              <input
                className="kd-feld kd-feld--bits kd-num"
                inputMode="numeric"
                autoComplete="off"
                aria-label={`Viererblock der Hex-Ziffer ${hex[i]}`}
                value={werte[i] ?? ""}
                disabled={gesperrt}
                onChange={(e) => setze(i, e.target.value.replace(/[^01]/g, "").slice(0, 4))}
              />
              <span className="kd-stellen__wert kd-num">{/^[01]{4}$/.test(werte[i] ?? "") ? `dein Block ergibt ${parseInt(werte[i], 2)}` : ""}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
