// Spiel „Ebenen-Baumeister“ (Q Kapitel 6): zu einem Auftrag die Ebene als Koordinatengleichung bauen. Die gebaute Ebene
// erscheint halbtransparent im drehbaren Schrägbild; bei einem Fehler wird der Punkt markiert, der nicht passt.
// Logik und Prüfung: ../ebenen-baumeister.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Coord3View } from "@schule/luecken/src/ui/content/coord3";
import type { Coord3Content } from "../../content/types";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import {
  BAU_FEHLER, BAU_RUNDEN, bauRunde, bildPunkte, ebenenStueck, pruefeEbene, schwerpunkt, type BRunde,
} from "../ebenen-baumeister";
import type { V3 } from "../raum";
import "@schule/luecken/src/ui/content/content.css";
import "./q-spiele.css";

export function EbenenBaumeister({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: BAU_RUNDEN, fehler: BAU_FEHLER, onFertig, pause: 3200 });
  const runde = useMemo(() => bauRunde(stufe, Math.random), [stufe, r.runde]);
  return (
    <div className="qs">
      <RundenKopf r={r} />
      <BauRunde key={r.runde} runde={runde} r={r} />
    </div>
  );
}

interface Versuch { n: V3; d: number; punkt?: V3 }

function bildKnoten(runde: BRunde, versuch: Versuch | null): Coord3Content {
  const mitte = schwerpunkt(bildPunkte(runde));
  const planes: NonNullable<Coord3Content["planes"]> = [];
  if (runde.ref) planes.push({ ...ebenenStueck(runde.ref.n, runde.ref.d, mitte, 2.5), label: "E", color: "blue" });
  if (versuch) planes.push({ ...ebenenStueck(versuch.n, versuch.d, mitte, 2.5), label: "deine Ebene", color: "gold" });
  const punkte: NonNullable<Coord3Content["points"]> = runde.punkte.map((p) => ({ at: p.at, label: p.name, color: "gold" as const }));
  if (versuch?.punkt) punkte.push({ at: versuch.punkt, label: "✗", hollow: true, color: "coral" });
  return {
    t: "coord3",
    rotatable: true,
    points: punkte,
    lines: runde.gerade ? [{ p: runde.gerade.p, u: runde.gerade.u, range: [-2, 2], label: runde.gerade.name, color: "blue" }] : undefined,
    planes: planes.length ? planes : undefined,
  };
}

function BauRunde({ runde, r }: { runde: BRunde; r: Runden }) {
  const [feld, setFeld] = useState<string[]>(["", "", "", ""]);
  const [versuch, setVersuch] = useState<Versuch | null>(null);
  const gesperrt = r.wartet || r.vorbei;
  const knoten = useMemo(() => bildKnoten(runde, versuch), [runde, versuch]);

  const pruefen = () => {
    if (gesperrt) return;
    const w = feld.map((t) => leseZahl(t));
    if (w.some((x) => x == null)) { r.info("Trage vier Zahlen ein: a, b, c und d der Gleichung."); return; }
    const [a, b, c, d] = w as number[];
    const p = pruefeEbene(runde, a, b, c, d);
    const n: V3 = [a, b, c];
    if (p.ok) {
      setVersuch({ n, d });
      r.richtig("Gebaut! Deine Ebene erfüllt alle Bedingungen des Auftrags.");
    } else if (p.form) {
      r.info(p.text);
    } else {
      if (Number.isInteger(a) && Number.isInteger(b) && Number.isInteger(c) && Number.isInteger(d) && (a || b || c)) setVersuch({ n, d, punkt: p.punkt });
      r.falsch(p.text);
    }
  };

  const setze = (i: number, t: string) => setFeld((alt) => alt.map((x, j) => (j === i ? t : x)));
  const felder = [["x₁ +", "Koeffizient a von x₁"], ["x₂ +", "Koeffizient b von x₂"], ["x₃ =", "Koeffizient c von x₃"], ["", "Zahl d rechts vom Gleichheitszeichen"]];
  return (
    <>
      <Auftrag angaben="Ganze Zahlen. Jede passende Gleichung zählt.">
        <RichText text={runde.auftrag} />
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="qs-karte qs-raum"><Coord3View node={knoten} /></div>
      <div className="qs-gleichung" role="group" aria-label="Koordinatengleichung der Ebene">
        {felder.map(([text, label], i) => (
          <span key={i} className="qs-term">
            <input value={feld[i]} autoComplete="off" disabled={gesperrt} aria-label={label} placeholder={["a", "b", "c", "d"][i]}
              onChange={(e) => setze(i, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") pruefen(); }} />
            {text && <span className="qs-op">{text}</span>}
          </span>
        ))}
      </div>
      <Knopfleiste>
        <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}>Ebene bauen</button>
      </Knopfleiste>
    </>
  );
}
