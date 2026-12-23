// Spiel „Rad-Rennen“ (Kl. 10, Kap. 4): Radius oder Umdrehungen so bestimmen, dass das Rad genau am Ziel stehen bleibt.
// Logik: ../radrennen.ts. Das Rad rollt nach dem Abgeben als Animation; Bild und Drehwinkel entsprechen der echten Rechnung.
import { useEffect, useMemo, useRef, useState } from "react";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { RAD_FEHLER, RAD_RUNDEN, radEingabeFehler, radErgebnis, radHinweis, radRunde, umfangM, type RadErgebnis, type RadRunde } from "../radrennen";
import "./radrennen.css";

const DAUER = 2600;

export function RadRennen({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: RAD_RUNDEN, fehler: RAD_FEHLER, onFertig, pause: 3800 });
  /** Stufe 1: nach einem Fehlversuch kommt eine neue Strecke (sonst ließe sich der Umfang an der Haltestelle ablesen) */
  const [neu, setNeu] = useState(0);
  const runde = useMemo(() => radRunde(stufe), [stufe, r.runde, neu]);
  const [stand, setStand] = useState({ du: 0, fuchs: 0 });
  /** Medaillen je geschaffter Runde: 3 Gold (erster Versuch), 2 Silber, 1 Bronze */
  const [medaillen, setMedaillen] = useState<number[]>([]);
  return (
    <div className="rr">
      <RundenKopf r={r} />
      <RundeAnsicht key={r.runde} onNeu={() => setNeu((n) => n + 1)} runde={runde} r={r} stand={stand} medaillen={medaillen} onMedaille={(m) => setMedaillen((a) => [...a, m])} onPunkt={(wer) => setStand((s) => ({ ...s, [wer]: s[wer] + 1 }))} />
    </div>
  );
}

function aufgabe(q: RadRunde): { satz: string; angaben: string } {
  if (q.stufe === 1) return { satz: "Wie oft muss sich das Rad drehen, um genau am Ziel zu stehen?", angaben: `Radius ${zahl(q.r ?? 0)} cm, Strecke ${zahl(q.s, 2)} m.` };
  if (q.stufe === 2) return { satz: "Wie groß ist der Radius des Rades?", angaben: `Das Rad dreht sich genau ${q.n}-mal und rollt dabei ${zahl(q.s, 2)} m weit.` };
  return {
    satz: "Beide Räder sitzen auf einer Achse und kommen gleichzeitig an. Wie groß muss der Radius des kleinen Rades sein?",
    angaben: `Großes Rad: Radius ${zahl(q.r1 ?? 0)} cm, Bahn 1 ${zahl(q.s, 2)} m. Kleines Rad: Bahn 2 ${zahl(q.s2 ?? 0, 2)} m.`,
  };
}

const METALL = ["", "Bronze", "Silber", "Gold"];

function Medaillen({ liste }: { liste: number[] }) {
  return (
    <span className="rr-medaillen" role="img" aria-label={liste.length ? "Medaillen: " + liste.map((m) => METALL[m]).join(", ") : "noch keine Medaille"}>
      {Array.from({ length: RAD_RUNDEN }, (_, i) => (
        <svg key={i} viewBox="0 0 24 30" className={"rr-medaille m" + (liste[i] ?? 0)} aria-hidden="true">
          <path d="M5 0 L10 12 H14 L19 0 H14 L12 6 L10 0 Z" className="band" />
          <circle cx={12} cy={19} r={10} />
          {liste[i] ? <path d="M12 13 l1.8 4 4.2 .4 -3.2 2.8 1 4.2 -3.8 -2.2 -3.8 2.2 1 -4.2 -3.2 -2.8 4.2 -.4 Z" className="stern" /> : null}
        </svg>
      ))}
    </span>
  );
}

