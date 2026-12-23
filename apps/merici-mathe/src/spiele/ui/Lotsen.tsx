// Spiel „Lotsen-Spiel“ (Q Kapitel 7): Eine Paketdrohne soll auf dem kürzesten Weg landen. Das Kind stellt den
// Lotfußpunkt ein, die Drohne fliegt dorthin, der Akku sinkt mit der Weglänge. Logik und Prüfung: ../lotsen.ts.
import { useState, type ReactNode } from "react";
import { PlaneTakeoff } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { LOTSEN_FEHLER, LOTSEN_RUNDEN, GOLD_PREIS, LADEN, abstandZiel, aufZiel, ebeneGleichung, flugKosten, lotsenRunde, meterText, pruefeAbstaende, pruefeLot, LOT_TOL, type LRunde } from "../lotsen";
import { ebenenStueck } from "../ebenen-baumeister";
import { betrag, geradeTex, mal, minus, plus, type V3 } from "../raum";
import { Raum3 } from "./raum3d";
import { Steller, Wolke, klemme, sanft, useLauf } from "./q-szene";

interface Flug { f: V3; art: "perfekt" | "lang" | "luft"; fertig: boolean; kosten: number }

/** Lieferorte, je Runde einer */
const ORTE = ["Haus", "Schiff", "Turm", "Zelt", "Schule"] as const;
type Ort = (typeof ORTE)[number];

/** Gezeichneter Lieferort, Fußpunkt in (0, 0), etwa 40 × 34 */
function OrtBild({ ort }: { ort: Ort }) {
  return (
    <g strokeLinejoin="round" stroke="#10233f" strokeWidth={1.5}>
      {ort === "Haus" && <><path d="M-15 0V-18H15V0Z" fill="#f2e3c6" /><path d="M-19 -17L0 -33L19 -17Z" fill="#d65a46" /><rect x={-4} y={-11} width={8} height={11} fill="#8a5a2c" /></>}
      {ort === "Schiff" && <><path d="M-20 -10H20L12 0H-12Z" fill="#a4512a" /><path d="M-1 -10V-34" strokeWidth={3} /><path d="M1 -33L17 -13H1Z" fill="#fff" /></>}
      {ort === "Turm" && <><path d="M-9 0L-6 -28H6L9 0Z" fill="#cfd8f3" /><path d="M-9 -27L0 -38L9 -27Z" fill="#3d8bff" /><circle cy={-18} r={3} fill="#ffd35c" /></>}
      {ort === "Zelt" && <><path d="M-20 0L0 -30L20 0Z" fill="#3ee08f" /><path d="M-6 0L0 -18L6 0Z" fill="#10233f" /></>}
      {ort === "Schule" && <><path d="M-20 0V-18H20V0Z" fill="#ffd35c" /><path d="M-8 -18V-27L0 -34L8 -27V-18Z" fill="#ffd35c" /><circle cy={-24} r={3.5} fill="#fff" /><path d="M-15 -12h7v6h-7ZM8 -12h7v6H8ZM-4 0V-10H4V0Z" fill="#fff" /></>}
    </g>
  );
}

/** Lieferliste: fünf Orte, an gelieferten liegt ein Paket */
function Lieferliste({ geliefert, jetzt }: { geliefert: number; jetzt: number }) {
  return (
    <div className="ln-orte" role="img" aria-label={`${geliefert} von ${ORTE.length} Paketen geliefert`}>
      {ORTE.map((o, i) => (
        <span key={o} className={i < geliefert ? "da" : i === jetzt ? "jetzt" : ""}>
          <svg viewBox="-24 -42 48 46" aria-hidden="true"><OrtBild ort={o} />{i < geliefert && <g className="qz-pop"><rect x={7} y={-12} width={13} height={12} fill="#c58a4a" stroke="#6b451d" strokeWidth={1.5} /><path d="M13.5 -12v12" stroke="#ffe0b0" strokeWidth={1.5} /></g>}</svg>
          <small>{o}</small>
        </span>
      ))}
    </div>
  );
}

const zwischen = (a: V3, b: V3, t: number) => plus(a, mal(t, minus(b, a)));

