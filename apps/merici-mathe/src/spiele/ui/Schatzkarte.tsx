// „Schatzkarte-Rallye“ (Kl. 7, Kap. 5): Zu jedem Hinweis den passenden geometrischen Ort wählen, er wird auf die Karte
// gelegt. Danach den Schatz am Schnittpunkt ausgraben (Karte antippen). Regeln: ../schatzkarte.ts.
import { useRef, useState } from "react";
import { Gem } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall } from "./runden";
import { aufOrten, schnittpunkteAufKarte, erzeugeSchatzRunde, GITTER, pruefeGrabung, SCHATZ_SPEZ, type Objekt, type Ort, type Pt, type SchatzRunde } from "../schatzkarte";
import "./schatzkarte.css";

const E = 48, RAND = 30, W = GITTER * E + 2 * RAND;
const px = (x: number) => RAND + x * E;
const py = (y: number) => RAND + (GITTER - y) * E;
const FARBE = ["schatzk-f0", "schatzk-f1", "schatzk-f2"];

function OrtZeichen({ ort, klasse }: { ort: Ort; klasse: string }) {
  if (ort.typ === "kreis") return <circle cx={px(ort.m[0])} cy={py(ort.m[1])} r={ort.r * E} className={`schatzk-ort ${klasse}`} />;
  const l = Math.hypot(ort.d[0], ort.d[1]);
  const u: Pt = [ort.d[0] / l, ort.d[1] / l];
  const a: Pt = ort.halb ? ort.p : [ort.p[0] - 40 * u[0], ort.p[1] - 40 * u[1]];
  const b: Pt = [ort.p[0] + 40 * u[0], ort.p[1] + 40 * u[1]];
  return <line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} className={`schatzk-ort ${klasse}`} />;
}

function Glyphe({ o }: { o: Objekt }) {
  const x = px(o.pt[0]), y = py(o.pt[1]);
  return (
    <g aria-hidden="true">
      {o.id === "eiche" && <><rect x={x - 3} y={y} width={6} height={12} className="schatzk-stamm" /><circle cx={x} cy={y - 4} r={13} className="schatzk-baum" /></>}
      {o.id === "brunnen" && <><circle cx={x} cy={y} r={13} className="schatzk-brunnen" /><circle cx={x} cy={y} r={6} className="schatzk-wasser" /></>}
      {o.id === "huette" && <><rect x={x - 11} y={y - 4} width={22} height={15} className="schatzk-haus" /><polygon points={`${x - 14},${y - 4} ${x},${y - 17} ${x + 14},${y - 4}`} className="schatzk-dach" /></>}
      <text x={x} y={y + 28} className="schatzk-name">{o.name}</text>
    </g>
  );
}

