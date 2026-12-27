// Brettart „wellen“: Pizza von oben, auf dem Durchmesser liegen nummerierte Marken. Tippen irgendwo über oder unter einer Marke wählt sie (man muss den
// kleinen Punkt nicht treffen), Ziehen verschiebt sie. Der Schnitt zeichnet sich sofort, die Größe der Stücke zeigt sich erst nach „Prüfen“: Dann rutschen
// sie auseinander und tragen ihren Anteil.
import { useId, useState } from "react";
import { boegen, hoehe, markenVon, prozent, stuecke, type WellenBrett } from "../../content/knobel/art-wellen";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { Schieber } from "./Schieber";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./wellen.css";

const WEIT = 366, H = 328, R = 153, MX = WEIT / 2, MY = H / 2;
/** Belag [x, y, Drehung] in Hundertsteln des Radius, weit genug weg von den Marken */
const TOMATEN = [[-52, -42, 0], [8, -66, 30], [54, -38, 10], [-14, -32, 50], [-60, 34, 20], [-6, 46, 0], [44, 58, 40], [66, 27, 5], [-34, 70, 60]], BLAETTER = [[-28, -58, 20], [34, -50, 110], [74, -22, 60], [-78, -20, 140], [-34, 44, 80], [22, 30, 10], [18, 76, 150], [-80, 24, 40]];

