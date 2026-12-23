// Bauplan-Baumeister (Klasse 5, Kapitel 5). Regeln und Aufträge: ../bauplan.ts.
// Bedienung: Feld im Bauplan antippen setzt einen Würfel (oder nimmt einen weg, je nach Schalter). Rechts das Schrägbild.
import { useMemo, useState, type ReactElement } from "react";
import { Check, Eraser, Minus, Plus, Ruler } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { BAUPLAN_RUNDEN, GROESSE, MAX_HOEHE, MESSUNGEN, aendere, auftragText, beurteile, erzeugeBauRunden, neuerPlan, oberflaeche, volumen, type BauRunde, type Plan } from "../bauplan";
import "./bauplan.css";

const CW = 30, CH = 17, CZ = 26;

/** Schrägbild: Würfel von hinten nach vorn und von unten nach oben zeichnen */
export function Schraegbild({ plan }: { plan: Plan }) {
  const wuerfel: ReactElement[] = [];
  for (let s = 0; s <= 2 * (GROESSE - 1); s++) {
    for (let y = 0; y < GROESSE; y++) {
      const x = s - y;
      if (x < 0 || x >= GROESSE) continue;
      for (let z = 0; z < plan[y][x]; z++) {
        const bx = (x - y) * CW, by = (x + y) * CH - (z + 1) * CZ;
        const oben = `${bx},${by} ${bx + CW},${by + CH} ${bx},${by + 2 * CH} ${bx - CW},${by + CH}`;
        const links = `${bx - CW},${by + CH} ${bx},${by + 2 * CH} ${bx},${by + 2 * CH + CZ} ${bx - CW},${by + CH + CZ}`;
        const rechts = `${bx},${by + 2 * CH} ${bx + CW},${by + CH} ${bx + CW},${by + CH + CZ} ${bx},${by + 2 * CH + CZ}`;
        wuerfel.push(
          <g key={`${x}-${y}-${z}`}>
            <polygon points={links} className="bb-links" />
            <polygon points={rechts} className="bb-rechts" />
            <polygon points={oben} className="bb-oben" />
          </g>,
        );
      }
    }
  }
  const leer = volumen(plan) === 0;
  return (
    <svg className="bb-schraeg" viewBox="-130 -140 260 290" role="img" aria-label={`Schrägbild des Baus aus ${volumen(plan)} Würfeln`}>
      <polygon points={`0,0 ${GROESSE * CW},${GROESSE * CH} 0,${2 * GROESSE * CH} ${-GROESSE * CW},${GROESSE * CH}`} className="bb-boden" />
      {wuerfel}
      {leer && <text x="0" y="40" className="bb-leer">Noch nichts gebaut</text>}
    </svg>
  );
}

function Brett({ runde, r }: { runde: BauRunde; r: Runden }) {
  const [plan, setPlan] = useState<Plan>(neuerPlan);
  const [weg, setWeg] = useState(false);
  const [gemessen, setGemessen] = useState<string | null>(null);
  const [messungen, setMessungen] = useState(0);
  const [fehlversuche, setFehlversuche] = useState(0);
  const planKey = plan.map((z) => z.join("")).join("/");
  const messModus = runde.stufe === 1;
  const sperre = r.wartet || r.vorbei;
  const v = volumen(plan);
  const o = oberflaeche(plan);

  const tippe = (x: number, y: number) => {
    if (sperre) return;
    const neu = aendere(plan, x, y, weg ? -1 : 1);
    if (neu === plan) {
      r.info(weg ? "Dort liegt kein Würfel." : plan[y][x] >= MAX_HOEHE ? `Höher als ${MAX_HOEHE} Würfel geht es nicht.` : "Mehr Würfel gibt es nicht.");
      return;
    }
    setPlan(neu);
  };
  const abgeben = () => {
    if (sperre) return;
    const u = beurteile(runde, plan, fehlversuche);
    if (u.ok) r.richtig(u.text);
    else { if (v === runde.auftrag.v) setFehlversuche(fehlversuche + 1); r.falsch(u.hinweis); }
  };

  return (
    <div className="bb-brett">
      <Auftrag
        kennzahl={<>Würfel: <strong>{v}</strong> · Oberfläche: <strong>{runde.zeigeOberflaeche && (!messModus || gemessen === planKey) ? o : "?"}</strong>{messModus && <> · Messungen: <strong>{MESSUNGEN - messungen}</strong> übrig</>}</>}
      >
        {auftragText(runde)}
      </Auftrag>
      <Rueckmeldung r={r} />

      <div className="bb-flaeche">
        <div className="bb-plan">
          <h3 className="bb-titel">Bauplan von oben, Zahl = Höhe des Turms</h3>
          <div className="bb-gitter" role="group" aria-label="Bauplan, Zahl gleich Höhe des Turms">
            {plan.map((zeile, y) => zeile.map((h, x) => (
              <button
                key={`${x}-${y}`} type="button" className={"bb-feld" + (h > 0 ? " belegt" : "")}
                onClick={() => tippe(x, y)} disabled={sperre}
                aria-label={`Feld ${x + 1} von links, Reihe ${y + 1} von hinten, Höhe ${h}`}
              >{h}</button>
            )))}
          </div>
        </div>
        <div className="bb-bild">
          <h3 className="bb-titel">Schrägbild</h3>
          <Schraegbild plan={plan} />
        </div>
      </div>

      <Knopfleiste>
        <button type="button" className="button" aria-pressed={!weg} onClick={() => setWeg(false)} disabled={sperre}><Plus size={18} aria-hidden="true" /> Würfel setzen</button>
        <button type="button" className="button" aria-pressed={weg} onClick={() => setWeg(true)} disabled={sperre}><Minus size={18} aria-hidden="true" /> Wegnehmen</button>
        {messModus && (
          <button type="button" className="button" onClick={() => { if (messungen < MESSUNGEN && v > 0) { setGemessen(planKey); setMessungen(messungen + 1); } }} disabled={sperre || v === 0 || messungen >= MESSUNGEN || gemessen === planKey}>
            <Ruler size={18} aria-hidden="true" /> Oberfläche messen
          </button>
        )}
        <button type="button" className="button" onClick={() => { if (!sperre) setPlan(neuerPlan()); }} disabled={sperre || v === 0}><Eraser size={18} aria-hidden="true" /> Alles abbauen</button>
        <button type="button" className="button primary" onClick={abgeben} disabled={sperre}><Check size={18} aria-hidden="true" /> Fertig, prüfen</button>
      </Knopfleiste>
    </div>
  );
}

export function BauplanBaumeister({ stufe, onFertig }: SoloProps) {
  const cfg = BAUPLAN_RUNDEN[stufe];
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 2200 });
  const runden = useMemo(() => erzeugeBauRunden(stufe, zufall()), [stufe]);
  return (
    <div className="bb">
      <RundenKopf r={r} />
      <Brett key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} />
    </div>
  );
}
