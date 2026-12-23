// Würfelstadt (Klasse 5, Kapitel 5). Regeln und Aufträge: ../bauplan.ts, 3D-Darstellung: wuerfelstadt/szene.ts.
// Bedienung: Feld im Grundstück (3D) oder im Bauplan antippen setzt einen Würfel, mit „Abreißen“ nimmt man ihn weg.
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { Check, Delete, Hammer, Map as Plan2D, Shovel, Trash2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Buehne3D } from "@schule/luecken/src/ui/spiele3d";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden, zufall } from "./runden";
import { BAUPLAN_RUNDEN, GROESSE, MAX_HOEHE, aendere, auftragRegel, auftragText, beurteile, erzeugeBauRunden, flaechen, neuerPlan, oberflaeche, verbot, volumen, type Plan } from "../bauplan";
import { HAUSFARBEN, SEITENFARBEN } from "./wuerfelstadt/farben";
import type { Daten } from "./wuerfelstadt/szene";
import "./bauplan.css";

const szene = () => import("./wuerfelstadt/szene");
const CW = 30, CH = 17, CZ = 26;

/** Ersatz ohne WebGL: Schrägbild, Würfel von hinten nach vorn und von unten nach oben */
function Schraegbild({ plan, nr }: { plan: Plan; nr: number }) {
  const { wand, dach } = HAUSFARBEN[nr % HAUSFARBEN.length];
  const wuerfel: ReactElement[] = [];
  for (let s = 0; s <= 2 * (GROESSE - 1); s++) {
    for (let y = 0; y < GROESSE; y++) {
      const x = s - y;
      if (x < 0 || x >= GROESSE) continue;
      for (let z = 0; z < plan[y][x]; z++) {
        const bx = (x - y) * CW, by = (x + y) * CH - (z + 1) * CZ;
        wuerfel.push(
          <g key={`${x}-${y}-${z}`} stroke="#2b2018" strokeOpacity={0.6} strokeLinejoin="round">
            <polygon points={`${bx - CW},${by + CH} ${bx},${by + 2 * CH} ${bx},${by + 2 * CH + CZ} ${bx - CW},${by + CH + CZ}`} fill={wand} />
            <polygon points={`${bx},${by + 2 * CH} ${bx + CW},${by + CH} ${bx + CW},${by + CH + CZ} ${bx},${by + 2 * CH + CZ}`} fill={wand} style={{ filter: "brightness(.8)" }} />
            <polygon points={`${bx},${by} ${bx + CW},${by + CH} ${bx},${by + 2 * CH} ${bx - CW},${by + CH}`} fill={dach} />
          </g>,
        );
      }
    }
  }
  return (
    <div className="bb-ersatz">
      <svg viewBox="-130 -140 260 300" role="img" aria-label={`Schrägbild des Hauses aus ${volumen(plan)} Würfeln`}>
        <polygon points={`0,0 ${GROESSE * CW},${GROESSE * CH} 0,${2 * GROESSE * CH} ${-GROESSE * CW},${GROESSE * CH}`} className="bb-boden" />
        {wuerfel}
        <text x={-GROESSE * CW * 0.6} y={GROESSE * CH * 1.85} className="bb-vorne">vorne</text>
      </svg>
    </div>
  );
}

function Raster({ plan, onTipp, sperre, titel }: { plan: Plan; onTipp?: (x: number, y: number) => void; sperre?: boolean; titel: string }) {
  return (
    <div className={"bb-raster" + (onTipp ? "" : " vorlage")}>
      <h3 className="bb-titel">{titel}</h3>
      <div className="bb-gitter" role="group" aria-label={`${titel}, die Zahl ist die Höhe des Turms, unten ist vorne`}>
        {plan.map((zeile, y) => zeile.map((h, x) => {
          const cls = "bb-feld" + (h > 0 ? " belegt" : "");
          return onTipp
            ? <button key={`${x}-${y}`} type="button" className={cls} disabled={sperre} onClick={() => onTipp(x, y)} aria-label={`Feld ${x + 1} von links, Reihe ${y + 1} von hinten, Höhe ${h}`}>{h}</button>
            : <span key={`${x}-${y}`} className={cls}>{h}</span>;
        }))}
      </div>
      <p className="bb-vorn-marke" aria-hidden="true">vorne</p>
    </div>
  );
}

