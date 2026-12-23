// Spiel „Algenblüte“ (Kl. 10, Kap. 3): Maßnahmen für 12 Wochen planen, Plan abgeben, Verlauf im Diagramm ansehen.
// Logik: ../algenbluete.ts. Stufe 1 zeigt beim Planen eine Vorschau der Kurve, ab Stufe 2 rechnet das Kind selbst.
import { useEffect, useMemo, useRef, useState } from "react";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { See } from "./AlgenSee";
import { Eraser } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, useRunden, zahl, type Runden } from "./runden";
import {
  ALGEN_FEHLER, ALGEN_RUNDEN, FILTER_MAX, SEGEL_AB, NAMEN, WOCHEN, algenHinweis, algenRunde, leerPlan, planFehler, plaeneKosten, urteil, verlauf,
  type AlgenRunde, type Massnahme, type Plan,
} from "../algenbluete";
import "./algenbluete.css";

const KURZ: Record<Massnahme, string> = { filter: "F", sperre: "N", segel: "S" };
const pp = (x: number) => Math.round(x * 100);
const SEEN = ["Waldsee", "Mühlenteich", "Schlosssee", "Entenweiher", "Bergsee", "Dorfteich", "Moorsee", "Parksee"];
/** Dauer einer Woche im Zeitraffer (ms) */
const TAKT = 260;

export function Algenbluete({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: ALGEN_RUNDEN, fehler: ALGEN_FEHLER, onFertig, pause: 3600 });
  const runde = useMemo(() => algenRunde(stufe), [stufe, r.runde]);
  const [anfang] = useState(() => Math.floor(Math.random() * SEEN.length));
  const [sterne, setSterne] = useState<number[]>([]);
  return (
    <div className="algen">
      <RundenKopf r={r} />
      <RundeAnsicht key={r.runde} runde={runde} r={r} see={SEEN[(anfang + r.runde) % SEEN.length]} sterne={sterne} onSterne={(n) => setSterne((a) => [...a, n])} />
    </div>
  );
}