export default function WellenAnsicht({ brett, stand, onStand }: BrettProps<WellenBrett>) {
  const { n, oliven, schnitte } = brett, spielt = !!onStand, id = useId(), t = useAblauf(), { geprueft } = useLage(), [hinweis, sage] = useHinweis(JSON.stringify(stand.marken));
  const [zuletzt, setZuletzt] = useState<number | null>(null), [zug, setZug] = useState<{ von: number; nach: number } | null>(null);
  const frei = (i: number) => i > 0 && i < n && !oliven.includes(i), e = (2 * R) / n, X = (i: number) => MX - R + i * e;
  const setze = (paare: [number, number][]) => { const marken = [...stand.marken]; for (const [i, m] of paare) marken[i] = m; onStand?.({ art: "wellen", marken }); };
  const tippe = (i: number) => { if (!frei(i)) { sage("Durch eine Olive geht kein Schnitt."); return; } setze([[i, (stand.marken[i] + 1) % (schnitte + 1)]]); setZuletzt(i); };
  const nah = (x: number) => Math.max(1, Math.min(n - 1, Math.round((x - (MX - R)) / e)));
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { const i = nah(p.x); if (stand.marken[i]) setZug({ von: i, nach: i }); },
    fahr: (p) => { const i = nah(p.x); if (zug && p.weit && frei(i) && (!stand.marken[i] || i === zug.von)) setZug({ ...zug, nach: i }); },
    hoch: (p) => { const z = zug; setZug(null); if (!p.weit) tippe(nah(p.x)); else if (z && z.nach !== z.von) { setze([[z.nach, stand.marken[z.von]], [z.von, 0]]); setZuletzt(z.nach); } },
    ab: () => setZug(null),
  });
  const wahl = zuletzt !== null && stand.marken[zuletzt] ? zuletzt : null;
  const neben = (d: 1 | -1): number | null => { if (wahl === null) return null; for (let i = wahl + d; i > 0 && i < n; i += d) if (frei(i) && !stand.marken[i]) return i; return null; };
  const rueck = (d: 1 | -1) => { const i = neben(d); return i === null ? null : () => { setze([[i, stand.marken[wahl!]], [wahl!, 0]]); setZuletzt(i); }; };
  useTasten(spielt && wahl !== null, (taste) => { const d = taste === "ArrowLeft" ? -1 : taste === "ArrowRight" ? 1 : 0; if (!d) return false; rueck(d)?.(); return true; });

  // ---- Schnitte und Stücke ----
  const bild = zug && zug.nach !== zug.von ? stand.marken.map((m, i) => (i === zug.nach ? stand.marken[zug.von] : i === zug.von ? 0 : m)) : stand.marken, a = markenVon({ art: "wellen", marken: bild }), b = markenVon({ art: "wellen", marken: bild }, 2);
  const linie = (m: readonly number[], zurueck = false) => { const l = boegen(n, m).map((k) => { const r = ((k.bis - k.von) * e) / 2; return `A${r} ${r} 0 0 ${k.hoch !== zurueck ? 1 : 0} ${X(zurueck ? k.von : k.bis)} ${MY}`; }); return (zurueck ? l.reverse() : l).join(""); };
  const RAND = `A${R} ${R} 0 0 1`, oben = `M${X(0)} ${MY}${RAND} ${X(n)} ${MY}`, da = t !== null, weg = da ? teil(t, 0.1, 0.7) : 0, kreuzt = schnitte === 2 && a.some((m) => b.includes(m));
  const teile = da ? (schnitte === 1 ? [`${oben}${linie(a, true)}Z`, `M${X(0)} ${MY}${linie(a)}${RAND} ${X(0)} ${MY}Z`] : [`${oben}${linie(a, true)}Z`, `M${X(0)} ${MY}${linie(a)}${linie(b, true)}Z`, `M${X(0)} ${MY}${linie(b)}${RAND} ${X(0)} ${MY}Z`]) : [`${oben}${RAND} ${X(0)} ${MY}Z`];
  // sauber getrennt? Nur dann sind die Teile echte Stücke
  const ganz = schnitte === 1 || (!kreuzt && Array.from({ length: n * 12 - 1 }, (_, i) => (i + 1) / 12).every((x) => hoehe(n, a, x) > hoehe(n, b, x) - 1e-9)), auseinander = ganz ? weg : 0;
  const treffer = da && !ganz ? Array.from({ length: n * 24 - 1 }, (_, i) => (i + 1) / 24).filter((x) => { const d = (q: number) => hoehe(n, a, q) - hoehe(n, b, q); return Math.abs(d(x)) < 1e-9 || (x < n - 1 / 24 && d(x) * d(x + 1 / 24) < -1e-12); }) : [];
  const lang = teile.length, wohin = (i: number) => (i - (lang - 1) / 2) * 15 * auseinander, klein = 1 - 0.06 * auseinander, werte = da && ganz ? stuecke(brett, stand) : null;
  /** breiteste Stelle eines Stücks, dort steht der Anteil */
  const mitte = (i: number): [number, number] => {
    // so hoch ist das Stück auf der ganzen Breite des Schilds
    const oben = (x: number) => (i === 0 ? Math.sqrt(x * (n - x)) : hoehe(n, i === 2 ? b : a, x)), unten = (x: number) => (i === lang - 1 ? -Math.sqrt(x * (n - x)) : hoehe(n, i === 0 ? a : b, x)), halb = 32 / e;
    let best = [n / 2, 0, -1e9];
    for (let k = 1; k < 48; k++) { const x = (k * n) / 48, l = [-1, -0.5, 0, 0.5, 1].map((q) => Math.max(0, Math.min(n, x + q * halb))), o = Math.min(...l.map(oben)), u = Math.max(...l.map(unten)), w = o - u - Math.abs(x - n / 2) * 0.12; if (w > best[2]) best = [x, (o + u) / 2, w]; }
    return [X(best[0]), MY - best[1] * e];
  };
  const belag = (
    <>
      <circle className="rand" cx={MX} cy={MY} r={R} /><circle className="kaese" cx={MX} cy={MY} r={R - 11} />
      {TOMATEN.map(([x, y, w], i) => <g key={i} transform={`translate(${MX + (x * R) / 100} ${MY + (y * R) / 100}) rotate(${w})`}><circle className="tomate" r={14} /><path className="kern" d="M0 -9V9M-9 0H9" /></g>)}
      {BLAETTER.map(([x, y, w], i) => <path key={i} className="blatt" transform={`translate(${MX + (x * R) / 100} ${MY + (y * R) / 100}) rotate(${w})`} d="M-9 0Q0 -7 9 0Q0 7 -9 0Z" />)}
    </>
  );
  const alt = !da && geprueft?.art === "wellen" ? stuecke(brett, geprueft) : null, NAME = schnitte === 1 ? ["oben", "unten"] : ["oben", "Mitte", "unten"], knopf = (m: number, x: number) => (m === 2 ? <path className="marke zwei" d={`M${x} ${MY - 9}L${x + 9} ${MY}L${x} ${MY + 9}L${x - 9} ${MY}Z`} /> : <circle className="marke eins" cx={x} cy={MY} r={8} />);
  return (
    <MitFuss
      klasse="knb-wellen" spielt={spielt} hinweis={hinweis}
      mehr={wahl !== null ? <Schieber name={`Marke ${wahl}`} links={rueck(-1)} rechts={rueck(1)} weg={() => setze([[wahl, 0]])}>Marke {wahl}{schnitte === 2 && <small>{stand.marken[wahl] === 1 ? "oberer Schnitt" : "unterer Schnitt"}</small>}</Schieber>
        : <p className="knb-noch">{schnitte === 1 ? "Tippe die Marken an, durch die der Schnitt geht." : "Marke einmal antippen: oberer Schnitt. Zweimal: unterer."}</p>}
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={`Pizza mit den Marken 1 bis ${n - 1}, Oliven auf ${oliven.join(", ")}. ${schnitte === 1 ? `Schnitt durch ${a.join(", ") || "noch keine Marke"}.` : `Oberer Schnitt durch ${a.join(", ") || "noch keine Marke"}, unterer durch ${b.join(", ") || "noch keine Marke"}.`}${werte ? ` ${NAME.map((w, i) => `${w} ${prozent(werte[i], n)}`).join(", ")}.` : ""}`} {...griff}>
            {ganz || !da ? teile.map((d, i) => (
              <g key={i} transform={`translate(${MX * (1 - klein)} ${MY * (1 - klein) + wohin(i)}) scale(${klein})`}>
                <clipPath id={`${id}s${i}`}><path d={d} /></clipPath>
                <g clipPath={`url(#${id}s${i})`}>{belag}</g>
                {da && <path className="umriss" d={d} />}
              </g>
            )) : belag}
            <g opacity={1 - auseinander}>
              <path className="durchmesser" d={`M${X(0)} ${MY}H${X(n)}`} />
              {b.length > 0 && <><path className="hof" d={`M${X(0)} ${MY}${linie(b)}`} /><path className="schnitt zwei" d={`M${X(0)} ${MY}${linie(b)}`} /></>}
              {a.length > 0 && <><path className="hof" d={`M${X(0)} ${MY}${linie(a)}`} /><path className="schnitt" d={`M${X(0)} ${MY}${linie(a)}`} /></>}
              {Array.from({ length: n - 1 }, (_, k) => k + 1).map((i) => <g key={i}>
                {oliven.includes(i) ? <g className="olive"><circle cx={X(i)} cy={MY} r={9} /><circle className="loch" cx={X(i)} cy={MY} r={3.4} /></g> : bild[i] ? knopf(bild[i], X(i)) : <circle className="marke" cx={X(i)} cy={MY} r={5} />}
                <text className="nummer" x={X(i)} y={MY + 20}>{i}</text>
              </g>)}
            </g>
            {treffer.map((x, i) => <circle key={i} className="treffer" cx={X(x + 1 / 48)} cy={MY - hoehe(n, a, x) * e} r={13 + 14 * (1 - teil(t!, 0.1, 0.5))} opacity={teil(t!, 0.05, 0.3)} />)}
            {werte && werte.map((w, i) => { const [x, y] = mitte(i), text = prozent(w, n); return <g key={i} className="anteil" opacity={teil(t!, 0.65, 0.95)} transform={`translate(${MX + (x - MX) * klein} ${MY + (y - MY) * klein + wohin(i)})`}><rect x={-34} y={-14} width={68} height={28} rx={9} /><text>{text}</text></g>; })}
            {alt && <g className="vorher"><text x={4} y={10}>vorher</text>{NAME.map((w, i) => <text key={w} x={i === 1 && schnitte === 2 ? WEIT - 4 : 4} y={i === 0 ? 27 : w === "unten" ? H - 10 : 27} className={i === 1 && schnitte === 2 ? "rechts" : ""}>{w} {prozent(alt[i], n)}</text>)}</g>}
          </svg>
        </div>
      }
    />
  );
}
