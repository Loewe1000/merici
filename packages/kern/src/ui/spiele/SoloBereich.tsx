// Spielbereich eines Einzelspiels (SoloSpielInfo): Stufe wählen, spielen, am Ende „geschafft“ oder „Nochmal“.
// Sterne: höchste geschaffte Stufe (gespeichert wie bei den Zugspielen unter der Variante „stufen“). Keine Ranglisten.
import { useCallback, useEffect, useRef, useState } from "react";
import { SOLO_SPIELE, SOLO_VARIANTE } from "../../spiele";
import type { Bilanz, GegnerStufe } from "../../spiele/types";
import { Finale } from "./gefuehl/Finale";
import { neueStatistik } from "./gefuehl/kontext";
import { Stationen } from "./gefuehl/Stationen";
import { Titelkarte } from "./gefuehl/Titelkarte";
import { weltVon } from "./gefuehl/welten";
import { SOLO_UI, WELTEN } from "./registry";
import { SpielRahmen } from "./SpielRahmen";
import { spieleApi } from "./spiele-api";
import "./spiele.css";

type Ansicht = { art: "wahl" } | { art: "spiel"; stufe: GegnerStufe; runde: number; ende: null | boolean; bilanz?: Bilanz };

export function SoloBereich({ spiel, angemeldet }: { spiel: string; angemeldet: boolean }) {
  const info = SOLO_SPIELE[spiel];
  const Spiel = SOLO_UI[spiel];
  const [ansicht, setAnsicht] = useState<Ansicht>({ art: "wahl" });
  const [sterne, setSterne] = useState(0);
  const [stufe, setStufe] = useState<GegnerStufe>(1);

  const statistik = useRef(neueStatistik());

  useEffect(() => {
    if (!angemeldet || !info) return;
    spieleApi.bestwerte(spiel).then((b) => {
      const s = b.sterne[SOLO_VARIANTE] ?? 0;
      setSterne(s);
      setStufe((Math.min(3, s + 1)) as GegnerStufe);
    }).catch(() => undefined);
  }, [spiel, angemeldet, info]);

  const fertig = useCallback((geschafft: boolean, bilanz?: Bilanz) => {
    // ohne Bilanz vom Spiel zählt, was der Rahmen mitbekommen hat
    const z = statistik.current;
    const b = bilanz ?? (z.richtig || z.fehler ? { fehler: z.fehler, besteSerie: z.besteSerie } : undefined);
    setAnsicht((a) => (a.art === "spiel" && a.ende === null ? { ...a, ende: geschafft, bilanz: b } : a));
    if (ansicht.art !== "spiel") return;
    if (geschafft) setSterne((s) => Math.max(s, ansicht.stufe));
    if (angemeldet) spieleApi.ergebnis(spiel, SOLO_VARIANTE, ansicht.stufe, geschafft).then((b) => setSterne(b.sterne[SOLO_VARIANTE] ?? 0)).catch(() => undefined);
  }, [ansicht, angemeldet, spiel]);

  if (!info || !Spiel) return <p className="calm-note">Dieses Spiel gibt es gerade nicht.</p>;

  if (ansicht.art === "spiel") {
    const { stufe: s, runde, ende, bilanz } = ansicht;
    const starte = (neu: GegnerStufe, r: number) => { setStufe(neu); setAnsicht({ art: "spiel", stufe: neu, runde: r, ende: null }); };
    return (
      <SpielRahmen spiel={spiel} zurueck="Stufen" onZurueck={() => setAnsicht({ art: "wahl" })} chip={`Stufe ${s}`} lauf={`${s}-${runde}`} statistik={statistik}
        anleitung={<><p>{info.kurz}</p>{info.anleitung && <p>{info.anleitung}</p>}<p className="muted">{info.ziel}</p></>}>
        <div className={"solo-feld" + (ende !== null ? " vorbei" : "")}>
          <Spiel key={`${s}-${runde}`} stufe={s} onFertig={fertig} />
        </div>
        {ende !== null && (
          <Finale key={`${s}-${runde}`} geschafft={ende} stufe={s} bilanz={bilanz}
            titel={ende ? `Stufe ${s} geschafft!` : "Fast! Versuch es noch einmal."}
            text={<p>{ende ? (s < 3 ? "Traust du dich an die nächste Stufe?" : "Das war die schwerste Stufe.") : info.ziel}</p>}
            knoepfe={<>
              {ende && s < 3 && <button type="button" className="button primary" onClick={() => starte((s + 1) as GegnerStufe, 1)}>Stufe {s + 1}</button>}
              <button type="button" className={"button" + (ende && s < 3 ? "" : " primary")} onClick={() => starte(s, runde + 1)}>Nochmal</button>
            </>} />
        )}
      </SpielRahmen>
    );
  }

  const welt = WELTEN[spiel] ?? weltVon(spiel);
  return (
    <section className="spiel-bereich spiel-start" data-welt={welt}>
      <div className="sg-start">
        <Titelkarte spiel={spiel} titel={info.titel} welt={welt} />
        <div className="sg-start-wahl">
          <p className="sg-mission">{info.kurz}</p>
          <Stationen stufe={stufe} sterne={sterne} texte={info.stufen} onStufe={setStufe} />
          <p className="spiel-ziel">{info.ziel} Schaffst du Stufe {stufe}, bekommst du {stufe === 1 ? "einen Stern" : `${stufe} Sterne`}.</p>
          <div className="spiel-los"><button type="button" className="button primary big" onClick={() => setAnsicht({ art: "spiel", stufe, runde: 1, ende: null })}>Los geht’s</button></div>
        </div>
      </div>
    </section>
  );
}