function RundeAnsicht({ runde, r, see, sterne, onSterne }: { runde: AlgenRunde; r: Runden; see: string; sterne: number[]; onSterne: (n: number) => void }) {
  const [plan, setPlan] = useState<Plan>(leerPlan);
  const [werkzeug, setWerkzeug] = useState<Massnahme | "radierer">("filter");
  const [letzter, setLetzter] = useState<number[] | null>(null);
  /** Zeitraffer läuft: Stand der Woche 0 … 12 */
  const [film, setFilm] = useState<{ werte: number[]; woche: number } | null>(null);
  const takt = useRef<ReturnType<typeof setInterval> | null>(null);
  const seeRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => { if (takt.current) clearInterval(takt.current); }, []);
  const laeuft = film != null && film.woche < WOCHEN;
  const gesperrt = r.wartet || r.vorbei || laeuft;
  const kosten = plaeneKosten(runde, plan);
  const live = runde.vorschau ? verlauf(runde, plan) : null;

  const setze = (w: number) => {
    if (gesperrt) return;
    const neu = [...plan];
    neu[w] = werkzeug === "radierer" || neu[w] === werkzeug ? null : werkzeug;
    setPlan(neu);
    setFilm(null);
    klang("plopp");
    const f = planFehler(runde, neu);
    if (f) r.info(f);
  };

  const abgeben = () => {
    if (gesperrt) return;
    const f = planFehler(runde, plan);
    if (f) { r.info(f); return; }
    if (kosten > runde.budget) { r.info(`Dein Plan kostet ${kosten} Punkte, das Budget sind ${runde.budget}. Streiche eine Maßnahme.`); return; }
    const v = verlauf(runde, plan);
    const u = urteil(runde, plan);
    if (!u.ok && u.grund === "wochen") { r.info(algenHinweis(runde, plan, u, (n) => zahl(Math.round(n)))); return; }
    const melden = () => {
      setLetzter(v);
      if (u.ok) {
        const n = kosten <= runde.bestKosten ? 3 : kosten <= runde.bestKosten + 1 ? 2 : 1;
        onSterne(n);
        const rest = kosten > runde.bestKosten ? ` Es geht auch mit ${runde.bestKosten} Punkten.` : " Billiger geht es nicht.";
        if (seeRef.current) funken(seeRef.current, { anzahl: 24, weite: 140 });
        r.richtig(`Der ${see} ist gerettet! ${"★".repeat(n)} Am Ende ${zahl(Math.round(v[WOCHEN]))} Algen, dein Plan kostet ${kosten} von ${runde.budget} Punkten.${rest}`);
      } else {
        r.falsch(algenHinweis(runde, plan, u, (x) => zahl(Math.round(x))));
      }
    };
    setLetzter(null);
    if (wenigBewegung()) { setFilm({ werte: v, woche: WOCHEN }); melden(); return; }
    let w = 0;
    setFilm({ werte: v, woche: 0 });
    seeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    takt.current = setInterval(() => {
      w += 1;
      setFilm({ werte: v, woche: w });
      if (plan[w - 1]) klang("plopp");
      if (w >= WOCHEN) { if (takt.current) clearInterval(takt.current); melden(); }
    }, TAKT);
  };

  // Stufe 1: der See zeigt beim Planen schon das Ende der Vorschau, sonst den letzten Versuch oder den Start
  const seeWerte = film?.werte ?? live ?? verlauf(runde, leerPlan()).map(() => runde.start);
  const seeWoche = film ? film.woche : live ? WOCHEN : 0;
  const gezeigt = film ? film.werte.slice(0, film.woche + 1) : live ?? letzter;
  return (
    <>
      <Auftrag
        angaben={<>
          Start <strong>{zahl(runde.start)}</strong>, Wachstum <strong>{pp(runde.rate)} %</strong> pro Woche
          {runde.einnahme != null && <>, <strong>+{runde.einnahme} Punkte</strong> pro Woche</>}.
        </>}
        kennzahl={<>Punkte: <strong className={kosten > runde.budget ? "zuviel" : ""}>{kosten}</strong> von {runde.budget}{sterne.length > 0 && <span className="algen-sterne"> · ★ {sterne.reduce((a, b) => a + b, 0)}</span>}</>}
      >
        {see}: Nach {WOCHEN} Wochen höchstens {zahl(runde.schwelle)} Einheiten
        {runde.hoechst != null && <>, nie mehr als {zahl(runde.hoechst)}</>}.
      </Auftrag>
      <Rueckmeldung r={r} />

      <div className="algen-werkzeuge" role="radiogroup" aria-label="Maßnahme wählen">
        {runde.erlaubt.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={werkzeug === m} className={"algen-karte " + m + (werkzeug === m ? " aktiv" : "")} disabled={gesperrt} onClick={() => setWerkzeug(m)}>
            <span className="algen-kopf"><b className="algen-sym">{KURZ[m]}</b><strong>{NAMEN[m]}</strong><span className="algen-preis">{runde.kosten[m]} Punkte</span></span>
            <span className="algen-wirkung">
              {m === "filter" && `Einmalig −${zahl(runde.filter)} Einheiten. Höchstens ${FILTER_MAX}-mal.`}
              {m === "sperre" && `Wachstum −${pp(runde.sperre)} Prozentpunkte ab dieser Woche. Nur einmal.`}
              {m === "segel" && `Wachstum −${pp(runde.segel)} Prozentpunkte ab dieser Woche. Nur einmal, erst ab Woche ${SEGEL_AB}.`}
            </span>
          </button>
        ))}
        <button type="button" role="radio" aria-checked={werkzeug === "radierer"} className={"algen-karte radierer" + (werkzeug === "radierer" ? " aktiv" : "")} disabled={gesperrt} onClick={() => setWerkzeug("radierer")}>
          <span className="algen-kopf"><Eraser size={20} aria-hidden="true" /><strong>Streichen</strong></span>
        </button>
      </div>

      <div className="algen-wochen" role="group" aria-label="Wochen planen">
        {plan.map((m, w) => (
          <button key={w} type="button" disabled={gesperrt} className={"algen-woche" + (m ? " " + m : "")} onClick={() => setze(w)} aria-label={`Woche ${w + 1}${m ? ": " + NAMEN[m] : ", frei"}`}>
            <span className="algen-nr">{w + 1}</span>
            <span className="algen-mark">{m ? KURZ[m] : "–"}</span>
          </button>
        ))}
      </div>

      <div className="algen-buehne" ref={seeRef}>
        <See runde={runde} plan={plan} werte={seeWerte} woche={seeWoche} />
        <Diagramm runde={runde} werte={gezeigt} gestrichelt={!film && live != null} alt={!film && live != null ? letzter : null} />
      </div>

      <Knopfleiste>
        <button type="button" className="button" disabled={gesperrt} onClick={() => { setPlan(leerPlan()); setLetzter(null); setFilm(null); }}>Plan leeren</button>
        <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Plan abgeben</button>
      </Knopfleiste>
      <Tipp>
        <ul className="algen-wirkungen">
          {runde.erlaubt.map((m) => (
            <li key={m}><strong>{NAMEN[m]}:</strong>{" "}
              {m === "filter" && `Nimmt einmal ${zahl(runde.filter)} Einheiten weg. Höchstens ${FILTER_MAX}-mal.`}
              {m === "sperre" && `Senkt die Wachstumsrate um ${pp(runde.sperre)} Prozentpunkte, ab dieser Woche. Nur einmal.`}
              {m === "segel" && `Senkt die Wachstumsrate um ${pp(runde.segel)} Prozentpunkte, ab dieser Woche. Nur einmal, erst ab Woche ${SEGEL_AB}.`}
            </li>
          ))}
          {!runde.vorschau && <li>Der Taschenrechner ist erlaubt.</li>}
        </ul>
      </Tipp>
    </>
  );
}

