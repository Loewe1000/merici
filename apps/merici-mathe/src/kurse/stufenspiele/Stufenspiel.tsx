// Level eines Spiels mit Stufen: öffnet das Spiel direkt auf seiner Stufe. Geschafft heißt: gegen die App gewonnen oder die Stufe
// des Einzelspiels geschafft. Angemeldete bekommen dazu wie bisher ihre Bestwerte auf dem Server (game_results).
import { useCallback, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import { SOLO_SPIELE, SPIELE } from "@schule/kern/src/spiele";
import type { Bilanz, Sitz } from "@schule/kern/src/spiele/types";
import { Finale } from "@schule/kern/src/ui/spiele/gefuehl/Finale";
import { neueStatistik } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { ImSpielKopf } from "@schule/kern/src/ui/spiele/kopfSlot";
import { SOLO_UI } from "@schule/kern/src/ui/spiele/registry";
import { SpielRahmen } from "@schule/kern/src/ui/spiele/SpielRahmen";
import { spieleApi } from "@schule/kern/src/ui/spiele/spiele-api";
import { useKursMelden } from "@schule/kern/src/ui/useKursMelden";
import { meldeStelle, type LevelAnsichtProps } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import "@schule/kern/src/ui/spiele/spiele.css";
import "../../spiele/ui";
import { localUserKey } from "../../ui/localData";
import { standText } from "../spielwerk/stand.js";
import { AppPartie, VarianteAnleitung } from "./Partie";
import { stufenLevel } from "./stufenspiele";
import "./stufenspiele.css";

export function Stufenspiel(props: LevelAnsichtProps) {
  return <Lauf key={props.levelId} {...props} />;
}

function Lauf({ kurs, levelId, aendere, folge, oeffne, person }: LevelAnsichtProps) {
  const { spiel, variante, stufe } = stufenLevel(levelId)!;
  const zugspiel = SPIELE[spiel];
  const solo = SOLO_SPIELE[spiel];
  const [runde, setRunde] = useState(1);
  const [beginnt, setBeginnt] = useState<Sitz>(0);
  const [ende, setEnde] = useState<{ geschafft: boolean; bilanz?: Bilanz } | null>(null);
  const statistik = useRef(neueStatistik());
  const { oeffne: meldeFehler, dialog } = useKursMelden(person);
  const jetzt = useRef(aendere);
  jetzt.current = aendere;

  const fertig = useCallback((geschafft: boolean, bilanz?: Bilanz) => {
    // ohne Bilanz vom Einzelspiel zählt, was der Rahmen mitbekommen hat
    const z = statistik.current;
    setEnde({ geschafft, bilanz: bilanz ?? (solo && (z.richtig || z.fehler) ? { fehler: z.fehler, besteSerie: z.besteSerie } : undefined) });
    jetzt.current((alt) => ({ versuche: alt.versuche + 1, ...(geschafft ? { geschafft: true } : {}) }));
    if (localUserKey() !== "gast") spieleApi.ergebnis(spiel, variante, stufe, geschafft).catch(() => undefined);
  }, [solo, spiel, variante, stufe]);

  const neu = (wer: Sitz = beginnt) => { setBeginnt(wer); setEnde(null); setRunde((r) => r + 1); };
  const zeigeTipp = () => jetzt.current((alt) => ({ tipps: Math.max(alt.tipps, 1) }));
  const tipp = zugspiel?.tippNachNiederlage;
  const Solo = SOLO_UI[spiel];
  const v = zugspiel?.varianten.find((x) => x.id === variante);

  return (
    <main className="stufenspiel">
      <SpielRahmen spiel={zugspiel ? `${spiel}:${variante}` : spiel} zurueck="Zurück zum Kurs" onZurueck={() => oeffne()} lauf={runde} statistik={statistik}
        onMelden={(feld) => meldeFehler({ ...meldeStelle(kurs, levelId), art: "spiel", stand: standText([["Runde", String(runde)], ["Beginnt", zugspiel ? (beginnt ? "App" : "Kind") : ""], ["Spielfeld", feld, 900]]) })}
        chip={v ? `${v.titel} · Stufe ${stufe}` : `Stufe ${stufe}`}
        anleitung={zugspiel ? <VarianteAnleitung spiel={spiel} variante={variante} /> : <><p>{solo?.kurz}</p><p>{solo?.anleitung}</p><p className="muted">{solo?.ziel}</p></>}>
        {zugspiel
          ? <AppPartie key={runde} spiel={spiel} variante={variante} stufe={stufe} beginnt={beginnt} onEnde={fertig} vorher={<ImSpielKopf><Beginn wer={beginnt} onWer={neu} /></ImSpielKopf>} />
          : Solo && <div className={"solo-feld" + (ende ? " vorbei" : "")}><Solo key={runde} stufe={stufe} onFertig={fertig} /></div>}
        {ende && (
          <Finale key={`ende-${runde}`} geschafft={ende.geschafft} bilanz={ende.bilanz}
            titel={ende.geschafft ? "Geschafft!" : zugspiel ? "Diesmal hat die App gewonnen." : "Noch nicht geschafft."}
            text={ende.geschafft ? (folge === null && <p>Das war das letzte Level.</p>) : !zugspiel && <p>{solo?.ziel}</p>}
            extra={!ende.geschafft && tipp ? <details className="spiel-tipp" onToggle={(e) => { if (e.currentTarget.open) zeigeTipp(); }}><summary><Lightbulb size={18} aria-hidden="true" /> Tipp</summary><p>{tipp}</p></details> : undefined}
            knoepfe={<>
              {ende.geschafft && <button type="button" className="button primary" onClick={() => oeffne(folge ?? undefined)}>{folge ? "Weiter" : "Zum Kurs"}</button>}
              <button type="button" className={"button" + (ende.geschafft ? "" : " primary")} onClick={() => neu()}>Nochmal</button>
            </>} />
        )}
      </SpielRahmen>
      {dialog}
    </main>
  );
}

/** Wer den ersten Zug hat: bei manchen Spielen entscheidet das über den Sieg */
function Beginn({ wer, onWer }: { wer: Sitz; onWer(wer: Sitz): void }) {
  return (
    <span className="beginn-wahl" role="group" aria-label="Wer fängt an?">
      <span aria-hidden="true">Wer fängt an?</span>
      <div>
        {(["Ich", "App"] as const).map((name, sitz) => (
          <button key={name} type="button" aria-pressed={wer === sitz} onClick={() => { if (wer !== sitz) onWer(sitz as Sitz); }}>{name}</button>
        ))}
      </div>
    </span>
  );
}
