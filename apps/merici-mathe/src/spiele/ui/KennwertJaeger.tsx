// Kennwert-Jäger (Oberfläche). Regeln: ../kennwerte.ts.
// Welt: eine Lichtshow. Die Säulen sind Klotztürme auf der Bühne (antippen, ziehen oder Plus und Minus). Stimmen alle Kennwerte,
// startet die Show. In Stufe 1 sieht man das Ausgleichen: Orange Klötze über dem Mittelwert passen genau in die Lücken darunter.
// Ab Stufe 2 klemmt in späteren Runden eine Säule, sie lässt sich nicht verstellen.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownAZ, Check, Lock, Minus, Plus, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { erfuellt, kennwert, kennwertRunde, NAMEN, pruefMeldung, type KennwertRunde, type Ziel } from "../kennwerte";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zahl, zufall, type Runden } from "./runden";
import { useSpaeter } from "./a1-teile";
import "./kennwert-jaeger.css";

export function KennwertJaeger({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.kennwert, fehler: stufe === 1 ? 0 : 4, onFertig, pause: 1800 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => kennwertRunde(stufe, rnd.current), [stufe, r.runde]);
  return (
    <div className="kj">
      <RundenKopf r={r} />
      <Saeulen key={r.runde} runde={runde} r={r} klemmt={stufe > 1 && r.runde >= 2} />
    </div>
  );
}

const zeigeKennwert = (art: Ziel["art"], w: readonly number[]) => { const k = kennwert(art, w); return k === null ? "keiner" : zahl(Math.round(k * 100) / 100); };

/** Startwerte; mit klemmender Säule steht diese auf einem Wert des Beispiels, die Aufgabe bleibt also lösbar */
function beginn(runde: KennwertRunde, klemmt: boolean): { werte: number[]; fest: number } {
  if (klemmt) {
    const fest = Math.floor(runde.anzahl / 2);
    const werte = runde.start.map((w, i) => (i === fest ? runde.beispiel[i] : w));
    if (!erfuellt(runde.ziele, werte).every(Boolean)) return { werte, fest };
  }
  return { werte: runde.start, fest: -1 };
}