function Drohne({ x, y, fliegt, wackelt, abgeworfen, gold }: { x: number; y: number; fliegt: boolean; wackelt: boolean; abgeworfen?: boolean; gold?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={wackelt ? "qz-wackel" : fliegt ? "" : "qz-schweben"}>
        <path d="M-22 -8L22 8M-22 8L22 -8" stroke="#cfd8f3" strokeWidth={4} />
        {[[-22, -8], [22, -8], [-22, 8], [22, 8]].map(([a, b], i) => <g key={i}><ellipse cx={a} cy={b - 3} rx={12} ry={3.5} fill="#9ffcff" opacity={0.55} /><line x1={a - (fliegt ? 11 : 9)} x2={a + (fliegt ? 11 : 9)} y1={b - 3} y2={b - 3} stroke="#fff" strokeWidth={2} className={fliegt ? "ln-rotor" : ""} /></g>)}
        <rect x={-11} y={-8} width={22} height={14} rx={6} fill={gold ? "#ffb100" : "#e8eeff"} stroke="#7a5600" strokeWidth={gold ? 2.5 : 1} />
        {gold && <path d="M-9 -9L-9 -17L-4 -13L0 -19L4 -13L9 -17L9 -9Z" fill="#ffd35c" stroke="#7a5600" />}
        <circle cx={4} cy={-1} r={3} fill="#10233f" />
        {abgeworfen
          ? <g className="ln-paket"><rect x={-9} y={22} width={18} height={15} fill="#c58a4a" stroke="#6b451d" strokeWidth={2} /><path d="M0 22v15M-9 29h18" stroke="#ffe0b0" strokeWidth={2} /></g>
          : <rect x={-6} y={8} width={12} height={10} fill="#c58a4a" stroke="#6b451d" />}
      </g>
    </g>
  );
}

