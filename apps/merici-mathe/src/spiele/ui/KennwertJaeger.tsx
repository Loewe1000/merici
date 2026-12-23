// Kennwert-Jäger (Oberfläche). Regeln: ../kennwerte.ts. Säulen antippen oder ziehen, Plus und Minus für kleine Schritte, die
// Lämpchen zeigen, welche Zielkennwerte schon stimmen. Ab Stufe 2 erst nach „Prüfen“, in Stufe 2 dann auch mit den eigenen Zahlen.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownAZ, Check, Minus, Plus, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { erfuellt, kennwert, kennwertRunde, NAMEN, pruefMeldung, type KennwertRunde, type Ziel } from "../kennwerte";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zahl, zufall, type Runden } from "./runden";
import "./kennwert-jaeger.css";

export function KennwertJaeger({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.kennwert, fehler: stufe === 1 ? 0 : 4, onFertig, pause: 1800 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => kennwertRunde(stufe, rnd.current), [stufe, r.runde]);
  return (
    <div className="kj">
      <RundenKopf r={r} />
      <Saeulen key={r.runde} runde={runde} r={r} />
    </div>
  );
}

const zeigeKennwert = (art: Ziel["art"], w: readonly number[]) => { const k = kennwert(art, w); return k === null ? "keiner" : zahl(Math.round(k * 100) / 100); };