function Saeulen({ runde, r, klemmt }: { runde: KennwertRunde; r: Runden; klemmt: boolean }) {
  const [{ werte: start, fest }] = useState(() => beginn(runde, klemmt));
  const [werte, setWerte] = useState<number[]>(start);
  const [geprueft, setGeprueft] = useState<boolean[] | null>(null);
  /** seit dem letzten Prüfen (oder dem Start) etwas geändert? Sonst bringt Prüfen nichts Neues. */
  const [geaendert, setGeaendert] = useState(false);
  const [show, setShow] = useState(false);
  const spaeter = useSpaeter();
  const gesperrt = r.wartet || r.vorbei || show;
  const ok = erfuellt(runde.ziele, werte);
  const alle = ok.every(Boolean);
  /** Finger auf einer Säule: Startpunkt und ob schon gezogen wird */
  const druck = useRef<{ x: number; y: number; zieht: boolean } | null>(null);

  const setze = (i: number, v: number) => {
    if (gesperrt || i === fest) return;
    const w = Math.max(0, Math.min(runde.max, v));
    if (w === werte[i]) return;
    setGeprueft(null);
    setGeaendert(true);
    setWerte((alt) => alt.map((x, k) => (k === i ? w : x)));
  };
  const starteShow = (text: string) => {
    setShow(true);
    klang("fanfare");
    spaeter(1800, () => r.richtig(text));
  };
  // Stufe 1: sobald alle Lämpchen leuchten, ist die Runde geschafft
  useEffect(() => {
    if (runde.live && alle && !r.wartet && !r.vorbei && !show) starteShow("Alle Lampen leuchten, die Show läuft! Der Datensatz stimmt.");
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
    if (alle) starteShow("Alle Kennwerte stimmen, die Show läuft!");
    else r.falsch(pruefMeldung(runde.ziele, werte));
  };
  const mittel = werte.reduce((a, b) => a + b, 0) / werte.length;
  const zielMittel = runde.ziele.find((z) => z.art === "mittel")?.wert;
  const ausgleich = runde.live || show;

  return (
    <>
      <Auftrag angaben={fest >= 0 ? "Eine Säule klemmt. Sie bleibt, wie sie ist." : undefined}>
        {runde.live ? `Stelle die ${runde.anzahl} Säulen so ein, dass alle Lampen leuchten.` : `Stelle die ${runde.anzahl} Säulen so ein, dass die Kennwerte stimmen. Dann tippe auf „Prüfen“.`}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="kj-zwei">
        <div className={"kj-buehne" + (show ? " show" : "")} style={{ ["--n" as string]: runde.anzahl, ["--max" as string]: runde.max }}>
          {show && <div className="kj-strahler" aria-hidden="true"><i /><i /><i /><i /></div>}
          <div className="kj-reihe plus">
            {werte.map((w, i) => <button key={i} type="button" className="kj-knopf" onClick={() => setze(i, w + 1)} disabled={gesperrt || i === fest || w >= runde.max} aria-label={`Säule ${i + 1} um 1 erhöhen`}><Plus size={20} aria-hidden="true" /></button>)}
          </div>
          <div className="kj-reihe spuren">
            {werte.map((w, i) => (
              <div key={i} className={"kj-spur" + (i === fest ? " fest" : "")} role="slider" aria-label={`Säule ${i + 1}${i === fest ? ", klemmt" : ""}`} aria-valuemin={0} aria-valuemax={runde.max} aria-valuenow={w} tabIndex={0}
                onPointerDown={(e) => { druck.current = { x: e.clientX, y: e.clientY, zieht: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
                onPointerMove={(e) => { const d = druck.current; if (gesperrt || !d) return; if (!d.zieht && Math.abs(e.clientY - d.y) <= 12) return; d.zieht = true; aufHoehe(i, e); }}
                onPointerUp={(e) => { const d = druck.current; druck.current = null; if (gesperrt || !d || (!d.zieht && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12)) return; aufHoehe(i, e); }}
                onPointerCancel={() => { druck.current = null; }}
                onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); setze(i, w + 1); } else if (e.key === "ArrowDown") { e.preventDefault(); setze(i, w - 1); } }}>
                <div className={"kj-saeule f" + (i % 7)} style={{ height: `${(w / runde.max) * 100}%` }} />
                {ausgleich && w > mittel && <div className="kj-ueber" style={{ bottom: `${(mittel / runde.max) * 100}%`, height: `${((w - mittel) / runde.max) * 100}%` }} />}
                {ausgleich && w < mittel && <div className="kj-luecke" style={{ bottom: `${(w / runde.max) * 100}%`, height: `${((mittel - w) / runde.max) * 100}%` }} />}
                <span className="kj-zahl">{i === fest && <Lock size={14} aria-hidden="true" />}{w}</span>
              </div>
            ))}
            {ausgleich && zielMittel !== undefined && <>
              <div className="kj-linie ziel" style={{ bottom: `${(zielMittel / runde.max) * 100}%` }} aria-hidden="true" />
              <div className="kj-linie jetzt" style={{ bottom: `${(mittel / runde.max) * 100}%` }} aria-hidden="true" />
            </>}
          </div>
          <div className="kj-reihe minus">
            {werte.map((w, i) => <button key={i} type="button" className="kj-knopf" onClick={() => setze(i, w - 1)} disabled={gesperrt || i === fest || w <= 0} aria-label={`Säule ${i + 1} um 1 verringern`}><Minus size={20} aria-hidden="true" /></button>)}
          </div>
        </div>
        <div className="kj-seite">
          <ul className="kj-ziele" aria-label="Zielkennwerte">
            {runde.ziele.map((z, i) => {
              // vor der ersten Änderung bleiben die Lampen neutral, ein rotes Kreuz sähe wie ein Fehler aus
              const gut = show ? true : runde.live ? (ok[i] ? true : geaendert ? false : undefined) : geprueft?.[i];
              return (
                <li key={z.art} className={"kj-ziel" + (gut === true ? " gut" : gut === false ? " schlecht" : "")}>
                  <span className="kj-lampe" aria-hidden="true">{gut === true ? <Check size={20} /> : gut === false ? <X size={20} /> : null}</span>
                  <span className="kj-name">{NAMEN[z.art]}</span>
                  <span className="kj-wert">Ziel <strong>{zahl(z.wert)}</strong>{(runde.live || (runde.werteNachPruefen && geprueft)) && <> · du <strong>{zeigeKennwert(z.art, werte)}</strong></>}</span>
                  <span className="sr-only">{gut === true ? "stimmt" : gut === false ? "stimmt noch nicht" : "noch nicht geprüft"}</span>
                </li>
              );
            })}
          </ul>
          {ausgleich && zielMittel !== undefined && <p className="kj-legende">Orange ragt über deinen Mittelwert. Es passt genau in die gestrichelten Lücken. Die gelbe Linie ist das Ziel.</p>}
          <Knopfleiste>
            <button type="button" className="button" onClick={() => {
              const rest = werte.filter((_, i) => i !== fest).sort((a, b) => a - b);
              const neu = werte.map((w, i) => (i === fest ? w : rest.shift()!));
              setGeprueft(null); if (neu.some((x, i) => x !== werte[i])) setGeaendert(true); setWerte(neu);
            }} disabled={gesperrt}><ArrowDownAZ size={18} aria-hidden="true" /> Der Größe nach ordnen</button>
            {!runde.live && <button type="button" className="button primary" onClick={pruefen} disabled={gesperrt || !geaendert}>Prüfen</button>}
          </Knopfleiste>
        </div>
      </div>
    </>
  );
}
