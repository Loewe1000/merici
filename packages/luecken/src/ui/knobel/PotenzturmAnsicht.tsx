// Potenzturm: Karten zu Türmen stapeln, unten groß die Grundzahl, die Hochzahlen kleiner und versetzt darüber wie in der Schreibweise. Nach
// „Prüfen“ steigt hinter jedem Turm eine Säule: Der wertvollste füllt sein Feld, die anderen im Verhältnis dazu. Dann stehen die Werte darunter.
// 1 Einheit = Karte der Grundzahl.
import { type PotenzturmBrett, type PotenzturmStand, turmKarten, turmwert, wertText } from "../../content/knobel/art-potenzturm";
import { Term, termGroesse } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./potenzturm.css";

/** je Stockwerk: links, unten, Größe */
const STOCK = { 2: [[0.12, 0.1, 1], [1.1, 0.66, 0.82]], 3: [[0.1, 0.1, 1], [1.06, 0.6, 0.86], [1.88, 1.16, 0.78]] } as const;
const FELD = { 2: [2.04, 1.62], 3: [2.78, 2.08] } as const, WERT = 0.5, ABSTAND = 0.16;
const jeReihe = (b: PotenzturmBrett) => (b.karten.length > 6 ? 4 : 6);
const NAME = ["unten", "darüber", "ganz oben"], NR = ["Erster", "Zweiter", "Dritter"];

export default function PotenzturmAnsicht({ brett, stand, onStand, stellen }: BrettProps<PotenzturmBrett>) {
  const t = useAblauf(), { hoehe, tuerme, karten } = brett, [fb, fh] = FELD[hoehe], em = (n: number) => `calc(var(--u) * ${n})`;
  const zeilen = Math.ceil(karten.length / jeReihe(brett)), breite = Math.max(tuerme * fb + (tuerme - 1) * ABSTAND, jeReihe(brett) * 0.98);
  const werte = Array.from({ length: tuerme }, (_, nr) => { const k = turmKarten(brett, stand, nr); return k && turmwert(k); });
  const hoechster = Math.max(...werte.map((w) => (w && typeof w !== "string" && !w.minus ? w.ln : -Infinity)));
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: karten.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "potenzturm", plaetze } satisfies PotenzturmStand)),
    name: (k) => karten[k], bild: (k, p) => { const g = p === null ? 0.92 : STOCK[hoehe][p % hoehe][2]; return <span style={{ fontSize: em(termGroesse(karten[k], g, g, 0.54 * g)) }}><Term text={karten[k]} /></span>; },
  });
  return (
    <div className="knb knb-potenzturm" style={masse(breite, fh + WERT + 0.28 + zeilen)}>
      <div className="pt-reihe" style={{ gap: em(ABSTAND) }}>
        {werte.map((w, nr) => {
          const da = t !== null && w !== null, ohne = typeof w === "string", anteil = !da || ohne || w.minus ? 0 : Math.max(0.03, Math.exp(w.ln - hoechster)), gleich = da && !ohne && werte.some((x, i) => i !== nr && x !== null && typeof x !== "string" && x.marke === w.marke);
          return (
            <div key={nr} className={"pt-turm" + (t === 1 && stellen?.some(([s]) => s === nr) ? " gemeldet" : "") + (t === 1 && gleich ? " gleich" : "")} role="group" aria-label={`${NR[nr]} Turm`} style={{ width: em(fb) }}>
              <div className="pt-feld" style={{ height: em(fh) }}>
                {da && <span className="pt-saeule" style={{ height: `${teil(t, 0, 0.72) * anteil * 100}%` }} aria-hidden="true" />}
                {STOCK[hoehe].map(([x, y, g], i) => legen.platz(nr * hoehe + i, `${NR[nr].toLowerCase()} Turm, ${NAME[i]}`, { klasse: "pt-platz", style: { left: em(x), bottom: em(y), width: em(g), height: em(g) } }))}
              </div>
              <div className="pt-wert" style={{ height: em(WERT) }}>
                {da && t > 0.6 && <span style={{ opacity: teil(t, 0.72, 0.92) }}>{ohne ? "kein Wert" : /^(über|unter|fast)/.test(wertText(w)) ? wertText(w) : <Term text={wertText(w)} />}</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="pl-vorrat" role="group" aria-label="Karten" style={{ gridTemplateColumns: `repeat(${jeReihe(brett)}, ${em(0.98)})`, gridAutoRows: em(1) }}>{karten.map((_, k) => legen.vorrat(k, "pt-fach"))}</div>
    </div>
  );
}
