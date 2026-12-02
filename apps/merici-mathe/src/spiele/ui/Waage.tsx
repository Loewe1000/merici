// „Waagenmeister“ (Kl. 7, Kap. 7): Waage im Gleichgewicht umformen, bis eine Kiste allein steht.
// Regeln: ../waage.ts. Bedienung: Anzahl wählen, dann den Zug antippen.
import { useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall } from "./runden";
import { erzeugeWaage, geloest, gleichungsText, WAAGE_SPEZ, zugAnwenden, zugText, type WaageRunde, type WaageStand, type WaageZug } from "../waage";
import "./waage.css";

function Schale({ k, g }: { k: number; g: number }) {
  return (
    <div className="wg-schale">
      <div className="wg-sachen">
        {Array.from({ length: k }, (_, i) => <span key={"k" + i} className="wg-kiste" aria-label="Kiste">x</span>)}
        {Array.from({ length: g }, (_, i) => <span key={"g" + i} className="wg-gewicht" aria-label="Gewicht 1">1</span>)}
        {k === 0 && g === 0 && <span className="muted">leer</span>}
      </div>
      <div className="wg-teller" />
    </div>
  );
}

function Weg({ weg }: { weg: WaageZug[] }) {
  return (
    <ol className="wg-weg" aria-label="Meister-Weg">
      {weg.map((z, i) => <li key={i}>{zugText(z)}.</li>)}
    </ol>
  );
}

function Runde({ runde, stufe, r }: { runde: WaageRunde; stufe: 1 | 2 | 3; r: ReturnType<typeof useRunden> }) {
  const limit = runde.par + WAAGE_SPEZ[stufe].extraZuege;
  const [stand, setStand] = useState<WaageStand>(runde.start);
  const [log, setLog] = useState<{ z: WaageZug; s: WaageStand }[]>([]);
  const [n, setN] = useState(1);
  const [zeigeWeg, setZeigeWeg] = useState(false);
  const sperre = r.wartet || r.vorbei;

  const [neuZaehler, setNeuZaehler] = useState(0);
  const neu = () => { setStand(runde.start); setLog([]); };
  const neuKnopf = () => {
    if (neuZaehler >= 1) { r.falsch("Neu legen ist nur beim ersten Mal frei. Überlege vorher, welche Züge die Gleichung vereinfachen."); }
    setNeuZaehler((v) => v + 1);
    neu();
  };

  const los = (z: WaageZug) => {
    if (sperre) return;
    const res = zugAnwenden(stand, z);
    if (typeof res === "string") { r.info(res); return; }
    setN(1);
    const l = [...log, { z, s: res }];
    setStand(res);
    setLog(l);
    if (geloest(res)) {
      setZeigeWeg(true);
      const x = res.kl === 1 ? res.gr : res.gl;
      r.richtig(`Geschafft: x = ${x}. Du brauchtest ${l.length} ${l.length === 1 ? "Zug" : "Züge"}, der Meister ${runde.par}.`);
    } else if (l.length >= limit) {
      r.falsch(`Das waren schon ${l.length} Züge, viel mehr als nötig. Die Waage wird neu gelegt. Überlege, welche Züge die Gleichung wirklich vereinfachen.`);
      neu();
    } else r.info(`Das Gleichgewicht bleibt: ${zugText(z).replace(/^A/, "a").replace(/^B/, "b")}.`);
  };

  const wirkt = (art: WaageZug["art"], vz: 1 | -1) => () => los(art === "teilen" ? { art, n } : ({ art, n: vz * n } as WaageZug));
  const bis = Math.max(stand.gl, stand.gr, stand.kl, stand.kr, 2);

  return (
    <div className="wg">
      <Auftrag kennzahl={<>Züge <strong>{log.length}</strong></>}>
        Bring die Waage so um, dass eine Kiste allein steht.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="wg-waage" role="img" aria-label={`Waage im Gleichgewicht: ${gleichungsText(stand)}`}>
        <Schale k={stand.kl} g={stand.gl} />
        <div className="wg-fuss"><div className="wg-dreieck" /></div>
        <Schale k={stand.kr} g={stand.gr} />
      </div>
      <p className="wg-gleichung"><RichText text={`$${gleichungsText(stand)}$`} /></p>

      <div className="wg-zahl" role="group" aria-label="Anzahl">
        <span>Anzahl</span>
        <button type="button" className="button sm-knopf" onClick={() => setN((v) => Math.max(1, v - 1))} disabled={sperre || n <= 1} aria-label="Anzahl verringern"><Minus size={20} aria-hidden="true" /></button>
        <strong className="wg-n">{n}</strong>
        <button type="button" className="button sm-knopf" onClick={() => setN((v) => Math.min(bis, v + 1))} disabled={sperre || n >= bis} aria-label="Anzahl erhöhen"><Plus size={20} aria-hidden="true" /></button>
      </div>
      <Knopfleiste>
        <button type="button" className="button" onClick={neuKnopf} disabled={sperre || log.length === 0}><RotateCcw size={18} aria-hidden="true" /> Neu legen</button>
        <button type="button" className="button" onClick={wirkt("gewichte", -1)} disabled={sperre}>Gewichte wegnehmen</button>
        <button type="button" className="button" onClick={wirkt("gewichte", 1)} disabled={sperre}>Gewichte dazulegen</button>
        <button type="button" className="button" onClick={wirkt("kisten", -1)} disabled={sperre}>Kisten wegnehmen</button>
        {stufe >= 2 && <button type="button" className="button" onClick={wirkt("teilen", 1)} disabled={sperre}>Beide Seiten teilen</button>}
      </Knopfleiste>
      {log.length > 0 && (
        <ol className="wg-verlauf" aria-label="Deine Züge">
          {log.map((e, i) => <li key={i}><span>{zugText(e.z)}</span> <RichText text={`$${gleichungsText(e.s)}$`} /></li>)}
        </ol>
      )}
      {zeigeWeg && <div className="wg-meister"><strong>Meister-Weg</strong><Weg weg={runde.weg} /></div>}
    </div>
  );
}

export function Waagenmeister({ stufe, onFertig }: SoloProps) {
  const spez = WAAGE_SPEZ[stufe];
  const r = useRunden({ runden: spez.runden, fehler: spez.fehler, onFertig, pause: 5000 });
  const [runden] = useState(() => { const rnd = zufall(); return Array.from({ length: spez.runden }, () => erzeugeWaage(stufe, rnd)); });
  return (
    <div className="wg-spiel">
      <RundenKopf r={r} />
      <Runde key={r.runde} runde={runden[Math.min(r.runde, spez.runden - 1)]} stufe={stufe} r={r} />
    </div>
  );
}
