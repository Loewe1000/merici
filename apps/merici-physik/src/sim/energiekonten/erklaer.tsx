// Widget für das Erklär-Level „So liest du ein Energiekonto“: die Skaterin verschieben und zusehen, wie die Kästchen das Konto wechseln.
// Szene, Zahlen und Säulen sind dieselben wie in den Leveln (Buehne, physik.ts, Saeulen).
import { useState } from "react";
import { KONTEN, kaestchenGenau, kaestchenText, kontenSumme } from "../../content/physik/konten";
import { ErklaerRegler } from "../erklaer/Regler";
import { Buehne } from "./Buehne";
import { S, fahrt, fahrtKennung, kontenVon, normalisiere } from "./physik";
import { Saeulen } from "./Saeulen";
import "./energiekonten.css";

const Z = normalisiere({ szene: S.skatepark, start: 8, umgebung: false });
const niemals = () => false;
const nichts = () => {};

export function KontenLesenWidget() {
  const [tick, setTick] = useState(0);
  const f = fahrt(Z);
  const { H, B } = f.werte(tick);
  const konten = kontenVon(Z);
  return (
    <div className="erkl-widget ek-erklaer">
      <div className="ek-erklaer-bild">
        <Buehne z={Z} kennung={fahrtKennung(Z)} tick={tick} aktiv={-1} waerme={false} still ohneMarken onStelle={nichts} erreichbar={niemals} />
        <Saeulen titel="Energiekonten" konten={konten} werte={{ H, B }} skala={f.skala} fuss={`zusammen ${kaestchenText(kontenSumme({ H, B }))}`} />
      </div>
      <p className="ek-legende">{konten.map((k) => <span key={k}><b style={{ background: KONTEN[k].hell, borderColor: KONTEN[k].farbe }}>{k}</b> {KONTEN[k].name}</span>)}</p>
      {/* einmal von A bis auf die andere Seite: die halbe Schleife */}
      <ErklaerRegler label="Verschiebe die Skaterin:" wert={tick} text={`${kaestchenGenau(H)} Kästchen hoch`} min={0} max={Math.round(f.ende / 2)} schritt={1} onChange={setTick} />
    </div>
  );
}
