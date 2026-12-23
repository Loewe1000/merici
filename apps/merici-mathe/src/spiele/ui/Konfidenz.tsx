// Spiel „Konfidenz-Fänger“ (Q Kapitel 10): Niveau und Stichprobenumfang wählen, 50 Umfragen simulieren, Plan abgeben.
// Gewertet wird die Rechnung (Breite, Niveau, Kosten), die Simulation ist Anschauung. Logik: ../konfidenz.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, useRunden, zahl, type Runden } from "./runden";
import {
  KONF_FEHLER, KONF_LAUF, KONF_RUNDEN, N_MAX, N_MIN, N_START, NIVEAUS, Z, grenzeN, halbeBreite, konfHinweis, konfRunde, nText, pruefeKonf, pz, simuliereUmfragen,
  type KRunde, type Niveau, type Umfrage,
} from "../konfidenz";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Wolke, useLauf } from "./q-szene";
import "./q-spiele.css";

export function KonfidenzFaenger({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: KONF_RUNDEN, fehler: KONF_FEHLER, onFertig, pause: 500 });
  const runden = useMemo(() => Array.from({ length: KONF_RUNDEN }, () => konfRunde(stufe, Math.random)), [stufe]);
  const runde = runden[Math.min(r.runde, KONF_RUNDEN - 1)];
  /** Münzkasse für alle vier Aufträge: jede abgegebene Befragung kostet n Münzen */
  const [start] = useState(() => Math.ceil((runden.reduce((a, q) => a + q.nMin, 0) * 1.5) / 100) * 100);
  const [kasse, setKasse] = useState(start);
  return (
    <div className="qz qs qs-breit">
      <RundenKopf r={r} extra={<span key={kasse} className="kf-kasse qz-pop" aria-label={`In der Kasse sind ${kasse} Münzen`}>Kasse: {nText(kasse)}</span>} />
      <KonfRunde key={r.runde} runde={runde} r={r} kasse={kasse} zahlen={(n) => setKasse((k) => k - n)} />
    </div>
  );
}

interface Lauf { niveau: Niveau; n: number; umfragen: Umfrage[]; /** abgegebener Plan: zu breite Netze reißen */ ernst: boolean }

