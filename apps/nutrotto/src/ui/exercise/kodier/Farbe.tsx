import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { zuBasis } from "../../../content/kodier/zahlen";
import "./kodier.css";
import "./zahlen.css";

export type Rgb = readonly [number, number, number];

export const hexCode = ([r, g, b]: Rgb): string => `#${[r, g, b].map((w) => zuBasis(w, 16, 2)).join("")}`;

/** Eine Farbfläche. Die Farbe steht nie allein: Name und Zahlen stehen als Text dabei (Farbsehschwäche). */
export function Farbfeld({
  rgb,
  name,
  zeigeZahlen = true,
  zeigeHex = false,
  gross,
}: {
  rgb: Rgb;
  name?: string;
  zeigeZahlen?: boolean;
  zeigeHex?: boolean;
  gross?: boolean;
}) {
  const [r, g, b] = rgb;
  return (
    <div className={`kd-comp kd-farbfeld${gross ? " kd-farbfeld--gross" : ""}`}>
      <div
        className="kd-farbfeld__flaeche"
        style={{ background: `rgb(${r} ${g} ${b})` }}
        role="img"
        aria-label={zeigeZahlen ? `${name ? `${name}, ` : ""}Rot ${r}, Grün ${g}, Blau ${b}` : name ? name : "Farbfläche"}
      />
      {(name || zeigeZahlen || zeigeHex) && (
        <div className="kd-farbfeld__text" aria-hidden={zeigeZahlen ? undefined : true}>
          {name && <strong>{name}</strong>}
          {zeigeZahlen && <span className="kd-num">{`${r}, ${g}, ${b}`}</span>}
          {zeigeHex && <span className="kd-num">{hexCode(rgb)}</span>}
        </div>
      )}
    </div>
  );
}

const KANAELE = [
  { name: "Rot", kurz: "R", klasse: "rot" },
  { name: "Grün", kurz: "G", klasse: "gruen" },
  { name: "Blau", kurz: "B", klasse: "blau" },
] as const;