function Bild({ runde, flug, t, wahl, onWahl, akkuVorher, gold, ort: lieferort }: { runde: LRunde; flug: Flug | null; t: number; wahl: number | null; onWahl: (i: number) => void; /** Akku vor diesem Flug in Prozent */ akkuVorher: number; gold: boolean; ort: Ort }) {
  const flaechen = runde.ziele.map((zl) => {
    if (zl.art !== "ebene") return null;
    const s = ebenenStueck(zl.n, zl.d, zl.mitte, 2.5);
    return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => plus(s.p, plus(mal(a * 2.5, s.u), mal(b * 2.5, s.v))));
  });
  const linien = runde.ziele.map((zl) => (zl.art === "gerade" ? [plus(zl.p, mal(-3, zl.u)), plus(zl.p, mal(3, zl.u))] as V3[] : null));
  const punkte: V3[] = [runde.start, ...runde.ziele.map((z) => z.fuss)];
  const mitte = mal(1 / punkte.length, punkte.reduce<V3>((a, b) => plus(a, b), [0, 0, 0]));
  const radius = Math.min(11, Math.max(4, ...punkte.map((q) => betrag(minus(q, mitte)) + 2.2)));
  const s = sanft(klemme(t));
  const ort = flug ? zwischen(runde.start, flug.f, s) : runde.start;
  const ziel = flug ? runde.ziele[runde.wahl && wahl != null ? wahl : 0] : null;
  const gelandet = !!flug?.fertig;
  const kurz = ziel ? abstandZiel(ziel, runde.start) : 1;
  const akku = klemme((akkuVorher - (flug ? flug.kosten * s : 0)) / 100);
  return (
    <Raum3 radius={radius} mitte={mitte} label="Raum mit Drohne und Landefläche">
      {({ p, d }) => {
        const [x, y] = p(ort), [sx, sy] = p(runde.start), [bx, by] = p([ort[0], ort[1], 0]);
        return (
          <g>
            {flaechen.map((e, i) => e && (
              <g key={i} onClick={() => runde.wahl && onWahl(i)} style={{ cursor: runde.wahl ? "pointer" : undefined }}>
                <path d={d(e, true)} fill={i ? "#ffb020" : "#3d8bff"} fillOpacity={wahl === i ? 0.5 : 0.24} stroke={i ? "#ffc85c" : "#8ab8ff"} strokeWidth={wahl === i ? 4 : 2} />
                {[0.25, 0.5, 0.75].map((k) => <path key={k} d={d([zwischen(e[0], e[1], k), zwischen(e[3], e[2], k)]) + d([zwischen(e[0], e[3], k), zwischen(e[1], e[2], k)])} stroke={i ? "#ffc85c" : "#8ab8ff"} strokeOpacity={0.5} />)}
                {(() => { const [ux, uy] = p(e[2]); return <text x={ux} y={uy} fill="#fff" fontSize={20} fontWeight={800} stroke="#101a33" strokeWidth={4} paintOrder="stroke">{runde.wahl ? (i ? "B" : "A") : "E"}</text>; })()}
              </g>
            ))}
            {linien.map((l, i) => l && <g key={i}><path d={d(l)} stroke="#3d8bff" strokeWidth={12} strokeOpacity={0.35} strokeLinecap="round" /><path d={d(l)} stroke="#cfe0ff" strokeWidth={3} strokeDasharray="10 7" />{(() => { const [ux, uy] = p(l[1]); return <text x={ux + 8} y={uy} fill="#fff" fontSize={20} fontWeight={800}>g</text>; })()}</g>)}
            <line x1={x} y1={y} x2={bx} y2={by} stroke="#8fa3d8" strokeDasharray="3 4" />
            <ellipse cx={bx} cy={by} rx={18} ry={7} fill="#000" opacity={0.4} />
            {flug && <path d={d([runde.start, ort])} stroke={gelandet && flug.art !== "perfekt" ? "#ff6b6b" : "#ffd35c"} strokeWidth={3} strokeDasharray="8 6" />}
            <circle cx={sx} cy={sy} r={5} fill="#ffd35c" />
            <text x={sx - 14} y={sy + 26} fill="#fff" fontSize={20} fontWeight={800} stroke="#101a33" strokeWidth={4} paintOrder="stroke">S</text>
            {gelandet && flug.art === "perfekt" && ziel && (() => {
              // rechter Winkel am Fußpunkt
              const hoch = mal(0.55 / kurz, minus(runde.start, flug.f));
              const quer: V3 = ziel.art === "gerade" ? mal(0.55 / betrag(ziel.u), ziel.u) : (() => { const q = minus(ziel.mitte, ziel.fuss); return mal(0.55 / betrag(q), q); })();
              return <path d={d([plus(flug.f, hoch), plus(plus(flug.f, hoch), quer), plus(flug.f, quer)])} fill="none" stroke="#3ee08f" strokeWidth={3} />;
            })()}
            {gelandet && flug.art === "perfekt" && <Wolke x={x} y={y + 8} farbe="#3ee08f" r={46} />}
            {gelandet && flug.art === "perfekt" && <g transform={`translate(${x + 34} ${y + 14})`}><g className="qz-pop"><OrtBild ort={lieferort} /></g></g>}
            <Drohne gold={gold} x={x} y={y - 8} fliegt={!!flug && !gelandet} wackelt={gelandet && flug.art === "luft"} abgeworfen={gelandet && flug.art === "perfekt"} />
            {gelandet && flug.art !== "perfekt" && <text x={x} y={y - 36} textAnchor="middle" fontSize={17} fontWeight={800} fill="#ff9b9b" stroke="#101a33" strokeWidth={4} paintOrder="stroke">{flug.art === "luft" ? "Keine Landefläche hier!" : "Umweg!"}</text>}
            <g transform="translate(14 14)">
              <rect width={210} height={30} rx={8} fill="#0a1124" stroke="#8fa3d8" />
              <rect x={60} y={8} width={90 * akku} height={14} rx={3} fill={akku > 0.3 ? "#3ee08f" : "#ff6b6b"} />
              <text x={10} y={21} fill="#fff" fontSize={15} fontWeight={700}>Akku</text>
              <text x={200} y={21} textAnchor="end" fill="#fff" fontSize={15} fontWeight={700}>{Math.round(akku * 100)} %</text>
            </g>
          </g>
        );
      }}
    </Raum3>
  );
}

