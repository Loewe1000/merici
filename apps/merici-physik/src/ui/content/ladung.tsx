// Geladene Körper (t: "ladung", Klasse 7): Luftballon, Stäbe, Folie, Wolltuch, Papierschnipsel, Haare, Kamm oder Kugeln mit Ladungszeichen.
// Elektronen sind kleine blaue „−“-Kreise, positive Ladungen rote „+“-Kreise; ein neutraler Körper hat gleich viele, ein Platz ohne Elektron ist gestrichelt.
// Drei Modi: „reiben“ (Tuch ziehen oder Knopf „Reiben“, mit jedem Strich wandert sichtbar ein Elektron, danach Annäherung an Papierschnipsel),
// „wirkung“ (aufgehängte Körper, je Paar anziehen oder abstoßen wählen, danach pendeln sie) und „zeichen“ (positiv, negativ oder neutral wählen).
// Ziehen mit Pointer Capture, Tastatur-Alternative, alle Antworten auch durch Antippen. Geprüft wird nie hier (content/physik/ladung.ts).
import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { GapInput, LadungArt, LadungContent, LadungGap, LadungKoerper } from "../../content";
import {
  Der, abgeberVon, kurzName, eNach, elektronenWort, geladenText, koerperName, ladungLeer, ladungSolution, maxStriche, mitKeine, paareVon, richtungWahr, schrittVon,
  vorzeichenText, wirkungWahr, zeichenAnzahl, zeichenWert, ZEICHEN_WORT, zielWort, type Zeichen,
} from "../../content/physik/ladung";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./ladung.css";

type LadungInput = Extract<GapInput, { kind: "ladung" }>;
const NO_GAP: LadungGap = { gap: "ladung", modus: "zeichen", koerper: [] };
const W = 520;

/** Form eines Körpers: Zeichenfläche (Mitte des Körpers = 0|0), Spalten, Anhängepunkt oben und Beschriftung unten */
interface Form { cols: number; reg: { x: number; y: number; w: number; h: number }; oben: number; unten: number }
const FORM: Record<LadungArt, Form> = {
  ballon: { cols: 2, reg: { x: -42, y: -46, w: 84, h: 84 }, oben: -70, unten: 86 },
  kunststoffstab: { cols: 2, reg: { x: -34, y: -58, w: 68, h: 116 }, oben: -66, unten: 66 },
  glasstab: { cols: 2, reg: { x: -34, y: -58, w: 68, h: 116 }, oben: -66, unten: 66 },
  folie: { cols: 2, reg: { x: -32, y: -56, w: 64, h: 112 }, oben: -66, unten: 66 },
  kamm: { cols: 2, reg: { x: -38, y: -63, w: 76, h: 66 }, oben: -66, unten: 66 },
  wolltuch: { cols: 2, reg: { x: -52, y: -34, w: 104, h: 68 }, oben: -42, unten: 54 },
  papier: { cols: 2, reg: { x: -38, y: -22, w: 76, h: 44 }, oben: -30, unten: 32 },
  haare: { cols: 2, reg: { x: -32, y: -56, w: 64, h: 112 }, oben: -66, unten: 66 },
  kugel: { cols: 2, reg: { x: -35, y: -34, w: 70, h: 68 }, oben: -46, unten: 48 },
};

