// Spiel „Fairness-Labor“ (Q Kapitel 8): Auszahlungen so setzen, dass der Erwartungswert 0 ist; danach 1000 Spiele als Anschauung.
// Logik und Wertung: ../fairness.ts (gewertet wird die Rechnung, nie die Simulation).
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, leseZahl, useRunden, zahl, type Runden } from "./runden";
import {
  FAIR_FEHLER, FAIR_RUNDEN, FAIR_SPIELE, PFAD_TIPP, beitragText, fairHinweis, fairRunde, pruefe, simuliere, streuGrenze,
  type FRunde,
} from "../fairness";
import "./q-spiele.css";
import "./fairness.css";
import { Bude, type BudeZustand } from "./FairnessBude";
import { Sterne, useLauf } from "./q-szene";

const beitrag = (k: number, nenner: number, g: number | null) => (g == null || !Number.isFinite(g) || !(Math.abs(g * 100 - Math.round(g * 100)) < 1e-6) ? "?" : beitragText(k, nenner, g));
const euro = (x: number) => zahl(x, Math.abs(x - Math.round(x)) < 1e-9 ? 0 : 2) + " €";

export function FairnessLabor({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: FAIR_RUNDEN, fehler: FAIR_FEHLER, onFertig, pause: 1200 });
  const runde = useMemo(() => fairRunde(stufe, Math.random), [stufe, r.runde]);
  return (
    <div className="qz qs qs-breit">
      <RundenKopf r={r} />
      <FairRunde key={r.runde} runde={runde} r={r} />
    </div>
  );
}

/** ein Durchlauf: laufender Durchschnitt je Gast (aus Sicht der Gäste) */
type Kurven = number[][];

function FairRunde({ runde, r }: { runde: FRunde; r: Runden }) {
  const [texte, setTexte] = useState<string[]>(() => runde.frei.map(() => ""));
  const [zustand, setZustand] = useState<BudeZustand>("bereit");
  const [kurven, setKurven] = useState<Kurven>([]);
  const [fertigText, setFertigText] = useState<string | null>(null);
  const [fehlte, setFehlte] = useState(false);
  const lauf = useLauf();
  const gesperrt = r.wartet || r.vorbei || fertigText != null || lauf.laeuft;
  const werte = texte.map((t) => leseZahl(t));

  const setze = (i: number, t: string) => { setTexte((alt) => alt.map((x, j) => (j === i ? t : x))); if (!lauf.laeuft) setZustand("bereit"); };
  const schritt = (i: number, d: number) => {
    const w = werte[i] ?? 0;
    setze(i, String(Math.round((w + d) * 100) / 100).replace(".", ","));
  };

  const pruefen = () => {
    if (gesperrt) return;
    const p = pruefe(runde, werte);
    if (p.art === "leer" || p.art === "cent" || p.art === "negativ" || p.art === "verhaeltnis") { r.info(fairHinweis(runde, p)); return; } // nur die Form stimmt nicht: kein Herz
    r.info("Die Bude ist offen.");
    setZustand("dreht");
    klang("plopp");
    lauf.start(1600, () => {
      if (p.art === "ok") {
        setZustand("fair");
        const t = "Fair! Der Erwartungswert ist genau 0 €. Schicke jetzt Gäste an die Bude.";
        setFertigText(t);
        r.gut(t);
      } else {
        setZustand(p.art === "zuwenig" ? "geizig" : "pleite");
        setFehlte(true);
        r.falsch(fairHinweis(runde, p) + (runde.stufe === 3 ? " " + PFAD_TIPP : ""));
      }
    });
  };

  const gaeste = (n: number) => {
    const neu = simuliere(runde, werte as number[], n, Math.random);
    setKurven((k) => [...k.slice(-4), neu]);
    klang("plopp");
  };

  return (
    <>
      <Auftrag angaben={<>{runde.geschichte} Fair heißt: Der Erwartungswert ist 0.</>} kennzahl={fertigText ? <Sterne n={fehlte ? 2 : 3} /> : undefined}>Mach deine Schulfestbude fair.</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <Bude runde={runde} werte={werte} zustand={zustand} t={lauf.t} />
        <div className="qz-seite">
          <div className="qs-tabelle-rahmen">
            <table className="qs-tabelle fl-tabelle">
              <thead>
                <tr><th scope="col">Fall</th>{runde.zeigeP && <th scope="col">P</th>}<th scope="col">Gewinn des Gasts</th>{runde.live && <th scope="col">Beitrag</th>}</tr>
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
          {fertigText && (
            <>
              <Verlauf kurven={kurven} grenze={(n) => streuGrenze(runde, werte as number[], n)} />
              <div className="fl-gaeste" role="group" aria-label="Gäste an die Bude schicken">
                {[10, 100, FAIR_SPIELE].map((n) => <button key={n} type="button" className="button sm-knopf" disabled={r.vorbei} onClick={() => gaeste(n)}>+ {zahl(n)} Gäste</button>)}
              </div>
            </>
          )}
        </div>
      </div>
      <Knopfleiste>
        {r.vorbei ? null : fertigText
          ? <button type="button" className="button primary" disabled={kurven.length === 0} onClick={() => r.richtig(fertigText)}>Nächste Bude</button>
          : <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}>Bude öffnen</button>}
      </Knopfleiste>
      <Tipp>Erwartungswert = Wahrscheinlichkeit · Gewinn, für alle Fälle addiert.{runde.live ? " Die Beiträge der Zeilen zeigt die Tabelle. Addiere sie selbst." : ""}</Tipp>
    </>
  );
}

