// Spiel „Sigma-Wanderung“ (Q Kapitel 9): Zone nach den Sigma-Regeln setzen, Stichproben als Test. Logik: ../sigmawanderung.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Tipp, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { LaborKnoepfe, Zufallslabor, laborKennzahl, useLabor } from "./Zufallslabor";
import {
  SIGMA_FEHLER, SIGMA_MIN_PROBEN, SIGMA_RUNDEN, SIGMA_SIMULATION, sigmaBereich, sigmaFolge, sigmaGeraet, sigmaHinweis, sigmaOk, zoneP,
  type SigmaRunde,
} from "../sigmawanderung";

export function SigmaWanderung({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: SIGMA_RUNDEN, fehler: SIGMA_FEHLER, onFertig, pause: 3600 });
  const runden = useMemo(() => sigmaFolge(stufe, Math.random), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="sw">
      <RundenKopf r={r} />
      <SigmaRundeAnsicht key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function SigmaRundeAnsicht({ runde, r }: { runde: SigmaRunde; r: Runden }) {
  const geraet = useMemo(() => sigmaGeraet(runde), [runde]);
  const probe = useLabor(geraet, runde.budget);
  const lauf = useLabor(geraet, SIGMA_SIMULATION);
  const [phase, setPhase] = useState<"probe" | "lauf">("probe");
  const [vonText, setVonText] = useState("");
  const [bisText, setBisText] = useState("");
  const gesperrt = r.wartet || r.vorbei;
  const prozent = Math.round(runde.ziel * 100);
  const von = leseZahl(vonText), bis = leseZahl(bisText);
  const gueltig = von != null && bis != null && Number.isInteger(von) && Number.isInteger(bis) && von >= 0 && bis <= runde.n && von <= bis;
  const bereich = useMemo(() => sigmaBereich(runde), [runde]);

  const pruefen = () => {
    if (gesperrt) return;
    if (!gueltig || von == null || bis == null) { r.info(`Gib zwei ganze Zahlen von 0 bis ${runde.n} ein, die untere zuerst.`); return; }
    if (runde.verdeckt && probe.verbraucht < SIGMA_MIN_PROBEN) { r.info(`Ziehe erst mindestens ${SIGMA_MIN_PROBEN} Stichproben. Du kennst p noch nicht.`); return; }
    if (sigmaOk(runde, von, bis)) {
      setPhase("lauf");
      const zahlen = lauf.ziehen(SIGMA_SIMULATION);
      let drin = 0;
      if (zahlen) for (let k = von; k <= bis; k++) drin += zahlen[k] ?? 0;
      const echt = Math.round(zoneP(runde, von, bis) * 100);
      r.richtig(`Richtig! Rechnerisch liegen etwa ${echt} % der Ergebnisse in deiner Zone. Die Simulation zeigt ${drin} von ${SIGMA_SIMULATION}.${runde.verdeckt ? ` Die Maschine hatte p = ${zahl(runde.p)}.` : ""}`);
      return;
    }
    r.falsch(sigmaHinweis(runde, von, bis));
  };

  const sicht = phase === "lauf" ? lauf : probe;
  return (
    <>
      <Auftrag
        kennzahl={runde.verdeckt && phase === "probe" ? laborKennzahl(probe, ["Stichprobe", "Stichproben"]) : undefined}
        angaben={runde.verdeckt
          ? `n = ${runde.n} Versuche, p unbekannt.`
          : `n = ${runde.n} Versuche, p = ${zahl(runde.p)}.`}
      >
        {runde.verdeckt
          ? `Finde p mit Stichproben. Setze dann die Zone für etwa ${prozent} % der Ergebnisse.`
          : `Setze die Zone für etwa ${prozent} % der Ergebnisse.`}
      </Auftrag>
      <Rueckmeldung r={r} />
      {/* bei bekanntem p erst nach der richtigen Zone: vorher verrieten Proben und Achse μ und σ */}
      {(runde.verdeckt || phase === "lauf") && <Zufallslabor
        labor={sicht}
        einheit={["Stichprobe", "Stichproben"]}
        schritte={phase === "lauf" ? [] : [1, 10]}
        bereich={bereich}
        zone={gueltig && von != null && bis != null ? [von, bis] : null}
        gesperrt={gesperrt}
        steuerung={false}
      />}
      <div className="sm-eingabe zl-eingabe">
        <label>Zone von <input inputMode="numeric" value={vonText} disabled={gesperrt} onChange={(e) => setVonText(e.target.value)} aria-label="Untere Grenze der Zone" /></label>
        <label>bis <input inputMode="numeric" value={bisText} disabled={gesperrt} onChange={(e) => setBisText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") pruefen(); }} aria-label="Obere Grenze der Zone" /></label>
      </div>
      <Knopfleiste>
        {runde.verdeckt && phase === "probe" && <LaborKnoepfe labor={probe} einheit={["Stichprobe", "Stichproben"]} schritte={[1, 10]} gesperrt={gesperrt} />}
        <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}>Zone prüfen</button>
      </Knopfleiste>
      <Tipp titel="Sigma-Regeln">
        μ ± 1σ ≈ 68 %, μ ± 2σ ≈ 95 %, μ ± 3σ ≈ 99,7 %<br />
        μ = n · p<br />
        σ = √(n · p · (1 − p))<br />
        Taschenrechner erlaubt.
      </Tipp>
    </>
  );
}
