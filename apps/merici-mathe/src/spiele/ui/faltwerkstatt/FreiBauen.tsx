// Freie Bauen-Runde: sechs Quadrate auf ein Raster legen, dann ausschneiden und selbst zufalten.
import { useState } from "react";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { netzAusFeldern, zusammen, type Feld, type Netz } from "../../faltwerkstatt";
import { FARBEN } from "./marken";

export function FreiBauen({ onFertig }: { onFertig: (netz: Netz) => void }) {
  const [felder, setFelder] = useState<Feld[]>([]);
  const nr = (x: number, y: number) => felder.findIndex((f) => f[0] === x && f[1] === y);
  const tippe = (x: number, y: number) => {
    const i = nr(x, y);
    if (i < 0 && felder.length >= 6) return;
    setFelder(i < 0 ? [...felder, [x, y]] : felder.filter((_, j) => j !== i));
    klang("plopp");
  };
  const netz = netzAusFeldern(felder);
  const stand = !zusammen(felder)
    ? "Alle Quadrate müssen an einer Kante zusammenhängen."
    : felder.length < 6 ? `${felder.length} von 6 Quadraten` : "6 Quadrate liegen.";
  return (
    <>
      <div className="fw-frei">
        <div className="fw-raster" role="group" aria-label="Raster für dein Netz">
          {Array.from({ length: 24 }, (_, i) => {
            const x = i % 6, y = Math.floor(i / 6), n = nr(x, y);
            return (
              <button key={i} type="button" aria-pressed={n >= 0} aria-label={`Feld Spalte ${x + 1}, Zeile ${y + 1}`} data-feld={`${x}:${y}`}
                className={n >= 0 ? "an" : ""} style={n >= 0 ? { background: FARBEN[n] } : undefined} onClick={() => tippe(x, y)} />
            );
          })}
        </div>
        <p aria-live="polite">{stand}</p>
      </div>
      <div className="sm-leiste">
        <button type="button" className="button fw-knopf" disabled={!felder.length} onClick={() => setFelder([])}>Alles weg</button>
        <button type="button" className="button primary fw-knopf" disabled={!netz} onClick={() => onFertig(netz!)}>Ausschneiden</button>
      </div>
    </>
  );
}
