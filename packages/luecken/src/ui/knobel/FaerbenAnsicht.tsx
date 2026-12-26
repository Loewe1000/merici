// Kästchen färben: tippen oder wischen. Das erste Kästchen entscheidet, ob gefärbt oder gelöscht wird.
// Bilder und Randwerte: FaerbenTeile.tsx.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowRight, SquareStack } from "lucide-react";
import { alleRechtecke, faerbe, FARBNAMEN, istFest, istFrei, istGefaerbt, KREUZ, lampenStand, naechsteFarbe, randstrecken, type FaerbenBrett, type Zelle } from "../../content/knobel";
import { figurenZellen } from "../../content/knobel/zellen";
import { Baum, Kind, Klebeband, lampenMasse, Lampenreihen, Paket, randPlatz, Reihenwerte, SchilderHaufen, Schrift, Stein, TON, Zaun } from "./FaerbenTeile";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";

/** Muster zu den zwei Farben: Streifen und Punkte, damit man sie auch ohne Farbe unterscheidet */
const Muster = ({ id }: { id: string }) => (
  <defs>
    <pattern id={`${id}1`} width={0.2} height={0.2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={0.05} height={0.2} fill="#fff" fillOpacity={0.3} /></pattern>
    <pattern id={`${id}2`} width={0.25} height={0.25} patternUnits="userSpaceOnUse"><circle cx={0.125} cy={0.125} r={0.045} fill="#fff" fillOpacity={0.42} /></pattern>
  </defs>
);

export function FaerbenAnsicht({ brett, stand, onStand, imSpiel, fertig, stellen }: BrettProps<FaerbenBrett>) {
  const svg = useRef<SVGSVGElement>(null);
  const [farbe, setFarbe] = useState<1 | 2>(1);
  const [zeiger, setZeiger] = useState<Zelle>([0, 0]);
  const wisch = useRef<{ farbe: number; letzte: Zelle; stand: typeof stand } | null>(null);
  const ziel = useZiel(svg);
  const spielt = !!onStand;
  const muster = `knb-m${useId().replace(/\W/g, "")}-`;
  const palette = brett.palette ?? ["blau", "orange"];
  const ton = (f: number) => FARBNAMEN[palette[f - 1] ?? "blau"];
  const namen = brett.form === "kind" ? ["drückt nicht", "drückt"] : [brett.grund ? ton(2).toLowerCase() : "leer", ...(brett.farben === 1 && !brett.grund ? ["gefärbt", "gefärbt"] : [ton(1).toLowerCase(), ton(2).toLowerCase()]), "Kreuz"];
  const rand = brett.rand === "zaun" ? 0.12 : 0.06;
  /** Tippen geht der Reihe nach durch alle Zustände */
  const wechselt = !!(brett.wechsel || brett.kreuz);
  const gemustert = brett.farben === 2 || !!brett.grund;
  const lampen = lampenMasse(brett), platz = randPlatz(brett);
  const breite = brett.spalten + 2 * rand + platz.rechts, hoehe = brett.zeilen + 2 * rand + platz.unten + lampen.hoehe;
  const waehlt = brett.farben === 2 && !wechselt;
  const fuss = brett.schilder ? 104 : brett.zeigt === "rechtecke" || waehlt ? 64 : wechselt ? 46 : 0;
  const markiert = new Set((stellen ?? []).map((s) => `${s[0]}-${s[1]}`));

  const zelle = (e: PointerEvent): Zelle | null => {
    const p = ziel(e);
    if (!p) return null;
    const x = Math.floor(p.x), y = Math.floor(p.y);
    return x < 0 || y < 0 || x >= brett.spalten || y >= brett.zeilen ? null : [x, y];
  };
  const nach = (jetzt: number) => (wechselt ? naechsteFarbe(brett, jetzt) : jetzt === farbe ? 0 : farbe);
  const male = (neu: Zelle, mit: boolean) => {
    const w = wisch.current!;
    // schnelles Wischen überspringt Kästchen: die Strecke dazwischen mitfärben
    const n = Math.max(Math.abs(neu[0] - w.letzte[0]), Math.abs(neu[1] - w.letzte[1]), 1);
    let naechster = w.stand;
    for (let i = mit ? 1 : 0; i <= n; i++) naechster = faerbe(brett, naechster, Math.round(w.letzte[0] + ((neu[0] - w.letzte[0]) * i) / n), Math.round(w.letzte[1] + ((neu[1] - w.letzte[1]) * i) / n), w.farbe);
    const geaendert = naechster !== w.stand;
    wisch.current = { ...w, letzte: neu, stand: naechster };
    if (geaendert) onStand?.(naechster, mit);
  };
  const runter = (e: PointerEvent<SVGSVGElement>) => {
    if (!spielt || e.button !== 0) return;
    const z = zelle(e);
    if (!z) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (istFest(brett, ...z) || istFrei(brett, ...z)) return;
    wisch.current = { farbe: nach(stand.farben[z[1] * brett.spalten + z[0]]), letzte: z, stand };
    setZeiger(z);
    male(z, false);
  };
  const bewegt = (e: PointerEvent) => {
    if (!wisch.current) return;
    const z = zelle(e);
    if (z && (z[0] !== wisch.current.letzte[0] || z[1] !== wisch.current.letzte[1])) male(z, true);
  };
  const tasten = (e: KeyboardEvent, [x, y]: Zelle) => {
    const schritt = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Zelle>)[e.key];
    if (schritt) {
      e.preventDefault();
      const neu: Zelle = [Math.max(0, Math.min(brett.spalten - 1, x + schritt[0])), Math.max(0, Math.min(brett.zeilen - 1, y + schritt[1]))];
      setZeiger(neu);
      svg.current?.querySelector<SVGElement>(`[data-zelle="${neu.join("-")}"]`)?.focus();
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      onStand?.(faerbe(brett, stand, x, y, nach(stand.farben[y * brett.spalten + x])));
    }
  };

  // Rechtecke nacheinander aufleuchten lassen
  const alle = useMemo(() => (brett.zeigt === "rechtecke" ? alleRechtecke(figurenZellen(stand.farben, brett.spalten)) : []), [brett, stand]);
  const [lauf, setLauf] = useState<number | null>(null);
  useEffect(() => { setLauf(null); }, [stand]);
  useEffect(() => {
    if (lauf === null) return;
    const zeit = setTimeout(() => setLauf(lauf + 1 < alle.length ? lauf + 1 : null), Math.max(260, Math.min(650, 9000 / alle.length)));
    return () => clearTimeout(zeit);
  }, [lauf, alle]);
  const hell = lauf === null ? undefined : alle[lauf];

  const zellen = Array.from({ length: brett.spalten * brett.zeilen }, (_, i): Zelle => [i % brett.spalten, Math.floor(i / brett.spalten)]);
  const ungefaerbt = (): Zelle[] => figurenZellen(stand.farben, brett.spalten, 0).filter(([x, y]) => !istFrei(brett, x, y));
  const offen = fertig ?? (!onStand && stand.farben.some(istGefaerbt));
  return (
    <div className="knb knb-faerben" style={{ ...masse(breite, hoehe, spielt || imSpiel ? fuss : 0), "--f1": TON[palette[0] ?? "blau"], "--f2": TON[palette[1] ?? "orange"] } as React.CSSProperties}>
      <svg
        ref={svg} className={"knb-svg" + (brett.form ? ` ${brett.form}` : "") + (lauf !== null ? " leise" : "")} viewBox={`${-rand} ${-rand - lampen.hoehe} ${breite} ${hoehe}`} role="group"
        aria-label={brett.lampen ? "Lampen und Kinder" : `Feld mit ${brett.spalten} Spalten und ${brett.zeilen} Zeilen`} onPointerDown={runter} onPointerMove={bewegt}
        onPointerUp={() => { wisch.current = null; }} onPointerCancel={() => { wisch.current = null; }}
      >
        <Muster id={muster} />
        {brett.lampen && <Lampenreihen brett={brett} farben={stand.farben} offen={offen} />}
        {zellen.map(([x, y], i) => {
          if (istFrei(brett, x, y)) return brett.freiBild && <g key={i} className="knb-frei" role="img" aria-label={`Zeile ${y + 1}, Spalte ${x + 1}, ${brett.freiBild === "stein" ? "Stein" : "Baum"}`}><rect className="knb-grund" x={x} y={y} width={1} height={1} />{brett.freiBild === "stein" ? <Stein x={x} y={y} /> : <Baum x={x + 0.5} y={y + 0.95} g={0.95} />}</g>;
          const f = stand.farben[i], da = istGefaerbt(f), fest = istFest(brett, x, y), text = brett.form === "kind" ? undefined : brett.texte?.[i];
          /** Farbe, die man sieht: der Grund trägt den zweiten Ton */
          const sichtbar = da ? f : brett.grund ? 2 : 0;
          return (
            <g
              key={i} data-zelle={`${x}-${y}`} data-farbe={f} className={"knb-zelle" + (sichtbar ? ` f${sichtbar}` : "") + (f === KREUZ ? " kreuz" : "") + (fest ? " fest" : "") + (markiert.has(`${x}-${y}`) ? " markiert" : "")}
              {...(spielt && !fest
                ? { ...(wechselt ? { role: "button" } : { role: "checkbox", "aria-checked": da }), tabIndex: zeiger[0] === x && zeiger[1] === y ? 0 : -1, onKeyDown: (e: KeyboardEvent) => tasten(e, [x, y]) }
                : { role: "img" })}
              aria-label={brett.form === "kind" ? `Kind ${i + 1}, ${namen[da ? 1 : 0]}` : `${text ? text + ", " : ""}Zeile ${y + 1}, Spalte ${x + 1}, ${namen[f]}${fest ? ", fest" : ""}`}
            >
              {brett.form === "kind" ? (
                <><rect className="knb-taste-feld" x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.14} /><Kind x={x} y={y + (da ? 0.02 : 0)} nr={i + 1} drueckt={da} /></>
              ) : (
                <>
                  <rect className="knb-grund" x={x} y={y} width={1} height={1} />
                  {brett.form === "paket" && <Paket x={x} y={y} />}
                  {sichtbar > 0 && <rect key={sichtbar} className="knb-farbe" {...(brett.form === "paket" ? { x: x + 0.08, y: y + 0.08, width: 0.84, height: 0.84, rx: 0.07 } : brett.grund ? { x, y, width: 1, height: 1 } : { x: x + 0.04, y: y + 0.04, width: 0.92, height: 0.92, rx: 0.1 })} />}
                  {sichtbar > 0 && gemustert && <rect className="knb-mustern" {...(brett.grund ? { x, y, width: 1, height: 1 } : { x: x + 0.08, y: y + 0.08, width: 0.84, height: 0.84, rx: 0.07 })} fill={`url(#${muster}${sichtbar})`} />}
                  {brett.form === "paket" && <Klebeband x={x} y={y} />}
                  {f === KREUZ && <path className="knb-kreuz" d={`M${x + 0.2} ${y + 0.2}l.6 .6m0 -.6l-.6 .6`} />}
                  {fest && <circle className="knb-niete" cx={x + 0.16} cy={y + 0.16} r={0.06} />}
                  {text && <Schrift x={x + 0.5} y={y + (brett.form === "paket" ? 0.6 : 0.52)} g={brett.form === "paket" ? 0.44 : 0.42} className="knb-schrift">{text}</Schrift>}
                </>
              )}
            </g>
          );
        })}
        <Reihenwerte brett={brett} farben={stand.farben} muster={muster} />
        {brett.linien?.map(([a, b], i) => <line key={`l${i}`} className="knb-teiler" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
        {brett.rand === "zaun" ? <Zaun figuren={[figurenZellen(stand.farben, brett.spalten), ...(brett.grund ? [ungefaerbt()] : [])]} />
          : brett.rand && randstrecken(figurenZellen(stand.farben, brett.spalten)).map(([a, b]) => <line key={`${a}${b}`} className="knb-rand" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
        {stellen?.map(([x, y]) => <rect key={`s${x}-${y}`} className="knb-stelle" x={x + 0.05} y={y + 0.05} width={0.9} height={0.9} rx={0.12} />)}
        {hell && <rect key={`h${lauf}`} className="knb-hell" x={hell[0] + 0.06} y={hell[1] + 0.06} width={hell[2] - 0.12} height={hell[3] - 0.12} rx={0.14} />}
      </svg>
      {brett.schilder && <SchilderHaufen brett={brett} farben={stand.farben} />}
      {(spielt || imSpiel) && brett.zeigt === "rechtecke" && (
        <div className="knb-fuss">
          <button type="button" className={"knb-wahl knb-lauf" + (lauf !== null ? " an" : "")} disabled={!alle.length} onClick={() => setLauf(lauf === null ? 0 : null)} data-keep-enter>
            <SquareStack size={20} aria-hidden="true" />{lauf === null ? "Rechtecke zeigen" : `${lauf + 1} von ${alle.length}`}
          </button>
        </div>
      )}
      {(spielt || imSpiel) && waehlt && (
        <div className={"knb-fuss" + (spielt ? "" : " aus")} role="group" aria-label="Farbe">
          {([1, 2] as const).map((f) => (
            <button key={f} type="button" className={"knb-wahl" + (farbe === f ? " an" : "")} aria-pressed={farbe === f} onClick={() => setFarbe(f)} data-keep-enter>
              <i className={`knb-tupfer f${f}`} aria-hidden="true" />{ton(f)}
            </button>
          ))}
        </div>
      )}
      {(spielt || imSpiel) && wechselt && !brett.schilder && (
        <p className={"knb-legende" + (gemustert ? " gemustert" : "") + (spielt ? "" : " aus")}>
          <span>Tippen:</span>
          {[...(brett.farben === 2 ? [1, 2] : [1]), ...(brett.kreuz ? [KREUZ] : []), 0].map((f, i) => (
            <span key={f} className="knb-schrittfolge">{i > 0 && <ArrowRight size={16} aria-hidden="true" />}<i className={`knb-tupfer f${f}`} aria-hidden="true" />{f === KREUZ ? "Kreuz" : f === 0 ? "leer" : brett.farben === 2 || brett.palette ? ton(f) : "gefärbt"}</span>
          ))}
        </p>
      )}
      {brett.lampen && <span className="visually-hidden" aria-live="polite">{`Es leuchten: ${lampenStand(brett, stand.farben).sichtbar.filter((q) => q.an).map((q) => q.nr).join(", ") || "keine Lampen"}`}</span>}
    </div>
  );
}
