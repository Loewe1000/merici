// Spiel „Lotsen-Spiel“ (Q Kapitel 7): Drohne, Landefläche, kürzester Weg. Das Kind gibt den Lotfußpunkt ein, die App
// zeigt die Zusatzlänge. Logik und Prüfung: ../lotsen.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Coord3View } from "@schule/luecken/src/ui/content/coord3";
import type { Coord3Content } from "../../content/types";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { LOTSEN_FEHLER, LOTSEN_RUNDEN, ebeneGleichung, lotsenRunde, meterText, pruefeAbstaende, pruefeLot, type LRunde } from "../lotsen";
import { ebenenStueck } from "../ebenen-baumeister";
import { geradeTex, type V3 } from "../raum";
import "./q-spiele.css";

export function LotsenSpiel({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: LOTSEN_RUNDEN, fehler: LOTSEN_FEHLER, onFertig, pause: 3600 });
  const runde = useMemo(() => lotsenRunde(stufe, Math.random), [stufe, r.runde]);
  return (
    <div className="qs">
      <RundenKopf r={r} />
      <LotsenRunde key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function bildKnoten(runde: LRunde, f: V3 | null, wahl: number | null, offen: boolean): Coord3Content {
  const planes: NonNullable<Coord3Content["planes"]> = [];
  const lines: NonNullable<Coord3Content["lines"]> = [];
  runde.ziele.forEach((zl, i) => {
    if (zl.art === "ebene") planes.push({ ...ebenenStueck(zl.n, zl.d, zl.fuss, 2.5), label: runde.wahl ? zl.name.replace("Landefläche ", "") : "E", color: i === 0 ? "blue" : "gold" });
    else lines.push({ p: zl.p, u: zl.u, range: [-2, 2], label: "g", color: "blue" });
  });
  const punkte: NonNullable<Coord3Content["points"]> = [{ at: runde.start, label: "S", color: "gold" }];
  const segmente: NonNullable<Coord3Content["segments"]> = [];
  if (f) {
    punkte.push({ at: f, label: "F", color: offen ? "coral" : "accent" });
    segmente.push({ from: runde.start, to: f, dashed: true, color: offen ? "coral" : "accent" });
  }
  void wahl;
  return { t: "coord3", rotatable: true, points: punkte, segments: segmente, planes: planes.length ? planes : undefined, lines: lines.length ? lines : undefined };
}

function LotsenRunde({ runde, r }: { runde: LRunde; r: Runden }) {
  const [feld, setFeld] = useState(["", "", ""]);
  const [abst, setAbst] = useState(["", ""]);
  const wahl: number | null = runde.wahl ? runde.naechstes : null;
  const [probe, setProbe] = useState<{ f: V3; ok: boolean } | null>(null);
  const gesperrt = r.wartet || r.vorbei;
  const knoten = useMemo(() => bildKnoten(runde, probe?.f ?? null, null, !(probe?.ok)), [runde, probe]);

  const landen = () => {
    if (gesperrt) return;
    const w = feld.map((t) => leseZahl(t));
    if (w.some((x) => x == null)) { r.info("Trage alle drei Koordinaten von F ein."); return; }
    const f = w as V3;
    if (runde.wahl) {
      const ab = abst.map((t) => leseZahl(t));
      if (ab.some((x) => x == null)) { r.info("Trage zuerst beide Abstände ein."); return; }
      const pa = pruefeAbstaende(runde, ab[0] as number, ab[1] as number);
      if (!pa.ok) { r.falsch(pa.text); return; }
    }
    const p = pruefeLot(runde, f, wahl);
    if (p.art === "ok") {
      setProbe({ f, ok: true });
      r.richtig(`Perfekt gelandet! Dein Weg ist ${meterText(p.kuerzester)} m lang, kürzer geht es nicht.`);
    } else {
      setProbe({ f, ok: false });
      r.falsch(p.text);
    }
  };
  const setze = (i: number, t: string) => setFeld((alt) => alt.map((x, j) => (j === i ? t : x)));

  return (
    <>
      <Auftrag angaben={<>
        <RichText text={runde.geschichte} /><br />
        {runde.ziele.map((zl, i) => (
          <span key={i}>{i > 0 && "  ·  "}{zl.art === "ebene" ? <><strong>{runde.wahl ? zl.name : "E"}:</strong> {ebeneGleichung(zl.n, zl.d)}</> : <><strong>g:</strong> <RichText text={geradeTex(zl.p, zl.u)} /></>}</span>
        ))}
      </>}>{runde.wahl ? "Lande F auf der näheren Fläche." : "Lande F auf dem kürzesten Weg."}</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qs-karte qs-raum"><Coord3View node={knoten} /></div>
      {runde.wahl && (
        <div className="qs-gleichung" role="group" aria-label="Abstände">
          {runde.ziele.map((zl, i) => (
            <span key={i} className="qs-term">
              <span className="qs-op">Abstand zu {zl.name.replace("Landefläche ", "")}</span>
              <input value={abst[i]} autoComplete="off" disabled={gesperrt} aria-label={`Abstand von S zu ${zl.name} in Metern`} placeholder="m" onChange={(e) => setAbst((alt) => alt.map((x, j) => (j === i ? e.target.value : x)))} />
            </span>
          ))}
        </div>
      )}
      <div className="qs-gleichung" role="group" aria-label="Landepunkt F">
        <span className="qs-op">F(</span>
        {[0, 1, 2].map((i) => (
          <span key={i} className="qs-term">
            <input value={feld[i]} autoComplete="off" disabled={gesperrt} aria-label={`Koordinate x${["₁", "₂", "₃"][i]} von F`} placeholder={["x₁", "x₂", "x₃"][i]}
              onChange={(e) => setze(i, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") landen(); }} />
            {i < 2 && <span className="qs-op">|</span>}
          </span>
        ))}
        <span className="qs-op">)</span>
      </div>
      <Knopfleiste>
        <button type="button" className="button primary" disabled={gesperrt} onClick={landen}>Landen</button>
      </Knopfleiste>
    </>
  );
}
