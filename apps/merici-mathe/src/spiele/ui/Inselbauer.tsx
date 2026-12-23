// Inselbauer (Regeln: ../inselbauer.ts). Ins Wasser tippen setzt eine Kachel, auf Land tippen nimmt sie weg; Felsen bleiben.
// „Insel prüfen“: Ein Boot fährt die Küste ab und zählt jedes Meterstück, die Kacheln werden durchnummeriert. Passt die
// Bestellung, wachsen Palmen und ein Schiff mit Fahne kommt; sonst bleibt die Zählung stehen, bis eine Kachel geändert wird.
import { useEffect, useRef, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { BREITE, FEHLER, HOEHE, RUNDEN, erzeugeAuftraege, kuestenweg, pruefe, type Auftrag as Bestellung } from "../inselbauer";
import "./inselbauer.css";

const K = 60;
const RAND = 24;

function Palme({ x, y, v }: { x: number; y: number; v: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ib-palme" style={{ animationDelay: `${v * 0.12}s` }}>
        <path d="M0 14q-4-14 2-26" fill="none" stroke="#8b5a2b" strokeWidth="5" strokeLinecap="round" />
        <g fill="#1f8a45"><path d="M2-12q-16-10-24 4 14-6 24-4z" /><path d="M2-12q16-12 26 2-14-6-26-2z" /><path d="M2-12q-4-18-18-16 12 4 18 16z" /><path d="M2-12q6-18 20-14-14 2-20 14z" /></g>
        <circle cx="0" cy="-10" r="3.5" fill="#7a4a1c" />
      </g>
    </g>
  );
}

function Fels() {
  return <path d="M10 46l8-24 14-10 14 14 6 20-18 6z" fill="#8d8f96" stroke="#4d4f55" strokeWidth="2.5" strokeLinejoin="round" />;
}

function Meer({ land, felsen, zaehlung, fertig, gesperrt, tippe }: {
  land: Set<number>; felsen: number[]; zaehlung: boolean; fertig: boolean; gesperrt: boolean; tippe: (i: number) => void;
}) {
  const weg = kuestenweg(land);
  const nummer = new Map([...land].sort((a, b) => a - b).map((i, n) => [i, n + 1]));
  const takt = 0.07;
  const boot = weg.length ? `M ${weg[0][0] * K} ${weg[0][1] * K} ` + weg.map((s) => `L ${s[2] * K} ${s[3] * K}`).join(" ") : "";
  const palmen = [...land].filter((i) => !felsen.includes(i)).filter((_, n) => n % 3 === 0).slice(0, 5);
  return (
    <svg className="ib-meer" viewBox={`${-RAND} ${-RAND} ${BREITE * K + 2 * RAND} ${HOEHE * K + 2 * RAND}`} role="group" aria-label="Meer mit Kacheln">
      <rect x={-RAND} y={-RAND} width={BREITE * K + 2 * RAND} height={HOEHE * K + 2 * RAND} rx="18" fill="#2a8fc9" />
      {Array.from({ length: BREITE * HOEHE }, (_, i) => {
        const x = (i % BREITE) * K, y = Math.floor(i / BREITE) * K, an = land.has(i), fels = felsen.includes(i);
        return (
          <g key={i} transform={`translate(${x} ${y})`} role="button" tabIndex={gesperrt || fels ? -1 : 0} aria-pressed={an}
            aria-label={`Reihe ${Math.floor(i / BREITE) + 1}, Spalte ${(i % BREITE) + 1}${fels ? ", Fels" : an ? ", Land" : ", Wasser"}`}
            className={"ib-zelle" + (fels ? " ib-fest" : "")}
            onClick={() => tippe(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tippe(i); } }}>
            <rect width={K} height={K} fill="transparent" />
            <rect x="1" y="1" width={K - 2} height={K - 2} rx="4" className="ib-wasser" />
            {an && <g className="ib-land"><rect width={K} height={K} fill="#6cc04a" /><rect x="3" y="3" width={K - 6} height={K - 6} rx="5" fill="#7fd05a" stroke="#4f9a35" strokeWidth="1.5" /></g>}
            {fels && <Fels />}
          </g>
        );
      })}
      {/* Küste als Sandrand: nur die Seiten, an denen Wasser liegt */}
      <g stroke="#f3d27a" strokeWidth="7" strokeLinecap="round" pointerEvents="none">
        {weg.map((s, n) => <line key={n} x1={s[0] * K} y1={s[1] * K} x2={s[2] * K} y2={s[3] * K} />)}
      </g>
      {zaehlung && (
        <g pointerEvents="none">
          {!fertig && [...nummer].map(([i, n]) => (
            <text key={i} x={(i % BREITE) * K + K / 2} y={Math.floor(i / BREITE) * K + K / 2 + 7} className="ib-nr" style={{ animationDelay: `${n * takt}s` }}>{n}</text>
          ))}
          {weg.map((s, n) => {
            // Zahl auf die Wasserseite des Küstenstücks
            const mx = ((s[0] + s[2]) / 2) * K, my = ((s[1] + s[3]) / 2) * K, dx = s[3] - s[1], dy = s[0] - s[2];
            const innen = 12;
            return (
              <g key={n} className="ib-meter" style={{ animationDelay: `${n * takt}s` }}>
                <circle cx={mx + dx * innen} cy={my + dy * innen} r="10" />
                <text x={mx + dx * innen} y={my + dy * innen + 4.5}>{n + 1}</text>
              </g>
            );
          })}
          {boot && !wenigBewegung() && (
            <g className="ib-boot">
              <path d="M-12 0h24l-6 9h-12z" fill="#b23a3a" /><path d="M0-1v-18l11 13z" fill="#fff" />
              <animateMotion dur={`${weg.length * takt + 0.4}s`} fill="freeze" path={boot} />
            </g>
          )}
        </g>
      )}
      {fertig && (
        <g pointerEvents="none">
          {palmen.map((i, v) => <Palme key={i} x={(i % BREITE) * K + K / 2} y={Math.floor(i / BREITE) * K + K / 2} v={v} />)}
          <g className="ib-schiff" transform={`translate(${BREITE * K - 40} ${HOEHE * K - 18})`}>
            <path d="M-34 0h68l-14 18h-40z" fill="#7a4a1c" /><path d="M0 0v-46" stroke="#4d3015" strokeWidth="4" /><path d="M2-46h26l-8 9 8 9H2z" fill="#d64545" /><path d="M-4-34q-22 14-24 30h24z" fill="#fff" />
          </g>
        </g>
      )}
    </svg>
  );
}