function RundeAnsicht({ runde, r, stand, medaillen, onMedaille, onPunkt, onNeu }: { onNeu: () => void; runde: RadRunde; r: Runden; stand: { du: number; fuchs: number }; medaillen: number[]; onMedaille: (m: number) => void; onPunkt: (wer: "du" | "fuchs") => void }) {
  const versuche = useRef(0);
  // Der Fuchs schätzt nur: er bleibt immer ein Stück vor oder hinter dem Ziel stehen
  const [fuchs] = useState(() => (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.09));
  const buehne = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"bereit" | "rollt">("bereit");
  const [ergebnis, setErgebnis] = useState<{ e: RadErgebnis; eingabe: number } | null>(null);
  const [t, setT] = useState(0);
  const gesperrt = r.wartet || r.vorbei || phase === "rollt";
  const raf = useRef(0);
  const zeitnehmer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { cancelAnimationFrame(raf.current); if (zeitnehmer.current) clearTimeout(zeitnehmer.current); }, []);

  const abgeben = () => {
    if (gesperrt) return;
    const wert = leseZahl(text);
    const fehler = radEingabeFehler(runde, wert);
    if (fehler || wert == null) { r.info(fehler ?? ""); return; }
    const e = radErgebnis(runde, wert);
    versuche.current += 1;
    setErgebnis({ e, eingabe: wert });
    klang("plopp");
    setPhase("rollt");
    setT(0);
    const start = performance.now();
    const schritt = (jetzt: number) => {
      const x = Math.min(1, (jetzt - start) / DAUER);
      setT(1 - (1 - x) * (1 - x));
      if (x < 1) raf.current = requestAnimationFrame(schritt);
    };
    raf.current = requestAnimationFrame(schritt);
    zeitnehmer.current = setTimeout(() => {
      setPhase("bereit");
      if (e.ok) {
        onPunkt("du");
        const medaille = Math.max(1, 4 - versuche.current);
        onMedaille(medaille);
        if (buehne.current) funken(buehne.current, { anzahl: 22, weite: 120 });
        r.richtig(`${METALL[medaille]}! Genau am Ziel. Dein Rad bleibt bei ${zahl(e.strecke, 2)} m stehen.${runde.stufe === 3 ? " Beide kommen gleichzeitig an." : ` Der Fuchs lag ${zahl(Math.abs(fuchs) * runde.s, 1)} m daneben.`}`);
      } else {
        if (runde.stufe !== 3 && Math.abs(e.abweichung) > Math.abs(fuchs) * runde.s) onPunkt("fuchs");
        r.falsch(radHinweis(runde, e) + (runde.stufe === 1 ? " Gleich kommt eine neue Strecke." : ""));
        if (runde.stufe === 1 && r.fehler < r.fehlerMax) {
          setPhase("rollt");
          zeitnehmer.current = setTimeout(() => { setErgebnis(null); setText(""); setPhase("bereit"); onNeu(); r.info("Neue Strecke. Wie oft passt der Umfang hinein?"); }, 3200);
        }
      }
    }, wenigBewegung() ? 100 : DAUER + 150);
  };

  const einheit = runde.gesucht === "umdrehungen" ? "Umdrehungen" : "Radius in cm";
  return (
    <>
      <Auftrag angaben={aufgabe(runde).angaben} kennzahl={<><Medaillen liste={medaillen} />{runde.stufe !== 3 && <span> Du <strong>{stand.du}</strong> : <strong>{stand.fuchs}</strong> Fuchs</span>}</>}>{aufgabe(runde).satz}</Auftrag>
      <Rueckmeldung r={r} />
      <div ref={buehne}>
        <Bahn runde={runde} ergebnis={ergebnis} t={phase === "rollt" ? t : ergebnis ? 1 : 0} laeuft={phase === "rollt" && t < 1} fuchs={fuchs} />
      </div>
      <Knopfleiste>
        <label className="rr-eingabe">{einheit}
          <input inputMode="decimal" value={text} disabled={gesperrt} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} aria-label={einheit} />
        </label>
        <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Losrollen</button>
      </Knopfleiste>
    </>
  );
}

const W = 640, X0 = 48, X1 = 600, SPUR = 138, OBEN = 46;
const R_ANZEIGE = 20;

function schritte(extent: number): number {
  for (const s of [0.5, 1, 2, 5, 10, 20]) if (extent / s <= 9) return s;
  return 50;
}

