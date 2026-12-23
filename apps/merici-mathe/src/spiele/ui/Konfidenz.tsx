// Spiel „Konfidenz-Fänger“ (Q Kapitel 10): Niveau und Stichprobenumfang wählen, 50 Umfragen simulieren, Plan abgeben.
// Gewertet wird die Rechnung (Breite, Niveau, Kosten), die Simulation ist Anschauung. Logik: ../konfidenz.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, useRunden, zahl, type Runden } from "./runden";
import { Regler } from "./q-bausteine";
import {
  KONF_FEHLER, KONF_LAUF, KONF_RUNDEN, N_LISTE, NIVEAUS, Z, halbeBreite, konfHinweis, konfRunde, nText, pruefeKonf, pz, simuliereUmfragen,
  type KRunde, type Niveau, type Umfrage,
} from "../konfidenz";
import "./q-spiele.css";

export function KonfidenzFaenger({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: KONF_RUNDEN, fehler: KONF_FEHLER, onFertig, pause: 500 });
  const runde = useMemo(() => konfRunde(stufe, Math.random), [stufe, r.runde]);
  return (
    <div className="qs">
      <RundenKopf r={r} />
      <KonfRunde key={r.runde} runde={runde} r={r} />
    </div>
  );
}

interface Lauf { niveau: Niveau; n: number; umfragen: Umfrage[] }

function KonfRunde({ runde, r }: { runde: KRunde; r: Runden }) {
  const [niveau, setNiveau] = useState<Niveau>(runde.niveauFest ?? 90);
  const [idx, setIdx] = useState(2);
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [fertigText, setFertigText] = useState<string | null>(null);
  const gesperrt = r.wartet || r.vorbei || fertigText != null;
  const n = N_LISTE[idx];
  /** ein gültiger, aber zu teurer Plan kostet beim ersten Mal in der Runde kein Herz */
  const [warTeuer, setWarTeuer] = useState(false);

  const ziehen = () => {
    if (gesperrt) return;
    const umfragen = simuliereUmfragen(runde.pWahr, n, niveau, KONF_LAUF, Math.random);
    setLauf({ niveau, n, umfragen });
    const daneben = umfragen.filter((u) => !u.faengt).length;
    r.info(`${KONF_LAUF - daneben} von ${KONF_LAUF} Intervallen fangen den wahren Anteil, ${daneben} verfehlen ihn.`);
  };
  const abgeben = () => {
    if (gesperrt) return;
    const p = pruefeKonf(runde, niveau, n);
    if (p.art === "ok") { const t = `Guter Plan! Mit n = ${nText(n)} und ${niveau} % reicht das Intervall ${zahl(Math.round(halbeBreite(niveau, n, runde.pPlan) * 1000) / 10)} Prozentpunkte weit. Billiger geht es nicht.`; setFertigText(t); r.gut(t); }
    else if (p.art === "billiger" && !warTeuer) {
      setWarTeuer(true);
      r.daneben(`${konfHinweis(runde, p.art, niveau, n)} Diesmal kostet das kein Herz.`);
    } else r.falsch(konfHinweis(runde, p.art, niveau, n));
  };

  // Die Geschichte aus der Logik: Angaben vorn, der letzte Satz („Wähle die kleinste Stichprobe …“) wird zum Auftrag
  const schnitt = runde.geschichte.indexOf(" Jede befragte Person kostet Geld");
  const angaben = schnitt > 0 ? runde.geschichte.slice(0, schnitt) : runde.geschichte;
  const teile = angaben.split(/(?<=\.) (?=[A-ZÄÖÜ])/);
  const auftrag = schnitt > 0 ? runde.geschichte.slice(schnitt + 1) : "Wähle die kleinste Stichprobe, die genügt.";

  return (
    <>
      <Auftrag angaben={<>{teile.map((t, i) => <span key={i}>{i > 0 && <br />}{t}</span>)}</>}>{auftrag}</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qs-regler">
        {runde.niveauFest == null ? (
          <div className="qs-regler-zeile">
            <span className="qs-regler-name">Niveau</span>
            <span className="qs-wahl" role="radiogroup" aria-label="Konfidenzniveau">
              {NIVEAUS.map((nv) => <button key={nv} type="button" role="radio" aria-checked={niveau === nv} className={"button qs-knopf-gross" + (niveau === nv ? " primary" : "")} disabled={gesperrt} onClick={() => setNiveau(nv)}>{nv} %</button>)}
            </span>
          </div>
        ) : <div className="qs-regler-zeile"><span className="qs-regler-name">Niveau</span><span className="qs-wert">{runde.niveauFest} %</span></div>}
        <Regler name="Befragte n" anzeige={nText(n)} schritte={[-1, 1]} text={(s) => (s < 0 ? "kleiner" : "größer")} gesperrt={gesperrt} onAendern={(d) => setIdx((i) => Math.max(0, Math.min(N_LISTE.length - 1, i + d)))} />
        <p className="qs-klein">Wählbar sind feste Größen von {nText(N_LISTE[0])} bis {nText(N_LISTE[N_LISTE.length - 1])}. Nimm die kleinste, die genügt.</p>
      </div>
      <Knopfleiste>
        <button type="button" className="button" disabled={gesperrt} onClick={ziehen}>{KONF_LAUF} Umfragen ziehen</button>
        {r.vorbei ? null : fertigText
          ? <button type="button" className="button primary" onClick={() => r.richtig(fertigText)}>Weiter</button>
          : <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Plan abgeben</button>}
      </Knopfleiste>
      {lauf && <Intervalle runde={runde} lauf={lauf} aktuell={lauf.n === n && lauf.niveau === niveau} />}
      <Tipp>Intervall: p̂ ± z · √(p̂ · (1 − p̂) / n) mit z = {zahl(Z[90])} (90 %), {zahl(Z[95])} (95 %), {zahl(Z[99])} (99 %). Ziehen ist gratis, gewertet wird deine Rechnung.</Tipp>
    </>
  );
}

