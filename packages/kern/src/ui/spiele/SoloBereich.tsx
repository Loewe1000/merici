// Spielbereich eines Einzelspiels (SoloSpielInfo): Stufe wählen, spielen, am Ende „geschafft“ oder „Nochmal“.
// Sterne: höchste geschaffte Stufe (gespeichert wie bei den Zugspielen unter der Variante „stufen“). Keine Ranglisten.
import { useCallback, useEffect, useState } from "react";
import { SOLO_SPIELE, SOLO_VARIANTE } from "../../spiele";
import type { GegnerStufe } from "../../spiele/types";
import { SOLO_UI } from "./registry";
import { SpielRahmen } from "./SpielRahmen";
import { spieleApi } from "./spiele-api";
import "./spiele.css";

type Ansicht = { art: "wahl" } | { art: "spiel"; stufe: GegnerStufe; runde: number; ende: null | boolean };

const STUFEN: GegnerStufe[] = [1, 2, 3];

export function SoloBereich({ spiel, angemeldet }: { spiel: string; angemeldet: boolean }) {
  const info = SOLO_SPIELE[spiel];
  const Spiel = SOLO_UI[spiel];
  const [ansicht, setAnsicht] = useState<Ansicht>({ art: "wahl" });
  const [sterne, setSterne] = useState(0);
  const [stufe, setStufe] = useState<GegnerStufe>(1);

  useEffect(() => {
    if (!angemeldet || !info) return;
    spieleApi.bestwerte(spiel).then((b) => {
      const s = b.sterne[SOLO_VARIANTE] ?? 0;
      setSterne(s);
      setStufe((Math.min(3, s + 1)) as GegnerStufe);
    }).catch(() => undefined);
  }, [spiel, angemeldet, info]);

  const fertig = useCallback((geschafft: boolean) => {
    setAnsicht((a) => (a.art === "spiel" && a.ende === null ? { ...a, ende: geschafft } : a));
    if (ansicht.art !== "spiel") return;
    if (geschafft) setSterne((s) => Math.max(s, ansicht.stufe));
    if (angemeldet) spieleApi.ergebnis(spiel, SOLO_VARIANTE, ansicht.stufe, geschafft).then((b) => setSterne(b.sterne[SOLO_VARIANTE] ?? 0)).catch(() => undefined);
  }, [ansicht, angemeldet, spiel]);

  if (!info || !Spiel) return <p className="calm-note">Dieses Spiel gibt es gerade nicht.</p>;

  if (ansicht.art === "spiel") {
    const { stufe: s, runde, ende } = ansicht;
    return (
      <SpielRahmen spiel={spiel} zurueck="Stufen" onZurueck={() => setAnsicht({ art: "wahl" })} chip={`Stufe ${s}`}
        anleitung={<><p>{info.kurz}</p>{info.anleitung && <p>{info.anleitung}</p>}<p className="muted">{info.ziel}</p></>}>
        <div className={"solo-feld" + (ende !== null ? " vorbei" : "")}>
          <Spiel key={`${s}-${runde}`} stufe={s} onFertig={fertig} />
        </div>
        {ende !== null && (
          <div className={"spiel-ende" + (ende ? " geschafft" : "")} role="status">
            {ende
              ? <p><strong>Stufe {s} geschafft!</strong> <span className="spiel-sterne" aria-label={`${s} von 3 Sternen`}>{"★".repeat(s)}{"☆".repeat(3 - s)}</span> {s < 3 ? "Traust du dich an die nächste Stufe?" : "Das war die schwerste Stufe."}</p>
              : <p>Diesmal hat es noch nicht gereicht. {info.ziel}</p>}
            <div className="spiel-knoepfe">
              {ende && s < 3 && <button type="button" className="button primary" onClick={() => { setStufe((s + 1) as GegnerStufe); setAnsicht({ art: "spiel", stufe: (s + 1) as GegnerStufe, runde: 1, ende: null }); }}>Stufe {s + 1}</button>}
              <button type="button" className={"button" + (ende && s < 3 ? "" : " primary")} onClick={() => setAnsicht({ art: "spiel", stufe: s, runde: runde + 1, ende: null })}>Nochmal</button>
            </div>
          </div>
        )}
      </SpielRahmen>
    );
  }

  return (
    <section className="spiel-bereich spiel-start">
      <fieldset className="spiel-wahl">
        <legend>Welche Stufe?</legend>
        {STUFEN.map((s) => (
          <label key={s} className={"spiel-karte" + (stufe === s ? " gewaehlt" : "")}>
            <input type="radio" name="stufe" checked={stufe === s} onChange={() => setStufe(s)} />
            <strong>Stufe {s}{sterne >= s && <span className="spiel-sterne" aria-label="geschafft">{"★".repeat(s)}</span>}</strong>
            <span>{info.stufen[s]}</span>
          </label>
        ))}
      </fieldset>
      <p className="spiel-ziel">{info.ziel} Schaffst du Stufe {stufe}, bekommst du {stufe === 1 ? "einen Stern" : `${stufe} Sterne`}.</p>
      <div className="spiel-los"><button type="button" className="button primary big" onClick={() => setAnsicht({ art: "spiel", stufe, runde: 1, ende: null })}>Los geht’s</button></div>
    </section>
  );
}