export function LotsenSpiel({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: LOTSEN_RUNDEN, fehler: LOTSEN_FEHLER, onFertig, pause: 3600 });
  const [runden] = useState(() => Array.from({ length: LOTSEN_RUNDEN }, () => lotsenRunde(stufe, Math.random)));
  /** Lohn: 10 je Paket, 5 für den ersten Versuch, dazu 5 je Paket in Folge ohne Fehlversuch */
  const [lohn, setLohn] = useState({ muenzen: 0, folge: 0 });
  const geliefert = (ersterVersuch: boolean) => {
    const folge = ersterVersuch ? lohn.folge + 1 : 0;
    const plusLohn = 10 + (ersterVersuch ? 5 : 0) + (folge > 1 ? 5 * (folge - 1) : 0);
    setLohn({ muenzen: lohn.muenzen + plusLohn, folge });
    return ersterVersuch ? `+${plusLohn} Münzen${folge > 1 ? `, ${folge} in Folge!` : " für den ersten Anflug."}` : `+${plusLohn} Münzen.`;
  };
  /** ein Akku für alle fünf Lieferungen; Umwege zehren ihn auf */
  const [akku, setAkku] = useState(100);
  const [gold, setGold] = useState(false);
  const kaufe = (was: "laden" | "gold") => {
    const preis = was === "laden" ? LADEN.preis : GOLD_PREIS;
    if (lohn.muenzen < preis) return;
    setLohn((l) => ({ ...l, muenzen: l.muenzen - preis }));
    if (was === "laden") setAkku((a) => Math.min(100, a + LADEN.akku));
    else setGold(true);
    klang("treffer");
  };
  const nr = Math.min(r.runde, LOTSEN_RUNDEN - 1);
  return (
    <div className="qz">
      <RundenKopf r={r} extra={<span key={lohn.muenzen} className="ln-lohn qz-pop">{lohn.muenzen} Münzen</span>} />
      <LotsenRunde key={r.runde} runde={runden[nr]} r={r} geliefert={geliefert} ort={ORTE[nr]} akku={akku} gold={gold}
        verbraucht={(k) => { const rest = Math.max(0, akku - k); setAkku(rest); return rest; }}
        laden={
          <div className="ln-laden" role="group" aria-label="Werkstatt">
            <button type="button" className="button" disabled={r.wartet || r.vorbei || lohn.muenzen < LADEN.preis || akku >= 100} onClick={() => kaufe("laden")}>Akku +{LADEN.akku} % ({LADEN.preis} Münzen)</button>
            {!gold && <button type="button" className="button" disabled={r.wartet || r.vorbei || lohn.muenzen < GOLD_PREIS} onClick={() => kaufe("gold")}>Goldene Drohne ({GOLD_PREIS})</button>}
          </div>
        } />
      <Lieferliste geliefert={r.punkte?.length ?? 0} jetzt={nr} />
    </div>
  );
}