function Runde({ runde, r }: { runde: SchatzRunde; r: ReturnType<typeof useRunden> }) {
  const [gelegt, setGelegt] = useState<Ort[]>([]);
  const [versuch, setVersuch] = useState<Ort | null>(null);
  const [grab, setGrab] = useState<Pt | null>(null);
  const [gefunden, setGefunden] = useState(false);
  const svg = useRef<SVGSVGElement | null>(null);
  /** Startpunkt des Fingers: ein Wisch (Scrollen) ist kein Tipp */
  const druck = useRef<[number, number] | null>(null);
  const hin = gelegt.length;
  const alle = hin >= runde.hinweise.length;
  const sperre = r.wartet || r.vorbei;

  const waehle = (i: number) => {
    if (sperre || alle) return;
    const o = runde.hinweise[hin].optionen[i];
    if (o.richtig) {
      setGelegt([...gelegt, o.ort]);
      setVersuch(null);
      r.gut("Das passt.");
    } else {
      setVersuch(o.ort);
      r.falsch(`Das ist ${o.ist}.`);
    }
  };

  const tippKarte = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = druck.current;
    druck.current = null;
    if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return;
    if (sperre || gefunden) return;
    const el = svg.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * W - RAND) / E;
    const y = GITTER - ((e.clientY - rect.top) / rect.height * W - RAND) / E;
    setGrab([x, y]);
  };

  const graben = () => {
    if (sperre || gefunden || !grab) return;
    if (!alle) return;
    if (pruefeGrabung(gelegt, grab)) {
      setGefunden(true);
      r.richtig(schnittpunkteAufKarte(gelegt).length >= 2
        ? "Schatz gefunden! Kreis und Linie schneiden sich oft zweimal. Beide Schnittpunkte wären richtig gewesen."
        : "Schatz gefunden! Er liegt dort, wo sich alle Orte schneiden.");
    } else {
      const auf = aufOrten(gelegt, grab);
      const wo = auf.map((b, i) => (b ? i + 1 : 0)).filter(Boolean);
      const nicht = auf.map((b, i) => (b ? 0 : i + 1)).filter(Boolean);
      if (nicht.length === 0) { r.info("Fast. Tippe genauer auf die Stelle, wo sich die Linien kreuzen."); return; }
      r.falsch(wo.length === 0
        ? "Hier ist nichts. Dein Punkt liegt auf keiner der gelegten Linien."
        : `Dein Punkt liegt nicht auf ${nicht.length > 1 ? "den Orten" : "dem Ort"} von Hinweis ${nicht.join(" und ")}. Der Schatz liegt auf allen.`);
    }
  };

  return (
    <div className="schatzk">
      <Auftrag>
        {alle ? "Tippe auf die Stelle, wo der Schatz liegt." : `Lege zu Hinweis ${hin + 1} den passenden Ort auf die Karte.`}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="schatzk-hinweise">
        {runde.hinweise.map((h, i) => (
          <div key={i} className={"schatzk-hinweis" + (i < hin ? " erledigt " + FARBE[i % 3] : i === hin ? " aktuell" : " spaeter")}>
            <p className="schatzk-hinweis-text"><strong>Hinweis {i + 1}.</strong> {h.text}</p>
            {i === hin && !gefunden && (
              <div className="schatzk-optionen" role="group" aria-label={`Orte für Hinweis ${i + 1}`}>
                {h.optionen.map((o, k) => <button key={k} type="button" className="button schatzk-option" onClick={() => waehle(k)} disabled={sperre}>{o.text}</button>)}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="schatzk-karte">
        <svg ref={svg} viewBox={`0 0 ${W} ${W}`} className="schatzk-svg" role="img" aria-label="Schatzkarte mit Gitter. Tippe auf die Karte, um zu graben." onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={tippKarte}>
          <defs><clipPath id="schatzk-clip"><rect x={px(0)} y={py(GITTER)} width={GITTER * E} height={GITTER * E} /></clipPath></defs>
          <rect x={px(0)} y={py(GITTER)} width={GITTER * E} height={GITTER * E} className="schatzk-feld" />
          {Array.from({ length: GITTER + 1 }, (_, i) => (
            <g key={i}><line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(GITTER)} className="schatzk-gitter" /><line x1={px(0)} x2={px(GITTER)} y1={py(i)} y2={py(i)} className="schatzk-gitter" /></g>
          ))}
          <g clipPath="url(#schatzk-clip)">
            {runde.wege && (
              <>
                <OrtZeichen ort={{ typ: "gerade", p: runde.wege.q, d: runde.wege.d1, halb: true }} klasse="schatzk-weg" />
                <OrtZeichen ort={{ typ: "gerade", p: runde.wege.q, d: runde.wege.d2, halb: true }} klasse="schatzk-weg" />
              </>
            )}
            {versuch && <OrtZeichen ort={versuch} klasse="schatzk-falsch" />}
            {gelegt.map((o, i) => <OrtZeichen key={i} ort={o} klasse={FARBE[i % 3]} />)}
          </g>
          {runde.wege && (
            <g aria-hidden="true">
              <circle cx={px(runde.wege.q[0])} cy={py(runde.wege.q[1])} r={6} className="schatzk-kreuzung" />
              {[runde.wege.d1, runde.wege.d2].map((d, i) => {
                const l = Math.hypot(d[0], d[1]);
                const t = 2.2;
                return <text key={i} x={px(runde.wege!.q[0] + (t * d[0]) / l)} y={py(runde.wege!.q[1] + (t * d[1]) / l) + 5} className="schatzk-weg-text">Weg {i + 1}</text>;
              })}
            </g>
          )}
          {runde.objekte.map((o) => <Glyphe key={o.id} o={o} />)}
          {grab && !gefunden && <g aria-hidden="true"><line x1={px(grab[0]) - 9} x2={px(grab[0]) + 9} y1={py(grab[1]) - 9} y2={py(grab[1]) + 9} className="schatzk-kreuz" /><line x1={px(grab[0]) - 9} x2={px(grab[0]) + 9} y1={py(grab[1]) + 9} y2={py(grab[1]) - 9} className="schatzk-kreuz" /></g>}
          {gefunden && <g transform={`translate(${px((grab ?? runde.schatz)[0]) - 14} ${py((grab ?? runde.schatz)[1]) - 14})`}><Gem size={28} className="schatzk-schatz" aria-label="Schatz" /></g>}
        </svg>
      </div>
      {alle && !gefunden && (
        <Knopfleiste>
          <button type="button" className="button primary" onClick={graben} disabled={sperre || !grab}>Hier graben</button>
        </Knopfleiste>
      )}
    </div>
  );
}

export function Schatzkarte({ stufe, onFertig }: SoloProps) {
  const spez = SCHATZ_SPEZ[stufe];
  const r = useRunden({ runden: spez.runden, fehler: spez.fehler, onFertig, pause: 1800 });
  const [runden] = useState(() => { const rnd = zufall(); return Array.from({ length: spez.runden }, () => erzeugeSchatzRunde(stufe, rnd)); });
  return (
    <div className="schatzk-spiel">
      <RundenKopf r={r} />
      <Runde key={r.runde} runde={runden[Math.min(r.runde, spez.runden - 1)]} r={r} />
    </div>
  );
}