/** 50 Konfidenzintervalle als waagerechte Balken, rot = verfehlt den wahren Anteil */
function Intervalle({ runde, lauf, aktuell }: { runde: KRunde; lauf: Lauf; aktuell: boolean }) {
  const B = 640, L = 40, R = 26, T = 12, ZH = 7, U = 34;
  const k = lauf.umfragen.length;
  const H = T + k * ZH + U;
  const von = Math.max(0, Math.round((runde.pWahr - 0.22) * 20) / 20), bis = Math.min(1, Math.round((runde.pWahr + 0.22) * 20) / 20);
  const x = (p: number) => L + ((B - L - R) * (Math.max(von, Math.min(bis, p)) - von)) / (bis - von);
  const ticks: number[] = [];
  for (let t = Math.ceil(von * 10 - 1e-9); t / 10 <= bis + 1e-9; t++) ticks.push(t / 10);
  const fehl = lauf.umfragen.filter((u) => !u.faengt).length;
  return (
    <div className={"qs-karte" + (aktuell ? "" : " veraltet")}>
      <svg viewBox={`0 0 ${B} ${H}`} className="qs-svg" role="img" aria-label={`${k} Konfidenzintervalle mit n gleich ${lauf.n} und Niveau ${lauf.niveau} Prozent, ${fehl} verfehlen den wahren Anteil`}>
        {ticks.map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={T} y2={T + k * ZH} className="qs-gitter" /><text x={x(t)} y={H - 16} textAnchor="middle" className="qs-tick">{Math.round(t * 100)} %</text></g>)}
        {lauf.umfragen.map((u, i) => <g key={i} className={u.faengt ? "qs-iv" : "qs-iv daneben"}><line x1={x(u.lo)} x2={x(u.hi)} y1={T + i * ZH + ZH / 2} y2={T + i * ZH + ZH / 2} /><circle cx={x(u.phat)} cy={T + i * ZH + ZH / 2} r={1.8} /></g>)}
        <line x1={x(runde.pWahr)} x2={x(runde.pWahr)} y1={T - 4} y2={T + k * ZH + 2} className="qs-wahr" />
        <text x={x(runde.pWahr) + 5} y={H - 3} className="qs-tick fett">wahrer Anteil dieser Simulation: {pz(runde.pWahr)}</text>
      </svg>
      <p className="qs-klein">{aktuell ? "" : "Deine Einstellung hat sich seit dem Ziehen geändert. "}Jeder Balken ist eine Umfrage mit n = {nText(lauf.n)} und {lauf.niveau} %. Grün fängt den wahren Anteil, rot verfehlt ihn.</p>
    </div>
  );
}