function KonfRunde({ runde, r, kasse, zahlen }: { runde: KRunde; r: Runden; kasse: number; zahlen: (n: number) => void }) {
  const [niveau, setNiveau] = useState<Niveau>(runde.niveauFest ?? 90);
  const [text, setText] = useState(String(N_START));
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [fertigText, setFertigText] = useState<string | null>(null);
  const wurf = useLauf();
  const gesperrt = r.wartet || r.vorbei || fertigText != null || wurf.laeuft;
  const eingabe = Number(text);
  const gueltig = Number.isInteger(eingabe) && eingabe >= N_MIN && eingabe <= N_MAX;
  const n = gueltig ? eingabe : N_START;
  const dreh = (d: number) => setText(String(Math.max(N_MIN, Math.min(N_MAX, n + d))));
  /** ein gültiger, aber zu teurer Plan kostet beim ersten Mal in der Runde kein Herz */
  const [warTeuer, setWarTeuer] = useState(false);

  /** 50 Netze auswerfen: eins nach dem anderen, danach `danach` */
  const werfen = (ernst: boolean, danach: (fehl: number) => void) => {
    const umfragen = simuliereUmfragen(runde.pWahr, n, niveau, KONF_LAUF, Math.random);
    const fehl = umfragen.filter((u) => !u.faengt).length;
    setLauf({ niveau, n, umfragen, ernst });
    klang("plopp");
    wurf.start(1700, () => danach(fehl));
  };
  const pruefeEingabe = () => {
    if (!gueltig) r.info(`Bestelle eine ganze Zahl von ${N_MIN} bis ${nText(N_MAX)} Befragten.`);
    return gueltig;
  };
  const ziehen = () => {
    if (gesperrt || !pruefeEingabe()) return;
    r.info("Die Netze fliegen.");
    werfen(false, (fehl) => r.info(`Probewurf: ${KONF_LAUF - fehl} von ${KONF_LAUF} Netzen fangen den Fisch (den wahren Anteil). Ob die Netze schmal genug sind, rechnest du.`));
  };
  const abgeben = () => {
    if (gesperrt || !pruefeEingabe()) return;
    if (n > kasse) {
      if (kasse < runde.nMin) { r.info("Die Kasse reicht nicht mehr für diesen Auftrag."); r.beenden(false); }
      else r.info(`Dafür reicht die Kasse nicht. Es sind noch ${nText(kasse)} Münzen da.`);
      return;
    }
    const p = pruefeKonf(runde, niveau, n);
    zahlen(n);
    r.info("Die Befragung läuft. Du bezahlst sie aus der Kasse.");
    werfen(true, () => {
      if (p.art === "ok") {
        const beste = n === runde.nMin ? "Billiger geht es nicht." : `Sehr gut, knapper wäre noch n = ${nText(runde.nMin)}.`;
        const t = `Guter Fang! Mit n = ${nText(n)} und ${niveau} % reicht das Intervall ${zahl(Math.round(halbeBreite(niveau, n, runde.pPlan) * 1000) / 10)} Prozentpunkte weit. ${n <= grenzeN(runde.nMin) ? beste : ""}`;
        setFertigText(t); r.gut(t);
      } else if (p.art === "billiger" && !warTeuer) {
        setWarTeuer(true);
        r.daneben(`${konfHinweis(runde, p.art, niveau, n)} Diesmal kostet das kein Herz.`);
      } else r.falsch(p.art === "breit" ? `Die Netze reißen! ${konfHinweis(runde, p.art, niveau, n)}` : konfHinweis(runde, p.art, niveau, n));
    });
  };

  // Die Geschichte aus der Logik: Angaben vorn, der letzte Satz („Wähle die kleinste Stichprobe …“) wird zum Auftrag
  const schnitt = runde.geschichte.indexOf(" Jede befragte Person kostet Geld");
  const angaben = schnitt > 0 ? runde.geschichte.slice(0, schnitt) : runde.geschichte;
  const teile = angaben.split(/(?<=\.) (?=[A-ZÄÖÜ])/);
  const auftrag = schnitt > 0 ? runde.geschichte.slice(schnitt + 1) : "Wähle die kleinste Stichprobe, die genügt.";

  return (
    <>
      <Auftrag angaben={<>{teile.map((t, i) => <span key={i}>{i > 0 && " "}{t}</span>)}</>}>{auftrag}</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <Teich runde={runde} lauf={lauf} t={wurf.laeuft ? wurf.t : 1} fertig={fertigText != null} />
        <div className="qz-seite">
          <div className="qs-regler">
            {runde.niveauFest == null ? (
              <div className="qs-regler-zeile">
                <span className="qs-regler-name">Niveau</span>
                <span className="qs-wahl" role="radiogroup" aria-label="Konfidenzniveau">
                  {NIVEAUS.map((nv) => <button key={nv} type="button" role="radio" aria-checked={niveau === nv} className={"button qs-knopf-gross" + (niveau === nv ? " primary" : "")} disabled={gesperrt} onClick={() => setNiveau(nv)}>{nv} %</button>)}
                </span>
              </div>
            ) : <div className="qs-regler-zeile"><span className="qs-regler-name">Niveau</span><span className="qs-wert">{runde.niveauFest} %</span></div>}
            <label className="kf-n"><span className="qs-regler-name">Befragte n =</span>
              <input inputMode="numeric" autoComplete="off" value={text} disabled={gesperrt} aria-label="Anzahl der Befragten" onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 4))} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} />
            </label>
            <div className="kf-schritte" role="group" aria-label="n verändern">
              {[-100, -10, -1, 1, 10, 100].map((d) => <button key={d} type="button" className="button" disabled={gesperrt} onClick={() => dreh(d)}>{d > 0 ? "+" : "−"}{Math.abs(d)}</button>)}
            </div>
          </div>
          <Knopfleiste>
            <button type="button" className="button" disabled={gesperrt} onClick={ziehen}>Probewurf (gratis)</button>
            {r.vorbei ? null : fertigText
              ? <button type="button" className="button primary" onClick={() => r.richtig(fertigText)}>Weiter</button>
              : <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Befragen ({nText(n)} Münzen)</button>}
          </Knopfleiste>
          <Tipp>Intervall: p̂ ± z · √(p̂ · (1 − p̂) / n) mit z = {zahl(Z[90])} (90 %), {zahl(Z[95])} (95 %), {zahl(Z[99])} (99 %). Gelöst nach n: n ≥ (z / e)² · p · (1 − p). Dabei ist e die erlaubte Abweichung als Dezimalzahl.</Tipp>
        </div>
      </div>
    </>
  );
}

