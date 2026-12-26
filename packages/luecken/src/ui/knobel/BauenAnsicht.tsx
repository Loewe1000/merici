// Bauen: links der Plan von oben (Tippen setzt oder nimmt einen Würfel), rechts das Gebäude.
// Dazu nach Bedarf: verlangte Ansichten am Rand des Plans, Bäume, Höhen mit einem Griff, ein bemaltes Gebäude zum Durchschauen.
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Eye, Minus, Plus } from "lucide-react";
import { baue, istBaum, istFest, stelleTurm, versteckte, vonRechts, vonVorn, type BauenBrett, type Zelle } from "../../content/knobel";
import { masse, type BrettProps } from "./typen";
import { Baum, Schrift } from "./FaerbenTeile";
import { bildMasse, Wuerfelbild } from "./Wuerfelbild";

/** Platz für die Ansichten neben dem Plan (in Feldern) */
const RAND = 1.6;

/** ein Balken aus Kästchen: Umriss = verlangt, gefüllt = eigener Turm; dahinter die verlangte Zahl, mit Haken, wenn es stimmt */
function Balken({ ist, soll, bei, quer, name, hoch }: { ist: number; soll: number; bei: number; quer?: boolean; name: string; hoch: number }) {
  const KANTE = Math.min(0.24, 0.98 / hoch);
  const n = Math.max(ist, soll), stimmt = ist === soll, mitte = bei + 0.5, lang = RAND - 0.5;
  return (
    <g className={"knb-balken" + (stimmt ? " stimmt" : "")} role="img" aria-label={`${name}: ${ist} hoch, verlangt ${soll}`}>
      {Array.from({ length: n }, (_, z) => {
        const klasse = (z < ist ? "ist" : "") + (z < soll ? " soll" : " zuviel");
        return quer ? <rect key={z} className={klasse} x={0.12 + z * KANTE} y={mitte - 0.22} width={KANTE} height={0.44} /> : <rect key={z} className={klasse} x={mitte - 0.22} y={lang - 0.02 - (z + 1) * KANTE} width={0.44} height={KANTE} />;
      })}
      <Schrift g={0.36} x={quer ? lang + 0.2 : mitte - (stimmt ? 0.1 : 0)} y={quer ? mitte - (stimmt ? 0.12 : 0) : lang + 0.22}>{soll}</Schrift>
      {stimmt && <path className="haken" d={quer ? `M${lang + 0.09} ${mitte + 0.2}l.08 .08l.15 -.17` : `M${mitte + 0.08} ${lang + 0.22}l.08 .08l.15 -.17`} />}
    </g>
  );
}

