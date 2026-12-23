// Spiel „Kristallschnitt“ (Block Ebenen-Baumeister, Q Kapitel 6): zu einem Auftrag die Ebene als Koordinatengleichung
// einstellen. Der Normalenpfeil kippt live, dann fährt die Schnittebene durch den Raum: getroffene Kristalle zersplittern,
// verfehlte zeigen ihren Abstand. Die Bombe liegt auf der Ebene E, die man nicht treffen darf.
// Logik und Prüfung: ../ebenen-baumeister.ts (gewertet wird die Gleichung, die Szene ist nur das Bild dazu).
import { useState } from "react";
import { Zap } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { BAU_FEHLER, BAU_RUNDEN, bauRunde, ebenenStueck, pruefeEbene, schwerpunkt, type BRunde } from "../ebenen-baumeister";
import { betrag, mal, minus, plus, skalar, type V3 } from "../raum";
import { Raum3 } from "./raum3d";
import { Sterne, Steller, Wolke, klemme, sanft, useLauf } from "./q-szene";

/** Kristalle = Punkte, die in die Ebene gehören (bei einer Geraden drei Punkte darauf), Bombe = ein Punkt auf E */
export function szene(runde: BRunde) {
  const kristalle: { name: string; at: V3 }[] = runde.punkte.map((p) => ({ name: p.name, at: p.at }));
  if (runde.gerade) {
    for (const t of [-1, 0, 1]) kristalle.push({ name: "", at: plus(runde.gerade.p, mal(t, runde.gerade.u)) });
  }
  if (!kristalle.length) for (const g of runde.regeln) if (g.art === "punkt") kristalle.push({ name: "", at: g.at });
  const mitte = schwerpunkt(kristalle.map((k) => k.at));
  let bombe: V3 | null = null;
  if (runde.ref && runde.regeln.some((g) => g.art === "parallel")) {
    const { n, d } = runde.ref;
    bombe = minus(mitte, mal((skalar(n, mitte) - d) / skalar(n, n), n));
  }
  const radius = Math.max(3.2, ...kristalle.map((k) => betrag(minus(k.at, mitte)) + 1.4), bombe ? betrag(minus(bombe, mitte)) + 1.2 : 0, betrag(mitte) * 0.6 + 2);
  return { kristalle, bombe, mitte, radius: Math.min(radius, 9) };
}

const ecken = (n: V3, d: number, mitte: V3, r: number): V3[] => {
  const s = ebenenStueck(n, d, mitte, r);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => plus(s.p, plus(mal(a * r, s.u), mal(b * r, s.v))));
};

interface Schnitt { n: V3; d: number; ok: boolean }