function Umriss({ art }: { art: LadungArt }) {
  switch (art) {
    case "ballon":
      return (<><path className="ld-form" d="M0 70 l-8 15 h16z" /><ellipse className="ld-form" cx={0} cy={0} rx={60} ry={70} /><path className="ld-glanz" d="M-40 -32 Q-34 -54 -14 -62" /></>);
    case "kunststoffstab": case "glasstab":
      return (<><rect className="ld-form" x={-38} y={-66} width={76} height={132} rx={13} /><path className="ld-glanz" d="M-28 -54 V40" /></>);
    case "folie":
      return (<path className="ld-form" d="M-38 -66 H38 Q46 -44 38 -22 Q30 0 38 22 Q46 44 38 66 H-38 Q-46 44 -38 22 Q-30 0 -38 -22 Q-46 -44 -38 -66Z" />);
    case "kamm":
      return (<>{Array.from({ length: 8 }, (_, i) => <rect key={i} className="ld-form" x={-40 + i * 10.5} y={0} width={6.5} height={66} rx={2} />)}<rect className="ld-form" x={-42} y={-66} width={84} height={72} rx={8} /></>);
    case "wolltuch":
      return (<>{Array.from({ length: 10 }, (_, i) => <line key={i} className="ld-franse" x1={-54 + i * 12} y1={42} x2={-54 + i * 12} y2={54} />)}<rect className="ld-form" x={-62} y={-42} width={124} height={86} rx={10} /></>);
    case "papier":
      return <path className="ld-form" d="M-42 -26 L40 -30 L44 26 L-40 30Z" />;
    case "haare":
      return (<><path className="ld-form" d="M0 -66 C26 -66 36 -30 32 10 C30 40 22 66 0 66 C-22 66 -30 40 -32 10 C-36 -30 -26 -66 0 -66Z" /><path className="ld-glanz" d="M-16 -50 C-22 -10 -18 30 -12 54 M12 -52 C18 -10 16 30 10 56" /></>);
    default:
      return <circle className="ld-form" cx={0} cy={0} r={46} />;
  }
}

/** gemeinsame Höhe der Namen: unter dem untersten Körper */
const nameHoehe = (m: LadungKoerper[]) => Math.max(...m.map((k) => FORM[k.art].unten)) + 22;

/** feste Zeichengröße für alle Körper (der schmalste Körper, die Folie, gibt sie vor) */
const R_ZEICHEN = 7.2;

/** Plus- und Minuszeichen im Körper: je Zelle ein „+“ links und ein Elektron rechts, Überschuss in zusätzlichen Zellen, Mangel als leerer Platz */
function Ladungszeichen({ k, e }: { k: LadungKoerper; e: number }) {
  const f = FORM[k.art];
  const { plus, minus } = zeichenAnzahl(k, e);
  const zellen = plus + Math.max(0, e);
  const rows = Math.ceil(zellen / f.cols);
  const cw = f.reg.w / f.cols, ch = Math.min(28, f.reg.h / rows);
  const r = Math.min(cw / 4.5, ch / 2.3, R_ZEICHEN);
  const y0 = f.reg.y + (f.reg.h - rows * ch) / 2;
  const glyph = r * 1.9;
  return (
    <g aria-hidden="true">
      {Array.from({ length: zellen }, (_, z) => {
        const cx = f.reg.x + ((z % f.cols) + 0.5) * cw, cy = y0 + (Math.floor(z / f.cols) + 0.5) * ch;
        const hatPlus = z < plus;
        const hatElektron = z >= plus || z < minus;
        return (
          <g key={z}>
            {hatPlus && <g className="ld-plus"><circle cx={cx - r * 1.2} cy={cy} r={r} /><text x={cx - r * 1.2} y={cy} fontSize={glyph}>+</text></g>}
            {hatElektron
              ? <g className="ld-minus"><circle cx={cx + r * 1.2} cy={cy} r={r} /><text x={cx + r * 1.2} y={cy} fontSize={glyph}>−</text></g>
              : <circle className="ld-loch" cx={cx + r * 1.2} cy={cy} r={r} />}
          </g>
        );
      })}
    </g>
  );
}

/** nur das Gesamtzeichen: + rot, − blau, 0 grau */
function Abzeichen({ e }: { e: number }) {
  const z = zeichenWert(e);
  // ungeladen: kein Zeichen (eine unbeschriftete graue 0 verwirrte)
  if (z === 3) return null;
  return (
    <g className={z === 1 ? "ld-plus" : z === 2 ? "ld-minus" : "ld-null"} aria-hidden="true">
      <circle cx={0} cy={0} r={24} /><text x={0} y={0} fontSize={40}>{z === 1 ? "+" : "−"}</text>
    </g>
  );
}

const kurzLabel = kurzName;

