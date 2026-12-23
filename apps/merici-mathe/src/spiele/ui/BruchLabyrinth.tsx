// Bruch-Labyrinth (Oberfläche). Regeln: ../bruch-labyrinth.ts. Das Kind tippt einen Weg vom Start zum Ziel (Nachbarfelder) und
// gibt ihn ab. Die Zahlen unterwegs zeigt die App erst nach der Abgabe, gerechnet wird im Kopf. Ein falscher Weg bleibt stehen,
// das Kind geht bis zur Fehlerstelle zurück.
import { useMemo, useRef, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { labyrinthRueckmeldung, labyrinthRunde, nachbarn, ratText, wegZahlen, type LabyrinthRunde } from "../bruch-labyrinth";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import "./bruch-labyrinth.css";

export function BruchLabyrinth({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.labyrinth, fehler: stufe === 3 ? 4 : 3, onFertig, pause: 1800 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => labyrinthRunde(stufe, rnd.current), [stufe, r.runde]);
  return (
    <div className="bruchlab">
      <RundenKopf r={r} />
      <Spielfeld key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function Spielfeld({ runde, r }: { runde: LabyrinthRunde; r: Runden }) {
  const [weg, setWeg] = useState<number[]>([0]);
  /** zuletzt falsch abgegebener Weg: derselbe Weg kostet kein zweites Herz */
  const [abgegeben, setAbgegeben] = useState("");
  const n = runde.groesse, ziel = n * n - 1;
  const gesperrt = r.wartet || r.vorbei;
  const amZiel = weg[weg.length - 1] === ziel;

  const tippe = (i: number) => {
    if (gesperrt) return;
    const letzte = weg[weg.length - 1];
    if (i === letzte && weg.length > 1) { setWeg(weg.slice(0, -1)); return; }
    if (i === 0 && weg.length === 1) return;
    if (weg.includes(i)) { r.info("Dieses Feld liegt schon auf deinem Weg. Tippe das letzte Feld an, dann gehst du zurück."); return; }
    if (!nachbarn(letzte, n, runde.frei).includes(i)) {
      r.info(runde.frei ? "Du kannst nur auf ein Nachbarfeld gehen." : "Du kannst nur nach rechts oder nach unten gehen, auf das Nachbarfeld.");
      return;
    }
    if (letzte === ziel) { r.info("Du bist schon am Ziel. Gib den Weg ab oder gehe zurück."); return; }
    setWeg([...weg, i]);
  };
  const pruefen = () => {
    if (gesperrt || !amZiel) return;
    const folge = wegZahlen(runde, weg);
    const ende = folge[folge.length - 1];
    if (ende.n === runde.ziel.n && ende.d === runde.ziel.d) {
      r.richtig(`Genau! Auf deinem Weg entstehen ${folge.map(ratText).join(" → ")}.`);
    } else {
      r.falsch(labyrinthRueckmeldung(runde, weg));
      setAbgegeben(weg.join());
    }
  };

  const nr = (i: number) => weg.indexOf(i);
  return (
    <>
      <Auftrag
        angaben={runde.frei ? "Alle Richtungen, kein Feld zweimal." : "Nur nach rechts und nach unten."}
        kennzahl={<>Schritte: <strong>{weg.length - 1}</strong></>}
      >
        Gehe vom Start zum Ziel. Die Zahl im Ziel muss genau stimmen.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className={"bruchlab-gitter g" + n} role="group" aria-label="Labyrinth">
        {runde.felder.map((op, i) => {
          const aufWeg = nr(i) >= 0, letzte = i === weg[weg.length - 1];
          const cls = "bruchlab-feld" + (i === 0 ? " start" : "") + (i === ziel ? " ziel" : "") + (aufWeg ? " weg" : "") + (letzte ? " hier" : "");
          return (
            <button key={i} type="button" className={cls} onClick={() => tippe(i)} aria-disabled={gesperrt}
              aria-label={i === 0 ? `Start mit ${ratText(runde.start)}` : i === ziel ? `Ziel ${ratText(runde.ziel)}` : `Feld ${op?.text}${aufWeg ? `, Schritt ${nr(i)}` : ""}`}>
              {i === 0 && <><span className="bruchlab-kopf">Start</span><span className="bruchlab-zahl"><RichText text={ratText(runde.start)} fractions /></span></>}
              {i === ziel && <><span className="bruchlab-kopf">Ziel</span><span className="bruchlab-zahl"><RichText text={ratText(runde.ziel)} fractions /></span></>}
              {op && <span className="bruchlab-op"><RichText text={op.text} fractions /></span>}
              {aufWeg && i !== 0 && <span className="bruchlab-schritt" aria-hidden="true">{nr(i)}</span>}
            </button>
          );
        })}
      </div>
      <Knopfleiste>
        <button type="button" className="button" onClick={() => setWeg(weg.slice(0, -1))} disabled={gesperrt || weg.length < 2}><Undo2 size={18} aria-hidden="true" /> Einen Schritt zurück</button>
        <button type="button" className="button" onClick={() => setWeg([0])} disabled={gesperrt || weg.length < 2}><RotateCcw size={18} aria-hidden="true" /> Von vorn</button>
        <button type="button" className="button primary" onClick={pruefen} disabled={gesperrt || !amZiel || weg.join() === abgegeben}>Weg abgeben</button>
      </Knopfleiste>
    </>
  );
}