/** Farbmischer: drei Regler von 0 bis 255 mit Zahlenfeld und Plus-Minus-Knöpfen, Farbfläche und (auf Wunsch) Hex-Code. */
export default function Farbmischer({
  wert,
  onChange,
  zeigeHex = false,
  ziel,
  zeigeZielZahlen = true,
}: {
  wert: Rgb;
  /** Fehlt `onChange`, ist der Mischer nur zum Ansehen. */
  onChange?: (rgb: [number, number, number]) => void;
  zeigeHex?: boolean;
  /** Zielfarbe als zweite Fläche zum Vergleichen */
  ziel?: Rgb;
  /** Zielzahlen zeigen; bei Mischaufgaben ausblenden, damit nicht abgeschrieben wird (ein Knopf zeigt sie auf Wunsch). */
  zeigeZielZahlen?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  // Beim Tippen darf das Feld kurz leer sein oder „05“ zeigen; erst beim Verlassen steht wieder die Zahl.
  const [tippt, setTippt] = useState<(string | null)[]>([null, null, null]);
  const [zielZahlenAn, setZielZahlenAn] = useState(false);
  const setzeZahl = (kanal: number, zahl: number) => {
    if (!onChange) return;
    const neu: [number, number, number] = [wert[0], wert[1], wert[2]];
    neu[kanal] = Math.max(0, Math.min(255, Math.round(zahl)));
    onChange(neu);
  };
  const tippe = (kanal: number, text: string) => {
    const nur = text.replace(/[^0-9]/g, "").slice(0, 3);
    const zahl = nur === "" ? 0 : Number(nur);
    setTippt((alt) => alt.map((t, i) => (i === kanal ? (zahl > 255 ? "255" : nur) : t)));
    setzeZahl(kanal, zahl);
  };
  const verlasse = (kanal: number) => setTippt((alt) => alt.map((t, i) => (i === kanal ? null : t)));
  const schritt = (kanal: number, delta: number) => {
    setTippt((alt) => alt.map((t, i) => (i === kanal ? null : t)));
    setzeZahl(kanal, wert[kanal] + delta);
  };
  const zielMitZahlen = zeigeZielZahlen || zielZahlenAn;
  return (
    <div className="kd-comp kd-mischer">
      <div className="kd-mischer__flaechen">
        <Farbfeld rgb={wert} name={onChange ? "Deine Farbe" : "Die Mischung"} zeigeHex={zeigeHex} gross />
        {ziel && (
          <div className="kd-mischer__ziel">
            <Farbfeld rgb={ziel} name="Zielfarbe" zeigeZahlen={zielMitZahlen} zeigeHex={false} gross />
            {!zeigeZielZahlen && (
              <button type="button" className="kd-mischer__zahlenknopf" aria-pressed={zielZahlenAn} onClick={() => setZielZahlenAn((an) => !an)}>
                {zielZahlenAn ? "Zahlen verbergen" : "Zahlen der Zielfarbe zeigen"}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="kd-mischer__regler">
        {KANAELE.map((k, i) => (
          <div key={k.name} className="kd-regler" data-kanal={k.klasse}>
            <label htmlFor={`${uid}-${i}`} className="kd-regler__name">
              {k.name}
            </label>
            <div className="kd-regler__stell">
              {onChange && (
                <>
                  <button type="button" className="kd-regler__knopf" onClick={() => schritt(i, -10)} aria-label={`${k.name} um 10 kleiner`}>
                    −10
                  </button>
                  <button type="button" className="kd-regler__knopf" onClick={() => schritt(i, -1)} aria-label={`${k.name} um 1 kleiner`}>
                    <Minus size={20} strokeWidth={3.5} aria-hidden="true" />
                  </button>
                </>
              )}
              <input
                id={`${uid}-${i}`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={tippt[i] ?? String(wert[i])}
                disabled={!onChange}
                onChange={(e) => tippe(i, e.target.value)}
                onBlur={() => verlasse(i)}
                aria-label={`${k.name}, Zahl von 0 bis 255`}
                className="kd-regler__zahl kd-num"
              />
              {onChange && (
                <>
                  <button type="button" className="kd-regler__knopf" onClick={() => schritt(i, 1)} aria-label={`${k.name} um 1 größer`}>
                    <Plus size={20} strokeWidth={3.5} aria-hidden="true" />
                  </button>
                  <button type="button" className="kd-regler__knopf" onClick={() => schritt(i, 10)} aria-label={`${k.name} um 10 größer`}>
                    +10
                  </button>
                </>
              )}
            </div>
            <input
              type="range"
              min={0}
              max={255}
              value={wert[i]}
              disabled={!onChange}
              onChange={(e) => {
                setTippt((alt) => alt.map((t, j) => (j === i ? null : t)));
                setzeZahl(i, Number(e.target.value));
              }}
              aria-label={`${k.name}, Regler`}
              aria-valuetext={`${k.name} ${wert[i]}`}
              className="kd-regler__schieber"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Drei Balken für die drei Werte: macht „welcher Wert überwiegt“ sichtbar. Die Zahl steht immer dabei. */
export function RgbBalken({ rgb }: { rgb: Rgb }) {
  return (
    <div className="kd-comp kd-rgb-balken" role="group" aria-label={`Rot ${rgb[0]}, Grün ${rgb[1]}, Blau ${rgb[2]}, jeder Wert von 0 bis 255`}>
      <div className="kd-rgb-balken__skala" aria-hidden="true">
        <span />
        <span className="kd-rgb-balken__enden">
          <span>0 (aus)</span>
          <span>255 (voll)</span>
        </span>
        <span />
      </div>
      {KANAELE.map((k, i) => (
        <div key={k.name} className="kd-rgb-balken__zeile" data-kanal={k.klasse}>
          <span>{k.name}</span>
          <span className="kd-rgb-balken__spur" aria-hidden="true">
            <span className="kd-rgb-balken__fuell" style={{ display: "block", width: `${(rgb[i] / 255) * 100}%` }} />
          </span>
          <span className="kd-num">{rgb[i]}</span>
        </div>
      ))}
    </div>
  );
}