/** Legende für das gestrichelte Zeichen (fehlendes Elektron), nur wo es vorkommen kann */
function Legende({ zeigen = true }: { zeigen?: boolean }) {
  return (
    <p className="ld-legende" style={zeigen ? undefined : { visibility: "hidden" }} aria-hidden={zeigen ? undefined : true}>
      <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden="true"><circle className="ld-loch" cx={11} cy={11} r={8.5} /></svg>
      <span>gestrichelt = fehlendes Elektron</span>
    </p>
  );
}

/** ein Körper mit Zeichen und Namen; Mitte bei 0|0; anz = was von der Ladung zu sehen ist */
function Koerper({ k, e, anz, ohneName, nameY }: { k: LadungKoerper; e: number; anz: "zeichen" | "gesamt" | "keine"; ohneName?: boolean; nameY?: number }) {
  const f = FORM[k.art];
  return (
    <g className={`ld-koerper ld-${k.art}`}>
      <Umriss art={k.art} />
      {anz === "zeichen" ? <Ladungszeichen k={k} e={e} /> : anz === "gesamt" ? <Abzeichen e={e} /> : null}
      {!ohneName && <text className="ld-name" x={0} y={nameY ?? f.unten + 22}>{kurzLabel(k)}</text>}
    </g>
  );
}

/** Ladung als Satz für die Vorlesehilfe, nur wenn sie zu sehen ist */
const zuSehen = (k: LadungKoerper, e: number, anz: "zeichen" | "gesamt" | "keine") =>
  `${koerperName(k)}${anz === "keine" ? "" : anz === "gesamt" ? `, ${geladenText(e)}` : e === 0 ? ", ungeladen, gleich viele Plus- und Minuszeichen" : `, ${geladenText(e)}, ${zielWort(e)}`}`;

