// Stromkreis im Elektronenmodell (t: "elektronenkreis", Klasse 7): Batterie mit Plus- und Minuspol, Schalter, Lampe, Motor oder LED, auf Wunsch eine zweite
// in Reihe oder parallel und ein Strommesser. In den Leitungen sitzen viele Elektronen als blaue Punkte. Schalter antippen: alle Elektronen setzen sich
// gleichzeitig langsam in Bewegung (vom Minuspol durch den Kreis zum Pluspol), keines entsteht, keines verschwindet; die Lampe leuchtet sofort.
// Auf Wunsch laufen goldene Energiepakete von der Batterie zum Verbraucher, der Energie als Licht und thermische Energie an die Umgebung abgibt.
// Lücke „richtung“: An markierten Leitungsstücken Pfeile setzen (Antippen wechselt: kein Pfeil, hin, zurück). Mit „Bewegung reduzieren“ gibt es keine
// Animation, dafür Pfeile an den Leitungen. Geprüft wird nie hier (content/physik/elektronenkreis.ts).
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { ElektronenkreisContent, ElektronenkreisGap, GapInput } from "../../content";
import {
  EK_H, EK_W, elektronOrt, elektronenZahl, elektronenkreisLeer, elektronenkreisSolution, kreisAufbau, laenge, punktAufPfad, stellenVon, umlauf, wunschFuer,
  type Art, type Aufbau, type Bauteil, type Pt,
} from "../../content/physik/elektronenkreis";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./elektronenkreis.css";

type EkInput = Extract<GapInput, { kind: "elektronenkreis" }>;
type Zeigen = "elektronen" | "energie" | "beides";
const NO_GAP: ElektronenkreisGap = { gap: "elektronenkreis", modus: "richtung", art: "elektronen" };
/** Geschwindigkeit der Elektronen in Pixeln je Sekunde (Regler), langsam beginnen */
const TEMPO = [10, 22, 36, 56, 84];
const PAKET_FAKTOR = 2.2;
const ARTEN: Art[] = ["technisch", "elektronen", "energie"];