export function BauplanBaumeister({ stufe, onFertig }: SoloProps) {
  const cfg = BAUPLAN_RUNDEN[stufe];
  const ende = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => ende.current.forEach(clearTimeout), []);

  const [plan, setPlan] = useState<Plan>(neuerPlan);
  const [stadt, setStadt] = useState<Plan[]>([]);
  const [weg, setWeg] = useState(false);
  const [oben, setOben] = useState(false);
  const [kein3d, setKein3d] = useState(false);
  const [streichen, setStreichen] = useState(false);
  const [eingabe, setEingabe] = useState("");
  const [zaehlfehler, setZaehlfehler] = useState(0);
  const [geloest, setGeloest] = useState(false);
  const [feier, setFeier] = useState<Daten["feier"]>("nein");
  /** bei „genau treffen“: die Oberfläche ist nach einer Abnahme sichtbar, bis weitergebaut wird */
  const [gezeigt, setGezeigt] = useState(false);
  const planJetzt = useRef(plan);
  planJetzt.current = plan;
  const ergebnis = useRef<(() => void) | null>(null);
  const zumErgebnis = () => { const fn = ergebnis.current; ergebnis.current = null; fn?.(); };

  /** fertiges Haus zieht in die Stadt, das Grundstück wird frei */
  const umziehen = () => {
    const fertig = planJetzt.current;
    setStadt((s) => [...s, fertig]);
    setPlan(neuerPlan());
    setStreichen(false);
    setEingabe("");
    setZaehlfehler(0);
    setWeg(false);
    setGezeigt(false);
  };

  const r = useRunden({
    runden: cfg.runden,
    fehler: cfg.fehler,
    pause: 4200,
    onFertig: (geschafft, bilanz) => {
      // bei Erfolg erst der Rundflug über die Stadt (abkürzbar), dann das Ergebnis
      ergebnis.current = () => onFertig(geschafft, bilanz);
      ende.current.push(setTimeout(zumErgebnis, geschafft ? 8200 : 2600));
    },
  });
  const runden = useMemo(() => erzeugeBauRunden(stufe, zufall()), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  const a = runde.auftrag;

  const letzte = useRef(0);
  useEffect(() => {
    if (r.runde === letzte.current) return;
    letzte.current = r.runde;
    setFeier("nein");
    setGeloest(false);
  }, [r.runde]);

  const daten = useMemo<Daten>(() => ({ plan, stadt, oben, streichen, geloest, feier }), [plan, stadt, oben, streichen, geloest, feier]);
  const sperre = r.wartet || r.vorbei;
  const v = volumen(plan);
  const o = oberflaeche(plan);
  const selbst = !runde.zeigeOberflaeche;
  const zielO = a.art === "genau" ? a.o : null;
  const fehlt = a.v - v;
  const nachPlan = a.art === "plan";
  const verdeckt = runde.verdeckt && !gezeigt;

  const tippe = (x: number, y: number) => {
    if (sperre) return;
    const neu = aendere(plan, x, y, weg ? -1 : 1);
    const grund = weg ? null : verbot(runde, plan, x, y);
    if (grund) { r.info(grund); return; }
    if (neu === plan) {
      r.info(weg ? "Dort steht kein Würfel." : plan[y][x] >= MAX_HOEHE ? `Höher als ${MAX_HOEHE} Würfel darf hier niemand bauen.` : "Mehr Würfel gibt es nicht.");
      return;
    }
    klang("plopp");
    setPlan(neu);
    setStreichen(false);
    setEingabe("");
    setGezeigt(false);
  };

  const pruefe = () => {
    if (sperre) return;
    const u = beurteile(runde, plan, eingabe ? Number(eingabe) : undefined);
    if (u.ok) {
      setStreichen(!nachPlan);
      setGeloest(true);
      setGezeigt(true);
      setOben(false);
      const letzteRunde = r.runde + 1 >= cfg.runden;
      // erst das Haus ansehen, dann zieht es in die Stadt
      ende.current.push(setTimeout(() => { umziehen(); setFeier(letzteRunde ? "finale" : "haus"); }, 1700));
      r.richtig(u.text);
      return;
    }
    if (u.kostet) setGezeigt(true);
    if (u.kostet) r.falsch(u.hinweis);
    else r.daneben(u.hinweis);
    if (u.zaehlfehler) {
      // ab dem zweiten Zählfehler: Außenflächen anstreichen, nur „oben“ als Beispiel beziffern
      if (zaehlfehler >= 1) setStreichen(true);
      setZaehlfehler(zaehlfehler + 1);
      setEingabe("");
    }
  };

  const f = flaechen(plan);

  const zeigtStadt = feier !== "nein";

  return (
    <div className="bb">
      <RundenKopf r={r} />
      <div className={"bb-buehne" + (feier === "finale" ? " abend" : "")}>
        <Buehne3D<Daten>
          szene={szene} daten={daten} welt="werkstatt" hoehe="100%" rand={0.02} neu={oben ? "oben" : "schraeg"}
          projektion={oben ? "parallel" : "perspektive"} blick={oben ? [0, 1, 0.001] : [0.42, 0.82, 1]} drehen={oben ? "nein" : "frei"}
          label="Grundstück mit einem Haus aus Würfeln, dahinter die Stadt. Ein Feld antippen setzt einen Würfel."
          onTipp={(t) => { const w = t.wert as { x: number; y: number } | undefined; if (w) tippe(w.x, w.y); }}
          onKein3D={() => setKein3d(true)}
          ersatz={zeigtStadt
            ? <div className="bb-stadt2d">{stadt.map((p, i) => <Schraegbild key={i} plan={p} nr={i} />)}</div>
            : <Schraegbild plan={plan} nr={stadt.length} />}
        />
        {!zeigtStadt && <><div className="bb-werkzeug" role="group" aria-label="Werkzeug">
          <button type="button" aria-pressed={!weg} onClick={() => setWeg(false)} disabled={sperre}><Hammer size={22} aria-hidden="true" /> Bauen</button>
          <button type="button" aria-pressed={weg} onClick={() => setWeg(true)} disabled={sperre}><Shovel size={22} aria-hidden="true" /> Abreißen</button>
        </div>
        <div className="bb-werkzeug rechts">
          {!kein3d && !nachPlan && <button type="button" aria-pressed={oben} onClick={() => setOben(!oben)}><Plan2D size={22} aria-hidden="true" /> Von oben</button>}
          <button type="button" onClick={() => { setPlan(neuerPlan()); setStreichen(false); setEingabe(""); setGezeigt(false); }} disabled={sperre || v === 0} aria-label="Alles abbauen" title="Alles abbauen"><Trash2 size={22} aria-hidden="true" /></button>
        </div></>}
      </div>

      {zeigtStadt ? (
        <div className="bb-seite">
          <div className="bb-feier">
            <h3>{feier === "finale" ? "Deine Stadt steht!" : "Das Haus zieht in die Stadt"}</h3>
            <ul>
              {stadt.map((p, i) => (
                <li key={i} className={i === stadt.length - 1 ? "neu" : ""}>
                  <i style={{ background: HAUSFARBEN[i % HAUSFARBEN.length].wand }} />
                  <span>Haus {i + 1}</span>
                  <span>{volumen(p)} Würfel</span>
                  <span>Oberfläche {oberflaeche(p)}</span>
                </li>
              ))}
            </ul>
            {feier === "finale" && <p>Zusammen verbaut: <strong>{stadt.reduce((s, p) => s + volumen(p), 0)} Würfel</strong></p>}
          </div>
          <Rueckmeldung r={r} />
          {feier === "finale" && (
            <button type="button" className="button primary big bb-pruefen" onClick={zumErgebnis}><Check size={22} aria-hidden="true" /> Ergebnis ansehen</button>
          )}
        </div>
      ) : (
      <div className="bb-seite">
        <Auftrag angaben={auftragRegel(runde)}>{auftragText(runde)}</Auftrag>

        <div className="bb-zaehler">
          <div className={"bb-zahl" + (fehlt === 0 ? " passt" : fehlt < 0 ? " zuviel" : "")}>
            <span>Würfel (Volumen)</span>
            <strong key={v}>{v}<small> von {a.v}</small></strong>
          </div>
          {!nachPlan && (
            <div className={"bb-zahl" + (!selbst && !verdeckt && zielO === o ? " passt" : "")}>
              <span>Oberfläche</span>
              <strong key={selbst ? eingabe : verdeckt ? "?" : o}>{selbst ? (eingabe || "?") : verdeckt ? "?" : o}{zielO !== null && <small> Ziel {zielO}</small>}</strong>
            </div>
          )}
        </div>

        {streichen && (
          <div className="bb-zaehlung">
            {(Object.keys(SEITENFARBEN) as (keyof typeof SEITENFARBEN)[]).map((k) => (
              <span key={k}><i style={{ background: SEITENFARBEN[k] }} />{k} <strong>{geloest || !selbst || k === "oben" ? f[k] : "?"}</strong></span>
            ))}
            {(geloest || !selbst) && <p>{f.oben} + {f.unten} + {f.vorne} + {f.hinten} + {f.links} + {f.rechts} = <strong>{o}</strong></p>}
          </div>
        )}
        <Rueckmeldung r={r} />

        <div className="bb-plaene">
          {a.art === "plan" && <Raster titel="Bauplan" plan={a.plan} />}
          {(!nachPlan || kein3d) && <Raster titel="Dein Haus" plan={plan} onTipp={tippe} sperre={sperre} />}
          {selbst && (
            <div className="bb-tasten" role="group" aria-label="Oberfläche eintippen">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((z) => (
                <button key={z} type="button" disabled={sperre} onClick={() => setEingabe((e) => (e + z).replace(/^0+/, "").slice(0, 3))}>{z}</button>
              ))}
              <button type="button" className="breit" disabled={sperre || !eingabe} onClick={() => setEingabe((e) => e.slice(0, -1))}><Delete size={22} aria-hidden="true" /> Löschen</button>
            </div>
          )}
        </div>

        <button type="button" className="button primary big bb-pruefen" onClick={pruefe} disabled={sperre || fehlt !== 0 || (selbst && !eingabe)}>
          <Check size={22} aria-hidden="true" />
          {r.vorbei ? "Fertig" : fehlt > 0 ? `Noch ${fehlt} Würfel` : fehlt < 0 ? `${-fehlt} Würfel zu viel` : selbst && !eingabe ? "Oberfläche eintippen" : "Haus abnehmen lassen"}
        </button>
      </div>
      )}
    </div>
  );
}