function Bahn({ runde, ergebnis, t, laeuft, fuchs }: { runde: RadRunde; ergebnis: { e: RadErgebnis; eingabe: number } | null; t: number; laeuft: boolean; fuchs: number }) {
  const zwei = runde.stufe === 3;
  // immer zwei Bahnen: Stufe 3 sind es zwei eigene Räder, sonst du gegen den Fuchs
  const ziele = zwei ? [runde.s, runde.s2 ?? 0] : [runde.s, runde.s];
  const wege = !ergebnis ? [0, 0] : zwei ? [runde.s, ergebnis.e.strecke] : [ergebnis.e.strecke, runde.s * (1 + fuchs)];
  // eine gemeinsame Skala für alle Bahnen (sonst sähen verschieden lange Strecken gleich aus): bis zum weitesten Ziel plus
  // Reserve, oder bis dahin, wo das Rad des Kindes stehen bleibt
  const weitestes = Math.max(...ziele);
  const gerollt = ergebnis ? ergebnis.e.strecke : 0;
  const ext = Math.max(weitestes * 1.18, gerollt <= weitestes * 2 ? gerollt * 1.04 : 0);
  const sx = (m: number) => X0 + (m / ext) * (X1 - X0);
  const rRad = (i: number): number => {
    if (!zwei && i === 1) return (runde.stufe === 1 ? (runde.r ?? 30) : runde.loesung) / 100;
    if (runde.stufe === 1) return (runde.r ?? 1) / 100;
    if (runde.stufe === 2) return (ergebnis?.eingabe ?? runde.loesung) / 100;
    return i === 0 ? (runde.r1 ?? 1) / 100 : (ergebnis?.eingabe ?? runde.loesung) / 100;
  };
  // Stufe 3: das kleine Rad ist schon vor dem Losrollen kleiner (noch nicht maßstäblich, sonst könnte man messen)
  const rA = (i: number): number => {
    if (!zwei || i === 0) return R_ANZEIGE;
    return ergebnis ? Math.min(24, Math.max(8, R_ANZEIGE * (rRad(1) / rRad(0)))) : 13;
  };
  const hoehe = OBEN + 2 * SPUR - 8;
  const gewonnen = ergebnis?.e.ok === true;
  return (
    <svg viewBox={`0 0 ${W} ${hoehe}`} className="rr-svg" role="img" aria-label={`Landstraße mit Zielfahne bei ${ziele.map((z) => zahl(z, 2) + " m").join(" und ")}`}>
      <rect width={W} height={hoehe} className="himmel" />
      <circle cx={590} cy={30} r={17} className="sonne" />
      <g className="wolken">
        {[[90, 26], [270, 18], [430, 34]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q6 -14 20 -8 q10 -12 22 0 q16 -2 12 12 h-50 q-10 0 -4 -4z`} style={{ animationDelay: `${-i * 3}s` }} />)}
      </g>
      <path d={`M0 ${OBEN + 40} q90 -52 190 -10 q80 -46 190 -4 q110 -48 260 6 V${hoehe} H0 Z`} className="huegel" />
      {ziele.map((z, i) => {
        const y0 = OBEN + i * SPUR;
        const grund = y0 + 96;
        const weg = (wege[i] ?? 0) * t;
        const radius = rA(i);
        const winkel = ergebnis ? (weg / rRad(i)) * (180 / Math.PI) : 0;
        const st = schritte(ext);
        const ticks: number[] = [];
        for (let m = 0; m <= ext + 1e-9; m += st) ticks.push(m);
        const uebers = ergebnis && wege[i] > ext;
        const px = sx(Math.min(weg, ext));
        const fox = !zwei && i === 1;
        // Abdruck je ganzer Umdrehung (nur auf deiner Bahn, der Fuchs verriete sonst die Lösung). Nach einem Fehlversuch nur die erste:
        // an durchgezählten Marken ließe sich die Lösung neben der Zielfahne ablesen. Am Ziel dann alle.
        const u = umfangM(rRad(i) * 100);
        const angekommen = ergebnis && !laeuft && Math.abs(wege[i] - z) <= Math.max(0.01 * z, 0.02);
        const gezaehlt = ergebnis && !fox && (u / ext) * (X1 - X0) >= 7 ? Math.floor((Math.min(weg, ext) + 1e-6) / u) : 0;
        // Stufe 1: die Marken gibt es erst am Ziel
        const abdruecke = angekommen ? gezaehlt : runde.stufe === 1 ? 0 : Math.min(1, gezaehlt);
        return (
          <g key={i}>
            <rect x={0} y={grund - 4} width={W} height={11} className="strasse" />
            <line x1={0} x2={W} y1={grund + 1.5} y2={grund + 1.5} className="mittelstrich" />
            {Array.from({ length: abdruecke }, (_, k) => <g key={k} className="abdruck"><line x1={sx((k + 1) * u)} x2={sx((k + 1) * u)} y1={grund - 9} y2={grund + 7} />{angekommen && abdruecke <= 14 && <text x={sx((k + 0.5) * u)} y={grund - 8} textAnchor="middle">{k + 1}</text>}</g>)}
            {!angekommen && abdruecke === 1 && !laeuft && <text x={Math.max(56, sx(u / 2))} y={grund - 10} textAnchor="middle" className="umdr">1 Umdrehung</text>}
            {ticks.map((m) => (<g key={m}><line x1={sx(m)} x2={sx(m)} y1={grund + 7} y2={grund + 12} className="strich" /><text x={sx(m)} y={grund + 25} textAnchor="middle" className="tick">{zahl(m)}</text></g>))}
            <text x={W - 6} y={grund + 25} textAnchor="end" className="tick">m</text>
            <text x={8} y={y0 + 14} className="spur">{zwei ? `Bahn ${i + 1}` : fox ? "Fuchs" : "Du"}</text>
            <line x1={sx(z)} x2={sx(z)} y1={y0 + 14} y2={grund} className="ziel" />
            <g transform={`translate(${sx(z)} ${y0 + 14})`}>
              <g className={"fahne" + (angekommen ? " jubel" : "")}>
                <rect x={0} y={0} width={30} height={18} fill="#fff" />
                {[0, 1, 2, 3, 4].flatMap((a) => [0, 1, 2].filter((b) => (a + b) % 2 === 0).map((b) => <rect key={a + "-" + b} x={a * 6} y={b * 6} width={6} height={6} fill="#111" />))}
              </g>
            </g>
            {(zwei || i === 0) && <text x={sx(z) - 6} y={y0 + 12} textAnchor="end" className="zieltext">Ziel {zahl(z, 2)} m</text>}
            <g transform={`translate(${px} ${grund - 4 - radius})`}>
             <g className={angekommen ? "huepft" : undefined}>
              <g className="rad" transform={`rotate(${winkel})`}>
                <circle r={radius} className="reifen" />
                {[0, 45, 90, 135].map((a) => <line key={a} x1={0} x2={0} y1={-radius + 2} y2={radius - 2} transform={`rotate(${a})`} className="speiche" />)}
                <circle cy={-radius + 4} r={3.5} className="marke" />
              </g>
              {zwei && i === 1 && !ergebnis && <text y={5} textAnchor="middle" className="frage">?</text>}
              <g className={"fahrer" + (fox ? " fuchs" : "") + (laeuft ? " faehrt" : "")}>
                <path d={`M0 0 L0 ${-radius - 8}`} className="stange" />
                <path d={`M-7 ${-radius - 8} h14`} className="sattel" />
                <path d={`M-2 ${-radius - 9} L2 ${-radius - 24}`} className="koerper" />
                <path d={`M1 ${-radius - 20} l12 4 M0 ${-radius - 9} L6 ${-radius * 0.4} L0 0`} className="bein" />
                {fox
                  ? <g transform={`translate(3 ${-radius - 31})`}><path d="M-8 -3 L-9 -14 L-1 -8 Z M8 -3 L9 -14 L1 -8 Z" /><path d="M-9 -4 Q0 -13 9 -4 L13 4 L0 6 L-9 2 Z" /><circle cx={4} cy={-2} r={1.4} className="auge" /><circle cx={13} cy={3} r={2} className="auge" /></g>
                  : <g transform={`translate(3 ${-radius - 31})`}><circle r={8} className="kopf" /><path d="M-9 -1 Q0 -16 9 -1 Z" className="helm" /><circle cx={4} cy={1} r={1.3} className="auge" /></g>}
              </g>
             </g>
            </g>
            {fox && !laeuft && ergebnis && gewonnen && (
              <g className="blase" transform={`translate(${Math.min(px + 24, W - 86)} ${grund - 104})`}><rect width={80} height={24} rx={11} /><text x={40} y={17} textAnchor="middle">Oh nein!</text></g>
            )}
            {ergebnis && !laeuft && !angekommen && !uebers && <line x1={px} x2={px} y1={grund - 2 * radius - 8} y2={grund} className="stopp" />}
            {uebers && !laeuft && <text x={X1 - 4} y={y0 + 40} textAnchor="end" className="zieltext">… rollt über die Straße hinaus</text>}
          </g>
        );
      })}
    </svg>
  );
}