function Saeulen({ runde, r }: { runde: KennwertRunde; r: Runden }) {
  const [werte, setWerte] = useState<number[]>(runde.start);
  const [geprueft, setGeprueft] = useState<boolean[] | null>(null);
  /** seit dem letzten Prüfen (oder dem Start) etwas geändert? Sonst bringt Prüfen nichts Neues. */
  const [geaendert, setGeaendert] = useState(false);
  const gesperrt = r.wartet || r.vorbei;
  const ok = erfuellt(runde.ziele, werte);
  const alle = ok.every(Boolean);
  /** Finger auf einer Säule: Startpunkt und ob schon gezogen wird */
  const druck = useRef<{ x: number; y: number; zieht: boolean } | null>(null);

  const setze = (i: number, v: number) => {
    if (gesperrt) return;
    const w = Math.max(0, Math.min(runde.max, v));
    if (w === werte[i]) return;
    setGeprueft(null);
    setGeaendert(true);
    setWerte((alt) => alt.map((x, k) => (k === i ? w : x)));
  };
  // Stufe 1 und 2: sobald alle Lämpchen leuchten, ist die Runde geschafft
  useEffect(() => {
    if (runde.live && alle && !r.wartet && !r.vorbei) r.richtig("Alle Lämpchen leuchten! Der Datensatz stimmt.");
  }, [alle]);

  const aufHoehe = (i: number, e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const anteil = 1 - (e.clientY - box.top) / box.height;
    setze(i, Math.round(anteil * runde.max));
  };
  const pruefen = () => {
    if (gesperrt) return;
    setGeprueft(ok);
    setGeaendert(false);
    if (alle) r.richtig("Alle Kennwerte stimmen! Der Datensatz passt.");
    else r.falsch(pruefMeldung(runde.ziele, werte));
  };
  const mittel = werte.reduce((a, b) => a + b, 0) / werte.length;
  const zielMittel = runde.ziele.find((z) => z.art === "mittel")?.wert;

  return (
    <>
      <Auftrag>{runde.live ? `Stelle die ${runde.anzahl} Säulen so ein, dass alle Lämpchen leuchten.` : `Stelle die ${runde.anzahl} Säulen so ein, dass die Kennwerte stimmen. Dann tippe auf „Prüfen“.`}</Auftrag>
      <Rueckmeldung r={r} />
      <ul className="kj-ziele" aria-label="Zielkennwerte">
        {runde.ziele.map((z, i) => {
          // vor der ersten Änderung bleiben die Lämpchen neutral, ein rotes Kreuz sähe wie ein Fehler aus
          const gut = runde.live ? (ok[i] ? true : geaendert ? false : undefined) : geprueft?.[i];
          return (
            <li key={z.art} className={"kj-ziel" + (gut === true ? " gut" : gut === false ? " schlecht" : "")}>
              <span className="kj-lampe" aria-hidden="true">{gut === true ? <Check size={16} /> : gut === false ? <X size={16} /> : null}</span>
              <span className="kj-name">{NAMEN[z.art]}</span>
              <span className="kj-wert">Ziel <strong>{zahl(z.wert)}</strong>{(runde.live || (runde.werteNachPruefen && geprueft)) && <> · deine Säulen <strong>{zeigeKennwert(z.art, werte)}</strong></>}</span>
              <span className="sr-only">{gut === true ? "stimmt" : gut === false ? "stimmt noch nicht" : "noch nicht geprüft"}</span>
            </li>
          );
        })}
      </ul>
      <div className="kj-feld" style={{ ["--n" as string]: runde.anzahl }}>
        <div className="kj-reihe plus">
          {werte.map((w, i) => <button key={i} type="button" className="kj-knopf" onClick={() => setze(i, w + 1)} disabled={gesperrt || w >= runde.max} aria-label={`Säule ${i + 1} um 1 erhöhen`}><Plus size={20} aria-hidden="true" /></button>)}
        </div>
        <div className="kj-reihe spuren">
          {werte.map((w, i) => (
            <div key={i} className="kj-spur" role="slider" aria-label={`Säule ${i + 1}`} aria-valuemin={0} aria-valuemax={runde.max} aria-valuenow={w} tabIndex={0}
              onPointerDown={(e) => { druck.current = { x: e.clientX, y: e.clientY, zieht: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => { const d = druck.current; if (gesperrt || !d) return; if (!d.zieht && Math.abs(e.clientY - d.y) <= 12) return; d.zieht = true; aufHoehe(i, e); }}
              onPointerUp={(e) => { const d = druck.current; druck.current = null; if (gesperrt || !d || (!d.zieht && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12)) return; aufHoehe(i, e); }}
              onPointerCancel={() => { druck.current = null; }}
              onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); setze(i, w + 1); } else if (e.key === "ArrowDown") { e.preventDefault(); setze(i, w - 1); } }}>
              <div className="kj-saeule" style={{ height: `${(w / runde.max) * 100}%` }} />
              <span className="kj-zahl">{w}</span>
            </div>
          ))}
          {runde.live && zielMittel !== undefined && <>
            <div className="kj-linie ziel" style={{ bottom: `${(zielMittel / runde.max) * 100}%` }} aria-hidden="true" />
            <div className="kj-linie jetzt" style={{ bottom: `${(mittel / runde.max) * 100}%` }} aria-hidden="true" />
          </>}
        </div>
        <div className="kj-reihe minus">
          {werte.map((w, i) => <button key={i} type="button" className="kj-knopf" onClick={() => setze(i, w - 1)} disabled={gesperrt || w <= 0} aria-label={`Säule ${i + 1} um 1 verringern`}><Minus size={20} aria-hidden="true" /></button>)}
        </div>
      </div>
      {runde.live && zielMittel !== undefined && <p className="kj-legende">Gestrichelt ist der Ziel-Mittelwert, durchgezogen dein Mittelwert.</p>}
      <Knopfleiste>
        <button type="button" className="button" onClick={() => { const neu = [...werte].sort((a, b) => a - b); setGeprueft(null); if (neu.some((x, i) => x !== werte[i])) setGeaendert(true); setWerte(neu); }} disabled={gesperrt}><ArrowDownAZ size={18} aria-hidden="true" /> Der Größe nach ordnen</button>
        {!runde.live && <button type="button" className="button primary" onClick={pruefen} disabled={gesperrt || !geaendert}>Prüfen</button>}
      </Knopfleiste>
    </>
  );
}
