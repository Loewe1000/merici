// Faktor-Falle (Kl. 11 · Kap. 3), Oberfläche. Logik: ../faktor-falle.ts. Das Schloss zeigt f(x). Das Kind setzt Karten aus der
// Leiste in die Zerlegung (antippen), testet mit dem Einsetz-Rechner Stellen und dreht den Schlüssel. Kein Ziehen nötig.
import { useMemo, useRef, useState } from "react";
import { Eraser, KeyRound, Lock, LockOpen, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zahl, zufall, type Runden } from "./runden";
import { auswerten, baueRunden, leseBruch, faktorTex, nullstelle, polyTex, produkt, urteil, zerlegungTex, type FRunde, type Faktor, type Stufe } from "../faktor-falle";
import "./faktor-falle.css";

const RUNDEN: Record<Stufe, number> = { 1: 3, 2: 3, 3: 3 };
const FEHLER: Record<Stufe, number> = { 1: 3, 2: 4, 3: 3 };

interface Echo { x: number; y: number }
const SONAR = Array.from({ length: 21 }, (_, i) => -5 + i / 2);
const kurz = (v: number) => zahl(Math.round(v * 1000) / 1000);
const MITTE = 55;
const PX = (x: number) => 320 + x * 58;

/** Der Graph maßstäblich (linear): der Bereich um die Nullstellen füllt die Höhe, was weiter hinausläuft, wird am Rand abgeschnitten */
function graphBild(runde: FRunde) {
  const nst = runde.loesung.map(nullstelle);
  const von = Math.min(...nst) - 0.35, bis = Math.max(...nst) + 0.35;
  let max = 0;
  for (let i = 0; i <= 200; i++) max = Math.max(max, Math.abs(auswerten(runde.schloss, von + ((bis - von) * i) / 200)));
  const Y = (y: number) => MITTE - (y / (max || 1)) * 46;
  // weit außerhalb liegende Werte nur so weit begrenzen, dass die Richtung stimmt: abgeschnitten wird vom Rahmen
  const d = Array.from({ length: 501 }, (_, i) => -5 + i / 50).map((x, i) =>
    (i ? "L" : "M") + PX(x).toFixed(1) + " " + Math.max(-600, Math.min(700, Y(auswerten(runde.schloss, x)))).toFixed(1)).join(" ");
  return { Y, d };
}

const sterneFuer = (proben: number, grad: number) => (proben <= grad ? 3 : proben <= grad + 3 ? 2 : 1);

/** x-Achse als Sonar (die Tasten darunter messen f(x), Nullstellen leuchten) und Tresortür mit einem Zahnrad je Faktor.
 *  Vor dem Öffnen sind die Höhen gestaucht (nur Vorzeichen und grobe Größe), danach zeigt der Graph f maßstäblich. */