function LotsenRunde({ runde, r, geliefert, ort, akku, gold, verbraucht, laden }: { runde: LRunde; r: Runden; geliefert: (ersterVersuch: boolean) => string; ort: Ort; akku: number; gold: boolean; /** zieht Akku ab und gibt den Rest zurück */ verbraucht: (kosten: number) => number; laden: ReactNode }) {
  const [fehlversuche, setFehlversuche] = useState(0);
  const [feld, setFeld] = useState(["", "", ""]);
  const [abst, setAbst] = useState(["", ""]);
  const [wahl, setWahl] = useState<number | null>(null);
  const [flug, setFlug] = useState<Flug | null>(null);
  const lauf = useLauf();
  /** Akku vor dem gezeigten Flug: der Stand wird erst nach der Landung abgebucht */
  const [vorFlug, setVorFlug] = useState(akku);
  const fertig = flug?.art === "perfekt" && flug.fertig;
  const gesperrt = r.wartet || r.vorbei || lauf.laeuft || fertig;
  const zurueck = () => { if (flug && !fertig) { lauf.stopp(); setFlug(null); setVorFlug(akku); } };

  const landen = () => {
    if (gesperrt) return;
    const w = feld.map((t) => leseZahl(t));
    if (w.some((x) => x == null)) { r.info("Stelle alle drei Koordinaten von F ein."); return; }
    const f = w as V3;
    if (runde.wahl) {
      const ab = abst.map((t) => leseZahl(t));
      if (ab.some((x) => x == null)) { r.info("Trage zuerst beide Abstände ein."); return; }
      if (wahl == null) { r.info("Wähle die Landefläche, auf der du landen willst."); return; }
      const pa = pruefeAbstaende(runde, ab[0] as number, ab[1] as number);
      if (!pa.ok) { r.falsch(pa.text); return; }
    }
    const p = pruefeLot(runde, f, wahl);
    if (p.art === "wahl") { r.falsch(p.text); return; }
    const zl = runde.ziele[runde.wahl ? (wahl as number) : 0];
    const art: Flug["art"] = p.art === "ok" ? "perfekt" : aufZiel(zl, f, LOT_TOL) ? "lang" : "luft";
    const kosten = flugKosten(betrag(minus(runde.start, f)), abstandZiel(zl, runde.start));
    setVorFlug(akku);
    setFlug({ f, art, fertig: false, kosten });
    r.info(`Die Drohne fliegt zum ${ort === "Schule" ? "Ziel Schule" : ort}.`);
    klang("plopp");
    lauf.start(1700, () => {
      setFlug({ f, art, fertig: true, kosten });
      const rest = verbraucht(kosten);
      if (p.art !== "ok") setFehlversuche((n) => n + 1);
      if (p.art === "ok") r.richtig(`Perfekt gelandet, Paket geliefert! Dein Weg ist ${meterText(p.kuerzester)} m lang, kürzer geht es nicht. ${geliefert(fehlversuche === 0)}`);
      // F nicht auf der Fläche ist eine Punktprobe zum Nachrechnen; ein Herz kostet nur ein zu langer Weg oder die falsche Fläche
      else if (p.art === "daneben") r.daneben(`${p.text} Das kostet kein Herz.`);
      else r.falsch(p.text);
      if (rest <= 0 && p.art !== "ok") { r.info("Der Akku ist leer. Die Drohne muss zurück."); r.beenden(false); }
    });
  };
  const setze = (i: number, t: string) => { zurueck(); setFeld((alt) => alt.map((x, j) => (j === i ? t : x))); };

  return (
    <>
      <Auftrag angaben={<>
        <RichText text={runde.geschichte} />{" "}
        {runde.ziele.map((zl, i) => (
          <span key={i} className="ln-gleichung">{zl.art === "ebene" ? <><strong>{runde.wahl ? zl.name : "E"}:</strong> {ebeneGleichung(zl.n, zl.d)}</> : <><strong>g:</strong> <RichText text={geradeTex(zl.p, zl.u)} /></>}</span>
        ))}
      </>}>{runde.wahl ? `Liefere das Paket (${ort}) zur näheren Fläche. Wo ist der Landepunkt F?` : `Liefere das Paket (${ort}) auf dem kürzesten Weg. Wo ist der Landepunkt F?`}</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <Bild runde={runde} flug={flug} t={flug?.fertig ? 1 : lauf.t} akkuVorher={flug ? vorFlug : akku} gold={gold} ort={ort} wahl={wahl} onWahl={(i) => { if (!gesperrt) { zurueck(); setWahl(i); } }} />
        <div className="qz-seite">
          {runde.wahl && (
            <div className="qz-gleichung" role="group" aria-label="Abstände">
              {runde.ziele.map((zl, i) => (
                <span key={i} className="ln-abstand">
                  <label>Abstand zu {i ? "B" : "A"} <input value={abst[i]} inputMode="decimal" autoComplete="off" disabled={gesperrt} aria-label={`Abstand von S zu ${zl.name} in Metern`} placeholder="m" onChange={(e) => setAbst((alt) => alt.map((x, j) => (j === i ? e.target.value : x)))} /></label>
                  <button type="button" aria-pressed={wahl === i} className={"button" + (wahl === i ? " primary" : "")} disabled={gesperrt} onClick={() => { zurueck(); setWahl(i); }}>Auf {i ? "B" : "A"} landen</button>
                </span>
              ))}
            </div>
          )}
          <div className="qz-gleichung" role="group" aria-label="Landepunkt F">
            {[0, 1, 2].map((i) => (
              <span key={i} className="qz-term">
                <span className="qz-var">x{["₁", "₂", "₃"][i]}</span>
                <Steller wert={feld[i]} onWert={(t) => setze(i, t)} name={`Koordinate x${i + 1} von F`} aus={gesperrt} onEnter={landen} />
              </span>
            ))}
          </div>
          <Knopfleiste>
            <button type="button" className="button primary" disabled={gesperrt} onClick={landen}><PlaneTakeoff size={18} aria-hidden="true" /> Landen</button>
          </Knopfleiste>
          {laden}
        </div>
      </div>
    </>
  );
}
