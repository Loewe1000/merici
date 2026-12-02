// Rechenpfad (Klasse 5, Kapitel 2). Regeln und Generator: ../rechenpfad.ts.
// Bedienung: Felder antippen, immer von oben links nach unten rechts, nur nach rechts oder unten. Ein betretenes Feld noch
// einmal antippen nimmt den Weg bis dort zurück. Am Ziel prüft die App die Zahl.
import { useMemo, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { RECHENPFAD_RUNDEN, amZiel, darfBetreten, erzeugePfad, pruefeWeg, termText, wertBis, zahlText, type PfadRunde } from "../rechenpfad";
import "./rechenpfad.css";

type Weg = [number, number][];

function Brett({ runde, r }: { runde: PfadRunde; r: Runden }) {
  const [weg, setWeg] = useState<Weg>([]);
  const sperre = r.wartet || r.vorbei;
  const fertig = amZiel(runde, weg);

  const tippe = (z: number, s: number) => {
    if (sperre) return;
    const i = weg.findIndex(([wz, ws]) => wz === z && ws === s);
    if (i >= 0) {
      // schon betreten: der Weg wird bis vor dieses Feld zurückgenommen
      setWeg(weg.slice(0, i));
      return;
    }
    if (fertig) { r.info("Du bist schon am Ziel. Tippe ein Feld auf dem Weg an, um zurückzugehen."); return; }
    if (!darfBetreten(weg, z, s)) {
      r.info(weg.length === 0 ? "Fange oben links an." : "Du darfst nur ein Feld nach rechts oder nach unten gehen.");
      return;
    }
    const neu: Weg = [...weg, [z, s]];
    setWeg(neu);
    if (amZiel(runde, neu)) {
      const a = pruefeWeg(runde, neu);
      if (a.ok) r.richtig(`Richtig. Dein Weg führt genau auf ${zahlText(runde.ziel)}.`);
      else r.falsch(a.hinweis);
    }
  };

  const zurueck = () => { if (!sperre && weg.length > 0) { setWeg(weg.slice(0, -1)); } };
  const neu = () => { if (!sperre && weg.length > 0) { setWeg([]); } };

  const letzte = weg[weg.length - 1];
  const naechste = (z: number, s: number) => !sperre && !fertig && darfBetreten(weg, z, s) && !weg.some(([a, b]) => a === z && b === s);

  return (
    <div className="rp-brett">
      <Auftrag angaben={
        <div className="rp-zahlen">
          <span className="rp-chip rp-start">Start <b>{zahlText(runde.start)}</b></span>
          <span className="rp-chip rp-ziel">Ziel <b>{zahlText(runde.ziel)}</b></span>
        </div>
      }>
        Gehe von oben links nach unten rechts und triff das Ziel.{runde.punktVorStrich ? " Es gilt Punkt vor Strich." : ""}
      </Auftrag>
      <Rueckmeldung r={r} />

      <div className="rp-gitter" style={{ gridTemplateColumns: `repeat(${runde.spalten}, minmax(0, 1fr))` }} role="group" aria-label="Rechenfelder">
        {runde.felder.map((zeile, z) => zeile.map((f, s) => {
          const i = weg.findIndex(([wz, ws]) => wz === z && ws === s);
          const drauf = i >= 0;
          const istLetzte = !!letzte && letzte[0] === z && letzte[1] === s;
          const zwischen = drauf && runde.zeigeZwischen ? wertBis(runde, weg, i + 1) : null;
          const start = z === 0 && s === 0, ende = z === runde.zeilen - 1 && s === runde.spalten - 1;
          return (
            <button
              key={`${z}-${s}`}
              type="button"
              className={"rp-feld" + (drauf ? " drauf" : "") + (istLetzte ? " letzte" : "") + (naechste(z, s) ? " naechste" : "") + (weg.length === 0 && start ? " naechste" : "")}
              onClick={() => tippe(z, s)}
              disabled={sperre}
              aria-label={`Zeile ${z + 1}, Spalte ${s + 1}, ${f.text}${drauf ? `, Schritt ${i + 1}` : ""}`}
              aria-pressed={drauf}
            >
              {start && <span className="rp-ecke">Anfang</span>}
              {ende && <span className="rp-ecke">Ende</span>}
              <span className="rp-rechnung">{f.text}</span>
              {zwischen !== null && <span className="rp-zwischen">= {zahlText(zwischen)}</span>}
              {drauf && <span className="rp-nr" aria-hidden="true">{i + 1}</span>}
            </button>
          );
        }))}
      </div>

      <div className="rp-kette" aria-label="Dein Weg" aria-live="polite">
        {weg.length === 0 ? <span className="muted">Dein Weg</span> : runde.punktVorStrich
          ? <span className="rp-term">{termText(runde, weg)}</span>
          : <>
            <span className="rp-glied">{zahlText(runde.start)}</span>
            {weg.map(([z, s], i) => <span key={i} className="rp-schritt"><span className="rp-pfeil" aria-hidden="true">→</span><span className="rp-glied">{runde.felder[z][s].text}</span></span>)}
          </>}
      </div>

      <Knopfleiste>
        <button type="button" className="button" onClick={neu} disabled={sperre || weg.length === 0}><RotateCcw size={18} aria-hidden="true" /> Neu anfangen</button>
        <button type="button" className="button" onClick={zurueck} disabled={sperre || weg.length === 0}><Undo2 size={18} aria-hidden="true" /> Ein Feld zurück</button>
      </Knopfleiste>
    </div>
  );
}

export function Rechenpfad({ stufe, onFertig }: SoloProps) {
  const cfg = RECHENPFAD_RUNDEN[stufe];
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 1500 });
  // Stufe 1: nur in den ersten beiden Runden stehen die Zwischenergebnisse auf den Feldern
  const runden = useMemo(() => { const rnd = zufall(); return Array.from({ length: cfg.runden }, (_, i) => { const x = erzeugePfad(stufe, rnd); return stufe === 1 && i >= 2 ? { ...x, zeigeZwischen: false } : x; }); }, [stufe, cfg.runden]);
  return (
    <div className="rp">
      <RundenKopf r={r} />
      <Brett key={r.runde} runde={runden[Math.min(r.runde, cfg.runden - 1)]} r={r} />
    </div>
  );
}