/** Durchschnittsgewinn je Gast, mehrere Durchläufe übereinander; der Trichter zeigt, welche Schwankung normal ist */
function Verlauf({ kurven, grenze }: { kurven: Kurven; grenze: (n: number) => number }) {
  const B = 520, H = 180, L = 44, R = 14, T = 10, U = 24;
  const laengste = Math.max(10, ...kurven.map((k) => k.length));
  const spanne = Math.max(0.5, Math.ceil(Math.max(grenze(10), ...kurven.flatMap((k) => k.slice(9).map(Math.abs))) * 2) / 2);
  const x = (i: number) => L + ((B - L - R) * Math.log10(i)) / Math.log10(laengste);
  const y = (v: number) => T + ((H - T - U) * (spanne - Math.max(-spanne, Math.min(spanne, v)))) / (2 * spanne);
  const stellen = Array.from({ length: 80 }, (_, i) => Math.max(1, Math.round(laengste ** (i / 79))));
  const trichter = stellen.map((n, i) => `${i ? "L" : "M"}${x(n).toFixed(1)} ${y(grenze(n)).toFixed(1)}`).join("") + [...stellen].reverse().map((n) => `L${x(n).toFixed(1)} ${y(-grenze(n)).toFixed(1)}`).join("") + "Z";
  const ende = kurven.length ? kurven[kurven.length - 1] : null;
  return (
    <div className="qs-karte">
      <svg viewBox={`0 0 ${B} ${H}`} className="qs-svg" role="img" aria-label="Durchschnittsgewinn je Gast über die Zahl der Gäste">
        <path d={trichter} className="fl-trichter" />
        <line x1={L} x2={B - R} y1={y(0)} y2={y(0)} className="qs-null" />
        {[spanne, 0, -spanne].map((v) => <text key={v} x={L - 6} y={y(v) + 5} textAnchor="end" className="qs-tick">{zahl(v)}</text>)}
        {[1, 10, 100, 1000].filter((n) => n <= laengste).map((n) => <text key={n} x={x(n)} y={H - 6} textAnchor={n === laengste ? "end" : n === 1 ? "start" : "middle"} className="qs-tick">{zahl(n)}</text>)}
        {kurven.map((k, j) => <path key={j + ":" + k.length + ":" + k[0]} d={stellen.filter((n) => n <= k.length).map((n, i) => `${i ? "L" : "M"}${x(n).toFixed(1)} ${y(k[n - 1]).toFixed(1)}`).join("")} className={"qs-kurve fl-kurve" + (j === kurven.length - 1 ? " neu" : "")} pathLength={1} />)}
      </svg>
      <p className="qs-klein">{ende ? `Nach ${zahl(ende.length)} Gästen: im Schnitt ${zahl(ende[ende.length - 1], 2)} € je Gast. Im grauen Trichter ist die Schwankung normal.` : "Schicke Gäste los. Was passiert mit dem Durchschnitt, wenn es mehr werden?"}</p>
    </div>
  );
}
