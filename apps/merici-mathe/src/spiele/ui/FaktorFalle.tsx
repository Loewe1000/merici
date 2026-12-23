// Faktor-Falle (Kl. 11 · Kap. 3), Oberfläche. Logik: ../faktor-falle.ts. Das Schloss zeigt f(x). Das Kind setzt Karten aus der
// Leiste in die Zerlegung (antippen), testet mit dem Einsetz-Rechner Stellen und dreht den Schlüssel. Kein Ziehen nötig.
import { useMemo, useState } from "react";
import { Eraser, KeyRound, Lock, LockOpen, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zahl, zufall, type Runden } from "./runden";
import { auswerten, baueRunden, leseBruch, faktorTex, polyTex, produkt, urteil, zerlegungTex, type FRunde, type Faktor, type Stufe } from "../faktor-falle";
import "./faktor-falle.css";

const RUNDEN: Record<Stufe, number> = { 1: 3, 2: 3, 3: 3 };
const FEHLER: Record<Stufe, number> = { 1: 3, 2: 4, 3: 3 };

function Schloss({ runde, r }: { runde: FRunde; r: Runden }) {
  const [plaetze, setPlaetze] = useState<(Faktor | null)[]>(() => Array(runde.grad).fill(null));
  const [xText, setXText] = useState("");
  const [rechnungen, setRechnungen] = useState<string[]>([]);
  const [offen, setOffen] = useState(false);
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
      r.richtig(`Das Schloss springt auf. $f(x) = ${zerlegungTex(gesetzt)}$`);
    } else {
      // beim letzten Fehler die Zerlegung zeigen, sonst bleibt das Schloss für immer ein Rätsel
      r.falsch(r.fehler >= r.fehlerMax ? `${u.text} Die Zerlegung war $f(x) = ${zerlegungTex(runde.loesung)}$` : u.text);
    }
  };

  const rechne = () => {
    const x = leseBruch(xText);
    if (x === null) { r.info("Tippe eine Zahl ein, zum Beispiel 2, −1,5 oder 2/3."); return; }
    const y = auswerten(runde.schloss, x);
    const rund = (v: number) => zahl(Math.round(v * 1000) / 1000);
    const wert = Math.abs(y) < 1e-6 ? 0 : y;
    const neu = `$f(${rund(x)}) = ${rund(wert)}$${wert === 0 ? " (Nullstelle)" : ""}`;
    setRechnungen((alt) => [neu, ...alt.filter((z) => z !== neu)].slice(0, 8));
  };
  const strich = () => setXText((t) => (t.includes("/") ? t : t.trim() + "/"));
  const vorzeichen =() => setXText((t) => (t.trim().startsWith("-") || t.trim().startsWith("−") ? t.trim().slice(1) : "−" + t.trim()));

  const vorschau = runde.vorschau && voll ? zahl(produkt(gesetzt)[0]) : null;

  return (
    <div className="fkf">
      <RundenKopf r={r} />
      <Auftrag angaben={`Setze ${runde.grad} Karten in die Zeile. Eine Karte darf mehrmals stehen.`} kennzahl={vorschau ? <span>Absolutglied deiner Karten: <strong>{vorschau}</strong></span> : undefined}>Zerlege f(x) in Linearfaktoren.</Auftrag>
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

      <div className="fkf-rechner">
        <span className="fkf-rechner-titel">Einsetz-Rechner</span>
        <label className="fkf-x"><RichText text="$f($" />
          <input type="text" inputMode="decimal" autoComplete="off" value={xText} aria-label="x einsetzen" disabled={aus}
            onChange={(e) => setXText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") rechne(); }} />
          <RichText text="$)$" />
        </label>
        <button type="button" className="button fkf-rechne" disabled={aus} aria-label="Vorzeichen wechseln" onClick={vorzeichen}>±</button>
        <button type="button" className="button fkf-rechne" disabled={aus} aria-label="Bruchstrich einfügen" onClick={strich}>/</button>
        <button type="button" className="button fkf-rechne" disabled={aus} onClick={rechne}>Ausrechnen</button>
        <span className="fkf-ergebnis" aria-live="polite">{rechnungen.map((z) => <span key={z} className="fkf-probe"><RichText text={z} /></span>)}</span>
      </div>
      <Knopfleiste>
        <button type="button" className="button" disabled={aus || gesetzt.length === 0} onClick={() => setPlaetze(Array(runde.grad).fill(null))}><Eraser size={18} aria-hidden="true" /> Alles leeren</button>
        <button type="button" className="button primary" disabled={aus || !voll} onClick={drehen}><KeyRound size={20} aria-hidden="true" /> Schlüssel drehen</button>
      </Knopfleiste>
    </div>
  );
}

export function FaktorFalle({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => baueRunden(stufe as Stufe, RUNDEN[stufe as Stufe], zufall()), [stufe]);
  const r = useRunden({ runden: runden.length, fehler: FEHLER[stufe as Stufe], onFertig, pause: 2600 });
  return <Schloss key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} />;
}
