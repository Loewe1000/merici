// „Waagenmeister“ (Kl. 7, Kap. 7): Balkenwaage mit Kisten (x) und Gewichten. Das Kind wählt selbst die Umformung
// („− 7“, „− 2x“, „: 3“), sie gilt für beide Seiten. Geht sie auf einer Seite nicht, kippt die Waage und ein Herz ist weg.
// Münzen gibt es für kurze Wege, eine Reihe von Meisterwegen bringt Zuschlag. Am Ende springt die Kiste auf und zeigt x,
// mit Probe. Regeln: ../waage.ts.
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import {
  erzeugeWaage, geloest, gleichungsText, imLot, kippt, MUENZEN_JE_WAAGE, muenzenFuer, neigung, NICHTS, SERIENBONUS, stapel, sterne,
  umformung, WAAGE_SPEZ, WETTE, zugAnwenden, zugText, type Genommen, type WaageRunde, type WaageStand, type WaageZug,
} from "../waage";
import { Beuteschluss, rang, useBeute } from "./beuteschluss";
import { Muenze } from "./insel-kunst";
import "./waage.css";

const BREITE = 800, HOEHE = 430, MITTE = BREITE / 2, DREH = 76, ARM = 205, KETTE = 262, SCHALE = 340;

function Kiste({ x, y }: { x: number; y: number }) {
  return (
    <g className="wg-ding wg-kiste" transform={`translate(${x} ${y})`}>
      <g className="wg-rein">
        <rect x={-24} y={-46} width={48} height={46} rx={4} />
        <path d="M-24 -36 H24 M-24 -10 H24 M-16 -36 V-10 M16 -36 V-10" />
        <text y={-15}>x</text>
      </g>
    </g>
  );
}

function Gewicht({ x, y, wert }: { x: number; y: number; wert: 1 | 5 }) {
  const b = wert === 5 ? 66 : 42, h = wert === 5 ? 46 : 40;
  return (
    <g className={`wg-ding wg-gewicht w${wert}`} transform={`translate(${x} ${y})`}>
      <g className="wg-rein">
        <path d={`M${-b / 2} 0 L${-b / 2 + 5} ${-h + 7} H${b / 2 - 5} L${b / 2} 0Z`} />
        <circle cy={-h + 4} r={5} className="knauf" />
        {wert === 5 && <path d={`M${-b / 2 + 2} -9 H${b / 2 - 2} M${-b / 2 + 3} -34 H${b / 2 - 3}`} className="rille" />}
        <text y={-h / 2 + 11}>{wert}</text>
      </g>
    </g>
  );
}

/** Inhalt einer Schale: unten Kisten, darüber Stapel und einzelne Gewichte */
function Ladung({ k, g }: { k: number; g: number }) {
  const { fuenfer, einer } = stapel(g);
  const reihen: { art: "k" | "g5" | "g1"; breite: number; hoehe: number }[][] = [];
  const fuelle = (art: "k" | "g5" | "g1", n: number, proReihe: number, breite: number, hoehe: number) => {
    for (let i = 0; i < n; i += proReihe) reihen.push(Array.from({ length: Math.min(proReihe, n - i) }, () => ({ art, breite, hoehe })));
  };
  fuelle("k", k, 6, 52, 48);
  fuelle("g5", fuenfer, 4, 70, 48);
  fuelle("g1", einer, 6, 49, 47);
  let y = 0;
  return (
    <>
      {reihen.map((reihe, ri) => {
        const gesamt = reihe.reduce((s, d) => s + d.breite, 0);
        let x = -gesamt / 2;
        const unten = y;
        y -= reihe[0].hoehe;
        return reihe.map((d, i) => {
          const mx = x + d.breite / 2;
          x += d.breite;
          if (d.art === "k") return <Kiste key={`${ri}-${i}`} x={mx} y={unten} />;
          return <Gewicht key={`${ri}-${i}`} x={mx} y={unten} wert={d.art === "g5" ? 5 : 1} />;
        });
      })}
      {k === 0 && g === 0 && <text y={-14} className="wg-leer">leer</text>}
    </>
  );
}