function Bild({ runde, pfeil, schnitt, t, laeuft }: { runde: BRunde; pfeil: V3 | null; schnitt: Schnitt | null; t: number; laeuft: boolean }) {
  const sz = szene(runde);
  const angekommen = !!schnitt && !laeuft;
  const nl = schnitt ? betrag(schnitt.n) : 1;
  const dJetzt = schnitt ? schnitt.d - (1 - sanft(klemme(t))) * 7 * nl : 0;
  return (
    <Raum3 radius={sz.radius} mitte={sz.mitte} label="Raum mit Kristallen">
      {({ p, d }) => (
        <g>
          {runde.ref && <path d={d(ecken(runde.ref.n, runde.ref.d, sz.mitte, sz.radius * 0.55), true)} fill="#4f8dff" fillOpacity={0.2} stroke="#7fb0ff" strokeWidth={2} />}
          {runde.ref && (() => { const [x, y] = p(ecken(runde.ref!.n, runde.ref!.d, sz.mitte, sz.radius * 0.55)[2]); return <text x={x} y={y} fill="#b9d3ff" fontSize={20} fontWeight={800}>E</text>; })()}
          {runde.gerade && <path d={d([plus(runde.gerade.p, mal(-2.2, runde.gerade.u)), plus(runde.gerade.p, mal(2.2, runde.gerade.u))])} stroke="#ff9ee0" strokeWidth={3} />}
          {schnitt && (
            <g>
              <path d={d(ecken(schnitt.n, dJetzt, sz.mitte, sz.radius * 0.7), true)} fill={angekommen ? (schnitt.ok ? "#3ee08f" : "#ff8a5c") : "#7cf7ff"} fillOpacity={0.32} stroke={angekommen ? (schnitt.ok ? "#3ee08f" : "#ff8a5c") : "#7cf7ff"} strokeWidth={laeuft ? 5 : 2.5} />
            </g>
          )}
          {pfeil && betrag(pfeil) > 0 && (() => {
            const ende = plus(sz.mitte, mal(1.8 / betrag(pfeil), pfeil));
            const [x0, y0] = p(sz.mitte), [x1, y1] = p(ende);
            const w = Math.atan2(y1 - y0, x1 - x0);
            return (
              <g stroke="#ffd35c" fill="#ffd35c">
                <line x1={x0} y1={y0} x2={x1} y2={y1} strokeWidth={4} />
                <path d={`M${x1},${y1}l${-14 * Math.cos(w - 0.4)},${-14 * Math.sin(w - 0.4)}l${14 * Math.cos(w - 0.4) - 14 * Math.cos(w + 0.4)},${14 * Math.sin(w - 0.4) - 14 * Math.sin(w + 0.4)}Z`} />
                <text x={x1 + 8} y={y1 - 6} fontSize={19} fontWeight={800} stroke="none">n</text>
              </g>
            );
          })()}
          {sz.kristalle.map((k, i) => {
            const [x, y] = p(k.at);
            const [bx, by] = p([k.at[0], k.at[1], 0]);
            const abstand = schnitt ? (skalar(schnitt.n, k.at) - schnitt.d) / nl : null;
            const getroffen = angekommen && abstand != null && Math.abs(abstand) < 1e-6;
            const fern = angekommen && abstand != null && !getroffen;
            const fuss = fern ? p(minus(k.at, mal(abstand! / nl, schnitt!.n))) : null;
            return (
              <g key={i}>
                <line x1={x} y1={y} x2={bx} y2={by} stroke="#8fa3d8" strokeDasharray="3 4" />
                <ellipse cx={bx} cy={by} rx={8} ry={3} fill="#000" opacity={0.4} />
                {fuss && <g><line x1={x} y1={y} x2={fuss[0]} y2={fuss[1]} stroke="#ff6b6b" strokeWidth={3} strokeDasharray="6 4" /><rect x={x - 46} y={y + 24 + (i % 3) * 24} width={92} height={22} rx={6} fill="#5c1620" /><text x={x} y={y + 40 + (i % 3) * 24} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700}>Abstand {zahl(Math.round(Math.abs(abstand!) * 10) / 10)}</text></g>}
                {getroffen ? (
                  <g><Wolke x={x} y={y} farbe="#9ffcff" />{[[-16, -10], [15, -13], [9, 15], [-12, 13]].map(([dx, dy], k2) => <path key={k2} className="qz-pop" d={`M${x + dx},${y + dy - 6}l5,8l-9,2Z`} fill="#9ffcff" />)}</g>
                ) : (
                  <g className="qz-schweben" style={{ animationDelay: `${i * 0.3}s` }}>
                    <path d={`M${x},${y - 17}L${x + 11},${y}L${x},${y + 17}L${x - 11},${y}Z`} fill="#58e6f2" stroke="#e6fdff" strokeWidth={2} />
                    <path d={`M${x},${y - 17}L${x},${y + 17}M${x - 11},${y}H${x + 11}`} stroke="#c8fbff" strokeWidth={1} />
                  </g>
                )}
                {k.name && <text x={x + 15} y={y - 8} fill="#fff" fontSize={20} fontWeight={800} stroke="#101a33" strokeWidth={4} paintOrder="stroke">{k.name}</text>}
              </g>
            );
          })}
          {sz.bombe && (() => {
            const [x, y] = p(sz.bombe);
            const boom = angekommen && schnitt && Math.abs(skalar(schnitt.n, sz.bombe) - schnitt.d) < 1e-6;
            return boom ? <g><Wolke x={x} y={y} farbe="#ff7a3d" r={60} n={18} /><circle cx={x} cy={y} r={20} fill="#ff7a3d" className="qz-pop" /></g> : (
              <g><circle cx={x} cy={y} r={11} fill="#232838" stroke="#ff6b6b" strokeWidth={2.5} /><path d={`M${x + 6},${y - 9}q6,-9 12,-4`} stroke="#c9a15b" strokeWidth={2.5} fill="none" /><circle cx={x + 19} cy={y - 13} r={4} fill="#ffd35c" className="qz-glimmen" /></g>
            );
          })()}
        </g>
      )}
    </Raum3>
  );
}

