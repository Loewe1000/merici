// Spiel „Kugelbahn-Prognose“ (Klasse 8, Kapitel 6): Pfadregeln, Prognose der Kugeln je Fach. Logik: ../kugelbahn.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { Zufallslabor, useLabor } from "./Zufallslabor";
import "./kugelbahn.css";
import { BAHN_FEHLER, BAHN_PROBE, BAHN_RUNDEN, bahnGeraet, bahnHinweis, bahnOk, bahnFolge, faecherText, rechnung, type BahnRunde } from "../kugelbahn";

export function KugelbahnPrognose({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: BAHN_RUNDEN, fehler: BAHN_FEHLER, onFertig, pause: 3600 });
  const runden = useMemo(() => bahnFolge(stufe, Math.random), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="zs">
      <RundenKopf r={r} />
      <BahnRundeAnsicht key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function BahnRundeAnsicht({ runde, r }: { runde: BahnRunde; r: Runden }) {
  const geraet = useMemo(() => bahnGeraet(runde), [runde]);
  const probe = useLabor(geraet, BAHN_PROBE);
  const lauf = useLabor(geraet, runde.n);
  const [phase, setPhase] = useState<"probe" | "lauf">("probe");
  const [text, setText] = useState("");
  const gesperrt = r.wartet || r.vorbei;
  const ort = faecherText(runde.faecher);

  const abgeben = () => {
    if (gesperrt) return;
    const a = leseZahl(text);
    if (a == null || a < 0 || !Number.isInteger(a)) { r.info("Gib eine ganze Zahl ein."); return; }
    if (bahnOk(runde, a)) {
      setPhase("lauf");
      const zaehlen = lauf.ziehen(runde.n);
      const gefallen = zaehlen ? runde.faecher.reduce((s, k) => s + zaehlen[k], 0) : null;
      r.richtig(`Richtig! Die Rechnung ist ${rechnung(runde)}. Gefallen sind ${gefallen ?? "?"} von ${runde.n}, der Zufall schwankt ein wenig um die Rechnung.`);
      return;
    }
    const h = bahnHinweis(runde, a);
    if (h.art === "info") r.info(h.text); else r.falsch(h.text);
  };

  const sicht = phase === "lauf" ? lauf : probe;
  return (
    <>
      <Auftrag angaben="Gewertet wird deine Rechnung, nicht der Zufall.">Wie viele von {runde.n} Kugeln landen in Fach {ort}?</Auftrag>
      <Rueckmeldung r={r} />
      <div className="kb-spiel">
        <Zufallslabor
          labor={sicht}
          einheit={phase === "lauf" ? ["Kugel", "Kugeln"] : ["Probekugel", "Probekugeln"]}
          schritte={phase === "lauf" ? [] : [1, 10]}
          ymax={0.6}
          markiert={runde.faecher}
          weichen
          gesperrt={gesperrt}
        />
        <div className="kb-form">
          <Knopfleiste>
            <input inputMode="numeric" placeholder="Anzahl Kugeln" value={text} disabled={gesperrt} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} aria-label={`Prognose: Anzahl der Kugeln in Fach ${ort}`} />
            <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Prognose abgeben</button>
          </Knopfleiste>
        </div>
      </div>
    </>
  );
}
