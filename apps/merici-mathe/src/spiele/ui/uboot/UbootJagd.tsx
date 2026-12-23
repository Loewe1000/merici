// Spiel „U-Boot-Jagd“ (Q, Kapitel 5): mit Sonar-Geraden ein U-Boot im Raum finden. Logik: ../../uboot.ts, 3D: ./ubootSzene.ts.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ZeigerEvent, type ReactNode } from "react";
import { Radio } from "lucide-react";
import { Buehne3D } from "@schule/luecken/src/ui/spiele3d";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import type { Bilanz } from "@schule/kern/src/spiele/types";
import { RichText } from "../../../ui/content/richText";
import { Auftrag, Rueckmeldung, RundenKopf, Tipp, useRunden, type Runden } from "../runden";
import {
  BOOTE, FEHLER_UBOOT, MEER, MEISTER, P_MAX, P_MIN, RUNDEN_UBOOT, SCHATZ_PUNKTE, VORRAT, V_GRENZEN, ausschnitt, bruch, echoText, fussText, kreisgleichung,
  neueRunde, neuerSchatz, peile, probeText, pruefeBergung, pruefeGerade, pruefeRichtung, punkt, punkteFuer, rang, zeige, type Art, type Echo, type Runde,
  type Stufe, type V,
} from "../../uboot";
import type { UbootDaten } from "./ubootSzene";
import "./uboot.css";

const szene = () => import("./ubootSzene");

type Gefunden = { pings: number };

const bestSchluessel = (stufe: Stufe) => `merici.uboot.best.${stufe}`;
const PUNKTE_SCHLUESSEL = "merici.uboot.punkte";
function lies(schluessel: string): number {
  try { return Number(localStorage.getItem(schluessel)) || 0; } catch { return 0; }
}
function schreibe(schluessel: string, n: number) {
  try { localStorage.setItem(schluessel, String(n)); } catch { /* ohne Speicher gibt es nur diese Partie */ }
}
function merkeBest(stufe: Stufe, pings: number): number {
  const best = Math.min(lies(bestSchluessel(stufe)) || Infinity, pings);
  schreibe(bestSchluessel(stufe), best);
  return best;
}

type Ende = { bilanz?: Bilanz; best: number; plus: number; vorher: number };

export function UbootJagd({ stufe, onFertig }: SoloProps) {
  const [ende, setEnde] = useState<Ende | null>(null);
  const [verbraucht, setVerbraucht] = useState(0);
  const [flotte, setFlotte] = useState<Gefunden[]>([]);
  const [konto, setKonto] = useState(() => lies(PUNKTE_SCHLUESSEL));
  const zaehler = useRef(0);
  const boote = useRef(0);
  const gemeldet = useRef(false);
  const fertig = useRef(onFertig);
  fertig.current = onFertig;
  const gutschrift = (n: number) => {
    const neu = lies(PUNKTE_SCHLUESSEL) + n;
    schreibe(PUNKTE_SCHLUESSEL, neu);
    setKonto(neu);
  };
  const r = useRunden({
    runden: RUNDEN_UBOOT, fehler: stufe === 2 ? FEHLER_UBOOT : 0, pause: 700,
    // Gewonnen: erst das Logbuch (mit dem Schatzwrack) zeigen, dann die Auswertung
    onFertig: (geschafft, roh) => {
      // in Stufe 1 und 3 zählen die Fehlschüsse als Fehler (es gibt dort keine Herzen)
      const bilanz = roh && stufe !== 2 ? { ...roh, fehler: Math.max(0, zaehler.current - boote.current) } : roh;
      const plus = punkteFuer(stufe, boote.current, VORRAT[stufe] - zaehler.current);
      const vorher = lies(PUNKTE_SCHLUESSEL);
      if (plus) gutschrift(plus);
      if (geschafft) setEnde({ bilanz, plus, vorher, best: merkeBest(stufe, zaehler.current) });
      else onFertig(false, bilanz);
    },
  });
  const melde = useCallback(() => {
    if (gemeldet.current || !ende) return;
    gemeldet.current = true;
    fertig.current(true, ende.bilanz);
  }, [ende]);
  const rest = VORRAT[stufe] - verbraucht;
  return (
    <div className="ub">
      <RundenKopf r={r} />
      <div className="ub-flotte">
        <ol aria-label="Logbuch der Flotte">
          {BOOTE.map((name, i) => (
            <li key={name} className={flotte[i] ? "da" : i === r.runde ? "jetzt" : ""}>
              <BootZeichen />
              <span><b>{name}</b>{flotte[i] ? `${flotte[i].pings} ${flotte[i].pings === 1 ? "Ping" : "Pings"}` : i === r.runde ? "gesucht" : "versteckt"}</span>
            </li>
          ))}
        </ol>
        <span className="ub-rang"><b>{rang(konto).name}</b>{konto} Punkte</span>
        <div className="ub-vorrat" role="img" aria-label={`Sonar-Vorrat: noch ${rest} von ${VORRAT[stufe]} Peilungen`}>
          <span>Sonar-Vorrat <strong>{rest}</strong></span>
          <span className="ub-zellen">{Array.from({ length: VORRAT[stufe] }, (_, i) => <i key={i} className={i < rest ? "voll" : ""} />)}</span>
        </div>
      </div>
      {ende
        ? <Logbuch stufe={stufe} flotte={flotte} ende={ende} konto={konto} rest={rest} onSchatz={() => gutschrift(SCHATZ_PUNKTE * stufe)} onWeiter={melde} />
        : <Jagd key={r.runde} stufe={stufe} r={r} rest={rest}
          onPing={() => { zaehler.current += 1; setVerbraucht((n) => n + 1); }}
          onGefunden={(pings) => { boote.current += 1; setFlotte((f) => [...f, { pings }]); }} />}
    </div>
  );
}