export function EbenenBaumeister({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: BAU_RUNDEN, fehler: BAU_FEHLER, onFertig, pause: 3200 });
  const [runden] = useState(() => Array.from({ length: BAU_RUNDEN }, () => bauRunde(stufe, Math.random)));
  return (
    <div className="qz">
      <RundenKopf r={r} />
      <BauRunde key={r.runde} runde={runden[Math.min(r.runde, BAU_RUNDEN - 1)]} r={r} />
    </div>
  );
}

function BauRunde({ runde, r }: { runde: BRunde; r: Runden }) {
  const [feld, setFeld] = useState<string[]>(["", "", "", ""]);
  const [schnitt, setSchnitt] = useState<Schnitt | null>(null);
  const [versuche, setVersuche] = useState(0);
  const lauf = useLauf();
  const fertig = !!schnitt?.ok && !lauf.laeuft;
  const gesperrt = r.wartet || r.vorbei || lauf.laeuft || fertig;
  const w = feld.map((t) => leseZahl(t));
  const pfeil = w.slice(0, 3).some((x) => x != null) ? (w.slice(0, 3).map((x) => x ?? 0) as V3) : null;

  const schneiden = () => {
    if (gesperrt) return;
    if (w.some((x) => x == null)) { r.info("Stelle alle vier Zahlen ein: a, b, c und d."); return; }
    const [a, b, c, d] = w as number[];
    const p = pruefeEbene(runde, a, b, c, d);
    if (!p.ok && p.form) { r.info(p.text); return; }
    setSchnitt({ n: [a, b, c], d, ok: p.ok });
    setVersuche((v) => v + 1);
    r.info("Der Laser schneidet.");
    klang("plopp");
    lauf.start(1300, () => {
      if (p.ok) r.richtig("Sauberer Schnitt! Deine Ebene erfüllt alle Bedingungen des Auftrags.");
      else r.falsch(p.text);
    });
  };

  const setze = (i: number, t: string) => { setFeld((alt) => alt.map((x, j) => (j === i ? t : x))); if (schnitt && !schnitt.ok) { lauf.stopp(); setSchnitt(null); } };
  const felder = [["a", "x₁ +"], ["b", "x₂ +"], ["c", "x₃ ="], ["d", ""]];
  return (
    <>
      <Auftrag angaben="Ganze Zahlen. Jede passende Gleichung zählt." kennzahl={fertig ? <Sterne n={versuche <= 1 ? 3 : versuche === 2 ? 2 : 1} /> : undefined}>
        <RichText text={runde.auftrag} />
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <Bild runde={runde} pfeil={schnitt?.n ?? pfeil} schnitt={schnitt} t={lauf.t} laeuft={lauf.laeuft} />
        <div className="qz-seite">
          <p className="qz-hinweis">Der gelbe Pfeil ist dein Normalenvektor n. Mit „Laserschnitt“ fährt deine Ebene los. Sie soll alle Kristalle treffen{szene(runde).bombe ? " und die Bombe verfehlen" : ""}.</p>
          <div className="qz-gleichung" role="group" aria-label="Koordinatengleichung der Ebene">
            {felder.map(([name, text], i) => (
              <span key={name} className="qz-term">
                <span className="qz-var">{name}</span>
                <Steller wert={feld[i]} onWert={(t) => setze(i, t)} name={name === "d" ? "Zahl d rechts vom Gleichheitszeichen" : `Koeffizient ${name}`} aus={gesperrt} onEnter={schneiden} />
                {text && <span className="qz-op">{text}</span>}
              </span>
            ))}
          </div>
          <Knopfleiste>
            <button type="button" className="button primary" disabled={gesperrt} onClick={schneiden}><Zap size={18} aria-hidden="true" /> Laserschnitt</button>
          </Knopfleiste>
        </div>
      </div>
    </>
  );
}
