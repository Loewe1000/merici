import { ZIFFERN, bits, zuBasis } from "../../../content/kodier/zahlen";
import "./kodier.css";
import "./zahlen.css";

/**
 * Ein Byte als zwei Viererblöcke. Jeder Block hat vier Bit mit den Stellenwerten 8, 4, 2, 1 und darunter seine
 * Hex-Ziffer. Mit `onChange` lassen sich die Bits anklicken (Viererblock-Schalter).
 */
export default function HexBloecke({
  wert,
  onChange,
  zeigeZiffer = true,
  zeigeDezimal = false,
  markiert,
}: {
  /** 0 bis 255 */
  wert: number;
  onChange?: (wert: number) => void;
  /** Die Hex-Ziffer unter dem Block */
  zeigeZiffer?: boolean;
  /** Dezimalwert jedes Blocks (0 bis 15) */
  zeigeDezimal?: boolean;
  /** Welcher Block (0 oder 1) hervorgehoben wird */
  markiert?: number;
}) {
  const alle = bits(wert, 8);
  const umschalten = (index: number) => {
    if (!onChange) return;
    const neu = [...alle];
    neu[index] = neu[index] ? 0 : 1;
    onChange(neu.reduce((s, b) => s * 2 + b, 0));
  };
  return (
    <div className="kd-comp kd-hex" role="group" aria-label={`Byte ${zuBasis(wert, 2, 8)}, hexadezimal ${zuBasis(wert, 16, 2)}`}>
      {[0, 1].map((block) => {
        const teil = alle.slice(block * 4, block * 4 + 4);
        const w = teil.reduce((s, b) => s * 2 + b, 0);
        return (
          <div key={block} className="kd-hex__block" data-markiert={markiert === block ? "ja" : undefined}>
            <div className="kd-hex__bits">
              {teil.map((bit, k) => {
                const stelle = block * 4 + k;
                const gewicht = 8 >> k;
                return (
                  <button
                    key={k}
                    type="button"
                    className="kd-hex__bit kd-num"
                    data-an={bit ? "ja" : "nein"}
                    disabled={!onChange}
                    aria-pressed={!!bit}
                    aria-label={`Bit mit Stellenwert ${gewicht} im ${block === 0 ? "ersten" : "zweiten"} Block, ${bit ? "an" : "aus"}`}
                    onClick={() => umschalten(stelle)}
                  >
                    <span className="kd-hex__gewicht" aria-hidden="true">
                      {gewicht}
                    </span>
                    {bit}
                  </button>
                );
              })}
            </div>
            {zeigeDezimal && <div className="kd-hex__dezimal kd-num">= {w}</div>}
            {zeigeZiffer && (
              <div className="kd-hex__ziffer kd-num" aria-label={`Hex-Ziffer ${ZIFFERN[w]}`}>
                {ZIFFERN[w]}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Die Tafel 0 bis F mit Dezimalwert und Viererblock. */
export function HexTafel() {
  return (
    <table className="kd-comp kd-hextafel">
      <caption className="kd-visually-hidden">Hexadezimalziffern mit Dezimalwert und Binärblock</caption>
      <thead>
        <tr>
          <th scope="col">Hex</th>
          <th scope="col">Dezimal</th>
          <th scope="col">Binär</th>
        </tr>
      </thead>
      <tbody>
        {ZIFFERN.split("").map((z, i) => (
          <tr key={z}>
            <th scope="row" className="kd-num">
              {z}
            </th>
            <td className="kd-num">{i}</td>
            <td className="kd-num">{zuBasis(i, 2, 4)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