function useReduziert(): boolean {
  const [r, setR] = useState(() => (typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false));
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setR(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  return r;
}

const verbraucherNamen = (v: Bauteil[]) => { const w = v[0]?.typ === "motor" ? "Motor" : v[0]?.typ === "led" ? "LED" : "Lampe"; return v.length > 1 ? `zwei ${w === "Lampe" ? "Lampen" : w === "Motor" ? "Motoren" : "LEDs"}` : `${w === "Lampe" ? "eine" : w === "Motor" ? "ein" : "eine"} ${w}`; };
const pfadD = (p: Pt[]) => p.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");

/** Pfeil an einer Stelle der Leitung: Mitte x|y, Richtung w in Grad */
function Pfeil({ x, y, w, art }: { x: number; y: number; w: number; art: Art }) {
  return (
    <g className={"ek-pfeil " + art} transform={`translate(${x} ${y}) rotate(${w})`} aria-hidden="true">
      <line className="ek-pfeil-hinter" x1={-17} y1={0} x2={9} y2={0} />
      <polygon className="ek-pfeil-hinter-k" points="7,-10 22,0 7,10" />
      <line className="ek-pfeil-linie" x1={-17} y1={0} x2={9} y2={0} />
      <polygon className="ek-pfeil-kopf" points="7,-10 22,0 7,10" />
    </g>
  );
}

function Batterie({ b, teil }: { b: Aufbau["batterie"]; teil: "koerper" | "zeichen" }) {
  const y0 = Math.min(b.plus[1], b.minus[1]), y1 = Math.max(b.plus[1], b.minus[1]);
  const dir = b.plus[1] < b.minus[1] ? 1 : -1;
  return (
    <g aria-hidden="true">
      {teil === "koerper" && <>
      <rect className="ek-batt" x={b.x - 22} y={y0} width={44} height={y1 - y0} rx={9} />
      <rect className="ek-batt-plus" x={b.x - 22} y={b.plus[1] - (dir === 1 ? 0 : 12)} width={44} height={12} rx={4} />
      <rect className="ek-batt-minus" x={b.x - 22} y={b.minus[1] - (dir === 1 ? 12 : 0)} width={44} height={12} rx={4} />
      </>}
      {teil === "zeichen" && <>
        <text className="ek-pol" x={b.x} y={b.plus[1] + dir * 38}>+</text>
        <text className="ek-pol" x={b.x} y={b.minus[1] - dir * 28}>{"\u2212"}</text>
      </>}
    </g>
  );
}

function VerbraucherZeichen({ b, an, sperrt, dreh, rotorRef }: { b: Bauteil; an: boolean; sperrt: boolean; dreh: 1 | -1; rotorRef: (el: SVGGElement | null) => void }) {
  const leuchtet = an && !sperrt;
  if (b.typ === "motor") {
    return (
      <g transform={`translate(${b.x} ${b.y})`}>
        <circle className="ek-gehaeuse" r={28} />
        <g ref={rotorRef} className="ek-rotor" style={{ opacity: leuchtet ? 1 : 0.5 }}>
          <line x1={-17} y1={0} x2={17} y2={0} /><line x1={0} y1={-17} x2={0} y2={17} />
        </g>
        <text className="ek-m" y={1}>M</text>
        {leuchtet && <path className="ek-dreh" d={dreh === 1 ? "M-22 -26 A34 34 0 0 1 22 -26 M22 -26 l-9 -1 M22 -26 l-1 9" : "M22 -26 A34 34 0 0 0 -22 -26 M-22 -26 l9 -1 M-22 -26 l1 9"} />}
      </g>
    );
  }
  if (b.typ === "led") {
    return (
      <g transform={`translate(${b.x} ${b.y})`}>
        {leuchtet && <circle className="ek-glut led" r={42} />}
        <circle className={"ek-gehaeuse" + (leuchtet ? " led-an" : "")} r={28} />
        <g transform={`rotate(${b.w})`}>
          <polygon className="ek-diode" points="-11,-13 -11,13 12,0" />
          <line className="ek-diode-balken" x1={14} y1={-14} x2={14} y2={14} />
        </g>
        <path className="ek-lichtpfeil" d="M18 -32 l13 -13 m-8 0 h8 v8 M32 -20 l13 -13 m-8 0 h8 v8" />
      </g>
    );
  }
  return (
    <g transform={`translate(${b.x} ${b.y})`}>
      {leuchtet && <circle className="ek-glut" r={44} />}
      <circle className={"ek-gehaeuse" + (leuchtet ? " lampe-an" : "")} r={28} />
      <line className="ek-faden" x1={-14} y1={-14} x2={14} y2={14} /><line className="ek-faden" x1={-14} y1={14} x2={14} y2={-14} />
      {leuchtet && Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return <line key={i} className="ek-strahl" x1={36 * Math.cos(a)} y1={36 * Math.sin(a)} x2={46 * Math.cos(a)} y2={46 * Math.sin(a)} />; })}
    </g>
  );
}

/** Energie, die der Verbraucher an die Umgebung abgibt: zwei Pfeile nach außen */
function Abgabe({ b }: { b: Bauteil }) {
  const a0 = b.ausen ?? 0;
  const arten = b.typ === "motor" ? ["bewegung", "thermisch"] : b.typ === "led" ? ["strahlung", "thermisch"] : ["strahlung", "thermisch"];
  return (
    <g aria-hidden="true">
      {arten.map((art, i) => {
        const a = a0 + (i === 0 ? -34 : 34);
        return <g key={art} className={"ek-abgabe en-" + art} transform={`translate(${b.x} ${b.y}) rotate(${a})`}><line x1={50} y1={0} x2={80} y2={0} /><polygon points="76,-9 94,0 76,9" /></g>;
      })}
    </g>
  );
}