type LogbuchProps = { stufe: Stufe; flotte: Gefunden[]; ende: Ende; konto: number; rest: number; onSchatz: () => void; onWeiter: () => void };

function Logbuch({ stufe, flotte, ende, konto, rest, onSchatz, onWeiter }: LogbuchProps) {
  const summe = flotte.reduce((n, b) => n + b.pings, 0);
  const meister = summe <= MEISTER[stufe];
  const karte = useRef<HTMLDivElement>(null);
  useEffect(() => {
    karte.current?.scrollIntoView({ block: "nearest" });
    if (karte.current && meister) funken(karte.current, { anzahl: 30, weite: 240 });
    klang("fanfare");
  }, [meister]);
  const jetzt = rang(konto);
  const befoerdert = jetzt.name !== rang(ende.vorher).name;
  return (
    <>
      <div ref={karte} className={"ub-logbuch" + (meister ? " meister" : "")} role="status">
        <Abzeichen voll={meister} />
        <div>
          <h3>{meister ? "Sonar-Abzeichen verdient!" : "Flotte gefunden!"}</h3>
          <p>Peilungen gesamt: <strong>{summe}</strong> · Dein Bestwert: <strong>{ende.best}</strong></p>
          {!meister && <p className="muted">Das Sonar-Abzeichen gibt es mit höchstens {MEISTER[stufe]} Peilungen.</p>}
          <p><strong>+{ende.plus} Punkte</strong> · {befoerdert ? `Befördert zum Rang ${jetzt.name}!` : `Rang: ${jetzt.name}`}</p>
          {jetzt.bis !== undefined && (
            <div className="ub-balken" role="img" aria-label={`Noch ${jetzt.bis - konto} Punkte bis ${jetzt.naechster}`}>
              <i style={{ width: `${((konto - jetzt.von) / (jetzt.bis - jetzt.von)) * 100}%` }} />
              <span>noch {jetzt.bis - konto} bis {jetzt.naechster}</span>
            </div>
          )}
        </div>
        <button type="button" className="button primary" onClick={onWeiter}>Zur Auswertung</button>
      </div>
      {rest > 0
        ? <Schatzwrack stufe={stufe} versuche={Math.min(3, rest)} onSchatz={onSchatz} />
        : <p className="ub-zu muted">Spare beim nächsten Mal Peilungen, dann darfst du ein Schatzwrack heben.</p>}
    </>
  );
}

/** Bonus für gesparte Peilungen: den Spurpunkt einer Geraden mit dem Meeresgrund berechnen */
function Schatzwrack({ stufe, versuche, onSchatz }: { stufe: Stufe; versuche: number; onSchatz: () => void }) {
  const [s] = useState(() => neuerSchatz(Math.random));
  const [x, setX] = useState<V>([4, 4, 0]);
  const [n, setN] = useState(versuche);
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState("");
  const truhe = useRef<HTMLDivElement>(null);
  const aus = offen || n <= 0;
  const tauche = () => {
    if (aus) return;
    if (x[0] === s.ziel[0] && x[1] === s.ziel[1]) {
      setOffen(true);
      setText(`Schatz gehoben! +${SCHATZ_PUNKTE * stufe} Punkte.`);
      klang("fanfare");
      if (truhe.current) funken(truhe.current, { anzahl: 40, weite: 200 });
      onSchatz();
    } else {
      klang("daneben");
      setN(n - 1);
      setText(n > 1 ? "Hier ist nur Sand. Prüfe: Welches t macht x₃ zu 0?" : `Die Luft ist aus. Das Wrack liegt bei G${punkt(s.ziel)}.`);
    }
  };
  const h = stufe === 3
    ? <>Die Schatzkarte zeigt zwei Punkte der Geraden h: A{punkt(s.a)} und B{punkt(s.b)}.</>
    : <>Die Schatzkarte zeigt die Gerade h: x = {punkt(s.a)} + t · {punkt(s.w)}.</>;
  return (
    <section className="ub-schatz" aria-label="Schatzwrack">
      <div ref={truhe}><Truhe offen={offen} /></div>
      <div className="ub-schatz-text">
        <h3>Bonus: Schatzwrack</h3>
        <p>{h} Das Wrack liegt dort, wo h den Meeresgrund erreicht (x₃ = 0).</p>
        <p className="ub-schatz-meldung" role="status">{text || `Du hast ${n} ${n === 1 ? "Tauchgang" : "Tauchgänge"}.`}</p>
      </div>
      <div className="ub-gleichung">
        <b className="ub-zeichen">G =</b>
        <Spalte titel="Wrack G" namen={["x₁", "x₂", "x₃"]} werte={x} gesperrt={aus} grenzen={[[0, 8], [0, 8], null]} onAendern={setX} />
      </div>
      <button type="button" className="button primary ub-los" onClick={tauche} disabled={aus}>Hier tauchen</button>
    </section>
  );
}

