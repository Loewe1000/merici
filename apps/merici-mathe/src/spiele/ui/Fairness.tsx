// Spiel „Fairness-Labor“ (Q Kapitel 8): Auszahlungen so setzen, dass der Erwartungswert 0 ist; danach 1000 Spiele als Anschauung.
// Logik und Wertung: ../fairness.ts (gewertet wird die Rechnung, nie die Simulation).
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, leseZahl, useRunden, zahl, type Runden } from "./runden";
import {
  FAIR_FEHLER, FAIR_RUNDEN, FAIR_SPIELE, PFAD_TIPP, beitragText, fairHinweis, fairRunde, pruefe, simuliere, streuGrenze,
  type FRunde,
} from "../fairness";
import "./q-spiele.css";

const beitrag = (k: number, nenner: number, g: number | null) => (g == null || !Number.isFinite(g) || !(Math.abs(g * 100 - Math.round(g * 100)) < 1e-6) ? "?" : beitragText(k, nenner, g));
const euro = (x: number) => zahl(x, Math.abs(x - Math.round(x)) < 1e-9 ? 0 : 2) + " €";

export function FairnessLabor({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: FAIR_RUNDEN, fehler: FAIR_FEHLER, onFertig, pause: 2500 });
  const runde = useMemo(() => fairRunde(stufe, Math.random), [stufe, r.runde]);
  return (
    <div className="qs">
      <RundenKopf r={r} />
      <FairRunde key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function FairRunde({ runde, r }: { runde: FRunde; r: Runden }) {
  const [texte, setTexte] = useState<string[]>(() => runde.frei.map(() => ""));
  const [verlauf, setVerlauf] = useState<{ werte: number[]; grenze: number } | null>(null);
  const [fertigText, setFertigText] = useState<string | null>(null);
  const gesperrt = r.wartet || r.vorbei || fertigText != null;
  const werte = texte.map((t) => leseZahl(t));

  const setze = (i: number, t: string) => setTexte((alt) => alt.map((x, j) => (j === i ? t : x)));
  const schritt = (i: number, d: number) => {
    const w = werte[i] ?? 0;
    setze(i, String(Math.round((w + d) * 100) / 100).replace(".", ","));
  };

  const pruefen = () => {
    if (gesperrt) return;
    const p = pruefe(runde, werte);
    if (p.art === "ok") {
      const w = werte as number[];
      setVerlauf({ werte: simuliere(runde, w, FAIR_SPIELE, Math.random), grenze: streuGrenze(runde, w, FAIR_SPIELE) });
      const t = "Fair! Der Erwartungswert ist genau 0 €. Unten siehst du 1000 Spiele.";
      setFertigText(t);
      r.gut(t);
    } else if (p.art === "leer" || p.art === "cent" || p.art === "negativ" || p.art === "verhaeltnis") r.info(fairHinweis(runde, p)); // nur die Form stimmt nicht: kein Herz
    else r.falsch(fairHinweis(runde, p) + (runde.stufe === 3 ? " " + PFAD_TIPP : ""));
  };

  return (
    <>
      <Auftrag angaben={<>{runde.geschichte} Fair heißt: Der Erwartungswert ist 0.</>}>Mach das Spiel fair.</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qs-tabelle-rahmen">
        <table className="qs-tabelle">
          <thead>
            <tr><th scope="col">Fall</th>{runde.zeigeP && <th scope="col">Wahrscheinlichkeit</th>}<th scope="col">Dein Gewinn</th>{runde.live && <th scope="col">Beitrag</th>}</tr>
          </thead>
          <tbody>
            {runde.faelle.map((f, i) => {
              const slot = runde.frei.indexOf(i);
              return (
                <tr key={i} className={slot >= 0 ? "frei" : ""}>
                  <th scope="row">{f.name}</th>
                  {runde.zeigeP && <td className="qs-zahl">{f.k}/{runde.nenner}</td>}
                  <td>
                    {slot < 0 ? <span className="qs-zahl">{euro(f.wert as number)}</span> : (
                      <span className="qs-stepper">
                        {runde.live && <button type="button" className="button qs-knopf" disabled={gesperrt} aria-label={`${f.name}: 1 Euro weniger`} onClick={() => schritt(slot, -1)}><Minus size={18} aria-hidden="true" /></button>}
                        <input inputMode={runde.nichtNegativ ? "decimal" : "text"} autoComplete="off" value={texte[slot]} disabled={gesperrt} placeholder="? €" aria-label={`Gewinn für ${f.name} in Euro`}
                          onChange={(e) => setze(slot, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") pruefen(); }} />
                        {runde.live && <button type="button" className="button qs-knopf" disabled={gesperrt} aria-label={`${f.name}: 1 Euro mehr`} onClick={() => schritt(slot, 1)}><Plus size={18} aria-hidden="true" /></button>}
                        <span className="qs-einheit">€</span>
                      </span>
                    )}
                  </td>
                  {runde.live && <td className="qs-zahl">{beitrag(f.k, runde.nenner, slot < 0 ? f.wert : werte[slot])}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {verlauf && <Verlauf verlauf={verlauf.werte} grenze={verlauf.grenze} />}
      <Knopfleiste>
        {r.vorbei ? null : fertigText
          ? <button type="button" className="button primary" onClick={() => r.richtig(fertigText)}>Weiter</button>
          : <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}>Ist es fair?</button>}
      </Knopfleiste>
      <Tipp>Erwartungswert = Wahrscheinlichkeit · Gewinn, für alle Fälle addiert.{runde.live ? " Die Beiträge der Zeilen zeigt die Tabelle. Addiere sie selbst." : ""}</Tipp>
    </>
  );
}

/** Laufender Durchschnittsgewinn über 1000 Spiele, Nulllinie = Erwartungswert */
function Verlauf({ verlauf, grenze }: { verlauf: number[]; grenze: number }) {
  const B = 640, H = 200, L = 46, R = 12, T = 12, U = 28;
  const spanne = Math.max(1, Math.ceil(Math.max(...verlauf.slice(9).map((v) => Math.abs(v))) * 1.1 * 2) / 2);
  const x = (i: number) => L + ((B - L - R) * i) / (verlauf.length - 1);
  const y = (v: number) => T + ((H - T - U) * (spanne - Math.max(-spanne, Math.min(spanne, v)))) / (2 * spanne);
  const d = verlauf.map((v, i) => (i % 3 === 0 || i === verlauf.length - 1 ? `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}` : "")).filter(Boolean).join(" ");
  const ende = verlauf[verlauf.length - 1];
  return (
    <div className="qs-karte">
      <svg viewBox={`0 0 ${B} ${H}`} className="qs-svg" role="img" aria-label={`Durchschnittsgewinn je Spiel über ${verlauf.length} Spiele, am Ende ${zahl(ende, 2)} Euro`}>
        <line x1={L} x2={B - R} y1={y(0)} y2={y(0)} className="qs-null" />
        <text x={L - 6} y={y(0) + 5} textAnchor="end" className="qs-tick">0</text>
        <text x={L - 6} y={y(spanne) + 12} textAnchor="end" className="qs-tick">{zahl(spanne)}</text>
        <text x={L - 6} y={y(-spanne)} textAnchor="end" className="qs-tick">{zahl(-spanne)}</text>
        <path d={d} className="qs-kurve" />
        <text x={L} y={H - 8} className="qs-tick">1</text>
        <text x={B - R} y={H - 8} textAnchor="end" className="qs-tick">Spiel {verlauf.length}</text>
      </svg>
      <p className="qs-klein">Durchschnittsgewinn je Spiel. Nach {verlauf.length} Spielen: {zahl(ende, 2)} €. Der Zufall schwankt: Abweichungen von 0 bis etwa {zahl(grenze, 2)} € sind hier normal. Je mehr Spiele, desto kleiner wird die Schwankung meistens.</p>
    </div>
  );
}
