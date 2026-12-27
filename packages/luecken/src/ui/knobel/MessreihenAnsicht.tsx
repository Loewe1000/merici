// Messreihen: Zettel in Reihen oder in ein Quadrat legen. Nach „Prüfen“ erscheinen der Reihe nach die Faktoren zwischen den Zetteln, danach füllen
// sich die Zettel einer Reihe mit festem Faktor so hoch wie ihre Zahl: So sieht man die Kurve. Vorher steht dort nur ein kleiner Pfeil.
// 1 Einheit = Breite eines Zettels.
import { formatNumber } from "../../content/check";
import { faktorText, linien, type MessreihenBrett, type MessreihenStand, wechsel } from "../../content/knobel/art-messreihen";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./messreihen.css";

const HOCH = 0.78, LUECKE = 0.66, ABSTAND = 0.17, TIEF = 0.52, VORRAT = 0.86;
const jeReihe = (b: MessreihenBrett) => (b.zettel.length > 9 ? b.zettel.length / 2 : 5);

export default function MessreihenAnsicht({ brett, stand, onStand, stellen }: BrettProps<MessreihenBrett>) {
  const t = useAblauf(), { reihen, laenge, quadrat, zettel } = brett, alle = linien(brett), zwischen = quadrat ? TIEF : ABSTAND;
  const breite = laenge + (laenge - 1) * LUECKE, feldHoch = reihen * HOCH + (reihen - 1) * zwischen, zeilen = Math.ceil(zettel.length / jeReihe(brett));
  const x = (p: number) => (p % laenge) * (1 + LUECKE), y = (p: number) => Math.floor(p / laenge) * (HOCH + zwischen);
  const zahl = (p: number): number | null => (stand.plaetze[p] === null ? null : zettel[stand.plaetze[p]!]);
  const markiert = new Set(t === 1 ? stellen?.map((s) => s[0]) : []);
  // Faktoren nacheinander, dann die Kurven
  const schritte = alle.flatMap((l, nr) => l.slice(1).map((nach, i) => ({ von: l[i], nach, nr, i }))), an = (k: number) => (t === null ? 0 : teil(t, (k / schritte.length) * 0.6, (k / schritte.length) * 0.6 + 0.08));
  const fest = alle.map((l) => { const z = l.map(zahl); return z.every((w): w is number => w !== null) && wechsel(z) < 0 && (quadrat || z[1] > z[0]); });
  const gut = (p: number) => (quadrat ? fest.every(Boolean) : fest[Math.floor(p / laenge)]);
  const hoechste = (p: number) => Math.max(...(quadrat ? alle.slice(0, reihen).flat() : alle[Math.floor(p / laenge)]).map((q) => zahl(q) ?? 0));
  const voll = (p: number) => (t !== null && gut(p) ? teil(t, 0.62 + (p % laenge) * 0.07, 0.76 + (p % laenge) * 0.07) * ((zahl(p) ?? 0) / hoechste(p)) : 0);
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: zettel.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "messreihen", plaetze } satisfies MessreihenStand)),
    name: (k) => formatNumber(zettel[k]),
    bild: (k, p) => <>{p !== null && voll(p) > 0 && <span className="mr-voll" style={{ height: `${voll(p) * 100}%` }} aria-hidden="true" />}<b className={zettel[k] > 999 ? "vier" : undefined}>{formatNumber(zettel[k])}</b></>,
  });
  const em = (n: number) => `calc(var(--u) * ${n})`;
  return (
    <div className={"knb knb-messreihen" + (quadrat ? " quadrat" : "")} style={masse(breite + 0.06, feldHoch + 0.3 + zeilen * VORRAT)}>
      <div className="mr-feld" role="group" aria-label={quadrat ? "Quadrat" : "Reihen"} style={{ width: em(breite), height: em(feldHoch) }}>
        {stand.plaetze.map((_, p) => legen.platz(p, `${quadrat ? "Zeile" : "Reihe"} ${Math.floor(p / laenge) + 1}, Platz ${(p % laenge) + 1}`, { klasse: "mr-platz" + (markiert.has(p) ? " gemeldet" : ""), style: { left: em(x(p)), top: em(y(p)), height: em(HOCH) } }))}
        {schritte.map(({ von, nach, nr, i }, k) => {
          const a = zahl(von), b = zahl(nach), sagt = a !== null && b !== null ? faktorText(a, b, 2, fest[nr]) : "", senkrecht = nr >= reihen, da = an(k), zeigt = da > 0 && a !== null && b !== null, werte = alle[nr].map((p) => zahl(p) ?? 0), faellt = !quadrat && werte.findIndex((w, j) => j > 0 && w <= werte[j - 1]) - 1, bricht = markiert.has(von) && markiert.has(nach) && !!t && (faellt !== false && faellt >= 0 ? faellt === i : i > 0 && wechsel(werte) === i);
          return (
            <span key={k} className={"mr-schritt" + (senkrecht ? " senkrecht" : "") + (fest[nr] && zeigt ? " fest" : "") + (bricht ? " bricht" : "")} role={zeigt ? "img" : undefined} aria-label={zeigt ? `mal ${sagt}` : undefined} aria-hidden={zeigt ? undefined : true}
              style={senkrecht ? { left: em(x(von)), top: em(y(von) + HOCH), width: em(1), height: em(TIEF) } : { left: em(x(von) + 1), top: em(y(von)), width: em(LUECKE), height: em(HOCH) }}>
              {zeigt && <span className={"mr-faktor" + (sagt.length > 3 && !sagt.includes("/") ? " lang" : "")} style={{ opacity: da }}><Term text={sagt.replace(/^(?!≈)/, "· ")} /></span>}
              <svg viewBox="0 0 24 10" aria-hidden="true"><path d="M2 5H21M16.5 1L21 5L16.5 9" /></svg>
            </span>
          );
        })}
      </div>
      <div className="pl-vorrat mr-vorrat" role="group" aria-label="Zettel" style={{ gridTemplateColumns: `repeat(${jeReihe(brett)}, ${em(Math.min(1.02, breite / jeReihe(brett)))})`, gridAutoRows: em(VORRAT) }}>
        {zettel.map((_, k) => legen.vorrat(k, "mr-fach", { "--dreh": `${[-2, 1.5, -1, 2.2, -1.6, 0.8, 1.9][k % 7]}deg` } as React.CSSProperties))}
      </div>
    </div>
  );
}