function Werft({ b, r }: { b: Bestellung; r: Runden }) {
  const [land, setLand] = useState(() => new Set(b.felsen));
  const [zaehlung, setZaehlung] = useState(false);
  const [fertig, setFertig] = useState(false);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);
  const kiste = useRef<HTMLDivElement>(null);
  const richtig = useRef(r.richtig);
  richtig.current = r.richtig;
  const [prueft, setPrueft] = useState(false);
  const sperre = r.wartet || r.vorbei || prueft || fertig;

  const tippe = (i: number) => {
    if (sperre || b.felsen.includes(i)) return;
    klang("plopp");
    const neu = new Set(land);
    if (!neu.delete(i)) neu.add(i);
    setLand(neu);
    setZaehlung(false);
  };
  const pruefen = () => {
    if (sperre) return;
    const u = pruefe(b, land);
    if (!u.wertet) { r.info(u.text); return; }
    setZaehlung(true);
    setPrueft(true);
    r.info("Das Boot fährt die Küste ab und zählt.");
    const zaehlzeit = wenigBewegung() ? 200 : Math.min(2600, pruefeDauer(land));
    uhr.current = setTimeout(() => {
      setPrueft(false);
      if (!u.ok) { r.falsch(u.text); return; }
      setFertig(true);
      r.gut(u.text);
      klang("fanfare");
      if (kiste.current) funken(kiste.current, { anzahl: 24, weite: 160 });
      uhr.current = setTimeout(() => richtig.current(u.text), 2000);
    }, zaehlzeit);
  };

  return (
    <div className="ib-brett">
      <Auftrag kennzahl={<>Insel <strong>{r.runde + 1}</strong> von {r.runden}</>}
        angaben={b.felsen.length ? "Die Felsen gehören zur Insel. Jede Kachel ist 1 m breit." : "Jede Kachel ist 1 m breit."}>
        {b.art === "rechteck" && <>Baue eine rechteckige Insel.</>}
        {b.art === "form" && <>Baue eine Insel in beliebiger Form.</>}
        {b.art === "kurz" && <>Baue die Insel so, dass die Küste möglichst kurz ist.</>}
        {b.art === "gross" && <>Baue die größte Insel, die diese Küste haben kann.</>}
      </Auftrag>
      <div className="ib-flaeche">
        <div className="ib-bestellung" aria-label="Bestellung">
          <p className="ib-karte ib-f"><span>Fläche</span><strong>{b.art === "gross" ? "so groß wie möglich" : `${b.flaeche} m²`}</strong></p>
          <p className="ib-karte ib-u"><span>Küste (Umfang)</span><strong>{b.art === "kurz" ? "so kurz wie möglich" : `${b.kueste} m`}</strong></p>
          <Rueckmeldung r={r} />
        </div>
        <div className="ib-see" ref={kiste}>
          <Meer land={land} felsen={b.felsen} zaehlung={zaehlung} fertig={fertig} gesperrt={sperre} tippe={tippe} />
        </div>
      </div>
      <Knopfleiste>
        <button type="button" className="button" disabled={sperre || land.size === b.felsen.length} onClick={() => { setLand(new Set(b.felsen)); setZaehlung(false); }}>Neu beginnen</button>
        <button type="button" className="button primary" disabled={sperre} onClick={pruefen}>Insel prüfen</button>
      </Knopfleiste>
    </div>
  );
}

/** so lange braucht das Boot (ms) */
const pruefeDauer = (land: Set<number>) => kuestenweg(land).length * 70 + 500;

export function Inselbauer({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: RUNDEN, fehler: FEHLER, onFertig, pause: 900 });
  const [auftraege] = useState(() => erzeugeAuftraege(zufall(), stufe));
  return (
    <div className="ib-spiel">
      <RundenKopf r={r} />
      <Werft key={r.runde} b={auftraege[Math.min(r.runde, RUNDEN - 1)]} r={r} />
    </div>
  );
}

export function InselbauerVorschau() {
  const land = [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 110" role="img" aria-label="Vorschau: eine Insel aus Kacheln mit Palme">
      <rect width="330" height="110" rx="14" fill="#2a8fc9" />
      <g transform="translate(95 14)">
        {land.map(([x, y]) => <rect key={`${x}${y}`} x={x * 40} y={y * 40} width="40" height="40" fill="#7fd05a" stroke="#f3d27a" strokeWidth="5" />)}
        <Palme x={60} y={34} v={0} />
      </g>
    </svg>
  );
}