export function BauenAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<BauenBrett>) {
  /** was Tippen tut: +1, −1 oder eine feste Höhe */
  const [um, setUm] = useState<"dazu" | "weg" | number>("dazu");
  const [zeiger, setZeiger] = useState<Zelle>([0, 0]);
  const [zeige, setZeige] = useState<Zelle | null>(null);
  const [durch, setDurch] = useState(false);
  const wisch = useRef<{ letzte: string; stand: typeof stand; bewegt: boolean } | null>(null);
  const spielt = !!onStand, bedient = spielt || !!imSpiel;
  const { spalten, zeilen, hoch, ansichten } = brett;
  const bild = bildMasse(spalten, zeilen, hoch);
  const hoehe = (x: number, y: number) => stand.hoehen[y * spalten + x] ?? 0;
  const zug = (x: number, y: number, wie = um) => onStand?.(typeof wie === "number" ? stelleTurm(brett, stand, x, y, wie) : baue(brett, stand, x, y, wie === "dazu" ? 1 : -1));
  const innen = useMemo(() => new Set(brett.bemalt ? versteckte(stand.hoehen, spalten).map(String) : []), [brett, stand, spalten]);
  const markiert = new Set((stellen ?? []).map((s) => `${s[0]}-${s[1]}`));

  const taste = (e: KeyboardEvent, [x, y]: Zelle) => {
    const schritt = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Zelle>)[e.key];
    if (schritt) {
      e.preventDefault();
      const neu: Zelle = [Math.max(0, Math.min(spalten - 1, x + schritt[0])), Math.max(0, Math.min(zeilen - 1, y + schritt[1]))];
      setZeiger(neu);
      e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-zelle="${neu.join("-")}"]`)?.focus();
    } else if (e.key === "+" || e.key === "-" || e.key === "Backspace") { e.preventDefault(); zug(x, y, e.key === "+" ? "dazu" : "weg"); }
    else if (brett.hoehenwahl && /^\d$/.test(e.key)) { e.preventDefault(); zug(x, y, Number(e.key)); }
  };

  // Wischen stellt alle berührten Türme auf dieselbe Höhe
  const wischt = brett.hoehenwahl && typeof um === "number" && spielt;
  const streift = (e: PointerEvent) => {
    const w = wisch.current;
    if (!w || typeof um !== "number") return;
    const zelle = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-zelle]")?.dataset.zelle;
    if (!zelle || zelle === w.letzte) return;
    const [x, y] = zelle.split("-").map(Number), neu = stelleTurm(brett, w.stand, x, y, um);
    wisch.current = { letzte: zelle, stand: neu, bewegt: w.bewegt || neu !== w.stand };
    if (neu !== w.stand) onStand?.(neu, w.bewegt);
  };

  const planBreite = spalten + (ansichten ? RAND : 0.3), planHoehe = zeilen + (ansichten ? RAND + 0.5 : 0.75);
  const fuss = bedient ? 64 : 0;
  return (
    <div
      className={"knb knb-bauen" + (zeilen > 3 || ansichten ? " gross" : "")}
      style={{ ...masse(planBreite + 0.7 + bild.breite * 0.86, Math.max(planHoehe, bild.hoehe * 0.86), fuss), "--bp": planBreite, "--hp": planHoehe, "--bb": bild.breite, "--hb": bild.hoehe } as React.CSSProperties}
    >
      <div className="knb-bauplatz">
        <div className="knb-plan" style={{ width: `calc(var(--u) * ${ansichten ? planBreite : spalten})` }}>
          <div className="knb-planzeile">
            <div
              className={"knb-planfeld" + (wischt ? " wischt" : "")} role="group" aria-label="Plan von oben" style={{ gridTemplateColumns: `repeat(${spalten}, 1fr)`, width: `calc(var(--u) * ${spalten})` }}
              onPointerDown={wischt ? (e) => { wisch.current = { letzte: "", stand, bewegt: false }; (e.target as Element).releasePointerCapture?.(e.pointerId); streift(e); } : undefined}
              onPointerMove={wischt ? streift : undefined} onPointerUp={() => { wisch.current = null; }} onPointerCancel={() => { wisch.current = null; }} onPointerLeave={() => { wisch.current = null; }}
            >
              {stand.hoehen.map((h, i) => {
                const x = i % spalten, y = Math.floor(i / spalten), fest = istFest(brett, x, y), baum = istBaum(brett, x, y);
                const klasse = "knb-turm" + (h ? ` h${Math.min(h, 5)}` : "") + (baum ? " baum" : fest ? " fest" : "") + (markiert.has(`${x}-${y}`) ? " markiert" : "");
                const inhalt = baum ? <svg viewBox="-.5 -1 1 1.05" aria-hidden="true"><Baum x={0} y={0} /></svg> : h > 0 && <span key={h} className="knb-zahl">{h}</span>;
                return spielt && !fest ? (
                  <button
                    key={i} type="button" className={klasse} data-zelle={`${x}-${y}`} data-keep-enter tabIndex={zeiger[0] === x && zeiger[1] === y ? 0 : -1}
                    aria-label={`Reihe ${y + 1} von hinten, Spalte ${x + 1}: Höhe ${h}`} onClick={() => { setZeiger([x, y]); zug(x, y); }} onKeyDown={(e) => taste(e, [x, y])}
                    onPointerEnter={() => setZeige([x, y])} onPointerLeave={() => setZeige(null)}
                  >{inhalt}</button>
                ) : (
                  // Bäume und feste Türme bleiben mit den Pfeiltasten erreichbar, sonst hinge der Zeiger daran fest
                  <div key={i} className={klasse} data-zelle={`${x}-${y}`} role="img" tabIndex={spielt ? (zeiger[0] === x && zeiger[1] === y ? 0 : -1) : undefined} onKeyDown={spielt ? (e) => taste(e, [x, y]) : undefined} aria-label={`Reihe ${y + 1} von hinten, Spalte ${x + 1}: ${baum ? "Baum" : `Höhe ${h}${fest ? ", fest" : ""}`}`}>{inhalt}</div>
                );
              })}
            </div>
            {ansichten && (
              <svg className="knb-ansicht" viewBox={`0 0 ${RAND} ${zeilen}`} style={{ width: `calc(var(--u) * ${RAND})`, height: `calc(var(--u) * ${zeilen})` }} role="group" aria-label="Von rechts">
                {vonRechts(stand.hoehen, spalten).map((ist, y) => <Balken key={y} hoch={hoch} quer ist={ist} soll={ansichten.rechts[y]} bei={y} name={`Von rechts, Reihe ${y + 1} von hinten`} />)}
              </svg>
            )}
          </div>
          {ansichten ? (
            <div className="knb-planzeile">
              <div>
                <svg className="knb-ansicht" viewBox={`0 0 ${spalten} ${RAND}`} style={{ width: `calc(var(--u) * ${spalten})`, height: `calc(var(--u) * ${RAND})` }} role="group" aria-label="Von vorn">
                  {vonVorn(stand.hoehen, spalten).map((ist, x) => <Balken key={x} hoch={hoch} ist={ist} soll={ansichten.vorn[x]} bei={x} name={`Von vorn, Spalte ${x + 1}`} />)}
                </svg>
                <p className="knb-vorn" aria-hidden="true">von vorn</p>
              </div>
              <p className="knb-vorn rechts" aria-hidden="true">von rechts</p>
            </div>
          ) : <p className="knb-vorn" aria-hidden="true">vorn</p>}
        </div>
        <div className="knb-gebaeude">
          <Wuerfelbild
            spalten={spalten} zeilen={zeilen} hoch={hoch} hoehe={hoehe} zeige={zeige} baum={(x, y) => istBaum(brett, x, y)} innen={durch ? (x, y, z) => innen.has(String([x, y, z])) : undefined}
            hervor={stellen?.length === 1 && stellen[0].length === 3 ? stellen[0] : undefined} onTurm={spielt ? (x, y) => { if (!istFest(brett, x, y)) zug(x, y); } : undefined}
          />
        </div>
      </div>
      {bedient && <div className="knb-bauleiste">{brett.hoehenwahl ? (
        <div className={"knb-fuss knb-hoehen" + (spielt ? "" : " aus")} role="group" aria-label="Was passiert beim Tippen?">
          {(["weg", "dazu"] as const).map((wie) => <button key={wie} type="button" className={"knb-wahl" + (um === wie ? " an" : "")} aria-pressed={um === wie} aria-label={wie === "dazu" ? "Würfel dazu" : "Würfel weg"} onClick={() => setUm(wie)} data-keep-enter>{wie === "dazu" ? <Plus size={20} aria-hidden="true" /> : <Minus size={20} aria-hidden="true" />}</button>)}
          <i aria-hidden="true" />
          {Array.from({ length: hoch + 1 }, (_, h) => <button key={h} type="button" className={"knb-wahl" + (um === h ? " an" : "")} aria-pressed={um === h} aria-label={`Höhe ${h}`} onClick={() => setUm(h)} data-keep-enter>{h}</button>)}
        </div>
      ) : (
        <div className={"knb-fuss" + (spielt ? "" : " aus")} role="group" aria-label="Was passiert beim Tippen?">
          <button type="button" className={"knb-wahl" + (um === "dazu" ? " an" : "")} aria-pressed={um === "dazu"} onClick={() => setUm("dazu")} data-keep-enter><Plus size={20} aria-hidden="true" />Würfel dazu</button>
          <button type="button" className={"knb-wahl" + (um === "weg" ? " an" : "")} aria-pressed={um === "weg"} onClick={() => setUm("weg")} data-keep-enter><Minus size={20} aria-hidden="true" />Würfel weg</button>
        </div>
      )}
      {brett.bemalt && (
        // bleibt auch nach dem Lösen benutzbar: man darf in das fertige Gebäude hineinsehen
        <div className="knb-fuss">
          <button type="button" className={"knb-wahl knb-durch" + (durch ? " an" : "")} aria-pressed={durch} onClick={() => setDurch(!durch)} data-keep-enter><Eye size={20} aria-hidden="true" /><span>Durchsichtig</span></button>
          <span className="visually-hidden" aria-live="polite">{durch ? `${innen.size} Würfel ohne Farbe` : ""}</span>
        </div>
      )}</div>}
    </div>
  );
}