function Truhe({ offen }: { offen: boolean }) {
  return (
    <svg className={"ub-truhe" + (offen ? " offen" : "")} viewBox="0 0 120 100" aria-hidden="true">
      <ellipse cx="60" cy="90" rx="56" ry="8" fill="#c8a865" />
      <g className="muenzen">
        {[[42, 50], [58, 44], [74, 50], [50, 54], [66, 54], [34, 56], [84, 56]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill="#ffd54a" stroke="#a97400" strokeWidth="1.5" />)}
      </g>
      <g className="deckel">
        <path d="M22 56 v-10 q0 -22 38 -22 t38 22 v10 Z" fill="#8a5a2b" stroke="#4e3014" strokeWidth="2.5" />
        <path d="M40 27 v29 M80 27 v29" stroke="#f0b400" strokeWidth="5" />
      </g>
      <rect x="22" y="56" width="76" height="32" rx="3" fill="#a0692f" stroke="#4e3014" strokeWidth="2.5" />
      <path d="M40 56 v32 M80 56 v32" stroke="#f0b400" strokeWidth="5" />
      <rect x="53" y="52" width="14" height="14" rx="3" fill="#f0b400" stroke="#4e3014" strokeWidth="2" />
      <path d="M10 88 q-4 -16 4 -26 M110 88 q6 -14 -2 -28" fill="none" stroke="#2f9a6a" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Radarbild nach jedem Echo: nur der Abstand, keine Richtung */
function Radar({ d, treffer }: { d: number; treffer: boolean }) {
  const r = Math.min(40, d * 9);
  const naehe = treffer ? "Treffer!" : d === 0 ? "auf der Geraden" : d < 1.5 ? "ganz nah" : d < 3 ? "nah" : "weit weg";
  return (
    <div className={"ub-radar" + (treffer ? " treffer" : d < 1.5 ? " nah" : "")} aria-hidden="true">
      <svg viewBox="-50 -50 100 100">
        <circle r="46" className="grund" />
        {[15, 30, 46].map((k) => <circle key={k} r={k} className="netz" />)}
        <path d="M-46 0 H46 M0 -46 V46" className="netz" />
        <path d="M0 0 L0 -46 A46 46 0 0 1 32.5 -32.5 Z" className="zeiger" />
        <circle r={Math.max(2, r)} className="abstand" />
        <circle cx={r * 0.7} cy={-r * 0.7} r="5" className="blip" />
      </svg>
      <b>{naehe}</b>
      {!treffer && <span>d ≈ {zeige(d)}</span>}
    </div>
  );
}

function Abzeichen({ voll }: { voll: boolean }) {
  return (
    <svg className={"ub-abzeichen" + (voll ? " voll" : "")} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" className="rand" />
      <circle cx="32" cy="32" r="20" className="welle" />
      <circle cx="32" cy="32" r="11" className="welle" />
      <path d="M32 32 L52 17" className="zeiger" />
      <circle cx="32" cy="32" r="4" className="mitte" />
      <circle cx="42" cy="40" r="3.5" className="echo" />
    </svg>
  );
}

function BootZeichen() {
  return (
    <svg viewBox="0 0 34 22" aria-hidden="true">
      <path d="M2 15 l4 -4 v8 z" />
      <ellipse cx="19" cy="15" rx="13" ry="6" />
      <rect x="16" y="5" width="8" height="6" rx="2" />
      <path d="M21 5 v-3 h4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

type JagdProps = { stufe: Stufe; r: Runden; rest: number; onPing: () => void; onGefunden: (pings: number) => void };

function Jagd({ stufe, r, rest, onPing, onGefunden }: JagdProps) {
  const [runde] = useState(() => neueRunde(stufe, r.runde, Math.random));
  const [p, setP] = useState<V>(runde.p);
  const [v, setV] = useState<V>([0, 0, -1]);
  const [echos, setEchos] = useState<Echo[]>([]);
  const [marke, setMarke] = useState<V>([4, 4, 3]);
  /** Stufe 1: erst U wählen (false), dann v rechnen (true). Stufe 2: peilen (false) oder bergen (true) */
  const [schritt, setSchritt] = useState(false);
  const [gefunden, setGefunden] = useState(false);
  /** Meldung des Treffers; das nächste Boot kommt erst auf Knopfdruck */
  const [erfolg, setErfolg] = useState<string | null>(null);
  const [radar, setRadar] = useState<Echo | null>(null);
  const meer = useRef<HTMLDivElement>(null);
  const [funkt, setFunkt] = useState(false);
  const [uhr, setUhr] = useState<number | null>(null);
  const aktuell = useRef(r);
  aktuell.current = r;
  const timer = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => { timer.current.forEach(clearTimeout); }, []);

  const leer = rest <= 0;
  const fertig = gefunden || r.vorbei;
  const gesperrt = fertig || funkt || r.wartet;
  const imBergen = stufe === 2 && (schritt || leer);
  const zielWahl = stufe === 1 && !schritt;
  const vStellen = stufe === 1 ? schritt : !imBergen;
  const aufgedeckt = gefunden || (r.vorbei && !r.punkte?.[r.runde]);
  const dauer = runde.art === "torpedo" ? runde.bahn!.s * 550 : 750;

  const geschafft = (text: string, pings: number, ohnePing: boolean) => {
    setGefunden(true);
    onGefunden(pings);
    setSchritt(false);
    klang("treffer");
    if (meer.current) funken(meer.current, { anzahl: 36, weite: 260 });
    // ohne Vorrat kann das nächste Boot nicht mehr gesucht werden
    if (ohnePing && aktuell.current.runde + 1 < RUNDEN_UBOOT) {
      aktuell.current.richtig(text);
      aktuell.current.info(`${text} Dein Sonar-Vorrat ist leer, die nächsten Boote bleiben verborgen.`);
      aktuell.current.beenden(false);
      return;
    }
    setErfolg(text);
    aktuell.current.gut(text);
  };

  const ping = () => {
    if (gesperrt || leer) return;
    const falsch = pruefeGerade(p, v) ?? (stufe === 1 ? pruefeRichtung(p, marke, v) : null);
    if (falsch) { r.info(falsch); return; }
    if (echos.some((e) => e.p.join() === p.join() && e.v.join() === v.join())) { r.info("Diese Gerade hast du schon gepeilt."); return; }
    const e = peile(runde, p, v, stufe === 1 ? marke : undefined);
    const neu = [...echos, e];
    const restDanach = rest - 1;
    klang("plopp");
    setEchos(neu);
    setFunkt(true);
    setRadar(null);
    onPing();
    r.info(runde.art === "torpedo" ? "Der Torpedo läuft …" : "Ping läuft …");
    const zeit = wenigBewegung() ? 50 : dauer + 100;
    if (runde.art === "torpedo" && !wenigBewegung()) {
      for (let m = 0; m <= runde.bahn!.s; m++) timer.current.push(setTimeout(() => setUhr(m), (m * dauer) / runde.bahn!.s));
    }
    timer.current.push(setTimeout(() => {
      setFunkt(false);
      setUhr(null);
      setRadar(e);
      timer.current.push(setTimeout(() => setRadar(null), 3500));
      if (stufe === 1) setSchritt(false);
      const jetzt = aktuell.current;
      const u = `U${punkt(runde.ziel)}`;
      if (e.treffer) {
        const erster = neu.length === 1 ? "Gleich beim ersten Ping!" : `${neu.length} Peilungen.`;
        geschafft(`Treffer! Das U-Boot ${runde.bahn ? "war" : "liegt"} bei ${u}. ${erster}`, neu.length, restDanach <= 0);
      } else if (restDanach <= 0 && stufe !== 2) {
        jetzt.daneben(`${echoText(runde, e)} Der Sonar-Vorrat ist leer. Das U-Boot war bei ${u}.`);
        jetzt.beenden(false);
      } else if (stufe === 2) {
        klang("daneben");
        jetzt.info(echoText(runde, e) + (restDanach <= 0 ? " Der Vorrat ist leer. Gib jetzt die Stelle an." : ""));
      } else jetzt.daneben(echoText(runde, e));
    }, zeit));
  };

  const berge = () => {
    if (gesperrt) return;
    const u = pruefeBergung(runde, marke, echos);
    if (u.ok) geschafft(`Geborgen! Das U-Boot liegt bei U${punkt(runde.ziel)}, nach ${echos.length} ${echos.length === 1 ? "Peilung" : "Peilungen"}.`, echos.length, leer);
    else r.falsch(u.text);
  };

  const daten = useMemo<UbootDaten>(() => ({
    stufe, torpedo: runde.art === "torpedo" ? runde.bahn!.s : null, dauer, p, v, echos, gefunden, bahn: runde.bahn ?? null,
    uboot: aufgedeckt ? runde.ziel : null,
    marke: imBergen || stufe === 1 ? marke : null,
    zeigeGerade: vStellen,
  }), [stufe, runde, dauer, p, v, echos, gefunden, aufgedeckt, imBergen, marke, vStellen]);

  const tippe = (x1: number, x2: number) => {
    if (gesperrt) return;
    if (imBergen || zielWahl) setMarke((m) => [x1, x2, m[2]]);
    else if (stufe === 2) setP([x1, x2, MEER[2]]);
    else return;
    klang("plopp");
  };

  const { auftrag, angaben } = auftragText(runde, p, { imBergen, schritt, marke });
  const letzte = funkt ? echos.at(-2) : echos.at(-1);
  const hinweis = uhr !== null ? `Minute ${uhr}` : gefunden ? "Gefunden!" : imBergen || zielWahl ? "Wasserfläche antippen: x₁ und x₂ von U"
    : stufe === 2 ? "Wasserfläche antippen: Schiff versetzen" : "Mit dem Finger drehen";

  return (
    <>
      <Auftrag angaben={angaben}>{gefunden ? "U-Boot gefunden!" : auftrag}</Auftrag>
      <Rueckmeldung r={r} />
      <div className="ub-feld">
        <div className="ub-meer" ref={meer}>
          <Buehne3D<UbootDaten> szene={szene} daten={daten} welt="meer" hoehe="var(--ub-hoehe)" drehen="frei" blick={[0.42, 0.55, 1]}
            label="Quader unter Wasser mit Sonarschiff, Sonar-Geraden und Echos" ersatz={<Karte daten={daten} onTipp={tippe} />}
            onTipp={(t) => { const w = t.wert as { x1: number; x2: number } | undefined; if (w) tippe(w.x1, w.x2); }}>
            <span className={"ub-hinweis" + (uhr !== null ? " uhr" : "")}>{hinweis}</span>
          </Buehne3D>
          {radar && <Radar key={echos.length} d={radar.d} treffer={radar.treffer || (gefunden && stufe !== 2)} />}
        </div>
        <div className="ub-pult">
          {erfolg !== null && !r.vorbei ? (
            <button type="button" className="button primary ub-los ub-weiter" disabled={r.wartet} onClick={() => r.richtig(erfolg)}>
              {r.runde + 1 < RUNDEN_UBOOT ? "Nächstes U-Boot" : "Zum Logbuch"}
            </button>
          ) : (
            <div className="ub-bedienung">
              <div className="ub-gleichung">
                {imBergen || zielWahl ? (
                  <>
                    <b className="ub-zeichen">U =</b>
                    <Spalte titel={imBergen ? "Punkt U" : "Vermutung U"} namen={["x₁", "x₂", "x₃"]} werte={marke} gesperrt={gesperrt} grenzen={[[0, 8], [0, 8], [0, 5]]} onAendern={setMarke} />
                  </>
                ) : (
                  <>
                    <b className="ub-zeichen">g: <span className="ub-vek">x</span> =</b>
                    <Spalte titel="Schiff P" namen={["p₁", "p₂", "p₃"]} werte={p} gesperrt={gesperrt || leer}
                      grenzen={stufe === 2 ? [[P_MIN, P_MAX], [P_MIN, P_MAX], null] : [null, null, null]} onAendern={setP} />
                    <b className="ub-zeichen">+ t ·</b>
                    <Spalte titel="Richtung v" namen={["v₁", "v₂", "v₃"]} werte={v} gesperrt={gesperrt || leer} grenzen={V_GRENZEN} onAendern={setV} />
                  </>
                )}
              </div>
              <div className="ub-knoepfe">
                {(stufe === 1 || (stufe === 2 && !leer)) && !fertig && (
                  <div className="ub-wahl" role="group" aria-label={stufe === 1 ? "Schritt wählen" : "Was möchtest du tun?"}>
                    <button type="button" aria-pressed={!schritt} disabled={funkt} onClick={() => setSchritt(false)}>{stufe === 1 ? "1. Punkt U" : "Peilen"}</button>
                    <button type="button" aria-pressed={schritt} disabled={funkt || (stufe === 2 && echos.length === 0)} onClick={() => setSchritt(true)}>{stufe === 1 ? "2. Richtung v" : "Bergen"}</button>
                  </div>
                )}
                {imBergen
                  ? <button type="button" className="button primary ub-los" onClick={berge} disabled={gesperrt}>Hier bergen</button>
                  : zielWahl
                    ? <button type="button" className="button primary ub-los" onClick={() => setSchritt(true)} disabled={gesperrt}>Weiter: v berechnen</button>
                    : <button type="button" className="button primary ub-los" onClick={ping} disabled={gesperrt || leer}><Radio size={22} aria-hidden="true" /> {runde.art === "torpedo" ? "Torpedo los!" : "Ping!"}</button>}
              </div>
            </div>
          )}
          <Rechnung runde={runde} echos={echos} letzte={letzte} aufgedeckt={aufgedeckt && !funkt} />
          {echos.length > 0 && !aufgedeckt && (
            <ol className="ub-echos" aria-label="Deine Peilungen">
              {echos.slice(0, funkt ? -1 : undefined).map((e, i) => (
                <li key={i}>
                  <button type="button" disabled={gesperrt || leer} title="Wieder einstellen"
                    onClick={() => { if (stufe === 1) { setMarke(e.u!); setSchritt(false); } else { setSchritt(false); setP(e.p); } setV(e.v); }}>
                    <span className="ub-nr">{i + 1}</span>
                    <span className="ub-g">{stufe === 1 ? `U${punkt(e.u!)}, v = ${punkt(e.v)}` : `P${punkt(e.p)}, v = ${punkt(e.v)}`}</span>
                    <span className="ub-d">{e.treffer ? "Treffer" : kurz(runde, e)}</span>
                  </button>
                </li>
              )).reverse()}
            </ol>
          )}
          <Tipp>
            <RichText text={TIPPS[runde.art]} />
          </Tipp>
        </div>
      </div>
    </>
  );
}

/** Rechenzeilen: während der Suche, was das letzte Echo bedeutet; nach dem Fund die Probe zu jeder Peilung */
function Rechnung({ runde, echos, letzte, aufgedeckt }: { runde: Runde; echos: Echo[]; letzte?: Echo; aufgedeckt: boolean }) {
  if (runde.stufe === 3) {
    if (!aufgedeckt) return null;
    const { a, w, s } = runde.bahn!;
    return (
      <div className="ub-rechnung">
        <b>Auflösung</b>
        <p>Das U-Boot nach s = {s} Minuten:</p>
        <p>U = {punkt(a)} + {s} · {punkt(w)} = {punkt(runde.ziel)}</p>
      </div>
    );
  }
  if (aufgedeckt && echos.length) {
    return (
      <div className="ub-rechnung">
        <b>Auflösung: U{punkt(runde.ziel)} passt zu jedem Echo</b>
        {echos.map((e, i) => {
          const kreis = runde.stufe === 2 ? kreisgleichung(e) : null;
          return (
            <div key={i}>
              <span className="ub-nr">{i + 1}</span>
              <p>{kreis ? <>Kreis: {kreis}</> : <>{fussText(e)}<br />{probeText(runde.ziel, e)}</>}</p>
            </div>
          );
        })}
      </div>
    );
  }
  if (runde.stufe !== 1 || !letzte) return null;
  return (
    <div className="ub-rechnung">
      <b>Echo {echos.indexOf(letzte) + 1} auswerten</b>
      <p>{fussText(letzte)}</p>
      <p>Das U-Boot U liegt im rechten Winkel zu g:</p>
      <p>(U − F) · {punkt(letzte.v)} = 0<br />|U − F|² = {bruch(letzte.d2)}</p>
    </div>
  );
}

function auftragText(r: Runde, p: V, z: { imBergen: boolean; schritt: boolean; marke: V }): { auftrag: string; angaben: ReactNode } {
  if (r.stufe === 1) {
    return z.schritt
      ? { auftrag: "Welche Richtung v führt von P zu U?", angaben: <>P{punkt(p)} und U{punkt(z.marke)}</> }
      : { auftrag: "Wo vermutest du das U-Boot? Wähle U.", angaben: <>Schiff bei P{punkt(p)}. Das U-Boot liegt tief: x₃ von 1 bis 4.</> };
  }
  if (r.stufe === 2) {
    return { auftrag: z.imBergen ? "Wo liegt das U-Boot? Gib den Punkt U an." : "Peile Abstände und berechne daraus den Punkt U.", angaben: <>U hat ganze Koordinaten: x₁, x₂ von 1 bis 7, x₃ von 1 bis 5.</> };
  }
  const { a, b, s } = r.bahn!;
  const sicht = <>Minute 0 bei A{punkt(a)}, Minute 2 bei B{punkt(b)}. Das U-Boot fährt gleichmäßig auf h. Schiff bei P{punkt(p)}.</>;
  if (r.art === "minute") return { auftrag: `Triff das U-Boot dort, wo es nach ${s} Minuten ist.`, angaben: sicht };
  if (r.art === "ort") return { auftrag: `Triff das U-Boot dort, wo es x${"₁₂₃"[r.frage!.achse]} = ${r.frage!.wert} erreicht.`, angaben: sicht };
  return { auftrag: `Dein Torpedo startet in Minute 0 und soll in Minute ${s} treffen.`, angaben: <>{sicht} Der Torpedo fährt je Minute um v.</> };
}

const TIPPS: Record<Art, string> = {
  suche: "Ziele zuerst senkrecht: U genau unter dem Schiff. Dann zeigt F die Tiefe des U-Boots, und es gilt\n$d^2 = (u_1 - p_1)^2 + (u_2 - p_2)^2$\nSuche ganze Zahlen, die passen. Die nächste Peilung entscheidet.",
  abstand: "Bei $\\vec v = (0 | 0 | -1)$ zählt die Tiefe nicht:\n$d^2 = (u_1 - p_1)^2 + (u_2 - p_2)^2$\nZwei bis drei solche Peilungen liefern $u_1$ und $u_2$. Eine schräge Peilung verrät dann die Tiefe.",
  minute: "Von A nach B vergehen 2 Minuten. Wie weit kommt das U-Boot in 1 Minute?",
  ort: "Schreibe die Bahn als $\\vec x = \\vec a + s \\cdot \\vec w$. Die eine bekannte Koordinate liefert dir die Minute s.",
  torpedo: "Nach t Minuten ist der Torpedo bei $\\vec p + t \\cdot \\vec v$. Zur gleichen Minute muss auch das U-Boot dort sein.",
};

function kurz(r: Runde, e: Echo) {
  if (r.stufe === 1) return `F${punkt(e.F)}, d² = ${bruch(e.d2)}`;
  if (r.stufe === 2) return `d² = ${bruch(e.d2)}`;
  if (r.art === "torpedo") return `es fehlen ${zeige(e.d)}`;
  return `Bahn ${zeige(e.dBahn ?? 0)} · Boot ${zeige(e.d)}`;
}

type SpalteProps = { titel: string; namen: string[]; werte: V; grenzen: ([number, number] | null)[]; gesperrt: boolean; onAendern: (v: V) => void };

/** Spaltenvektor zum Einstellen: je Zeile −, Zahl (auch waagrecht ziehen) und + */
function Spalte({ titel, namen, werte, grenzen, gesperrt, onAendern }: SpalteProps) {
  return (
    <div className="ub-spalte" role="group" aria-label={titel}>
      <span className="ub-titel">{titel}</span>
      <div className="ub-klammer">
        {werte.map((w, i) => {
          const g = grenzen[i];
          const setze = (n: number) => {
            if (!g || gesperrt) return;
            const k = Math.min(g[1], Math.max(g[0], n));
            if (k !== w) { const neu = [...werte] as V; neu[i] = k; onAendern(neu); }
          };
          return g ? <Zeile key={i} name={namen[i]} wert={w} min={g[0]} max={g[1]} gesperrt={gesperrt} setze={setze} />
            : <div key={i} className="ub-zeile fest" title="Das Schiff schwimmt oben">{zeige(w)}</div>;
        })}
      </div>
    </div>
  );
}

function Zeile({ name, wert, min, max, gesperrt, setze }: { name: string; wert: number; min: number; max: number; gesperrt: boolean; setze: (n: number) => void }) {
  const zug = useRef<{ x: number; start: number } | null>(null);
  const runter = (e: ZeigerEvent<HTMLOutputElement>) => {
    zug.current = { x: e.clientX, start: wert };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  return (
    <div className="ub-zeile">
      <button type="button" aria-label={`${name} um 1 kleiner`} disabled={gesperrt || wert <= min} onClick={() => setze(wert - 1)}>−</button>
      <output aria-label={name} onPointerDown={runter} onPointerUp={() => { zug.current = null; }} onPointerCancel={() => { zug.current = null; }}
        onPointerMove={(e) => { if (zug.current) setze(zug.current.start + Math.round((e.clientX - zug.current.x) / 22)); }}>{zeige(wert)}</output>
      <button type="button" aria-label={`${name} um 1 größer`} disabled={gesperrt || wert >= max} onClick={() => setze(wert + 1)}>+</button>
    </div>
  );
}

// --- Ohne WebGL: Draufsicht und Seitenansicht --------------------------------------------------------------------------

const Z = 36;

function Karte({ daten: d, onTipp }: { daten: UbootDaten; onTipp: (x1: number, x2: number) => void }) {
  return (
    <div className="ub-karten">
      <Ansicht d={d} titel="Von oben" quer={1} hoch={0} onTipp={onTipp} />
      <Ansicht d={d} titel="Von vorn" quer={1} hoch={2} />
      <Ansicht d={d} titel="Von der Seite" quer={0} hoch={2} />
    </div>
  );
}

function Ansicht({ d, titel, quer, hoch, onTipp }: { d: UbootDaten; titel: string; quer: 0 | 1; hoch: 0 | 2; onTipp?: (x1: number, x2: number) => void }) {
  const B = MEER[quer] * Z, H = MEER[hoch] * Z;
  const x = (a: V) => a[quer] * Z;
  // Draufsicht: x₁ wächst nach vorn (unten); Seitenansichten: x₃ wächst nach oben
  const y = (a: V) => (hoch === 0 ? a[0] * Z : H - a[2] * Z);
  const clip = `ub-clip-${quer}-${hoch}`;
  const gerade = (p: V, v: V, klasse: string, key?: number) => {
    const a = ausschnitt(p, v);
    return a && <line key={key} className={klasse} x1={x(a[0])} y1={y(a[0])} x2={x(a[1])} y2={y(a[1])} />;
  };
  const kreis = (a: V, r: number, klasse: string, name?: string) => (
    <g>
      <circle className={klasse} cx={x(a)} cy={y(a)} r={r} />
      {name && <text x={x(a)} y={y(a) - r - 4} textAnchor="middle">{name}</text>}
    </g>
  );
  const tippe = (e: ZeigerEvent<SVGSVGElement>) => {
    const svg = e.currentTarget, m = svg.getScreenCTM();
    if (!m || !onTipp) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const x2 = Math.round(q.x / Z), x1 = Math.round(q.y / Z);
    if (x1 >= 0 && x1 <= 8 && x2 >= 0 && x2 <= 8) onTipp(x1, x2);
  };
  return (
    <figure className="ub-karte">
      <figcaption>{titel}</figcaption>
      <svg viewBox={`-26 -22 ${B + 56} ${H + 48}`} role="img" aria-label={`${titel}: Meer mit Sonar-Geraden`} onPointerUp={onTipp ? tippe : undefined}>
        <clipPath id={clip}><rect width={B} height={H} /></clipPath>
        <rect className="wasser" width={B} height={H} />
        {Array.from({ length: MEER[quer] + 1 }, (_, i) => <g key={"q" + i}><line className="netz" x1={i * Z} y1={0} x2={i * Z} y2={H} /><text className="zahl" x={i * Z} y={H + 16} textAnchor="middle">{i}</text></g>)}
        {Array.from({ length: MEER[hoch] + 1 }, (_, i) => { const yy = hoch === 0 ? i * Z : H - i * Z; return <g key={"h" + i}><line className="netz" x1={0} y1={yy} x2={B} y2={yy} /><text className="zahl" x={-10} y={yy + 4} textAnchor="end">{i}</text></g>; })}
        <text className="achse" x={B + 8} y={H + 16}>{`x${"₁₂₃"[quer]}`}</text>
        <text className="achse" x={-22} y={-8}>{`x${"₁₂₃"[hoch]}`}</text>
        {d.stufe === 2 && d.uboot && d.echos.map((e, i) => e.v[0] === 0 && e.v[1] === 0 && hoch === 0 && !e.treffer && <circle key={i} className="radius" clipPath={`url(#${clip})`} cx={x(e.p)} cy={y(e.p)} r={e.d * Z} />)}
        {d.bahn && <>{gerade(d.bahn.a, d.bahn.w, "bahn")}{kreis(d.bahn.a, 5, "sicht", "A")}{kreis(d.bahn.b, 5, "sicht", "B")}</>}
        {d.echos.map((e, i) => gerade(e.p, e.v, "alt" + (e.treffer ? " treffer" : ""), i))}
        {d.uboot && !d.torpedo && d.stufe !== 3 && d.echos.map((e, i) => <line key={"l" + i} className="lot" x1={x(e.F)} y1={y(e.F)} x2={x(d.uboot!)} y2={y(d.uboot!)} />)}
        {d.stufe === 1 && d.echos.map((e, i) => <g key={"u" + i}>{kreis(e.F, 4, "lotpunkt", i === d.echos.length - 1 ? "F" : undefined)}</g>)}
        {d.torpedo && !d.gefunden && d.zeigeGerade && d.p.every((k, i) => k + d.torpedo! * d.v[i] >= 0 && k + d.torpedo! * d.v[i] <= MEER[i]) && kreis([d.p[0] + d.torpedo * d.v[0], d.p[1] + d.torpedo * d.v[1], d.p[2] + d.torpedo * d.v[2]], 6, "lotpunkt", "T")}
        {!d.gefunden && d.zeigeGerade && gerade(d.p, d.v, "jetzt")}
        {kreis(d.p, 8, "schiff", "P")}
        {d.marke && !d.gefunden && kreis(d.marke, 9, "marke", "U?")}
        {d.uboot && <g transform={`translate(${x(d.uboot)} ${y(d.uboot)})`}><ellipse className="boot" rx={17} ry={8} /><rect className="boot" x={-4} y={-15} width={9} height={8} rx={2} /><text y={24} textAnchor="middle">U</text></g>}
      </svg>
    </figure>
  );
}

/** Startbild: U-Boot im Wasser, darüber das Schiff mit Sonar-Gerade */
export function UbootVorschau() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect width="120" height="80" rx="10" fill="#0f4c75" />
      <path d="M0 18 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V0 H0 Z" fill="#8fd3f4" />
      <path d="M0 68 q30 -8 60 0 t60 -2 V80 H0 Z" fill="#c8a865" />
      <path d="M20 9 h26 l-5 9 h-17 Z" fill="#e8553e" /><rect x="28" y="3" width="10" height="7" rx="1" fill="#fff" />
      <line x1="34" y1="18" x2="84" y2="55" stroke="#ffd54a" strokeWidth="2.5" strokeDasharray="5 4" />
      {[9, 16, 23].map((r) => <circle key={r} cx="84" cy="55" r={r} fill="none" stroke="#9be7ff" strokeWidth="1.2" opacity={1 - r / 30} />)}
      <ellipse cx="84" cy="56" rx="18" ry="8.5" fill="#f4c20d" />
      <rect x="80" y="42" width="11" height="9" rx="3" fill="#f4c20d" /><path d="M87 42 v-6 h5" fill="none" stroke="#b0bec5" strokeWidth="2" />
      <path d="M66 56 l-8 -6 v12 Z" fill="#b0bec5" />
      {[76, 85, 94].map((x) => <circle key={x} cx={x} cy="56" r="2.6" fill="#9be7ff" stroke="#37474f" />)}
    </svg>
  );
}