function Tresor({ runde, gesetzt, offen, echos, aus, probe }: { runde: FRunde; gesetzt: (Faktor | null)[]; offen: boolean; echos: Echo[]; aus: boolean; probe: (x: number) => void }) {
  const skala = Math.max(1, ...echos.map((e) => Math.abs(e.y)));
  // gestauchte Höhe: kleine und große Werte bleiben sichtbar, das Vorzeichen zählt
  const gestaucht = (y: number) => MITTE - Math.sign(y) * Math.pow(Math.abs(y) / skala, 0.45) * 34;
  const g = graphBild(runde);
  const Y = offen ? g.Y : gestaucht;
  const taste = (x: number) => {
    const null0 = echos.some((e) => e.x === x && e.y === 0);
    return (
      <button key={x} type="button" className={"fkf-taste" + (null0 ? " null" : echos.some((e) => e.x === x) ? " gemessen" : "")} disabled={aus} aria-label={`x = ${kurz(x)} messen`} onClick={() => probe(x)}>{kurz(x)}</button>
    );
  };
  return (
    <div className="fkf-sonar">
      <div className="fkf-bild">
      <svg viewBox="0 0 640 118" className="fkf-svg" role="img" aria-label={offen ? "Der Graph von f" : "Sonar mit den gemessenen Stellen"}>
        <defs><clipPath id="fkf-schnitt"><rect x={0} y={0} width={640} height={118} /></clipPath></defs>
        <line x1={14} x2={626} y1={MITTE} y2={MITTE} className="achse" />
        {SONAR.filter(Number.isInteger).map((x) => <g key={x}><line x1={PX(x)} x2={PX(x)} y1={MITTE - 4} y2={MITTE + 4} className="achse" /><text x={PX(x)} y={114} textAnchor="middle" className="skala">{kurz(x)}</text></g>)}
        <g clipPath="url(#fkf-schnitt)">
        {offen && <path d={g.d} className="kurve" pathLength={1} />}
        {echos.map((e) => {
          const null0 = e.y === 0;
          const y = Y(e.y);
          if (y < 2 || y > 104) return null;
          return (
            <g key={e.x} className={"echo" + (null0 ? " null" : "")}>
              <line x1={PX(e.x)} x2={PX(e.x)} y1={MITTE} y2={y} />
              <circle cx={PX(e.x)} cy={y} r={null0 ? 8 : 5} />
              <text x={PX(e.x)} y={e.y >= 0 ? Math.max(13, y - 9) : Math.min(100, y + 17)} textAnchor="middle">{null0 ? "0" : kurz(e.y)}</text>
            </g>
          );
        })}
        </g>
      </svg>
      </div>
      <svg viewBox="0 0 150 150" className={"fkf-tuer" + (offen ? " offen" : "")} role="img" aria-label={offen ? "Der Tresor ist offen" : "Der Tresor ist zu"}>
        <rect x={6} y={6} width={138} height={138} rx={14} className="rahmen" />
        <rect x={20} y={20} width={110} height={110} rx={8} className="innen" />
        <path d="M75 46 L100 68 L75 108 L50 68 Z M50 68 H100 M62 57 L75 108 L88 57" className="juwel" />
        <g className="blatt">
          <rect x={18} y={18} width={114} height={114} rx={10} className="stahl" />
          {gesetzt.map((f, i) => {
            const w = (i / gesetzt.length) * 2 * Math.PI - Math.PI / 2;
            return (
              <g key={i} transform={`translate(${75 + Math.cos(w) * 30} ${75 + Math.sin(w) * 30})`}>
                <g className={"zahnrad" + (f ? " ein" : "")}>
                  <circle r={19} className="zaehne" />
                  <circle r={13} />
                  <path d="M-13 0 H13 M0 -13 V13" />
                </g>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="fkf-tasten" role="group" aria-label="Sonar: Stelle antippen, um f(x) zu messen">
        <div className="fkf-reihe">{SONAR.filter(Number.isInteger).map(taste)}</div>
        <div className="fkf-reihe halb">{SONAR.filter((x) => !Number.isInteger(x)).map(taste)}</div>
      </div>
    </div>
  );
}

function Schloss({ runde, r, sterne, onSterne }: { runde: FRunde; r: Runden; sterne: number; onSterne: (n: number) => void }) {
  const [plaetze, setPlaetze] = useState<(Faktor | null)[]>(() => Array(runde.grad).fill(null));
  const [xText, setXText] = useState("");
  const [echos, setEchos] = useState<Echo[]>([]);
  const tuer = useRef<HTMLDivElement>(null);
  const [offen, setOffen] = useState(false);
  const [andere, setAndere] = useState(false);
  const aus = r.wartet || r.vorbei;
  const gesetzt = plaetze.filter((p): p is Faktor => p !== null);
  const voll = gesetzt.length === runde.grad;

  const setzen = (f: Faktor) => {
    if (aus) return;
    const i = plaetze.findIndex((p) => p === null);
    if (i < 0) return;
    setPlaetze((ps) => ps.map((p, j) => (j === i ? f : p)));
  };
  const leeren = (i: number) => { if (!aus) setPlaetze((ps) => ps.map((p, j) => (j === i ? null : p))); };

  const drehen = () => {
    if (aus || !voll) return;
    const u = urteil(runde, gesetzt);
    if (u.ok) {
      setOffen(true);
      const n = sterneFuer(echos.length, runde.grad);
      onSterne(n);
      klang("treffer");
      if (tuer.current) funken(tuer.current, { anzahl: 26, weite: 130 });
      r.richtig(`Der Tresor springt auf! ${"★".repeat(n)} mit ${echos.length} ${echos.length === 1 ? "Messung" : "Messungen"}. $f(x) = ${zerlegungTex(gesetzt)}$`);
    } else {
      // beim letzten Fehler die Zerlegung zeigen, sonst bleibt das Schloss für immer ein Rätsel
      r.falsch(r.fehler >= r.fehlerMax ? `${u.text} Die Zerlegung war $f(x) = ${zerlegungTex(runde.loesung)}$` : u.text);
    }
  };

  const miss = (x: number) => {
    if (aus) return;
    if (!echos.some((e) => e.x === x)) klang("plopp");
    const wert = auswerten(runde.schloss, x);
    const y = Math.abs(wert) < 1e-6 ? 0 : wert;
    setEchos((alt) => [...alt.filter((e) => e.x !== x), { x, y }]);
    r.info(`$f(${kurz(x)}) = ${kurz(y)}$${y === 0 ? ". Eine Nullstelle! Welcher Faktor wird dort null?" : ""}`);
  };
  const rechne = () => {
    const x = leseBruch(xText);
    if (x === null) { r.info("Tippe eine Zahl ein, zum Beispiel 2, −1,5 oder 2/3."); return; }
    miss(x);
  };
  const strich = () => setXText((t) => (t.includes("/") ? t : t.trim() + "/"));
  const vorzeichen =() => setXText((t) => (t.trim().startsWith("-") || t.trim().startsWith("−") ? t.trim().slice(1) : "−" + t.trim()));

  const vorschau = runde.vorschau && voll ? zahl(produkt(gesetzt)[0]) : null;

  return (
    <div className="fkf">
      <RundenKopf r={r} />
      <Auftrag
        angaben={`Setze ${runde.grad} Karten in die Zeile, eine darf mehrmals stehen. Wenige Messungen bringen mehr Sterne.`}
        kennzahl={<span>★ <strong>{sterne}</strong>{vorschau ? <> · Absolutglied: <strong>{vorschau}</strong></> : null}</span>}
      >Knacke den Tresor: Zerlege f(x) in Linearfaktoren.</Auftrag>
      <Rueckmeldung r={r} />
      <div className={"fkf-schloss" + (offen ? " offen" : "")}>
        {offen ? <LockOpen size={34} aria-hidden="true" /> : <Lock size={34} aria-hidden="true" />}
        <RichText text={`$f(x) = ${polyTex(runde.schloss)}$`} />
      </div>

      <div className="fkf-zeile" role="group" aria-label="Zerlegung">
        <span className="fkf-gleich"><RichText text="$f(x) =$" /></span>
        {plaetze.map((p, i) => (
          <button key={i} type="button" className={"fkf-platz" + (p ? " voll" : "")} disabled={aus || !p} onClick={() => leeren(i)} aria-label={p ? `Platz ${i + 1}: ${faktorTex(p)} entfernen` : `Platz ${i + 1} frei`}>
            {p ? <RichText text={`$${faktorTex(p)}$`} /> : <span className="fkf-leer">{i + 1}</span>}
            {p && <X size={14} className="fkf-weg" aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className="fkf-leiste" role="group" aria-label="Linearfaktoren">
        {runde.karten.map((f, i) => (
          <button key={i} type="button" className="button fkf-karte" disabled={aus || voll} onClick={() => setzen(f)}>
            <RichText text={`$${faktorTex(f)}$`} />
          </button>
        ))}
      </div>

      <div ref={tuer}><Tresor runde={runde} gesetzt={plaetze} offen={offen} echos={echos} aus={aus} probe={miss} /></div>
      {andere && <div className="fkf-rechner">
        <span className="fkf-rechner-titel">Andere Stelle messen</span>
        <label className="fkf-x"><RichText text="$f($" />
          <input type="text" inputMode="decimal" autoComplete="off" value={xText} aria-label="x einsetzen" disabled={aus}
            onChange={(e) => setXText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") rechne(); }} />
          <RichText text="$)$" />
        </label>
        <button type="button" className="button fkf-rechne" disabled={aus} aria-label="Vorzeichen wechseln" onClick={vorzeichen}>±</button>
        <button type="button" className="button fkf-rechne" disabled={aus} aria-label="Bruchstrich einfügen" onClick={strich}>/</button>
        <button type="button" className="button fkf-rechne" disabled={aus} onClick={rechne}>Messen</button>
      </div>}
      <Knopfleiste>
        <button type="button" className="button" disabled={aus || gesetzt.length === 0} onClick={() => setPlaetze(Array(runde.grad).fill(null))}><Eraser size={18} aria-hidden="true" /> Alles leeren</button>
        <button type="button" className="button" aria-expanded={andere} disabled={aus} onClick={() => setAndere((a) => !a)}>Andere Stelle</button>
        <button type="button" className="button primary" disabled={aus || !voll} onClick={drehen}><KeyRound size={20} aria-hidden="true" /> Schlüssel drehen</button>
      </Knopfleiste>
    </div>
  );
}

export function FaktorFalle({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => baueRunden(stufe as Stufe, RUNDEN[stufe as Stufe], zufall()), [stufe]);
  const r = useRunden({ runden: runden.length, fehler: FEHLER[stufe as Stufe], onFertig, pause: 3400 });
  const [sterne, setSterne] = useState(0);
  return <Schloss key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} sterne={sterne} onSterne={(n) => setSterne((x) => x + n)} />;
}
