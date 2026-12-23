// Mandala-Maler (Oberfläche). Regeln: ../mandala.ts.
// Welt: eine Glaserwerkstatt. Links das fertige Fenster als Vorbild, rechts das eigene. Jeder Tipp setzt ein Glasstück, die
// Spiegel- oder Drehbilder folgen kurz danach. Passt das Fenster, leuchtet es und wird gespiegelt oder gedreht: Es sieht danach
// gleich aus, das ist die Symmetrie. Fertige Fenster sammeln sich unter dem Bild.
import { useMemo, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { bahnenZahl, falschMeldung, FOLGT, gleichZellen, LEER, probeModus, mandalaRunde, MODI, unterschied, zug, type MandalaRunde, type Modus } from "../mandala";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import { useSpaeter } from "./a1-teile";
import "./mandala.css";

interface Fenster { n: number; zellen: ReadonlySet<number> }

export function MandalaMaler({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.mandala, fehler: 3, onFertig, pause: 1200 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => mandalaRunde(stufe, rnd.current), [stufe, r.runde]);
  const [galerie, setGalerie] = useState<Fenster[]>([]);
  return (
    <div className="mandala">
      <RundenKopf r={r} />
      <Bild key={r.runde} runde={runde} r={r} galerie={galerie} sammle={(f) => setGalerie((g) => [...g, f])} />
    </div>
  );
}

/** Glasfarbe nach dem Ring um die Mitte: Diese Färbung passt zu jeder Symmetrie und verrät keine */
const ring = (n: number, i: number) => Math.floor(Math.max(Math.abs(Math.floor(i / n) - (n - 1) / 2), Math.abs((i % n) - (n - 1) / 2)));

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

function Gitter({ n, zellen, onTipp, modus, tipp, probe }: { n: number; zellen: ReadonlySet<number>; onTipp?: (i: number) => void; modus?: Modus; tipp?: number | null; probe?: Modus | null }) {
  return (
    <div className={"mandala-gitter" + (onTipp ? " aktiv" : "") + (probe ? " probe probe-" + probe : "")} style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} role={onTipp ? "group" : "img"} aria-label={onTipp ? "Dein Fenster" : "Vorbild"}>
      {Array.from({ length: n * n }, (_, i) => {
        const an = zellen.has(i);
        const cls = "mandala-zelle" + (an ? ` an r${ring(n, i)}` : "") + (an && onTipp && i !== tipp ? " bild" : "");
        return onTipp
          ? <button key={i} type="button" className={cls} onClick={() => onTipp(i)} aria-label={`Zeile ${Math.floor(i / n) + 1}, Spalte ${(i % n) + 1}${an ? ", gefärbt" : ""}`} aria-pressed={an} />
          : <span key={i} className={cls} />;
      })}
      {modus && <Hilfslinien modus={modus} />}
    </div>
  );
}

const PROBE_TEXT: Record<Modus, string> = {
  V: "Spiegle es an der senkrechten Achse: Es sieht gleich aus.",
  H: "Spiegle es an der waagerechten Achse: Es sieht gleich aus.",
  VH: "Spiegle es an beiden Achsen: Es sieht gleich aus.",
  P: "Dreh es um 180°: Es sieht gleich aus.",
  R4: "Dreh es um 90°: Es sieht gleich aus.",
  D: "Spiegle es an der Diagonalen: Es sieht gleich aus.",
};