function SchalterZeichen({ b, an, frei, gross, onToggle }: { b: Bauteil; an: boolean; frei: boolean; gross: boolean; onToggle: () => void }) {
  const taste = (e: ReactKeyboardEvent<SVGGElement>) => { if (frei && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onToggle(); } };
  return (
    <g className={"ek-schalter" + (frei ? " frei" : "")} transform={`translate(${b.x} ${b.y})${gross ? " scale(2)" : ""}`} onClick={frei ? onToggle : undefined} onKeyDown={taste}
      role={frei ? "button" : undefined} tabIndex={frei ? 0 : undefined} aria-label={frei ? (an ? "Schalter öffnen" : "Schalter schließen") : undefined} aria-pressed={frei ? an : undefined}>
      <rect className="ek-sch-treffer" x={-44} y={-30} width={88} height={60} />
      <circle className="ek-kontakt" cx={-26} cy={0} r={4.5} /><circle className="ek-kontakt" cx={26} cy={0} r={4.5} />
      <line className="ek-hebel" x1={-26} y1={0} x2={an ? 26 : 16} y2={an ? 0 : -22} />
    </g>
  );
}

/** Zeigt den Kreis und, je nach Knoten, die Aufgabe „Richtung einzeichnen“ */
export function ElektronenkreisView({ node }: { node: ElektronenkreisContent }) {
  const gap = useMemo(() => node.draw ?? { ...NO_GAP, ...(node.szene ? { szene: node.szene } : {}) }, [node.draw, node.szene]);
  const hatLuecke = !!node.draw;
  const view = useGap(gap, elektronenkreisLeer(gap) as EkInput);
  const aufbau = useMemo(() => kreisAufbau(gap.szene), [JSON.stringify(gap.szene ?? {})]); // eslint-disable-line react-hooks/exhaustive-deps
  const reduziert = useReduziert();
  const editierbar = hatLuecke && view.editable;
  const loesung = hatLuecke && view.mode === "solution" && !view.ownCorrect;
  const fertig = hatLuecke && (loesung || view.mode === "done");
  const ids = useMemo(() => stellenVon(gap), [gap]);
  const input: EkInput = loesung ? elektronenkreisSolution(gap) : view.input.kind === "elektronenkreis" ? view.input : elektronenkreisLeer(gap);
  const fehler = hatLuecke && view.mark === "error" && view.mode === "edit";

  const still = !hatLuecke && (!!node.still || (!!node.verteilung && node.verteilung !== "gleichmaessig"));
  const verteilung = still ? node.verteilung ?? "gleichmaessig" : "gleichmaessig";
  const [an, setAn] = useState(!hatLuecke && !!node.an);
  const [tempo, setTempo] = useState(1);
  const [wahl, setWahl] = useState<Zeigen>(node.zeigen ?? "elektronen");
  useEffect(() => { if (fertig) setAn(true); }, [fertig]);
  const zeigen: Zeigen = hatLuecke ? gap.zeigen ?? "beides" : node.wahl ? wahl : node.zeigen ?? "elektronen";
  // Fehlbild „nur in der Batterie“: Im Draht läuft kein Elektron, also leuchtet nichts (physikalisch stimmig; die Frage nennt deshalb kein Leuchten)
  const keinStrom = still && verteilung === "nurBatterie";
  const schalterFrei = !still && (hatLuecke ? !!gap.beobachten || fertig : true);
  const laeuft = an && !aufbau.sperrt;
  const zeigeE = zeigen !== "energie";
  const zeigeP = zeigen !== "elektronen";

  // Elektronen: Wege, Zahl, Umlaufzeit
  const infos = useMemo(() => aufbau.wege.map((w) => umlauf(w)), [aufbau]);
  const N = useMemo(() => elektronenZahl(aufbau.wege[0]!), [aufbau]);
  const T = infos[0]!.T;
  const sichtbar = useMemo(() => {
    // Bildkarten: nur jedes zweite Elektron, dafür deutlich größer
    const dichte = (list: boolean[]) => (still ? list.map((v, k) => v && k % 2 === 0) : list);
    if (verteilung === "gleichmaessig") return dichte(Array.from({ length: N }, () => true));
    const wege0 = aufbau.wege[0]!;
    const iV = wege0.findIndex((a) => a.id === aufbau.verbraucherId);
    const fLampe = iV < 0 ? 0.5 : (infos[0]!.start[iV]! + infos[0]!.dauer[iV]!) / T;
    const batt = wege0.findIndex((a) => a.batterie);
    const fBatt = batt < 0 ? 0.9 : infos[0]!.start[batt]! / T;
    return dichte(Array.from({ length: N }, (_, k) => {
      const f = k === 0 ? 0 : 1 - k / N;
      if (verteilung === "haelfte") return f < 0.5;
      if (verteilung === "hinterLampeWeniger") return f <= fLampe || k % 3 === 0;
      return f >= fBatt - 0.03 || f <= 0.04;
    }));
  }, [verteilung, aufbau, infos, N, T, still]);

  // Energiepakete je Bahn
  const bahnLen = useMemo(() => aufbau.bahnen.map(laenge), [aufbau]);
  const bahnN = useMemo(() => bahnLen.map((l) => Math.max(2, Math.round(l / 46))), [bahnLen]);

  const tRef = useRef(0);
  const rotRef = useRef(0);
  const punkte = useRef<(SVGGElement | null)[]>([]);
  const pakete = useRef<(SVGRectElement | null)[][]>([]);
  const rotoren = useRef<(SVGGElement | null)[]>([]);

  /** Elektronen halten Abstand zu den Bauteilsymbolen (Schalter, Verbraucher, Strommesser) und zu den Batteriepolen: 0 auf dem Symbol, 1 ab 10 px Abstand */
  const freiheit = (p: Pt, inBatterie: boolean): number => {
    let f = 1;
    for (const b of aufbau.bauteile) {
      if (b.typ === "batterie") continue;
      const d = b.typ === "schalter"
        ? Math.max(Math.abs(p[0] - b.x) - 32 * (still ? 2 : 1), Math.abs(p[1] - b.y) - 13 * (still ? 2 : 1))
        : Math.hypot(p[0] - b.x, p[1] - b.y) - 28;
      f = Math.min(f, (d - (still ? 10 : 6)) / 3);
    }
    if (!inBatterie) for (const q of [aufbau.batterie.plus, aufbau.batterie.minus]) f = Math.min(f, (Math.hypot(p[0] - q[0], p[1] - q[1]) - 14) / 3);
    return Math.max(0, f);
  };
  const zeichne = useRef(() => {});
  zeichne.current = () => {
    const t = tRef.current;
    for (let k = 0; k < N; k++) {
      const g = punkte.current[k];
      if (!g) continue;
      const kl = k % aufbau.wege.length;
      const { p, i } = elektronOrt(aufbau.wege[kl]!, infos[kl]!, t - (k * T) / N);
      g.setAttribute("transform", `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`);
      const batt = !!aufbau.wege[kl]![i]!.batterie;
      g.style.opacity = batt ? "0" : String(freiheit(p, batt));
    }
    aufbau.bahnen.forEach((bahn, b) => {
      const L = bahnLen[b]!, n = bahnN[b]!;
      for (let j = 0; j < n; j++) {
        const el = pakete.current[b]?.[j];
        if (!el) continue;
        const w = (((t * PAKET_FAKTOR + (j + (b % 2 ? 0.5 : 0)) * (L / n)) % L) + L) % L;
        const p = punktAufPfad(bahn, w);
        el.setAttribute("transform", `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`);
        el.style.opacity = String(Math.max(0, Math.min(1, w / 22, (L - w) / 22)));
      }
    });
    for (const r of rotoren.current) r?.setAttribute("transform", `rotate(${rotRef.current.toFixed(1)})`);
  };

  useEffect(() => {
    zeichne.current();
    if (!laeuft || reduziert || still) return; // Bildkarten (still) bleiben stehen, auch mit geschlossenem Schalter
    let raf = 0, letzte = performance.now();
    const schritt = (jetzt: number) => {
      const dt = Math.min(0.08, (jetzt - letzte) / 1000);
      letzte = jetzt;
      tRef.current += TEMPO[tempo]! * dt;
      rotRef.current += aufbau.dreh * (60 + TEMPO[tempo]! * 4) * dt;
      zeichne.current();
      raf = requestAnimationFrame(schritt);
    };
    raf = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(raf);
  }, [laeuft, reduziert, still, tempo, aufbau, N]);
  useEffect(() => { zeichne.current(); }, [zeigen, an, verteilung]);

  const setze = (i: number) => {
    if (!editierbar) return;
    const alt = input.pfeile[i] ?? 0;
    const neu = ((alt + 1) % 3) as 0 | 1 | 2;
    view.activate();
    view.set({ kind: "elektronenkreis", pfeile: ids.map((_, j) => (j === i ? neu : input.pfeile[j] ?? 0)) });
  };
  const tasteMarker = (e: ReactKeyboardEvent<SVGGElement>, i: number) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setze(i); } };
  const umschalten = () => { if (schalterFrei) setAn((x) => !x); };

  // Pfeile an den Leitungen: gesetzte Pfeile des Kindes, dauerhafte Richtungen des Knotens, bei reduzierter Bewegung die laufenden Ströme
  const dauerhaft: Art[] = !hatLuecke ? [...(node.richtungen ?? []), ...(reduziert && laeuft && !still ? [...(zeigeE ? ["elektronen" as Art] : []), ...(zeigeP ? ["energie" as Art] : [])] : [])] : reduziert && laeuft ? [...(zeigeE ? ["elektronen" as Art] : []), ...(zeigeP ? ["energie" as Art] : [])] : [];
  const dauerArten = ARTEN.filter((a) => dauerhaft.includes(a));
  const markerMap = new Map<string, number>(ids.map((id, i) => [id, i]));

  const art0 = verbraucherNamen(aufbau.bauteile.filter((b) => b.id.startsWith("v")));
  const alt = `Schaltbild: Batterie, Schalter und ${art0}${aufbau.bauteile.some((b) => b.typ === "strommesser") ? " und Strommesser" : ""}, in den Leitungen Elektronen als Punkte. Der Schalter ist ${laeuft ? "geschlossen, alle Elektronen bewegen sich" : "offen"}.`;
  const live = laeuft && !still ? "Schalter geschlossen. Alle Elektronen setzen sich gleichzeitig in Bewegung." : "";
  // ein kurzer Satz; bleibt nach dem Lösen unsichtbar stehen, damit nichts springt
  const hinweis = hatLuecke ? (gap.art === "energie" ? "Tippe eine Stelle an, bis der Pfeil stimmt (oder keiner nötig ist)." : "Tippe eine Stelle an, bis der Pfeil stimmt.") : "";
  // Ausschnitt: ohne den leeren Rand oben und unten (der Parallelkreis mit Strommesser braucht die ganze Höhe)
  const spiegel = aufbau.batterie.plus[1] > aufbau.batterie.minus[1];
  const ganz = aufbau.layout === "parallel" && aufbau.bauteile.some((b) => b.typ === "strommesser");
  const vy0 = ganz ? 0 : spiegel ? EK_H - 328 : 20, vh = ganz ? EK_H : 308;
  // Zeichenerklärung nur, wo Energiepakete zu sehen sind und kein Umschalter sie schon erklärt
  const umschalter = !hatLuecke && !!node.wahl;
  const legende = !still && zeigeP && schalterFrei && !umschalter;
  const verbraucher = aufbau.bauteile.filter((b) => b.id.startsWith("v"));
  const rotorRefs = (i: number) => (el: SVGGElement | null) => { rotoren.current[i] = el; };

  return (
    <div className={"ct-elektronenkreis" + (hatLuecke ? markClass(view) : "")} data-gap={hatLuecke && view.index >= 0 ? view.index : undefined}>
      {hinweis && <p className={"pb-caption" + (editierbar ? "" : " verborgen")}>{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      <svg className={"ct-svg ek-szene" + (still ? " still" : "") + (editierbar ? " aktiv" : "") + (fehler ? " is-error" : "")} viewBox={`0 ${vy0} ${EK_W} ${vh}`} role={editierbar ? "group" : "img"} aria-label={editierbar ? "Stromkreis mit markierten Stellen für die Pfeile" : alt}>
        {/* Leitungen */}
        <g className="ek-draht" aria-hidden="true">
          {/* ein einziges Element: überlappende Teilstücke (Brücke über die Strommesser-Lücke) würden sonst an den Rändern doppelt abgedunkelt */}
          <path d={[...aufbau.stuecke.map((s) => pfadD(s.pfad)), ...aufbau.bruecken.map((p) => pfadD(p))].join(" ")} />
          {aufbau.knoten.map((p, i) => <circle key={i} className="ek-knoten" cx={p[0]} cy={p[1]} r={5.5} />)}
        </g>
        <Batterie b={aufbau.batterie} teil="koerper" />
        {!still && <text className="ek-text anfang" x={aufbau.batterie.x + 36} y={(aufbau.batterie.plus[1] + aufbau.batterie.minus[1]) / 2 + 5} aria-hidden="true">Batterie</text>}
        {/* dezente Ringe der markierten Stellen: unter den Elektronen */}
        {hatLuecke && aufbau.stuecke.filter((s) => markerMap.has(s.id)).map((s) => {
          const i = markerMap.get(s.id)!;
          const g = input.pfeile[i] ?? 0;
          const gut = fertig && g === wunschFuer(gap.art, s);
          return <circle key={s.id + "r"} className={"ek-ring" + (g === 0 ? " leer" : "") + (fehler && g !== 0 ? " is-error" : "") + (gut ? " ok" : "")} cx={s.marker.x} cy={s.marker.y} r={20} aria-hidden="true" />;
        })}
        {/* Elektronen (unter den Bauteilen: sie laufen hinter dem Symbol durch) */}
        <g className="ek-elektronen" aria-hidden="true" style={{ display: zeigeE ? undefined : "none" }}>
          {Array.from({ length: N }, (_, k) => {
            if (!sichtbar[k]) return null;
            const kl = k % aufbau.wege.length;
            const { p } = elektronOrt(aufbau.wege[kl]!, infos[kl]!, tRef.current - (k * T) / N);
            return (
              <g key={k} ref={(el) => { punkte.current[k] = el; }} transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`}>
                <circle className="ek-e" r={still ? 17 : 7} /><rect className="ek-e-minus" x={still ? -8.6 : -3.6} y={still ? -2.6 : -1.1} width={still ? 17.2 : 7.2} height={still ? 5.2 : 2.2} rx={1.6} />
              </g>
            );
          })}
        </g>
        {/* Bauteile */}
        {aufbau.bauteile.map((b) => {
          if (b.typ === "schalter") return <SchalterZeichen key={b.id} b={b} an={an} frei={schalterFrei} gross={still} onToggle={umschalten} />;
          if (b.typ === "strommesser") {
            return (
              <g key={b.id} transform={`translate(${b.x} ${b.y})`} aria-hidden="true">
                <circle className="ek-gehaeuse" r={28} />
              </g>
            );
          }
          return <VerbraucherZeichen key={b.id} b={b} an={an && !keinStrom} sperrt={aufbau.sperrt} dreh={aufbau.dreh} rotorRef={rotorRefs(verbraucher.indexOf(b))} />;
        })}
        {!still && aufbau.bauteile.filter((b) => b.label).map((b) => (
          <text key={b.id + "t"} className={"ek-text" + (b.label!.anker === "start" ? " anfang" : "")} x={b.label!.x} y={b.label!.y} aria-hidden="true">{b.label!.text}</text>
        ))}
        {/* Abgabe an die Umgebung */}
        {laeuft && zeigeP && verbraucher.map((b) => <Abgabe key={b.id} b={b} />)}
        {/* Energiepakete */}
        <g className="ek-pakete" aria-hidden="true" style={{ display: laeuft && zeigeP && !still ? undefined : "none" }}>
          {aufbau.bahnen.map((bahn, b) => (
            <g key={b}>
              <path className="ek-bahn" d={pfadD(bahn)} />
              {Array.from({ length: bahnN[b]! }, (_, j) => (
                <rect key={j} ref={(el) => { (pakete.current[b] ??= [])[j] = el; }} className="ek-paket" x={-7} y={-7} width={14} height={14} rx={3} />
              ))}
            </g>
          ))}
        </g>
        <Batterie b={aufbau.batterie} teil="zeichen" />
        {aufbau.bauteile.filter((b) => b.typ === "strommesser").map((b) => <text key={b.id + "a"} className="ek-m ek-a" x={b.x} y={b.y + 1} aria-hidden="true">A</text>)}
        {/* dauerhafte Pfeile */}
        {dauerArten.map((art, ai) => (
          <g key={art}>
            {aufbau.stuecke.filter((s) => (art === "energie" ? s.e === true : true)).map((s) => <Pfeil key={s.id} x={s.marker.x} y={s.marker.y + (dauerArten.length > 1 ? (ai - (dauerArten.length - 1) / 2) * 20 : 0)} w={s.marker.w + (art === "technisch" ? 0 : 180)} art={art} />)}
          </g>
        ))}
        {/* markierte Stellen der Lücke */}
        {hatLuecke && aufbau.stuecke.filter((s) => markerMap.has(s.id)).map((s) => {
          const i = markerMap.get(s.id)!;
          const g = input.pfeile[i] ?? 0;
          const soll = fertig ? wunschFuer(gap.art, s) : g;
          const gut = fertig && g === soll;
          return (
            <g key={s.id} className={"ek-stelle" + (g === 0 ? " leer" : "") + (fehler && g !== 0 ? " is-error" : "") + (gut ? " ok" : "")} role={editierbar ? "button" : undefined}
              tabIndex={editierbar ? 0 : undefined} aria-label={`${s.name}: ${g === 0 ? "noch kein Pfeil" : "Pfeil gesetzt"}`}
              onClick={() => setze(i)} onKeyDown={(e) => tasteMarker(e, i)}>
              <circle className="ek-stelle-treffer" cx={s.marker.x} cy={s.marker.y} r={44} />
              {soll !== 0 && <Pfeil x={s.marker.x} y={s.marker.y} w={s.marker.w + (soll === 2 ? 180 : 0)} art={gap.art} />}
            </g>
          );
        })}
      </svg>
      {!still && (
        <div className="ek-bedienung">
          {schalterFrei && (
            <button type="button" className="ek-knopf" onClick={umschalten} aria-pressed={an}>{an ? "Schalter öffnen" : "Schalter schließen"}</button>
          )}
          {schalterFrei && !reduziert && (
            <label className={"ek-tempo" + (an ? "" : " verborgen")}>
              <span>langsamer</span>
              <input type="range" min={0} max={TEMPO.length - 1} step={1} value={tempo} onChange={(e) => setTempo(Number(e.target.value))} aria-label="Geschwindigkeit der Elektronen" />
              <span>schneller</span>
            </label>
          )}
          {umschalter && (
            <div className="ek-wahl" role="group" aria-label="Was soll gezeigt werden?">
              {([["elektronen", "Elektronen"], ["energie", "Energie"], ["beides", "Beides"]] as [Zeigen, string][]).map(([w, t]) => (
                <button key={w} type="button" className={"ek-knopf" + (wahl === w ? " gewaehlt" : "")} aria-pressed={wahl === w} onClick={() => setWahl(w)}>
                  <svg viewBox={w === "beides" ? "-18 -10 36 20" : "-10 -10 20 20"} width={w === "beides" ? 33 : 16} height={w === "beides" ? 18 : 16} aria-hidden="true">
                    {w !== "energie" && <circle className="ek-e" cx={w === "beides" ? -8 : 0} r={7} />}
                    {w !== "elektronen" && <rect className="ek-paket" x={w === "beides" ? 2 : -7} y={-7} width={14} height={14} rx={3} />}
                  </svg>
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {legende && (
        <ul className="ek-legende" aria-label="Zeichenerklärung">
          {zeigeE && <li><svg viewBox="-10 -10 20 20" width={20} height={20} aria-hidden="true"><circle className="ek-e" r={8} /><rect className="ek-e-minus" x={-4} y={-1.2} width={8} height={2.4} rx={1} /></svg> Elektron</li>}
          {(!hatLuecke || laeuft) && <li><svg viewBox="-10 -10 20 20" width={20} height={20} aria-hidden="true"><rect className="ek-paket" x={-8} y={-8} width={16} height={16} rx={3} /></svg> Energie</li>}
          {hatLuecke && <li><svg viewBox="-10 -10 20 20" width={20} height={20} aria-hidden="true"><circle className="ek-ring" r={8} /></svg> Stelle zum Antippen</li>}
        </ul>
      )}
      {live && <span className="sr-only" aria-live="polite">{live}</span>}
      {hatLuecke && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
    </div>
  );
}
