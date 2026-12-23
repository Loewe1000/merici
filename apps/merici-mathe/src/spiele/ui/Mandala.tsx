// Mandala-Maler (Oberfläche). Regeln: ../mandala.ts. Links das Vorbild, rechts das eigene Bild. Jeder Tipp färbt ein Kästchen
// und alle Spiegel- oder Drehbilder mit. Nur Tipps, die neue Kästchen färben, zählen. Der letzte Tipp lässt sich sofort
// zurücknehmen. „Noch einmal“ leert das Bild und kostet ein Herz. Sind die Tipps aufgebraucht, bleibt das Bild stehen.
import { useMemo, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { bahnenZahl, falschMeldung, gleichZellen, LEER, mandalaRunde, MODI, unterschied, zug, type MandalaRunde, type Modus } from "../mandala";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import "./mandala.css";

export function MandalaMaler({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.mandala, fehler: 3, onFertig, pause: 2000 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => mandalaRunde(stufe, rnd.current), [stufe, r.runde]);
  return (
    <div className="mandala">
      <RundenKopf r={r} />
      <Bild key={r.runde} runde={runde} r={r} />
    </div>
  );
}

/** Achsen oder Drehpunkt, die zur gewählten Symmetrie gehören */
function Hilfslinien({ modus }: { modus: Modus }) {
  return (
    <svg className="mandala-achsen" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {(modus === "V" || modus === "VH") && <line x1="50" y1="0" x2="50" y2="100" />}
      {(modus === "H" || modus === "VH") && <line x1="0" y1="50" x2="100" y2="50" />}
      {modus === "D" && <line x1="0" y1="0" x2="100" y2="100" />}
      {(modus === "P" || modus === "R4") && <circle className="punkt" cx="50" cy="50" r="2.4" />}
      {modus === "R4" && <path className="drehung" d="M50 38 A12 12 0 0 1 62 50" />}
    </svg>
  );
}

function Gitter({ n, zellen, onTipp, modus }: { n: number; zellen: ReadonlySet<number>; onTipp?: (i: number) => void; modus?: Modus }) {
  return (
    <div className={"mandala-gitter" + (onTipp ? " aktiv" : "")} style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} role={onTipp ? "group" : "img"} aria-label={onTipp ? "Dein Bild" : "Vorbild"}>
      {Array.from({ length: n * n }, (_, i) => {
        const an = zellen.has(i);
        return onTipp
          ? <button key={i} type="button" className={"mandala-zelle" + (an ? " an" : "")} onClick={() => onTipp(i)} aria-label={`Zeile ${Math.floor(i / n) + 1}, Spalte ${(i % n) + 1}${an ? ", gefärbt" : ""}`} aria-pressed={an} />
          : <span key={i} className={"mandala-zelle" + (an ? " an" : "")} />;
      })}
      {modus && <Hilfslinien modus={modus} />}
    </div>
  );
}

function Bild({ runde, r }: { runde: MandalaRunde; r: Runden }) {
  const [bild, setBild] = useState(LEER);
  const [wahl, setWahl] = useState<Modus | null>(null);
  const gesperrt = r.wartet || r.vorbei;

  const antippen = (i: number) => {
    if (gesperrt) return;
    if (!wahl) { r.info("Wähle zuerst eine Symmetrie."); return; }
    const t = zug(wahl, runde.n, runde.tipps, bild, i);
    if (t.art === "voll") { r.info("Die Tipps sind verbraucht. Nimm den letzten zurück oder tippe auf „Noch einmal“."); return; }
    setBild(t);
    if (gleichZellen(t.zellen, runde.zellen)) {
      r.richtig(`Das Vorbild passt, mit ${t.tipps} ${t.tipps === 1 ? "Tipp" : "Tipps"} und der Symmetrie „${MODI[wahl].kurz}“.`);
    } else if (t.art === "zurueck") {
      r.info("Der letzte Tipp ist zurückgenommen.");
    } else if (t.art === "geloescht") {
      r.info("Gelöscht. Zurück bekommst du nur den letzten Tipp.");
    } else if (t.tipps >= runde.tipps) {
      const rest = unterschied(t.zellen, runde.zellen);
      r.info(`${rest === 1 ? "Noch 1 Kästchen stimmt" : `Noch ${rest} Kästchen stimmen`} nicht. Nimm den letzten Tipp zurück oder tippe auf „Noch einmal“.`);
    }
  };
  const nochEinmal = () => {
    if (gesperrt || !wahl) return;
    const passt = (bahnenZahl(wahl, runde.n, runde.zellen) ?? Infinity) <= runde.tipps;
    r.falsch(`Neuer Versuch. ${falschMeldung(Math.random, passt)}`);
    setBild(LEER);
  };

  return (
    <>
      <Auftrag kennzahl={<>Tipps: <strong>{bild.tipps}</strong> von {runde.tipps}</>} angaben="Vertippt? Tippe das Kästchen gleich noch einmal an, dann bekommst du den Tipp zurück. Neu anfangen kostet ein Herz.">Baue das Vorbild nach. Wähle die passende Symmetrie.</Auftrag>
      <Rueckmeldung r={r} />
      <div className="mandala-paar">
        <figure className="mandala-feld">
          <figcaption>Vorbild</figcaption>
          <Gitter n={runde.n} zellen={runde.zellen} />
        </figure>
        <figure className="mandala-feld">
          <figcaption>Dein Bild</figcaption>
          <Gitter n={runde.n} zellen={bild.zellen} onTipp={antippen} modus={wahl ?? undefined} />
        </figure>
      </div>
      <div className="mandala-modi" role="group" aria-label="Symmetrie wählen">
        {runde.waehlbar.map((m) => (
          <button key={m} type="button" className={"mandala-chip" + (m === wahl ? " an" : "")} aria-pressed={m === wahl} onClick={() => setWahl(m)} disabled={gesperrt}>{MODI[m].kurz}</button>
        ))}
      </div>
      <Knopfleiste>
        <button type="button" className="button" onClick={nochEinmal} disabled={gesperrt || (bild.tipps === 0 && bild.zellen.size === 0)}><Eraser size={18} aria-hidden="true" /> Noch einmal</button>
      </Knopfleiste>
    </>
  );
}