function Bild({ runde, r, galerie, sammle }: { runde: MandalaRunde; r: Runden; galerie: Fenster[]; sammle: (f: Fenster) => void }) {
  const [bild, setBild] = useState(LEER);
  const [wahl, setWahl] = useState<Modus | null>(null);
  const [zuletzt, setZuletzt] = useState<number | null>(null);
  const [probe, setProbe] = useState<Modus | null>(null);
  const spaeter = useSpaeter();
  const gesperrt = r.wartet || r.vorbei || probe !== null;

  const antippen = (i: number) => {
    if (gesperrt) return;
    if (!wahl) { r.info("Wähle zuerst eine Symmetrie."); return; }
    const t = zug(wahl, runde.n, runde.tipps, bild, i);
    if (t.art === "voll") { r.info("Die Tipps sind verbraucht. Nimm den letzten zurück oder tippe auf „Noch einmal“."); return; }
    setBild(t);
    setZuletzt(i);
    if (gleichZellen(t.zellen, runde.zellen)) {
      const art = probeModus(wahl, runde.n, runde.zellen, runde.modus);
      const satz = `${PROBE_TEXT[art]}${FOLGT[art] ? " " + FOLGT[art] : ""}`;
      const text = `Das Fenster passt, mit ${t.tipps} ${t.tipps === 1 ? "Tipp" : "Tipps"}. ${satz}`;
      setProbe(art);
      klang("fanfare");
      r.info(satz);
      spaeter(3000, () => { sammle({ n: runde.n, zellen: runde.zellen }); r.richtig(text); });
    } else if (t.art === "zurueck") {
      r.info("Der letzte Tipp ist zurückgenommen.");
    } else if (t.art === "geloescht") {
      r.info("Gelöscht. Zurück bekommst du nur den letzten Tipp.");
    } else if (t.tipps >= runde.tipps) {
      const rest = unterschied(t.zellen, runde.zellen);
      r.info(`${rest === 1 ? "Noch 1 Kästchen stimmt" : `Noch ${rest} Kästchen stimmen`} nicht. Nimm den letzten Tipp zurück oder tippe auf „Noch einmal“.`);
    } else klang("plopp");
  };
  const nochEinmal = () => {
    if (gesperrt || !wahl) return;
    const passt = (bahnenZahl(wahl, runde.n, runde.zellen) ?? Infinity) <= runde.tipps;
    r.falsch(`Neuer Versuch. ${falschMeldung(Math.random, passt)}`);
    setBild(LEER);
  };

  return (
    <>
      <Auftrag kennzahl={<>Tipps: <strong>{bild.tipps}</strong> von {runde.tipps}</>} angaben="Vertippt? Tippe das Kästchen gleich noch einmal an. Neu anfangen kostet ein Herz.">Baue das Fenster nach. Welche Symmetrie hat es?</Auftrag>
      <Rueckmeldung r={r} />
      <div className="mandala-flaeche">
      <div className="mandala-modi" role="group" aria-label="Symmetrie wählen">
        {runde.waehlbar.map((m) => (
          <button key={m} type="button" className={"mandala-chip" + (m === wahl ? " an" : "")} aria-pressed={m === wahl} onClick={() => setWahl(m)} disabled={gesperrt}>{MODI[m].kurz}</button>
        ))}
      </div>
      <div className="mandala-paar">
        <figure className="mandala-feld">
          <figcaption>Vorbild</figcaption>
          <Gitter n={runde.n} zellen={runde.zellen} />
        </figure>
        <figure className="mandala-feld">
          <figcaption>Dein Fenster</figcaption>
          <Gitter n={runde.n} zellen={bild.zellen} onTipp={antippen} modus={probe ?? wahl ?? undefined} tipp={zuletzt} probe={probe} />
        </figure>
      </div>
      </div>
      <Knopfleiste>
        <button type="button" className="button" onClick={nochEinmal} disabled={gesperrt || (bild.tipps === 0 && bild.zellen.size === 0)}><Eraser size={18} aria-hidden="true" /> Noch einmal</button>
        {galerie.length > 0 && (
          <span className="mandala-galerie" aria-label={`${galerie.length} Fenster fertig`}>
            {galerie.map((f, k) => (
              <svg key={k} viewBox={`0 0 ${f.n} ${f.n}`} aria-hidden="true">
                <rect width={f.n} height={f.n} fill="#33303c" />
                {[...f.zellen].map((i) => <rect key={i} x={i % f.n + .06} y={Math.floor(i / f.n) + .06} width=".88" height=".88" className={"g r" + ring(f.n, i)} />)}
              </svg>
            ))}
          </span>
        )}
      </Knopfleiste>
    </>
  );
}
