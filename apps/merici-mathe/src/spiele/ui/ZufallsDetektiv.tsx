// Spiel „Zufalls-Detektiv“ (Klasse 7, Kapitel 6): verdecktes Säckchen erforschen, Anteile schätzen. Logik: ../zufallsdetektiv.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, type Runden } from "./runden";
import { LaborKnoepfe, Zufallslabor, laborKennzahl, useLabor } from "./Zufallslabor";
import {
  DETEKTIV_FEHLER, DETEKTIV_RUNDEN, detektivFolge, detektivGeraet, detektivHinweis, detektivPruefe, mitRest, sparGrenze, sparsam,
  type DetektivRunde,
} from "../zufallsdetektiv";

export function ZufallsDetektiv({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: DETEKTIV_RUNDEN, fehler: DETEKTIV_FEHLER, onFertig, pause: 3400 });
  const [sterne, setSterne] = useState(0);
  const runden = useMemo(() => detektivFolge(stufe, Math.random), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="zdet">
      <RundenKopf r={r} />
      <DetektivRundeAnsicht key={r.runde} runde={runde} r={r} sterne={sterne} onSparsam={() => setSterne((s) => s + 1)} />
    </div>
  );
}

function DetektivRundeAnsicht({ runde, r, sterne, onSparsam }: { runde: DetektivRunde; r: Runden; sterne: number; onSparsam: () => void }) {
  const geraet = useMemo(() => detektivGeraet(runde), [runde]);
  const labor = useLabor(geraet, runde.budget);
  const anzahl = runde.klassen.length;
  const [schaetz, setSchaetz] = useState<number[]>(() => runde.klassen.slice(0, -1).map(() => 0));
  const alle = mitRest(schaetz);
  const raster = runde.raster === 10 ? "Zehner" : "Fünfer";
  const gesperrt = r.wartet || r.vorbei;
  // je Säckchen kostet nur die erste Meldung nach wenigen Versuchen kein Herz, sonst ließe sich alles durchprobieren
  const [freiVerbraucht, setFreiVerbraucht] = useState(false);

  const summe = schaetz.reduce((a, b) => a + b, 0);
  const aendere = (i: number, d: number) => {
    const neu = [...schaetz];
    neu[i] = Math.max(0, Math.min(100, neu[i] + d));
    if (neu.reduce((a, b) => a + b, 0) > 100) return;
    setSchaetz(neu);
  };
  const schritt = runde.raster;

  const melden = () => {
    if (gesperrt) return;
    if (labor.verbraucht < runde.minVersuche) { r.info(`Mit weniger als ${runde.minVersuche} Versuchen ist es nur geraten. Ziehe erst mehr Kugeln.`); return; }
    if (detektivPruefe(runde, alle)) {
      const aufteilung = runde.klassen.map((k) => `${k.name} ${k.gewicht} %`).join(", ");
      const spar = sparsam(runde, labor.verbraucht);
      if (spar) onSparsam();
      r.richtig(`Richtig! Im Säckchen waren: ${aufteilung}.${spar ? ` Und du hast nur ${labor.verbraucht} Versuche gebraucht. Sparsam!` : ""}`);
    } else {
      const h = detektivHinweis(runde, alle, labor.haeuf);
      if (h.art === "falsch") r.falsch(h.text);
      else if (!freiVerbraucht) { setFreiVerbraucht(true); r.info(`${h.text} Das war dein freier Hinweis für dieses Säckchen. Die nächste falsche Meldung kostet ein Herz.`); }
      else r.falsch(`Das stimmt noch nicht. ${h.text}`);
    }
  };

  return (
    <>
      <Auftrag
        angaben={`${anzahl} Farben. Die Kugel kommt zurück. Anteile in ${raster}-Schritten. Sparsam-Marke bei höchstens ${sparGrenze(runde)} Versuchen.`}
        kennzahl={<>{laborKennzahl(labor)}{sterne > 0 && <span aria-label={`${sterne} Sparsam-Marken`}> · ★ {sterne}</span>}</>}
      >
        Schätze, wie viel Prozent jede Farbe hat.
      </Auftrag>
      <Rueckmeldung r={r} />
      <Zufallslabor
        labor={labor}
        einheit={["Versuch", "Versuche"]}
        schritte={[1, 10, 100].filter((s) => s <= runde.budget)}
        gesperrt={gesperrt}
        steuerung={false}
        anzahlen
      />
      <div className="zl-schaetzer" role="group" aria-label="Deine Schätzung in Prozent">
        {runde.klassen.map((k, i) => {
          const letzte = i === anzahl - 1;
          return (
            <div key={k.name} className="zl-zeile">
              <span className={"zl-chip zl-f-" + (k.name === "grün" ? "gruen" : k.name)} aria-hidden="true" />
              <span>{k.name}</span>
              {letzte ? (
                <output className="zl-restfarbe" aria-label={`${k.name}: der Rest`}>{alle[i]} %</output>
              ) : (
                <>
                  <button type="button" className="button" aria-label={`${k.name} um ${schritt} Prozent weniger`} disabled={gesperrt || schaetz[i] < schritt} onClick={() => aendere(i, -schritt)}>−</button>
                  <output>{schaetz[i]} %</output>
                  <button type="button" className="button" aria-label={`${k.name} um ${schritt} Prozent mehr`} disabled={gesperrt || summe + schritt > 100} onClick={() => aendere(i, schritt)}>+</button>
                </>
              )}
            </div>
          );
        })}
      </div>
      <Knopfleiste>
        <LaborKnoepfe labor={labor} schritte={[1, 10, 100].filter((s) => s <= runde.budget)} gesperrt={gesperrt} />
        <button type="button" className="button primary" disabled={gesperrt} onClick={melden}>Anteile melden</button>
      </Knopfleiste>
    </>
  );
}