function Balkenwaage({ stand, genommen, winkel, saege, offen, label }: { stand: WaageStand; genommen: Genommen; winkel: number; saege: number | null; offen: number | null; label: string }) {
  const bogen = (winkel * Math.PI) / 180;
  const ende = (s: -1 | 1) => ({ x: MITTE + s * ARM * Math.cos(bogen), y: DREH - s * ARM * Math.sin(bogen) });
  return (
    <svg viewBox={`0 0 ${BREITE} ${HOEHE}`} className="wg-svg" role="group" aria-label={label}>
      <path d={`M${MITTE - 90} ${HOEHE - 6} Q${MITTE} ${HOEHE - 40} ${MITTE + 90} ${HOEHE - 6}Z`} className="wg-sockel" />
      <path d={`M${MITTE - 9} ${HOEHE - 20} L${MITTE - 5} ${DREH} H${MITTE + 5} L${MITTE + 9} ${HOEHE - 20}Z`} className="wg-saeule" />
      <path d={`M${MITTE - 26} ${DREH - 48} A54 54 0 0 1 ${MITTE + 26} ${DREH - 48}`} className="wg-skala" />
      <path d={`M${MITTE} ${DREH - 62} V${DREH - 50}`} className="wg-skala mitte" />
      <g className="wg-balken" style={{ transform: `rotate(${-winkel}deg)`, transformOrigin: `${MITTE}px ${DREH}px` }}>
        <rect x={MITTE - ARM - 12} y={DREH - 7} width={2 * ARM + 24} height={14} rx={7} />
        <path d={`M${MITTE - 4} ${DREH} L${MITTE} ${DREH - 48} L${MITTE + 4} ${DREH}Z`} className={"wg-zeiger" + (winkel ? " schief" : "")} />
      </g>
      <circle cx={MITTE} cy={DREH} r={10} className="wg-achse" />
      {([-1, 1] as const).map((s) => {
        const e = ende(s);
        const k = s < 0 ? stand.kl - genommen.kl : stand.kr - genommen.kr;
        const g = s < 0 ? stand.gl - genommen.gl : stand.gr - genommen.gr;
        return (
          <g key={s} className="wg-schale" style={{ transform: `translate(${e.x}px, ${e.y}px)` }}>
            <path d={`M0 0 L${-SCHALE / 2 + 14} ${KETTE} M0 0 L${SCHALE / 2 - 14} ${KETTE}`} className="wg-kette" />
            <circle r={5} className="wg-achse" />
            <path d={`M${-SCHALE / 2} ${KETTE} H${SCHALE / 2} Q${SCHALE / 2 - 20} ${KETTE + 24} ${SCHALE / 2 - 60} ${KETTE + 24} H${-SCHALE / 2 + 60} Q${-SCHALE / 2 + 20} ${KETTE + 24} ${-SCHALE / 2} ${KETTE}Z`} className="wg-teller" />
            <g transform={`translate(0 ${KETTE})`}>
              {offen !== null && k === 1 && g === 0 ? (
                <g className="wg-auf">
                  <circle cy={-34} r={46} className="ik-glanz" />
                  <rect x={-34} y={-38} width={68} height={38} rx={4} className="ik-holz" />
                  <path d="M-34 -38 L-44 -70 L18 -86 L30 -52" className="ik-holz wg-deckel" />
                  <ellipse cy={-38} rx={30} ry={8} className="ik-gold" />
                  <text y={-12} className="wg-auf-zahl">x = {offen}</text>
                </g>
              ) : <Ladung k={k} g={g} />}
              {saege && Array.from({ length: saege - 1 }, (_, i) => <path key={i} d={`M${-SCHALE / 2 + (SCHALE * (i + 1)) / saege} -150 V8`} className="wg-schnitt" />)}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

type Art = WaageZug["art"];
const ARTEN: { art: Art; name: string }[] = [{ art: "gewichte", name: "− Gewichte" }, { art: "kisten", name: "− Kisten" }, { art: "teilen", name: ": Teilen" }];

function Runde({ runde, nr, stufe, r, geloestMit }: { runde: WaageRunde; nr: number; stufe: 1 | 2 | 3; r: Runden; geloestMit: (basis: number, meister: boolean, wette: number) => number }) {
  const limit = runde.par + WAAGE_SPEZ[stufe].extraZuege;
  const [stand, setStand] = useState<WaageStand>(runde.start);
  const [genommen, setGenommen] = useState<Genommen>(NICHTS);
  const [log, setLog] = useState<{ z: WaageZug; s: WaageStand }[]>([]);
  const [saege, setSaege] = useState<number | null>(null);
  const [art, setArt] = useState<Art | null>(null);
  const [n, setN] = useState(1);
  const [fertig, setFertig] = useState(false);
  const [neu, setNeu] = useState(0);
  const [fehler, setFehler] = useState(0);
  const [tipp, setTipp] = useState(5);
  const [wette, setWette] = useState<number | null>(null);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buehne = useRef<HTMLDivElement | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);
  const schief = !imLot(genommen);
  const sperre = r.wartet || r.vorbei || fertig || saege !== null || schief;
  const jetzt = useRef(r);
  jetzt.current = r;

  const zuruecksetzen = () => { setStand(runde.start); setLog([]); setArt(null); setN(1); };
  const neuKnopf = () => {
    if (neu >= 1) r.falsch("Neu legen ist nur beim ersten Mal frei. Überlege vorher, welche Züge die Gleichung vereinfachen.");
    else r.info("Die Waage liegt wieder wie am Anfang. Das kostet ein paar Münzen.");
    setNeu((v) => v + 1);
    zuruecksetzen();
  };

  const eintragen = (s: WaageStand, z: WaageZug) => {
    const l = [...log, { z, s }];
    setStand(s);
    setLog(l);
    setArt(null);
    setN(1);
    if (geloest(s)) {
      setFertig(true);
      klang("fanfare");
      const basis = muenzenFuer(runde.par, l.length, neu, fehler);
      const meister = l.length <= runde.par && !neu && !fehler;
      const einsatz = wette === null ? 0 : wette === runde.x ? WETTE.gewinn : -WETTE.verlust;
      const gewinn = geloestMit(basis, meister, einsatz);
      const wettText = wette === null ? "" : wette === runde.x ? " Wette gewonnen!" : ` Wette daneben (du hattest ${wette}).`;
      if (buehne.current) funken(buehne.current, { anzahl: meister ? 30 : 14, weite: 180, farben: ["#f2c53d", "#ffe28a", "#c9922a"] });
      const st = "★".repeat(sterne(runde.par, l.length, neu, fehler));
      jetzt.current.richtig(`${st} x = ${runde.x}. ${meister ? "Meisterweg!" : l.length <= runde.par ? "So kurz wie der Meister." : `Du brauchtest ${l.length} Züge, der Meister ${runde.par}.`} ${gewinn >= 0 ? "Plus" : "Minus"} ${Math.abs(gewinn)} Münzen.${wettText}`);
    } else if (l.length >= limit) {
      r.falsch(`Das waren schon ${l.length} Züge, viel mehr als nötig. Die Waage wird neu gelegt. Nimm lieber viel auf einmal weg.`);
      setFehler((v) => v + 1);
      zuruecksetzen();
    } else {
      klang("plopp");
      r.gut("Beide Seiten gleich verändert, die Gleichung gilt noch.");
    }
  };

  const anwenden = () => {
    if (sperre || !art) return;
    const z: WaageZug = art === "teilen" ? { art, n } : { art, n: -n };
    const res = zugAnwenden(stand, z);
    if (typeof res !== "string") {
      if (z.art !== "teilen") { eintragen(res, z); return; }
      setSaege(n);
      klang("plopp");
      uhr.current = setTimeout(() => { setSaege(null); eintragen(res, z); }, 700);
      return;
    }
    if (art === "teilen" && n < 2) { r.info(res); return; }
    setFehler((v) => v + 1);
    const w = kippt(stand, z);
    if (w) {
      setGenommen(w);
      r.falsch(`Die Waage kippt! ${res}`);
      uhr.current = setTimeout(() => setGenommen(NICHTS), 1800);
    } else r.falsch(res);
  };

  const s0 = runde.start;
  const probe = (k: number, g: number) => (k ? `${k} · ${runde.x}${g ? ` + ${g}` : ""} = ${k * runde.x + g}` : `${g}`);
  const stufenArten = ARTEN.filter((a) => stufe > 1 || nr > 0 || a.art !== "teilen");
  const zeichen = art === null ? "…" : umformung({ art, n: art === "teilen" ? n : -n });

  return (
    <div className="wg">
      <div className="wg-oben">
        <Auftrag kennzahl={<>Züge <strong>{log.length}</strong> · Meister {runde.par}</>}>
          {fertig ? "Gelöst!" : nr === 3 ? "Fallenwaage: Hier gibt es mehrere Wege. Findest du den kürzesten?" : "Welche Umformung bringt eine Kiste allein auf eine Seite?"}
        </Auftrag>
        <Rueckmeldung r={r} />
      </div>
      <div ref={buehne} className={"wg-buehne" + (schief ? " schief" : "")}>
        <Balkenwaage stand={stand} genommen={genommen} winkel={neigung(genommen, runde.x)} saege={saege} offen={fertig ? runde.x : null}
          label={schief ? "Die Waage ist schief" : `Waage im Gleichgewicht: ${gleichungsText(stand)}`} />
      </div>
      <div className="wg-unten">
        <p className="wg-gleichung"><RichText text={`$${gleichungsText(stand)}$`} />{!fertig && <span className={"wg-strich" + (art ? "" : " leer")}>| {zeichen}</span>}</p>
        {fertig && (
          <div className="wg-probe">
            <strong>Probe mit x = {runde.x} am Anfang</strong>
            <span>links: {probe(s0.kl, s0.gl)}</span>
            <span>rechts: {probe(s0.kr, s0.gr)}</span>
            <span className="muted">Meister-Weg: {runde.weg.map(zugText).join(", dann ").replace(/dann Auf/g, "dann auf").replace(/dann Beide/g, "dann beide")}.</span>
          </div>
        )}
        {!fertig && log.length === 0 && (
          <div className="wg-wette" role="group" aria-label="Wette auf das Gewicht der Kiste">
            {wette === null ? (
              <>
                <span>Wette vor dem ersten Zug: Eine Kiste wiegt</span>
                <span className="wg-zahl">
                  <button type="button" className="button sm-knopf" onClick={() => setTipp((v) => Math.max(1, v - 1))} disabled={sperre} aria-label="Schätzung um 1 kleiner"><Minus size={20} aria-hidden="true" /></button>
                  <strong aria-live="polite">{tipp}</strong>
                  <button type="button" className="button sm-knopf" onClick={() => setTipp((v) => Math.min(20, v + 1))} disabled={sperre} aria-label="Schätzung um 1 größer"><Plus size={20} aria-hidden="true" /></button>
                </span>
                <button type="button" className="button wg-wetten" onClick={() => { setWette(tipp); klang("plopp"); }} disabled={sperre}><Muenze /> Wetten (+{WETTE.gewinn} oder −{WETTE.verlust})</button>
              </>
            ) : <span>Deine Wette steht: <strong>x = {wette}</strong>. Jetzt beweise es mit der Waage.</span>}
          </div>
        )}
        {!fertig && (
          <div className="wg-werkbank">
            <div className="wg-arten" role="group" aria-label="Umformung wählen">
              {stufenArten.map((a) => <button key={a.art} type="button" className={"wg-art" + (art === a.art ? " an" : "")} aria-pressed={art === a.art} onClick={() => { setArt(a.art); setN(a.art === "teilen" ? 2 : 1); }} disabled={sperre}>{a.name}</button>)}
            </div>
            <div className="wg-zahl" role="group" aria-label="Zahl wählen">
              <button type="button" className="button sm-knopf" onClick={() => setN((v) => Math.max(1, v - 5))} disabled={sperre || !art || art === "teilen"} aria-label="Zahl um 5 kleiner">−5</button>
              <button type="button" className="button sm-knopf" onClick={() => setN((v) => Math.max(1, v - 1))} disabled={sperre || !art} aria-label="Zahl um 1 kleiner"><Minus size={20} aria-hidden="true" /></button>
              <strong aria-live="polite">{n}</strong>
              <button type="button" className="button sm-knopf" onClick={() => setN((v) => Math.min(30, v + 1))} disabled={sperre || !art} aria-label="Zahl um 1 größer"><Plus size={20} aria-hidden="true" /></button>
              <button type="button" className="button sm-knopf" onClick={() => setN((v) => Math.min(30, v + 5))} disabled={sperre || !art || art === "teilen"} aria-label="Zahl um 5 größer">+5</button>
            </div>
            <button type="button" className="button primary big wg-los" onClick={anwenden} disabled={sperre || !art}>Auf beide Seiten: {zeichen}</button>
            {log.length > 0 && <button type="button" className="button wg-neu" onClick={neuKnopf} disabled={sperre}><RotateCcw size={18} aria-hidden="true" /> Neu legen</button>}
          </div>
        )}
        {log.length > 0 && !fertig && (
          <ol className="wg-verlauf" aria-label="Deine Züge">
            {log.map((e, i) => <li key={i}><RichText text={`$${gleichungsText(i === 0 ? runde.start : log[i - 1].s)}$`} /> <span>| {umformung(e.z)}</span></li>)}
          </ol>
        )}
      </div>
    </div>
  );
}

const PRUNK = ["Bronzegewicht", "Silbergewicht", "Goldgewicht"];
const PRUNK_AB = [0.25, 0.5, 0.75];

/** Ziel für die Münzen: drei Prunkgewichte füllen das Regal */
function Regal({ muenzen, hoechst }: { muenzen: number; hoechst: number }) {
  const schwellen = PRUNK_AB.map((a) => Math.round((a * hoechst) / 10) * 10);
  const naechstes = schwellen.findIndex((s) => muenzen < s);
  return (
    <div className="wg-regal">
      {PRUNK.map((name, i) => (
        <span key={name} className={"wg-prunk p" + i + (muenzen >= schwellen[i] ? " da" : "")} role="img" aria-label={muenzen >= schwellen[i] ? `${name} gewonnen` : `${name} ab ${schwellen[i]} Münzen`}>
          <svg viewBox="0 0 40 34" width={34} height={29} aria-hidden="true"><path d="M4 32 L9 12 H31 L36 32Z" /><circle cx={20} cy={8} r={6} /></svg>
        </span>
      ))}
      <span className="wg-regal-text">{naechstes < 0 ? "Alle Prunkgewichte gewonnen!" : `${PRUNK[naechstes]}: noch ${schwellen[naechstes] - muenzen} Münzen`}</span>
    </div>
  );
}

export function Waagenmeister({ stufe, onFertig }: SoloProps) {
  const spez = WAAGE_SPEZ[stufe];
  const beute = useBeute(onFertig);
  const r = useRunden({ runden: spez.runden, fehler: spez.fehler, onFertig: beute.fertig, pause: 5000 });
  const [runden] = useState(() => { const rnd = zufall(); return Array.from({ length: spez.runden }, (_, i) => erzeugeWaage(stufe, rnd, i)); });
  const [muenzen, setMuenzen] = useState(0);
  const [reihe, setReihe] = useState(0);
  const hoechst = spez.runden * (MUENZEN_JE_WAAGE + WETTE.gewinn) + (SERIENBONUS * spez.runden * (spez.runden - 1)) / 2;
  const geloestMit = (basis: number, meister: boolean, wette: number) => {
    const gewinn = basis + (meister ? SERIENBONUS * reihe : 0) + wette;
    setReihe(meister ? reihe + 1 : 0);
    setMuenzen((m) => Math.max(0, m + gewinn));
    return gewinn;
  };
  const i = Math.min(r.runde, spez.runden - 1);
  return (
    <div className="wg-spiel">
      <RundenKopf r={r} extra={<span className="sm-runde" aria-label={`${muenzen} Münzen`}><Muenze /> {muenzen}{reihe > 1 ? ` · ${reihe} Meisterwege` : ""}</span>} />
      <Runde key={r.runde} nr={i} runde={runden[i]} stufe={stufe} r={r} geloestMit={geloestMit} />
      <Regal muenzen={muenzen} hoechst={hoechst} />
      {beute.ende && (
        <Beuteschluss spiel={`waage-${stufe}`} wert={muenzen} einheit="Münzen" titel="Dein Münzbeutel" onWeiter={beute.weiter}>
          <p>Dein Rang: <strong>{rang(muenzen, hoechst, ["Lehrling", "Geselle", "Waagenmeister"])}</strong> (höchstens {hoechst} Münzen)</p>
        </Beuteschluss>
      )}
    </div>
  );
}
