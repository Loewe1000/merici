// Spielbaustein „Domino-Kette“ (Oberfläche). Regeln und Generator: ../domino.ts.
// Bedienung ohne Ziehen: Stein im Vorrat antippen, er wird angelegt, wenn seine linke Hälfte zur rechten Hälfte am
// Kettenende passt. Sonst sagt eine Rückmeldung, warum die Hälften nicht gleich sind; ein falsch getippter Stein wird
// für dieses Kettenende abgedunkelt und kostet beim zweiten Tippen keinen Fehler mehr. Die Kette bricht um (iPad hoch und quer, Beamer); zusammengehörige Hälften haben dieselbe Farbe.
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { erzeugeRunde, kette, lege, neuerStand, vorratRest, type DominoRunde, type DominoSpiel, type DominoStand, type Haelfte } from "../domino";
import "./domino.css";

const FARBEN = 6;

function HalfteAnsicht({ h, klasse }: { h: Haelfte; klasse: string }) {
  const rand = h.wert.startsWith("§");
  return (
    <span className={`dm-h ${klasse}${rand ? " dm-rand" : ""}`}>
      <RichText text={h.text} />
    </span>
  );
}

/** Eine Kette (eine Runde): Kette oben, Vorrat darunter */
export function DominoBrett({ runde, r }: { runde: DominoRunde; r: Runden }) {
  const [stand, setStand] = useState<DominoStand>(neuerStand);
  const [wackel, setWackel] = useState<number | null>(null);
  /** Steine, die an das aktuelle Kettenende schon einmal nicht gepasst haben */
  const [versucht, setVersucht] = useState<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const steine = kette(runde, stand);
  const vorrat = vorratRest(runde, stand);
  const echteRest = vorrat.filter((s) => !s.ablenker).length;
  const geschlossen = echteRest === 0;
  const sperre = r.wartet || r.vorbei;
  const gesamt = runde.vorrat.filter((s) => !s.ablenker).length + 1;
  const hatFangsteine = runde.vorrat.some((s) => s.ablenker);

  const tippe = (id: number) => {
    if (sperre) return;
    const res = lege(runde, stand, id);
    if (!res.ok) {
      if (versucht.includes(id)) r.info(res.hinweis);
      else { r.falsch(res.hinweis); setVersucht([...versucht, id]); }
      setWackel(id);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setWackel(null), 450);
      return;
    }
    setStand(res.stand);
    setVersucht([]);
    const rest = hatFangsteine ? " Die übrigen Steine waren Fangsteine." : "";
    if (res.fertig) r.richtig((runde.kreis ? "Der Kreis ist geschlossen." : "Die Kette ist fertig.") + rest);
    else r.gut("Passt.");
  };
  return (
    <div className="dm-brett">
      <Auftrag
        angaben={"Im Vorrat zählt die linke Hälfte eines Steins." + (hatFangsteine ? " Manche Steine sind Fangsteine und bleiben liegen." : "")}
        kennzahl={<>Steine: <strong>{steine.length}</strong> von {gesamt}</>}
      >
        {runde.kreis ? "Lege die Steine so an, dass sich der Kreis schließt." : "Lege die Steine vom Start bis zum Ziel an."}
      </Auftrag>
      <Rueckmeldung r={r} />

      <h3 className="dm-titel">Deine Kette</h3>
      <ol className="dm-kette" aria-label="Angelegte Kette">
        {steine.map((s, i) => {
          const links = i === 0 ? "dm-start" : `dm-c${(i - 1) % FARBEN}`;
          const letzter = i === steine.length - 1;
          const rechts = !letzter ? `dm-c${i % FARBEN}` : geschlossen ? (runde.kreis ? "dm-zu" : "dm-ziel") : "dm-offen";
          return (
            <li key={s.id} className="dm-stein dm-gelegt">
              <HalfteAnsicht h={s.links} klasse={i === 0 && runde.kreis && geschlossen ? "dm-zu" : links} />
              <HalfteAnsicht h={s.rechts} klasse={rechts} />
            </li>
          );
        })}
      </ol>

      <h3 className="dm-titel">Vorrat</h3>
      <div className="dm-vorrat" role="group" aria-label="Vorrat">
        {vorrat.map((s) => (
          <button key={s.id} type="button" className={"dm-stein dm-wahl" + (wackel === s.id ? " dm-falsch" : "") + (versucht.includes(s.id) ? " dm-dunkel" : "")} onClick={() => tippe(s.id)} disabled={sperre}>
            <HalfteAnsicht h={s.links} klasse="dm-neutral" />
            <HalfteAnsicht h={s.rechts} klasse="dm-neutral" />
          </button>
        ))}
        {vorrat.length === 0 && <span className="muted">Der Vorrat ist leer.</span>}
      </div>
    </div>
  );
}

/** Einzelspiel aus einem Domino-Spiel machen (Stufenwahl, Sterne und „Nochmal“ macht der Rahmen) */
export function dominoSolo(spiel: DominoSpiel): ComponentType<SoloProps> {
  return function DominoSolo({ stufe, onFertig }: SoloProps) {
    const cfg = spiel.spez[stufe];
    const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 1800 });
    const [runden] = useState(() => {
      const rnd = zufall();
      return Array.from({ length: cfg.runden }, () => erzeugeRunde(spiel, stufe, rnd));
    });
    return (
      <div className="dm-spiel">
        <RundenKopf r={r} />
        <DominoBrett key={r.runde} runde={runden[Math.min(r.runde, cfg.runden - 1)]} r={r} />
      </div>
    );
  };
}