function Fisch({ x, y, froh }: { x: number; y: number; froh: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={froh ? "kf-sprung" : "qz-schweben"}>
        <path d="M18 0L42 -16Q34 0 42 16Z" fill="#ff7a2f" />
        <path d="M-6 -15Q6 -28 14 -12Z" fill="#ff7a2f" />
        <ellipse rx={27} ry={17} fill="#ffc53d" stroke="#8a4b00" strokeWidth={2} />
        <path d="M2 -12Q10 0 2 12M11 -10Q17 0 11 10" stroke="#e07b16" strokeWidth={3} fill="none" />
        <circle cx={-13} cy={-4} r={5.5} fill="#fff" /><circle cx={-14} cy={-4} r={2.8} fill="#10233f" />
        <path d="M-26 4q6 5 11 2" stroke="#8a4b00" strokeWidth={2} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** Der Teich: jedes Netz ist das Intervall einer Umfrage, der Fisch steht beim wahren Anteil */
function Teich({ runde, lauf, t, fertig }: { runde: KRunde; lauf: Lauf | null; t: number; fertig: boolean }) {
  const B = 640, L = 34, R = 34, T = 78, ZH = 8, H = T + KONF_LAUF * ZH + 92;
  // Ausschnitt so, dass das Zielband gut sichtbar ist und kein Netz abgeschnitten wird
  const rand = [runde.pWahr - 2.5 * runde.ziel, runde.pWahr + 2.5 * runde.ziel, ...(lauf ? lauf.umfragen.flatMap((u) => [u.lo, u.hi]) : [])];
  const von = Math.floor(Math.min(...rand) * 20 - 0.2) / 20, bis = Math.ceil(Math.max(...rand) * 20 + 0.2) / 20;
  const x = (p: number) => L + ((B - L - R) * (p - von)) / (bis - von);
  const schritt = bis - von <= 0.3 ? 20 : bis - von <= 0.6 ? 10 : 5;
  const ticks: number[] = [];
  for (let k = Math.ceil(von * schritt - 1e-9); k / schritt <= bis + 1e-9; k++) ticks.push(k / schritt);
  const da = lauf ? lauf.umfragen.slice(0, Math.round(t * lauf.umfragen.length)) : [];
  const fehl = da.filter((u) => !u.faengt).length;
  // erst die echte Befragung zeigt, ob die Maschen halten (sonst könnte man n durch Probieren finden)
  const reisst = !!lauf?.ernst && t >= 1 && halbeBreite(lauf.niveau, lauf.n, runde.pPlan) > runde.ziel + 1e-12;
  const e = zahl(Math.round(runde.ziel * 1000) / 10);
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="qz-buehne qz-nacht kf-teich" role="img" aria-label={lauf ? `${da.length} Netze mit n gleich ${lauf.n} und Niveau ${lauf.niveau} Prozent, ${fehl} gehen daneben` : "Teich, noch keine Netze ausgeworfen"}>
      <defs>
        <linearGradient id="kf-wasser" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c86b4" /><stop offset=".55" stopColor="#0d5580" /><stop offset="1" stopColor="#072c4a" /></linearGradient>
      </defs>
      <rect width={B} height={H} fill="url(#kf-wasser)" />
      <rect width={B} height={T - 14} fill="#bfe8ff" />
      <circle cx={B - 46} cy={24} r={17} fill="#ffd35c" />
      <path d={`M0 ${T - 16}q20 -9 40 0${"t40 0".repeat(15)}V${T}H0Z`} fill="#1c86b4" />
      {/* Boot, von dem die Netze fallen */}
      <g transform={`translate(${B / 2} ${T - 18})`}>
        <g className="qz-schweben">
          <path d="M-48 -6H48L32 14H-32Z" fill="#a4512a" stroke="#4d2410" strokeWidth={2.5} />
          <path d="M-2 -6V-44" stroke="#4d2410" strokeWidth={4} />
          <path d="M2 -44L34 -14H2Z" fill="#fff" stroke="#4d2410" strokeWidth={2} />
        </g>
      </g>
      {/* Strahlen, Blasen, Seegras */}
      <path d={`M90 ${T}L40 ${H}H110L130 ${T}ZM470 ${T}L500 ${H}H580L520 ${T}Z`} fill="#fff" opacity={0.05} />
      {[[40, 200], [56, 176], [600, 290], [585, 262], [610, 150], [30, 380]].map(([bx, by], i) => <circle key={i} cx={bx} cy={by} r={4 + (i % 3) * 2} fill="none" stroke="#d6f3ff" strokeWidth={2} opacity={0.6} className="qz-schweben" style={{ animationDelay: `${i * 0.35}s` }} />)}
      {[18, 46, 72, 566, 596, 624].map((gx, i) => <path key={gx} d={`M${gx} ${H - 30}q${i % 2 ? 14 : -14} -24 0 -46t0 -${34 + (i % 3) * 14}`} stroke="#2fa76a" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.85} />)}
      <path d={`M0 ${H - 30}q80 -14 160 0t160 0t160 0t160 0V${H}H0Z`} fill="#c8a46a" />
      {/* Zielband: so weit darf ein Netz höchstens nach jeder Seite reichen */}
      <rect x={x(runde.pWahr - runde.ziel)} y={T} width={x(runde.pWahr + runde.ziel) - x(runde.pWahr - runde.ziel)} height={H - 62 - T} fill="#ffd35c" opacity={0.2} />
      <path d={`M${x(runde.pWahr - runde.ziel)},${T}V${H - 62}M${x(runde.pWahr + runde.ziel)},${T}V${H - 62}`} stroke="#ffd35c" strokeWidth={2.5} />
      <rect x={B - 262} y={46} width={240} height={28} rx={8} fill="#ffd35c" />
      <text x={B - 142} y={66} textAnchor="middle" fontSize={17} fontWeight={800} fill="#3a2712">gelb: erlaubt ± {e} Punkte</text>
      <rect x={10} y={10} width={180} height={34} rx={10} fill="#fff" />
      <text x={22} y={33} fontSize={19} fontWeight={800} fill="#0b3550">{reisst ? "Netze gerissen!" : lauf ? `gefangen: ${da.length - fehl}` : "Netze bereit!"}</text>
      {lauf && <><rect x={200} y={10} width={140} height={34} rx={10} fill="#fff" /><text x={212} y={33} fontSize={19} fontWeight={800} fill="#8f1d1d">daneben: {fehl}</text></>}
      <line x1={x(runde.pWahr)} x2={x(runde.pWahr)} y1={T} y2={H - 62} stroke="#ffd35c" strokeWidth={2.5} strokeDasharray="6 5" />
      {da.map((u, i) => {
        const y = T + 8 + i * ZH;
        const a = x(u.lo), b = x(u.hi);
        return (
          <g key={i} className="kf-netz" stroke={reisst ? "#ffb35c" : u.faengt ? "#8ef0b4" : "#ff7b6b"} strokeLinecap="round" fill="none">
            {reisst ? (
              <path d={`M${a},${y}H${a + (b - a) * 0.42}l5,6M${b},${y}H${a + (b - a) * 0.58}l-5,-6`} strokeWidth={3} />
            ) : (
              <>
                <path d={`M${a},${y}Q${(a + b) / 2},${y + 9} ${b},${y}`} strokeWidth={1.4} opacity={0.6} />
                <path d={`M${a},${y}H${b}`} strokeWidth={3} />
              </>
            )}
            <path d={`M${a},${y - 3}v6M${b},${y - 3}v6`} strokeWidth={3} />
            <circle cx={x(u.phat)} cy={y} r={1.8} fill="#fff" stroke="none" />
          </g>
        );
      })}
      <Fisch x={x(runde.pWahr)} y={H - 46} froh={fertig} />
      {fertig && <Wolke x={x(runde.pWahr)} y={H - 80} r={46} />}
      {ticks.map((k) => <text key={k} x={x(k)} y={H - 8} textAnchor="middle" fontSize={17} fontWeight={700} fill="#3a2712">{Math.round(k * 100)} %</text>)}
      <text x={x(runde.pWahr) + 50} y={H - 40} fontSize={16} fontWeight={800} fill="#ffe9a8">wahrer Anteil: {pz(runde.pWahr)}</text>
    </svg>
  );
}
