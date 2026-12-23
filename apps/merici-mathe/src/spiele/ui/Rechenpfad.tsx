// Rechenpfad (Klasse 5, Kapitel 2). Regeln und Generator: ../rechenpfad.ts.
// Welt: Trittsteine im Meer. Die Forscherin hüpft von Stein zu Stein, die Rechnung auf dem Stein ist der Zug. Unten rechts wartet
// eine Truhe, die nur bei genau der Zielzahl aufgeht. Endet der Weg bei einer anderen Zahl, treibt die Forscherin in einem Boot mit
// dieser Zahl davon und rudert zurück. Die Reisekarte oben zeigt die Fahrt von Insel zu Insel bis zum großen Schatz am Ende.
// Stufe 1 zeigt am Ziel die Zwischenzahlen. Ab Stufe 2 rechnet das Kind selbst und nennt die Zahl, mit der es ankommt:
// ein Rechenfehler kostet kein Herz, nur ein Weg mit falschem Ergebnis.
import { useMemo, useRef, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { Beute, Figur, Ziffernfeld, useSpaeter } from "./a1-teile";
import { RECHENPFAD_RUNDEN, amZiel, darfBetreten, erzeugePfad, pruefeWeg, wert, wertBis, zahlText, type PfadRunde } from "../rechenpfad";
import "./rechenpfad.css";

type Weg = [number, number][];
const B = 132, H = 100, RAND = 74;

function Truhe({ offen }: { offen: boolean }) {
  return (
    <g className={"rp-truhe" + (offen ? " offen" : "")} aria-hidden="true">
      {offen && <g className="rp-strahlen">{[-60, -30, 0, 30, 60].map((w) => <path key={w} d="M-3 -18 L0 -62 L3 -18 Z" transform={`rotate(${w} 0 -18)`} />)}</g>}
      {offen && <g className="rp-muenzen">{[-13, -5, 3, 11].map((x, i) => <circle key={x} cx={x} cy={-19 - (i % 2) * 4} r="6" />)}</g>}
      <rect x="-22" y="-18" width="44" height="24" rx="3" className="holz" />
      <g className="rp-deckel"><path d="M-23 -18 Q-23 -34 0 -34 Q23 -34 23 -18 Z" className="holz" /><path d="M-23 -18 H23" className="band" /></g>
      <path d="M-12 -18 V6 M12 -18 V6" className="band" />
      <rect x="-5" y="-14" width="10" height="11" rx="2" className="schloss" />
    </g>
  );
}

/** Boot mit der Zahl, bei der der falsche Weg geendet hat */
function Boot({ zahl, ziel }: { zahl: string | null; ziel: string }) {
  return (
    <g className="rp-boot" aria-hidden="true">
      <g className="rp-schaukel">
        <path d="M-6 -20 V-98" stroke="#5a3b16" strokeWidth="5" />
        <path d="M-4 -98 H96 L82 -76 L96 -54 H-4 Z" fill="#fff" stroke="#5a3b16" strokeWidth="3" />
        <text x="42" y="-67" className="rp-fahne">{zahl ?? "Rest"}</text>
        <g transform="translate(-38 -12) scale(1.3)"><Figur /></g>
        <path d="M-78 -18 H78 Q62 26 40 28 H-40 Q-62 26 -78 -18 Z" fill="#a8622e" stroke="#4f2c12" strokeWidth="4" strokeLinejoin="round" />
        <text y="12" className="rp-statt">statt {ziel}</text>
      </g>
      <path d="M-104 30 q13 -10 26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0" fill="none" stroke="#fff" strokeWidth="4" opacity=".7" />
    </g>
  );
}

/** Die Reise: je Runde eine Insel, am Ende die Schatzinsel */
function Reise({ runden, funde }: { runden: number; funde: boolean[] }) {
  const x = (i: number) => 34 + (i * 532) / runden;
  const hier = funde.length;
  return (
    <svg className="rp-reise" viewBox="0 0 600 76" role="img" aria-label={`Reisekarte: ${hier} von ${runden} Inseln geschafft`}>
      <rect width="600" height="76" rx="16" className="see" />
      <path d={`M${x(0)} 56 H${x(runden)}`} className="route" />
      <path d={`M${x(0)} 56 H${x(runden)}`} className="route gefahren" pathLength={1} style={{ strokeDashoffset: 1 - hier / runden }} />
      {Array.from({ length: runden }, (_, i) => (
        <g key={i} transform={`translate(${x(i)} 56)`}>
          <ellipse rx="27" ry="9" className="sand" />
          {i < hier
            ? <g transform="translate(16 -15) scale(.6)"><Beute art={i} />{funde[i] && <text x="16" y="-10" className="stern">★</text>}</g>
            : <g transform="translate(15 0)"><path d="M0 0 q4 -13 0 -24" fill="none" stroke="#7a5230" strokeWidth="3.5" /><path d="M0 -24 q-12 -6 -17 4 q8 -5 17 -4 q12 -8 18 3 q-9 -4 -18 -3" fill="#2e8b4f" /></g>}
        </g>
      ))}
      <g transform={`translate(${x(runden)} 56)`}>
        <ellipse rx="32" ry="11" className="sand" />
        <g transform="translate(6 -8) scale(.9)"><Truhe offen={hier >= runden} /></g>
      </g>
      <g className="rp-reisende" style={{ transform: `translate(${x(hier) - (hier >= runden ? 24 : 8)}px, 55px)` }}>
        <g key={hier} className={hier ? "rp-hops" : ""}><g transform="scale(1.05)"><Figur /></g></g>
      </g>
    </svg>
  );
}

function Brett({ runde, r, finde, funde }: { runde: PfadRunde; r: Runden; finde: (glanz: boolean) => void; funde: number }) {
  const [weg, setWeg] = useState<Weg>([]);
  const [eingabe, setEingabe] = useState("");
  const [truhe, setTruhe] = useState<"zu" | "offen" | "falsch">("zu");
  const [laeuft, setLaeuft] = useState(false);
  const spaeter = useSpaeter();
  const [boot, setBoot] = useState<{ zahl: string | null } | null>(null);
  const [grosserSchatz, setGrosserSchatz] = useState(false);
  /** Wege, auf denen sich das Kind schon einmal verrechnet hat */
  const verrechnet = useRef(new Set<string>());
  /** noch kein Fehler in dieser Runde: dann ist der Schatz vergoldet */
  const sauber = useRef(true);
  const gewonnen = () => {
    finde(sauber.current);
    const text = `Richtig. Die Truhe geht auf, dein Weg führt genau auf ${zahlText(runde.ziel)}.`;
    if (r.runde + 1 < r.runden) { r.richtig(text); return; }
    r.info(`${text} Du bist auf der Schatzinsel angekommen.`);
    setGrosserSchatz(true);
    spaeter(3200, () => r.richtig(text));
  };
  const sperre = r.wartet || r.vorbei || laeuft;
  const fertig = amZiel(runde, weg);
  const rechneSelbst = !runde.zeigeZwischen;

  const W = runde.spalten * B + RAND + 26, Hh = runde.zeilen * H + 58;
  const px = (s: number) => RAND + s * B + B / 2, py = (z: number) => 50 + z * H + H / 2;
  const ufer: [number, number] = [34, py(0) + 16];
  const ort = (p: [number, number] | undefined): [number, number] => (p ? [px(p[1]), py(p[0]) - 12] : ufer);
  const letzte = weg[weg.length - 1];
  const [fx, fy] = ort(letzte);

  /** Truhe öffnen oder zuschnappen lassen, danach werten. Falsch: erst das Boot mit der Ankunftszahl, dann zurück ans Ufer */
  const werte = (w: Weg = weg) => {
    const a = pruefeWeg(runde, w);
    setLaeuft(true);
    setTruhe(a.ok ? "offen" : "falsch");
    if (a.ok) { klang("fanfare"); spaeter(900, gewonnen); return; }
    spaeter(600, () => {
      const e = wert(runde, w.map(([z, s]) => runde.felder[z][s]));
      setBoot({ zahl: e.ok ? zahlText(e.wert) : null });
      sauber.current = false;
      klang("daneben");
      r.falsch(a.hinweis);
      spaeter(2000, () => { setBoot(null); setWeg([]); setEingabe(""); setTruhe("zu"); setLaeuft(false); });
    });
  };

  const tippe = (z: number, s: number) => {
    if (sperre) return;
    const i = weg.findIndex(([wz, ws]) => wz === z && ws === s);
    if (i >= 0) { setWeg(weg.slice(0, i)); setEingabe(""); return; }
    if (fertig) { r.info("Du bist schon bei der Truhe. Tippe einen Stein auf dem Weg an, um zurückzugehen."); return; }
    if (!darfBetreten(weg, z, s)) {
      r.info(weg.length === 0 ? "Fange oben links an." : "Du darfst nur einen Stein nach rechts oder nach unten springen.");
      return;
    }
    const neu: Weg = [...weg, [z, s]];
    setWeg(neu);
    klang("plopp");
    if (amZiel(runde, neu)) {
      if (rechneSelbst) r.info("Mit welcher Zahl kommst du an? Rechne und tippe sie ein.");
      else werte(neu);
    }
  };

  const nenne = () => {
    if (sperre || !fertig || !eingabe) return;
    const e = wert(runde, weg.map(([z, s]) => runde.felder[z][s]));
    if (!e.ok) { werte(); return; }
    if (Number(eingabe) !== e.wert) {
      // Die Zielzahl einfach eintippen geht nicht: Führt der Weg woanders hin, ist es ein falscher Weg
      if (Number(eingabe) === runde.ziel) { werte(); return; }
      const key = weg.join(";");
      const rat = runde.punktVorStrich ? "Rechne zuerst die Punktrechnungen, dann die Striche." : "Rechne Stein für Stein noch einmal.";
      sauber.current = false;
      if (verrechnet.current.has(key)) r.falsch(`Wieder verrechnet, das kostet ein Herz. ${rat}`);
      else r.daneben(`Da hast du dich verrechnet. ${rat} Beim nächsten Mal kostet es auf diesem Weg ein Herz.`);
      verrechnet.current.add(key);
      setEingabe("");
      return;
    }
    werte();
  };

  const naechste = (z: number, s: number) => !sperre && !fertig && darfBetreten(weg, z, s) && !weg.some(([a, b]) => a === z && b === s);
  const linie = [ufer, ...weg.map((p) => ort(p))].map(([x, y]) => `${x},${y + 8}`).join(" ");

  return (
    <div className="rp-brett">
      <Auftrag kennzahl={runde.punktVorStrich ? <strong>Punkt vor Strich</strong> : undefined} angaben={
        <div className="rp-zahlen">
          <span className="rp-chip rp-start">Start <b>{zahlText(runde.start)}</b></span>
          <span className="rp-chip rp-ziel">Truhe öffnet bei <b>{zahlText(runde.ziel)}</b></span>
        </div>
      }>
        Spring von oben links zur Truhe und triff die Zielzahl.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className={"rp-spiel" + (rechneSelbst && fertig ? " rechnen" : "")}>
        <svg className={"rp-meer t" + (r.runde % 4)} viewBox={`0 0 ${W} ${Hh}`} role="group" aria-label="Trittsteine im Meer">
          <rect width={W} height={Hh} rx="22" className="wasser" />
          <svg className="wellen" x="0" y="0" width={W} height={Hh} aria-hidden="true">
            {Array.from({ length: runde.zeilen + 1 }, (_, i) => <path key={i} d={`M-40 ${44 + i * H} ${"q15 -9 30 0 t30 0 ".repeat(Math.ceil((W + 80) / 60))}`} />)}
          </svg>
          <circle cx={W * .62} cy="24" r="15" className="rp-sonne" aria-hidden="true" />
          <g aria-hidden="true">
            <path d={`M0 ${py(0) - 46} Q70 ${py(0) - 36} 66 ${py(0) + 20} Q66 ${py(0) + 58} 0 ${py(0) + 62} Z`} className="sand" />
            <path d={`M20 ${py(0) - 8} q6 -26 -2 -40`} className="stamm" />
            {[-60, -10, 40, 100, 170].map((w) => <path key={w} d="M18 0 q14 -10 30 0 q-14 -2 -30 0" transform={`translate(0 ${py(0) - 48}) rotate(${w} 18 0)`} className="blatt" />)}
            <ellipse cx={px(runde.spalten - 1) + 24} cy={py(runde.zeilen - 1) + 30} rx="50" ry="16" className="sand" />
          </g>
          <g className="rp-fisch" aria-hidden="true" transform={`translate(${W - 40} 26)`}><g><ellipse rx="15" ry="8" /><path d="M12 0 L26 -9 L26 9 Z" /><circle cx="-7" cy="-2" r="2" /></g></g>
          {weg.length > 0 && <ellipse key={"ring" + weg.length} cx={fx} cy={fy + 8} rx="52" ry="24" className="rp-ring" aria-hidden="true" />}
          {weg.length > 0 && <polyline points={linie} className="rp-spur" aria-hidden="true" />}
          {runde.felder.map((zeile, z) => zeile.map((f, s) => {
            const i = weg.findIndex(([wz, ws]) => wz === z && ws === s);
            const drauf = i >= 0;
            const zwischen = drauf && fertig && runde.zeigeZwischen ? wertBis(runde, weg, i + 1) : null;
            const ende = z === runde.zeilen - 1 && s === runde.spalten - 1;
            const nx = naechste(z, s);
            return (
              <g key={`${z}-${s}`} className={"rp-stein" + (drauf ? " drauf" : "") + (nx ? " naechste" : "") + (ende ? " ende" : "")}
                role="button" tabIndex={sperre ? -1 : 0} aria-pressed={drauf}
                aria-label={`Zeile ${z + 1}, Spalte ${s + 1}, ${f.text}${drauf ? `, Schritt ${i + 1}` : ""}`}
                onClick={() => tippe(z, s)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tippe(z, s); } }}>
                <rect x={px(s) - B / 2 + 5} y={py(z) - H / 2 + 8} width={B - 10} height={H - 14} rx="26" className="rp-schatten" />
                <rect x={px(s) - B / 2 + 5} y={py(z) - H / 2 + 2} width={B - 10} height={H - 14} rx="26" className="platte" />
                <text x={px(s)} y={py(z) + (drauf ? 24 : 4)} className={"rp-rechnung" + (f.text.length > 6 ? " lang" : "") + (drauf ? " klein" : "")}>{f.text}</text>
                {zwischen !== null && <text x={px(s) + 44} y={py(z) - 24} className="rp-zwischen">{zahlText(zwischen)}</text>}
                {drauf && <text x={px(s) - 44} y={py(z) - 20} className="rp-nr" aria-hidden="true">{i + 1}.</text>}
              </g>
            );
          }))}
          <g transform={`translate(${px(runde.spalten - 1) + 57} ${py(runde.zeilen - 1) + 44}) scale(.8)`}><Truhe offen={truhe === "offen"} /></g>
          {!boot && <g className={"rp-wanderer" + (truhe === "falsch" ? " nein" : "")} style={{ transform: `translate(${fx}px, ${fy}px)` }}>
            <g key={weg.length} className={weg.length ? "rp-hops" : ""}><Figur /></g>
          </g>}
          {boot && <g transform={`translate(${W / 2} ${Hh / 2 + 30}) scale(1.35)`}><Boot zahl={boot.zahl} ziel={zahlText(runde.ziel)} /></g>}
          {grosserSchatz && (
            <g className="rp-finale" aria-hidden="true">
              <rect width={W} height={Hh} rx="22" />
              <g transform={`translate(${W / 2} ${Hh / 2 + 60}) scale(3.6)`}><Truhe offen /></g>
              {Array.from({ length: funde }, (_, i) => <g key={i} transform={`translate(${W / 2 + (i - (funde - 1) / 2) * 90} ${Hh / 2 - 100}) scale(1.7)`}><g className="rp-beute" style={{ animationDelay: `${.3 + i * .25}s` }}><Beute art={i} /></g></g>)}
              <text x={W / 2} y={Hh - 24}>Der große Schatz!</text>
            </g>
          )}
        </svg>
        {rechneSelbst && fertig && (
          <div className="rp-kasse">
            <p className="rp-frage">Du kommst an mit <output className="rp-wert" aria-live="polite">{eingabe || "?"}</output></p>
            <Ziffernfeld wert={eingabe} onWert={setEingabe} onFertig={nenne} gesperrt={sperre} knopf="Öffnen" />
          </div>
        )}
      </div>
      <Knopfleiste>
        <button type="button" className="button" onClick={() => { setWeg([]); setEingabe(""); }} disabled={sperre || weg.length === 0}><RotateCcw size={18} aria-hidden="true" /> Zurück ans Ufer</button>
        <button type="button" className="button" onClick={() => { setWeg(weg.slice(0, -1)); setEingabe(""); }} disabled={sperre || weg.length === 0}><Undo2 size={18} aria-hidden="true" /> Ein Stein zurück</button>
      </Knopfleiste>
    </div>
  );
}

export function Rechenpfad({ stufe, onFertig }: SoloProps) {
  const cfg = RECHENPFAD_RUNDEN[stufe];
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 1500 });
  const runden = useMemo(() => { const rnd = zufall(); return Array.from({ length: cfg.runden }, () => erzeugePfad(stufe, rnd)); }, [stufe, cfg.runden]);
  const [funde, setFunde] = useState<boolean[]>([]);
  const finde = (glanz: boolean) => setFunde((f) => [...f, glanz]);
  return (
    <div className="rp">
      <RundenKopf r={r} />
      <Reise runden={cfg.runden} funde={funde} />
      <Brett key={r.runde} runde={runden[Math.min(r.runde, cfg.runden - 1)]} r={r} finde={finde} funde={funde.length} />
    </div>
  );
}
