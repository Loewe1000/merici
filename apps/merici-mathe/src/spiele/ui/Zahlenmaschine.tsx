// Die Zahlenmaschine (Oberfläche). Regeln: ../zahlenmaschine.ts. Das Kind füllt die Plätze der Kette mit Bausteinen und startet
// die Maschine. Danach zeigt die App, welche Zahlen unterwegs entstehen.
import { useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { dezGleich, dezText, laufe, leseDez, maschinenRueckmeldung, maschinenRunde, type Baustein, type MaschinenRunde } from "../zahlenmaschine";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import "./zahlenmaschine.css";

export function Zahlenmaschine({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.maschine, fehler: 4, onFertig, pause: 1800 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => maschinenRunde(stufe, rnd.current, r.runde), [stufe, r.runde]);
  return (
    <div className="zm">
      <RundenKopf r={r} />
      <Maschine key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function Maschine({ runde, r }: { runde: MaschinenRunde; r: Runden }) {
  const [plaetze, setPlaetze] = useState<(Baustein | null)[]>(runde.plaetze);
  const [eingabe, setEingabe] = useState("");
  const x = runde.rueckwaerts ? leseDez(eingabe) : runde.eingang;
  const gesperrt = r.wartet || r.vorbei;
  const fest = (i: number) => runde.plaetze[i] !== null;
  const kette = plaetze.filter((b): b is Baustein => !!b);
  const bereit = (runde.luecken || runde.rueckwaerts) ? kette.length === plaetze.length && x !== null : kette.length > runde.plaetze.filter(Boolean).length;

  const lege = (b: Baustein) => {
    if (gesperrt) return;
    const i = plaetze.findIndex((p, k) => p === null && !fest(k));
    if (i < 0) { r.info("Alle Plätze sind belegt. Tippe einen Baustein in der Kette an, um ihn zu entfernen."); return; }
    setPlaetze(plaetze.map((p, k) => (k === i ? b : p)));
  };
  const nimm = (i: number) => {
    if (gesperrt || fest(i) || plaetze[i] === null) return;
    setPlaetze(plaetze.map((p, k) => (k === i ? null : p)));
  };
  const starte = () => {
    if (gesperrt || !bereit) return;
    if (!x) return;
    const werte = laufe(x, kette);
    const ende = werte[werte.length - 1];
    if (dezGleich(ende, runde.ziel)) r.richtig(`Geschafft! Unterwegs entstehen ${werte.map(dezText).join(" → ")}.`);
    else r.falsch(maschinenRueckmeldung({ ...runde, eingang: x }, kette, runde.rueckwaerts));
  };

  return (
    <>
      <Auftrag angaben={runde.rueckwaerts || runde.luecken ? undefined : runde.plaetze.some(Boolean) ? "Ein Baustein steht schon fest. Lege höchstens 2 dazu." : `Höchstens ${runde.max} Bausteine.`}>
        {runde.rueckwaerts ? "Welche Eingangszahl macht aus der Kette die Zielzahl? Tippe sie ein." : runde.luecken ? "Fülle die Lücken, damit aus dem Eingang das Ziel wird." : "Baue eine Kette vom Eingang zum Ziel."}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="zm-kette" aria-label="Maschine">
        <div className="zm-zahl eingang"><span className="zm-etikett">Eingang</span>
          {runde.rueckwaerts
            ? <input className="zm-eingabe" inputMode="decimal" autoComplete="off" aria-label="Eingangszahl" value={eingabe} onChange={(e) => { setEingabe(e.target.value); }} disabled={gesperrt} />
            : dezText(runde.eingang)}
        </div>
        {plaetze.map((p, i) => (
          <span key={i} className="zm-glied">
            <ArrowRight size={20} aria-hidden="true" className="zm-pfeil" />
            <button type="button" className={"zm-platz" + (p ? " belegt" : "") + (fest(i) ? " fest" : "") + (!p && runde.luecken ? " luecke" : "")}
              onClick={() => nimm(i)} aria-label={p ? `Platz ${i + 1}: ${p.text}${fest(i) ? ", fest" : ", antippen zum Entfernen"}` : `Platz ${i + 1}: leer`} aria-disabled={gesperrt || fest(i)}>
              {p ? p.text : "?"}
            </button>
          </span>
        ))}
        <ArrowRight size={20} aria-hidden="true" className="zm-pfeil" />
        <div className="zm-zahl ziel"><span className="zm-etikett">Ziel</span>{dezText(runde.ziel)}</div>
      </div>
      {!runde.rueckwaerts && <div className="zm-vorrat" role="group" aria-label="Bausteine">
        {runde.palette.map((b) => (
          <button key={b.id} type="button" className="zm-baustein" onClick={() => lege(b)} disabled={gesperrt}>{b.text}</button>
        ))}
      </div>}
      <Knopfleiste>
        <button type="button" className="button primary" onClick={starte} disabled={gesperrt || !bereit}>Maschine starten</button>
      </Knopfleiste>
    </>
  );
}