export function LadungView({ node }: { node: LadungContent }) {
  const gap = node.draw ?? NO_GAP;
  const hatLuecke = !!node.draw;
  const view = useGap(gap, ladungLeer(gap) as LadungInput);
  const editierbar = hatLuecke && view.editable;
  const loesung = hatLuecke && view.mode === "solution" && !view.ownCorrect;
  const eigene = view.input.kind === "ladung" && view.input.wirkung.length === (gap.modus === "wirkung" ? paareVon(gap).length : 0) && view.input.zeichen.length === (gap.modus === "zeichen" ? gap.koerper.length : 0);
  const input: LadungInput = hatLuecke ? (loesung ? ladungSolution(gap) : eigene ? (view.input as LadungInput) : ladungLeer(gap)) : ladungLeer(gap);
  const fehler = hatLuecke && view.mark === "error" && view.mode === "edit";
  const set = (next: Partial<LadungInput>) => { if (!editierbar) return; view.activate(); view.set({ ...input, ...next }); };

  if (!hatLuecke) return <LadungReihe koerper={node.koerper ?? []} anzeige={node.anzeige ?? "zeichen"} caption={node.caption} />;
  const rahmen = (inhalt: ReactNode, hinweis: string) => (
    <div className={"ct-ladung" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
      {editierbar && hinweis && <p className="pb-caption">{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {inhalt}
      <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />
    </div>
  );
  if (gap.modus === "reiben") return rahmen(<Reiben gap={gap} input={input} editierbar={editierbar} loesung={loesung} fehler={fehler} fertig={view.mode === "done" || loesung} set={set} />,
    "");
  if (gap.modus === "wirkung") return rahmen(<Wirkung gap={gap} input={input} editierbar={editierbar} fehler={fehler} bewegt={view.mode === "done" || loesung} set={set} />, paareVon(gap).length === 1 ? "Tippe eine Antwort an." : "Tippe für jedes Paar eine Antwort an.");
  return rahmen(<Zeichnen gap={gap} input={input} editierbar={editierbar} fehler={fehler} loesung={view.mode === "done" || loesung} set={set} />,
    "Tippe für jeden Körper eine Ladung an.");
}

// ---------------------------------------------------------------------------
// Anzeige ohne Lücke

function LadungReihe({ koerper, anzeige, caption }: { koerper: LadungKoerper[]; anzeige: "zeichen" | "gesamt" | "keine"; caption?: string }) {
  const n = Math.max(1, koerper.length), slot = Math.min(170, Math.max(140, W / n));
  const breite = slot * n;
  return (
    <div className="ct-ladung">
      {caption && <p className="pb-caption">{caption}</p>}
      <svg className="ct-svg ld-szene" viewBox={`0 0 ${breite} 220`} role="img" aria-label={`Geladene Körper: ${koerper.map((k) => zuSehen(k, k.e, k.fest && anzeige === "keine" ? "gesamt" : anzeige)).join("; ")}`}>
        {koerper.map((k, i) => (
          <g key={i} transform={`translate(${slot * (i + 0.5)} 104)`}><Koerper k={k} e={k.e} anz={k.fest && anzeige === "keine" ? "gesamt" : anzeige} nameY={nameHoehe(koerper)} /></g>
        ))}
      </svg>
      {anzeige === "zeichen" && koerper.some((k) => k.e < 0) && <Legende />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modus „zeichen“

const ZEICHEN_TASTEN: [Zeichen, string][] = [[1, "positiv"], [2, "negativ"], [3, "neutral"]];

function Zeichnen({ gap, input, editierbar, fehler, loesung, set }: { gap: LadungGap; input: LadungInput; editierbar: boolean; fehler: boolean; loesung: boolean; set: (n: Partial<LadungInput>) => void }) {
  const m = gap.koerper;
  const anzeige = gap.anzeige ?? "zeichen";
  const n = Math.max(1, m.length), slot = Math.min(170, Math.max(140, W / n)), breite = slot * n;
  const bs = gap.beobachtungen ?? [];
  const waehle = (i: number, z: Zeichen) => { const zeichen = [...input.zeichen]; zeichen[i] = zeichen[i] === z ? 0 : z; set({ zeichen }); };
  // ohne Beobachtungen ist die Lösung im Bild zu sehen: falsche Zeile markieren
  const falsch = (i: number) => fehler && bs.length === 0 && input.zeichen[i] !== 0 && input.zeichen[i] !== zeichenWert(m[i]!.e);
  return (
    <>
      <svg className="ct-svg ld-szene" viewBox={`0 0 ${breite} 220`} role="img" aria-label={`Körper: ${m.map((k) => zuSehen(k, k.e, k.fest && anzeige === "keine" ? "gesamt" : anzeige)).join("; ")}`}>
        {m.map((k, i) => (
          <g key={i} transform={`translate(${slot * (i + 0.5)} 104)`}><Koerper k={k} e={k.e} anz={k.fest && anzeige === "keine" ? "gesamt" : anzeige} nameY={nameHoehe(m)} /></g>
        ))}
      </svg>
      {anzeige === "zeichen" && m.some((k) => k.e < 0) && <Legende />}
      {bs.length > 0 && (
        <ul className="ld-beob" aria-label="Beobachtungen">
          {bs.map((b, i) => (
            <li key={i}>
              <span className={"ld-pfeile " + (b.wirkung === "anziehen" ? "an" : "ab")} aria-hidden="true">{b.wirkung === "anziehen" ? "→ ←" : "← →"}</span>
              <span>{kurzName(m[b.a]!)} und {kurzName(m[b.b]!)} {b.wirkung === "anziehen" ? "ziehen sich an" : "stoßen sich ab"}.</span>
            </li>
          ))}
        </ul>
      )}
      <div className="ld-wahl kompakt" role="group" aria-label="Ladung je Körper">
        {m.map((k, i) => {
          if (k.fest) return <div key={i} className="ld-wahl-zeile fest"><span className="ld-wahl-name">{koerperName(k)}</span><span className="ld-fest">ist {vorzeichenText(k.e)} geladen (vorgegeben)</span></div>;
          const z = input.zeichen[i] ?? 0;
          return (
            <div key={i} className={"ld-wahl-zeile" + (falsch(i) ? " is-error" : "")} role="radiogroup" aria-label={`Ladung von ${koerperName(k)}`}>
              <span className="ld-wahl-name">{koerperName(k)}</span>
              <span className="ld-tasten">
                {ZEICHEN_TASTEN.map(([w, text]) => (
                  <button key={w} type="button" role="radio" aria-checked={z === w} className={"ld-taste" + (z === w ? " gewaehlt" : "")} disabled={!editierbar} onClick={() => waehle(i, w)}>
                    <span className={"ld-taste-zeichen z" + w} aria-hidden="true">{w === 1 ? "+" : w === 2 ? "−" : "0"}</span>{text}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
      {loesung && <p className="visually-hidden" aria-live="polite">{m.map((k) => `${koerperName(k)}: ${ZEICHEN_WORT[zeichenWert(k.e)]}`).join(". ")}</p>}
    </>
  );
}

// ---------------------------------------------------------------------------
// Modus „wirkung“

const WAHL_TEXT: Record<1 | 2 | 3, string> = { 1: "ziehen sich an", 2: "stoßen sich ab", 3: "keine Kraft" };

function Wirkung({ gap, input, editierbar, fehler, bewegt, set }: { gap: LadungGap; input: LadungInput; editierbar: boolean; fehler: boolean; bewegt: boolean; set: (n: Partial<LadungInput>) => void }) {
  const m = gap.koerper;
  const anzeige = gap.anzeige ?? "zeichen";
  const paare = paareVon(gap);
  const n = Math.max(2, m.length), slot = Math.min(190, W / n), breite = slot * n;
  const keine = mitKeine(gap);
  const waehle = (i: number, w: 1 | 2 | 3) => { const wirkung = [...input.wirkung]; wirkung[i] = wirkung[i] === w ? 0 : w; set({ wirkung }); };
  const CY = 150;
  // Neigung jedes Körpers: zum Nachbarn (anziehen) oder weg (abstoßen), nur nach richtiger Antwort
  const winkel = m.map((_, i) => {
    let a = 0;
    paare.forEach(([p, q]) => {
      const w = wirkungWahr(m[p]!.e, m[q]!.e);
      if (w === 3 || (i !== p && i !== q)) return;
      const anderer = i === p ? q : p;
      a += (anderer > i ? 1 : -1) * (w === 1 ? 1 : -1) * 11;
    });
    return Math.max(-16, Math.min(16, a));
  });
  return (
    <>
      <svg className="ct-svg ld-szene" viewBox={`0 0 ${breite} 270`} role="img" aria-label={`Aufgehängte Körper nebeneinander: ${m.map((k) => zuSehen(k, k.e, anzeige)).join("; ")}`}>
        <rect className="ld-balken" x={8} y={8} width={breite - 16} height={9} rx={4} aria-hidden="true" />
        {m.map((k, i) => {
          const ax = slot * (i + 0.5), f = FORM[k.art];
          return (
            <g key={i} className="ld-pendel" style={{ transform: `rotate(${bewegt ? winkel[i] : 0}deg)`, transformOrigin: `${ax}px 14px` }}>
              <line className="ld-faden" x1={ax} y1={14} x2={ax} y2={CY + f.oben} aria-hidden="true" />
              <g transform={`translate(${ax} ${CY})`}><Koerper k={k} e={k.e} anz={anzeige} ohneName /></g>
            </g>
          );
        })}
        {m.map((k, i) => <text key={i} className="ld-name" x={slot * (i + 0.5)} y={256} aria-hidden="true">{kurzLabel(k)}</text>)}
      </svg>
      {anzeige === "zeichen" && m.some((k) => k.e < 0) && <Legende />}
      <div className="ld-wahl" role="group" aria-label="Wirkung je Paar">
        {paare.map(([a, b], i) => {
          const w = input.wirkung[i] ?? 0;
          const falsch = fehler && w !== 0 && w !== wirkungWahr(m[a]!.e, m[b]!.e);
          const optionen: (1 | 2 | 3)[] = keine ? [1, 2, 3] : [1, 2];
          return (
            <div key={i} className={"ld-wahl-zeile" + (falsch ? " is-error" : "")} role="radiogroup" aria-label={`${koerperName(m[a]!)} und ${koerperName(m[b]!)}`}>
              <span className="ld-wahl-name">{koerperName(m[a]!)} und {koerperName(m[b]!)}</span>
              <span className="ld-tasten">
                {optionen.map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={w === k} className={"ld-taste" + (w === k ? " gewaehlt" : "")} disabled={!editierbar} onClick={() => waehle(i, k)}>{WAHL_TEXT[k]}</button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
      {bewegt && <p className="visually-hidden" aria-live="polite">{paare.map(([a, b]) => `${koerperName(m[a]!)} und ${koerperName(m[b]!)}: ${WAHL_TEXT[wirkungWahr(m[a]!.e, m[b]!.e)]}`).join(". ")}</p>}
    </>
  );
}

// ---------------------------------------------------------------------------
// Modus „reiben“

/** „vom Kamm zu den Haaren“: Wortformen je Körper (eigene Namen wie „Körper A“ ohne Artikel) */
const VON: Partial<Record<LadungArt, [string, string]>> = {
  ballon: ["vom Luftballon", "zum Luftballon"], kunststoffstab: ["vom Kunststoffstab", "zum Kunststoffstab"], glasstab: ["vom Glasstab", "zum Glasstab"],
  folie: ["vom Folienstreifen", "zum Folienstreifen"], kamm: ["vom Kamm", "zum Kamm"], wolltuch: ["vom Wolltuch", "zum Wolltuch"],
  haare: ["von den Haaren", "zu den Haaren"], kugel: ["von der Kugel", "zur Kugel"],
};
function vonZu(a: LadungKoerper, b: LadungKoerper): string {
  const v = !a.name && VON[a.art] ? VON[a.art]![0] : `von ${koerperName(a)}`;
  const z = !b.name && VON[b.art] ? VON[b.art]![1] : `zu ${koerperName(b)}`;
  return `${v} ${z}`;
}

const FX = 150, MX = 330, CYR = 122, HUB = 44, STRICH = 52, TISCH = 262;

function Reiben({ gap, input, editierbar, loesung, fehler, fertig, set }: { gap: LadungGap; input: LadungInput; editierbar: boolean; loesung: boolean; fehler: boolean; fertig: boolean; set: (n: Partial<LadungInput>) => void }) {
  const m = gap.koerper;
  const anzeige = gap.anzeige ?? "zeichen";
  const svgRef = useRef<SVGSVGElement>(null);
  const [zieht, setZieht] = useState<number | null>(null);
  const [versatz, setVersatz] = useState(0);
  const [nah, setNah] = useState(false);
  const [flug, setFlug] = useState(0);
  const anker = useRef(0);
  const tuch = m[0]!.art === "wolltuch" && m[1]!.art !== "wolltuch" ? 0 : 1;
  const fest = 1 - tuch;
  const geber = abgeberVon(gap), nehmer = 1 - geber;
  const max = maxStriche(gap);
  const e = eNach(gap, input.striche);
  // Im Schritt „Wohin wandern die Elektronen?“ keine Schnipsel: Sie liegen unter dem gehaltenen Körper und verrieten die Antwort (Lehrkraft 18.11.2026)
  const schnipsel = gap.schnipsel !== false && !gap.richtungWaehlen;
  const halten = nah && schnipsel;
  const eHalt = e[fest]!;
  const hebung = eHalt === 0 ? 0 : 16 + Math.min(4, Math.abs(eHalt)) * 7;
  const zentrum = (i: number) => (i === fest ? FX : MX + versatz);

  const reibe = () => {
    if (!editierbar || input.striche >= max) return;
    set({ striche: input.striche + 1 });
    setFlug((f) => f + 1);
    setVersatz((v) => (v > 0 ? -HUB : HUB));
  };
  const von = (ev: { clientX: number; clientY: number }): number | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
  };
  const down = (ev: ReactPointerEvent<SVGSVGElement>) => {
    if (!editierbar || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    if (!(ev.target as Element).closest(".ld-mover")) return;
    const x = von(ev);
    if (x === null) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    setZieht(ev.pointerId);
    anker.current = x;
  };
  const bewege = (ev: ReactPointerEvent<SVGSVGElement>) => {
    if (zieht === null || ev.pointerId !== zieht) return;
    ev.preventDefault();
    const x = von(ev);
    if (x === null) return;
    setVersatz(Math.max(-HUB, Math.min(HUB, x - MX)));
    if (Math.abs(x - anker.current) >= STRICH) { anker.current = x; reibe(); }
  };
  const loslassen = (ev: ReactPointerEvent<SVGSVGElement>) => { if (zieht !== null && ev.pointerId === zieht) { setZieht(null); setVersatz(0); } };
  const taste = (ev: ReactKeyboardEvent<SVGGElement>) => {
    if (!editierbar) return;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight" || ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); reibe(); }
  };
  const neu = () => { set({ striche: 0 }); setVersatz(0); setFlug(0); };
  const waehleRichtung = (r: 1 | 2) => set({ richtung: input.richtung === r ? 0 : r });

  const sichtbar = anzeige !== "keine";
  const flugBei = (i: number) => ({ x: zentrum(i), y: CYR });
  const start = flugBei(geber), ziel = flugBei(nehmer);
  const status = m.slice(0, 2).map((k, i) => `${koerperName(k)}: ${e[i] === 0 ? "ungeladen" : `${geladenText(e[i]!)}, ${zielWort(e[i]!)}`}`);
  const alt = `Reiben: ${koerperName(m[0]!)} und ${koerperName(m[1]!)}. ${sichtbar ? status.join(". ") + "." : ""}${input.striche > 0 ? ` ${input.striche} ${input.striche === 1 ? "Strich" : "Striche"}.` : ""}`;
  const dX = ziel.x - start.x, dY = ziel.y - start.y;
  const festBez = koerperName(m[fest]!), tuchBez = koerperName(m[tuch]!);

  return (
    <>
      <svg ref={svgRef} className={"ct-svg ld-szene reiben" + (editierbar ? " aktiv" : "")} viewBox={`0 0 ${W} ${schnipsel ? 280 : 236}`} role="img" aria-label={alt}
        onPointerDown={down} onPointerMove={bewege} onPointerUp={loslassen} onPointerCancel={loslassen}>
        {schnipsel && <line className="ld-tisch" x1={20} y1={TISCH} x2={W - 20} y2={TISCH} aria-hidden="true" />}
        {/* der gehaltene Körper, bei „Annähern“ nach unten zu den Schnipseln */}
        <g className="ld-halt" style={{ transform: `translate(${FX}px, ${CYR + (halten ? 62 : 0)}px)` }}>
          <Koerper k={m[fest]!} e={e[fest]!} anz={anzeige} ohneName />
        </g>
        {schnipsel && Array.from({ length: 7 }, (_, i) => {
          const x = FX - 78 + i * 26, hoch = halten ? hebung * (0.75 + ((i * 37) % 5) / 10) : 0;
          const dreh = halten && eHalt !== 0 ? ((i % 2 ? 1 : -1) * (8 + (i * 13) % 22)) : (i % 2 ? 1 : -1) * 6;
          return (
            <g key={i} className="ld-schnipsel" style={{ transform: `translate(${x}px, ${TISCH - 5 - hoch}px) rotate(${dreh}deg)` }} aria-hidden="true"><rect x={-11} y={-5} width={22} height={10} rx={1.5} /><line x1={-6} y1={-1} x2={6} y2={-1} /><line x1={-6} y1={2.5} x2={3} y2={2.5} /></g>
          );
        })}
        {/* das Tuch (Mover) */}
        <g className={"ld-mover" + (zieht !== null ? " zieht" : "")} style={{ transform: `translate(${MX + versatz}px, ${CYR}px)` }} tabIndex={editierbar ? 0 : -1} role={editierbar ? "button" : undefined}
          aria-label={editierbar ? `${tuchBez}: Pfeiltaste oder Eingabetaste reibt einmal` : undefined} onKeyDown={taste}>
          <Koerper k={m[tuch]!} e={e[tuch]!} anz={anzeige} ohneName />
          <text className="ld-name" x={0} y={-90} aria-hidden="true">{kurzLabel(m[tuch]!)}</text>
          {editierbar && <rect className="ld-treffer" x={-70} y={-70} width={140} height={140} />}
        </g>
        <text className="ld-name" x={FX} y={32} aria-hidden="true">{kurzLabel(m[fest]!)}</text>
        {editierbar && input.striche === 0 && !zieht && <text className="ld-hinweis" x={MX} y={CYR + 84} aria-hidden="true">↔ hin und her ziehen</text>}
        {/* wandernde Elektronen */}
        {editierbar && flug > 0 && (
          <g transform={`translate(${start.x} ${start.y})`} aria-hidden="true"><g key={flug} className="ld-flug ld-minus" style={{ ["--dx" as string]: `${dX}px`, ["--dy" as string]: `${dY}px` }}><circle r={11} /><text fontSize={21}>−</text></g></g>
        )}
        {halten && eHalt === 0 && <text className="ld-hinweis" x={FX} y={TISCH - 66} aria-hidden="true">Nichts passiert.</text>}
      </svg>
      {sichtbar && anzeige === "zeichen" && <Legende zeigen={e.slice(0, 2).some((x) => x < 0)} />}
      {gap.richtungWaehlen && (
        <div className="ld-richtung" role="radiogroup" aria-label="Wohin wandern die Elektronen?">
          <span className="ld-wahl-name">Wohin wandern die Elektronen?</span>
          <span className="ld-tasten">
            {([1, 2] as const).map((r) => {
              const a = r === 1 ? 0 : 1, b = 1 - a;
              return <button key={r} type="button" role="radio" aria-checked={input.richtung === r} className={"ld-taste" + (input.richtung === r ? " gewaehlt" : "") + (fehler && input.richtung === r && r !== richtungWahr(gap) ? " is-error" : "")} disabled={!editierbar} onClick={() => waehleRichtung(r)}>{vonZu(m[a]!, m[b]!)}</button>;
            })}
          </span>
        </div>
      )}
      <div className="ld-knoepfe">
        <span className="ld-knoepfe-mitte"><button type="button" className="ld-knopf haupt" disabled={!editierbar || input.striche >= max} onClick={reibe}>Reiben</button>
        {schnipsel && <button type="button" className={"ld-knopf" + (nah ? " gewaehlt" : "")} aria-pressed={nah} onClick={() => setNah((v) => !v)}>{nah ? "Zurück nach oben" : `${koerperName(m[fest]!)} an die Schnipsel halten`}</button>}</span>
        {/* erst nach dem ersten Strich sichtbar; der Platz bleibt, damit die Knöpfe nicht springen */}
        {editierbar && <button type="button" className="ld-knopf" onClick={neu} disabled={input.striche === 0} style={input.striche === 0 ? { visibility: "hidden" } : undefined}>Neu beginnen</button>}
      </div>
      <div className={"ld-stand" + (fehler ? " is-error" : "")} aria-live="polite">
        {(gap.ziel || gap.richtungWaehlen) && <span className="ld-zaehler">Gerieben: <b>{input.striche}</b>-mal</span>}
        {sichtbar && input.striche > 0 && status.map((t, i) => <span key={i} className="ld-status">{t}</span>)}
        {(loesung || (fertig && !gap.richtungWaehlen)) && gap.ziel && <span className="ld-status">Ziel: {koerperName(m[gap.ziel.koerper]!)} hat {zielWort(gap.ziel.e)}.</span>}
      </div>
      {halten && <p className="visually-hidden" aria-live="polite">{eHalt === 0 ? `${Der(m[fest]!)} ist ungeladen: Die Schnipsel bleiben liegen.` : `${Der(m[fest]!)} ist geladen: Die Schnipsel springen hoch.`}</p>}
      <p className="visually-hidden">{`Mit jedem Reiben ${schrittVon(gap) === 1 ? "wandert ein Elektron" : `wandern ${elektronenWort(schrittVon(gap))}`} von einem Körper zum anderen. ${festBez} ist der gehaltene Körper.`}</p>
    </>
  );
}
