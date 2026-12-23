// Die Zahlenmaschine (Oberfläche). Regeln: ../zahlenmaschine.ts.
// Welt: eine Fabrik. Die Zahlenkiste fährt auf dem Förderband durch jede Station. Darüber zeigt die Stellenwerttafel, wie die
// Ziffern bei jeder Station um Stellen rücken (das Komma bleibt stehen). Am Ende passt die Kiste ins Zieltor oder es raucht.
// Tippen auf die Halle beschleunigt die Fahrt. Gelieferte Kisten liegen auf einem Lastwagen, der nach dem letzten Auftrag abfährt.
// Im vierten Auftrag klemmt eine Station und rechnet zweimal.
import { useEffect, useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { dezGleich, dezText, laufe, leseDez, maschinenRueckmeldung, maschinenRunde, wirksam, type Baustein, type Dez, type MaschinenRunde } from "../zahlenmaschine";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import { Ziffernfeld } from "./a1-teile";
import "./zahlenmaschine.css";

export function Zahlenmaschine({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.maschine, fehler: 4, onFertig, pause: 1800 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => maschinenRunde(stufe, rnd.current, r.runde), [stufe, r.runde]);
  const [lager, setLager] = useState<{ zahl: string; glanz: boolean }[]>([]);
  const liefere = (zahl: string, glanz: boolean) => setLager((l) => [...l, { zahl, glanz }]);
  return (
    <div className="zm">
      <RundenKopf r={r} />
      <Maschine key={r.runde} runde={runde} r={r} liefere={liefere} />
      <Laster plaetze={K6_RUNDEN.maschine} kisten={lager} />
    </div>
  );
}

/** Der Lastwagen sammelt die Kisten; ist er voll, fährt er ab */
function Laster({ plaetze, kisten }: { plaetze: number; kisten: { zahl: string; glanz: boolean }[] }) {
  const voll = kisten.length >= plaetze;
  const B = 62, W = plaetze * B + 100;
  return (
    <div className={"zm-strasse" + (voll ? " abfahrt" : "")}>
      <svg viewBox={`0 0 ${W} 66`} role="img" aria-label={voll ? "Der Lastwagen ist voll und fährt los" : `Lastwagen: ${kisten.length} von ${plaetze} Kisten geladen`}>
        <rect x="2" y="44" width={plaetze * B + 8} height="8" rx="3" fill="#59616f" />
        <g transform={`translate(${plaetze * B + 14} 0)`}><path d="M0 8 H46 L76 30 V52 H0 Z" fill="#c8453a" stroke="#7a221b" strokeWidth="2.5" /><path d="M36 14 H45 L63 30 H36 Z" fill="#cfeaff" /></g>
        {[28, 76, plaetze * B - 40, plaetze * B + 66].map((x, i) => <g key={i} className="zm-reifen" transform={`translate(${x} 53)`}><circle r="11" fill="#1c1f26" /><circle r="4" fill="#aab2c0" /><path d="M0 -8 V8" stroke="#aab2c0" strokeWidth="1.5" /></g>)}
        {Array.from({ length: plaetze }, (_, i) => {
          const k = kisten[i];
          return k ? (
            <g key={i} className="zm-ladung" transform={`translate(${6 + i * B} 6)`}><g>
              <rect width={B - 4} height="38" rx="4" fill="#e4ab4a" stroke={k.glanz ? "#fff06a" : "#8a5a14"} strokeWidth={k.glanz ? 3.5 : 2.5} />
              <text x={(B - 4) / 2} y="25" textAnchor="middle" fontSize={k.zahl.length > 6 ? 11 : 14} fontWeight="800" fill="#241500">{k.zahl}</text>
            </g></g>
          ) : <rect key={i} x={6 + i * B} y="8" width={B - 4} height="34" rx="4" fill="none" stroke="var(--line-strong)" strokeDasharray="5 5" strokeWidth="2" />;
        })}
      </svg>
    </div>
  );
}

const NAMEN: Record<number, string> = { 6: "M", 5: "HT", 4: "ZT", 3: "T", 2: "H", 1: "Z", 0: "E", [-1]: "z", [-2]: "h", [-3]: "t", [-4]: "zt", [-5]: "ht", [-6]: "m" };
const hoechste = (x: Dez) => x.e + String(Math.abs(x.m)).length - 1;

/** Stellenwerttafel: die Ziffern sind Klötze, die beim Rechnen mit Zehnerzahlen um Stellen rücken */
function Tafel({ wert, werte }: { wert: Dez; werte: Dez[] }) {
  const oben = Math.max(3, ...werte.map(hoechste)), unten = Math.min(-3, ...werte.map((w) => w.e));
  const n = oben - unten + 1;
  const ziffern = String(Math.abs(wert.m)).split("");
  const spalte = (stelle: number) => oben - stelle;
  // Nullen, die die Zahl braucht (zwischen Komma und Ziffern)
  const nullen: number[] = [];
  for (let s = 0; s < wert.e; s++) nullen.push(s);
  for (let s = hoechste(wert) + 1; s <= 0; s++) nullen.push(s);
  return (
    <div className="zm-tafel" role="img" aria-label={`Stellenwerttafel: ${dezText(wert)}`} style={{ ["--n" as string]: n }}>
      <div className="zm-koepfe">{Array.from({ length: n }, (_, i) => <span key={i} className={oben - i === 0 ? "einer" : ""}>{NAMEN[oben - i] ?? ""}</span>)}</div>
      <div className="zm-reihe">
        {ziffern.map((z, i) => <b key={i} style={{ left: `${(spalte(wert.e + ziffern.length - 1 - i) / n) * 100}%` }}>{z}</b>)}
        {nullen.map((s) => <b key={"n" + s} className="null" style={{ left: `${(spalte(s) / n) * 100}%` }}>0</b>)}
        <i className="zm-komma" style={{ left: `${((spalte(0) + 1) / n) * 100}%` }}>,</i>
      </div>
    </div>
  );
}

/** Zahnrad an einer belegten Station; dreht sich, während die Maschine läuft */
function Zahnrad() {
  return (
    <svg className="zm-rad" viewBox="-12 -12 24 24" aria-hidden="true">
      <g>{Array.from({ length: 8 }, (_, i) => <rect key={i} x="-2.2" y="-11" width="4.4" height="6" rx="1" transform={`rotate(${i * 45})`} />)}<circle r="7" /><circle r="2.8" className="nabe" /></g>
    </svg>
  );
}

function Maschine({ runde, r, liefere }: { runde: MaschinenRunde; r: Runden; liefere: (zahl: string, glanz: boolean) => void }) {
  const [plaetze, setPlaetze] = useState<(Baustein | null)[]>(runde.plaetze);
  const [eingabe, setEingabe] = useState("");
  /** wo die Kiste gerade steht: 0 = Eingang, 1… = Station, Zahl der Plätze + 1 = Zieltor */
  const [ort, setOrt] = useState(0);
  const [werte, setWerte] = useState<Dez[] | null>(null);
  const [schritt, setSchritt] = useState(0);
  const [ende, setEnde] = useState<"gut" | "rauch" | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  /** Fahrplan der Kiste: Schritte nacheinander, Antippen macht die restlichen schnell */
  const uhr = useRef<ReturnType<typeof setTimeout>>(undefined);
  const plan = useRef<{ ms: number; tu: () => void }[]>([]);
  const [schnell, setSchnell] = useState(false);
  const flott = useRef(false);
  useEffect(() => () => clearTimeout(uhr.current), []);
  const weiter = () => {
    const s = plan.current[0];
    if (!s) return;
    uhr.current = setTimeout(() => { plan.current.shift(); s.tu(); weiter(); }, wenigBewegung() ? 0 : flott.current ? Math.min(s.ms, 90) : s.ms);
  };
  const beschleunige = () => {
    if (!laeuft || flott.current) return;
    flott.current = true; setSchnell(true);
    clearTimeout(uhr.current); weiter();
  };
  /** Bauweisen, die schon geraucht haben: dieselbe kostet kein zweites Herz */
  const [verraucht, setVerraucht] = useState<string[]>([]);
  const x = runde.rueckwaerts ? leseDez(eingabe) : runde.eingang;
  /** letzte Kiste ist geliefert, der Lastwagen fährt ab */
  const [geliefert, setGeliefert] = useState(false);
  const gesperrt = r.wartet || r.vorbei || laeuft || geliefert;
  const fest = (i: number) => runde.plaetze[i] !== null;
  const kette = wirksam(plaetze, runde.klemmt);
  const belegt = plaetze.filter(Boolean).length;
  const bereit = (runde.luecken || runde.rueckwaerts) ? belegt === plaetze.length && x !== null : belegt > runde.plaetze.filter(Boolean).length;
  const bauweise = runde.rueckwaerts ? (x ? dezText(x) : "") : plaetze.map((p) => p?.text ?? "_").join(" ");
  const schonFalsch = verraucht.includes(bauweise);
  const zurueck = () => { setOrt(0); setWerte(null); setSchritt(0); setEnde(null); };

  const lege = (b: Baustein) => {
    if (gesperrt) return;
    const i = plaetze.findIndex((p, k) => p === null && !fest(k));
    if (i < 0) { r.info("Alle Plätze sind belegt. Tippe eine Station an, um sie zu leeren."); return; }
    klang("plopp");
    zurueck();
    setPlaetze(plaetze.map((p, k) => (k === i ? b : p)));
  };
  const nimm = (i: number) => {
    if (gesperrt || fest(i) || plaetze[i] === null) return;
    zurueck();
    setPlaetze(plaetze.map((p, k) => (k === i ? null : p)));
  };
  const rJetzt = useRef(r);
  rJetzt.current = r;
  const starte = () => {
    if (gesperrt || !bereit || !x || schonFalsch) return;
    const w = laufe(x, kette);
    const gut = dezGleich(w[w.length - 1], runde.ziel);
    setLaeuft(true); setWerte(w); setOrt(0); setSchritt(0); setEnde(null);
    flott.current = false; setSchnell(false);
    const fahrt: { ms: number; tu: () => void }[] = [];
    let k = 0;
    plaetze.forEach((p, i) => {
      if (!p) return;
      const mal = i === runde.klemmt ? 2 : 1;
      for (let m = 0; m < mal; m++) {
        const nr = ++k;
        fahrt.push({ ms: 420, tu: () => setOrt(i + 1) }, { ms: 430, tu: () => { setSchritt(nr); klang("plopp"); } });
      }
    });
    fahrt.push({ ms: 600, tu: () => setOrt(plaetze.length + 1) }, { ms: 430, tu: () => { setEnde(gut ? "gut" : "rauch"); klang(gut ? "fanfare" : "schade"); } });
    fahrt.push({ ms: 900, tu: () => {
      setLaeuft(false);
      if (!gut) { setVerraucht((v) => [...v, bauweise]); r.falsch(maschinenRueckmeldung({ ...runde, eingang: x }, kette, runde.rueckwaerts)); return; }
      const text = `Die Kiste passt. Unterwegs entstehen ${w.map(dezText).join(" → ")}.`;
      liefere(dezText(runde.ziel), verraucht.length === 0);
      if (r.runde + 1 < r.runden) { r.richtig(text); return; }
      setGeliefert(true);
      r.info(`${text} Der Lastwagen ist voll und fährt los!`);
      flott.current = false;
      plan.current.push({ ms: 2600, tu: () => rJetzt.current.richtig(text) });
    } });
    plan.current = fahrt;
    weiter();
  };

  const jetzt: Dez | null = werte ? werte[schritt] : x;
  const spalten = plaetze.length + 2;
  return (
    <>
      <Auftrag angaben={runde.klemmt !== undefined ? "Achtung, eine Station klemmt: Sie rechnet zweimal hintereinander." : runde.rueckwaerts || runde.luecken ? undefined : runde.plaetze.some(Boolean) ? "Eine Station ist festgeschraubt. Lege höchstens 2 dazu." : `Höchstens ${runde.max} Stationen.`}>
        {runde.rueckwaerts ? "Welche Zahl muss in die Maschine, damit das Ziel herauskommt?" : runde.luecken ? "Baue die fehlenden Stationen ein, damit die Kiste ins Zieltor passt." : "Baue die Maschine: Aus dem Eingang soll das Ziel werden."}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className={"zm-halle" + (ende ? " " + ende : "") + (laeuft ? " laeuft" : "") + (schnell ? " schnell" : "")} onClick={beschleunige}>
        {jetzt ? <Tafel wert={jetzt} werte={werte ?? [jetzt, runde.ziel]} /> : <Tafel wert={runde.ziel} werte={[runde.ziel]} />}
        {laeuft && !schnell && <p className="zm-hinweis">Tippe auf die Halle, dann fährt die Kiste schneller.</p>}
        {!jetzt && <p className="zm-hinweis">Auf der Tafel steht noch das Ziel.</p>}
        <div className="zm-strecke" style={{ ["--s" as string]: spalten }}>
          <div className="zm-ende eingang"><span>Eingang</span><strong>{runde.rueckwaerts ? eingabe || "?" : dezText(runde.eingang)}</strong></div>
          {plaetze.map((p, i) => (
            <button key={i} type="button" className={"zm-station" + (p ? " belegt" : "") + (fest(i) ? " fest" : "") + (ort === i + 1 ? " aktiv" : "") + (runde.klemmt === i ? " klemmt" : "")}
              onClick={() => nimm(i)} aria-label={p ? `Station ${i + 1}: ${p.text}${fest(i) ? ", fest" : ", antippen zum Entfernen"}` : `Station ${i + 1}: leer`} aria-disabled={gesperrt || fest(i)}>
              {p && <Zahnrad />}
              <span className="zm-op">{p ? p.text : "?"}</span>
              {runde.klemmt === i && <span className="zm-klemmt">klemmt: 2 mal</span>}
            </button>
          ))}
          <div className="zm-ende ziel"><span>Zieltor</span><strong>{dezText(runde.ziel)}</strong></div>
          <div className="zm-band" aria-hidden="true" />
          {werte && (
            <div className="zm-kiste" style={{ left: `calc(${((ort + 0.5) / spalten) * 100}%)` }} aria-hidden="true">{dezText(werte[schritt])}</div>
          )}
          {ende === "rauch" && <div className="zm-rauch" aria-hidden="true"><i /><i /><i /></div>}
        </div>
      </div>
      {runde.rueckwaerts
        ? <Ziffernfeld wert={eingabe} onWert={(w) => { zurueck(); setEingabe(w); }} onFertig={starte} gesperrt={gesperrt} max={9} knopf="Maschine starten" komma nochGesperrt={schonFalsch} />
        : <>
          <div className="zm-vorrat" role="group" aria-label="Bausteine">
            {runde.palette.map((b) => <button key={b.id} type="button" className="zm-baustein" onClick={() => lege(b)} disabled={gesperrt}>{b.text}</button>)}
          </div>
          <Knopfleiste>
            <button type="button" className="button primary" onClick={starte} disabled={gesperrt || !bereit || schonFalsch}><Play size={18} aria-hidden="true" /> {schonFalsch ? "Ändere erst eine Station" : "Maschine starten"}</button>
          </Knopfleiste>
        </>}
    </>
  );
}