const B = 640, H = 288, RL = 62, RR = 16, RO = 14, RU = 48;

function Diagramm({ runde, werte, gestrichelt, alt }: { runde: AlgenRunde; werte: number[] | null; gestrichelt: boolean; alt: number[] | null }) {
  // Die Achse wächst mit der Kurve mit (höchstens bis zum Sechsfachen der Schwelle, sonst sieht man die Schwelle nicht mehr).
  const grund = runde.hoechst != null ? runde.hoechst * 1.2 : runde.schwelle * 1.7;
  const spitze = Math.max(0, ...(werte ?? []), ...(alt ?? []));
  const yMax = Math.min(Math.max(grund, spitze * 1.08), runde.schwelle * 6);
  const px = (w: number) => RL + (w / WOCHEN) * (B - RL - RR);
  const py = (y: number) => RO + (1 - Math.min(y, yMax * 1.5) / yMax) * (H - RO - RU);
  const zuHoch = werte != null && (werte[WOCHEN] ?? 0) > yMax;
  const pfad = (v: number[]) => v.map((y, w) => (w ? "L" : "M") + px(w).toFixed(1) + " " + py(y).toFixed(1)).join(" ");
  const schritt = [250, 500, 1000, 2000, 2500, 5000].find((s) => yMax / s <= 7) ?? 10000;
  const yTicks: number[] = [];
  for (let y = 0; y <= yMax; y += schritt) yTicks.push(y);
  const klipp = "algen-klipp";
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="algen-svg" role="img" aria-label="Diagramm: Algenmenge über die Wochen mit Schwelle">
      <defs><clipPath id={klipp}><rect x={RL} y={RO} width={B - RL - RR} height={H - RO - RU} /></clipPath></defs>
      <rect x={RL} y={RO} width={B - RL - RR} height={H - RO - RU} className="algen-feld" />
      {yTicks.map((y) => (<g key={y}><line x1={RL} x2={B - RR} y1={py(y)} y2={py(y)} className="algen-gitter" /><text x={RL - 8} y={py(y) + 5} textAnchor="end" className="algen-tick">{zahl(y)}</text></g>))}
      {Array.from({ length: WOCHEN + 1 }, (_, w) => (w % 2 === 0 ? <text key={w} x={px(w)} y={H - 28} textAnchor="middle" className="algen-tick">{w}</text> : null))}
      <text x={(RL + B - RR) / 2} y={H - 8} textAnchor="middle" className="algen-tick">Woche</text>
      <line x1={RL} x2={B - RR} y1={py(runde.schwelle)} y2={py(runde.schwelle)} className="algen-schwelle" />
      <text x={RL + 6} y={py(runde.schwelle) - 6} className="algen-beschr">Schwelle {zahl(runde.schwelle)}</text>
      {runde.hoechst != null && <>
        <line x1={RL} x2={B - RR} y1={py(runde.hoechst)} y2={py(runde.hoechst)} className="algen-hoechst" />
        <text x={RL + 6} y={py(runde.hoechst) - 6} className="algen-beschr hoch">Höchstwert {zahl(runde.hoechst)}</text>
      </>}
      <g clipPath={`url(#${klipp})`}>
        {alt && <path d={pfad(alt)} className="algen-kurve alt" />}
        {werte && <path d={pfad(werte)} className={"algen-kurve" + (gestrichelt ? " live" : "")} key={werte.join(",")} />}
        {werte && werte.map((y, w) => <circle key={w} cx={px(w)} cy={py(y)} r={3.5} className="algen-punkt" />)}
      </g>
      {zuHoch && <text x={B - RR - 6} y={RO + 16} textAnchor="end" className="algen-beschr hoch">↑ Woche {WOCHEN}: etwa {zahl(Number(werte[WOCHEN].toPrecision(2)))}</text>}
    </svg>
  );
}
