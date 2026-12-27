// Ansicht der Brettart „faden“: Punkte auf der Parabel antippen oder über ihnen fahren (es zählt nur die Spalte), dazwischen spannt sich der Faden.
// Nach „Prüfen“ läuft die Spinne den Faden ab; Tropfen, durch die er geht, füllen sich.
import { useState } from "react";
import { getroffen, schnitthoehe, stueckeVon, type FadenBrett } from "../../content/knobel/art-faden";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { Schieber } from "./Schieber";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./faden.css";

const WEIT = 366, SEITE = 20, HOCH = 276, OBEN = 34, BODEN = OBEN + HOCH, H = BODEN + 30;
const z = (n: number) => String(n).replace("-", "−");

export default function FadenAnsicht({ brett, stand, onStand }: BrettProps<FadenBrett>) {
  const { von, bis, punkte, linie, tropfen, fest = [] } = brett, { knoten } = stand, spielt = !!onStand;
  const t = useAblauf(), { ablauf } = useLage(), [hinweis, sag] = useHinweis(knoten.join());
  const [gewaehlt, setGewaehlt] = useState<number | null>(null), [zug, setZug] = useState<{ alt: number | null; x: number; weit: boolean } | null>(null);
  const yMax = Math.max(von * von, bis * bis), sx = (WEIT - 2 * SEITE) / (bis - von), sy = HOCH / yMax, X = (x: number) => SEITE + (x - von) * sx, Y = (y: number) => BODEN - y * sy;
  const wahl = spielt && gewaehlt !== null && knoten.includes(gewaehlt) ? gewaehlt : null, voll = knoten.length >= punkte;
  const liste = !zug ? knoten : zug.alt === null ? [...knoten, zug.x] : knoten.map((n) => (n === zug.alt ? zug.x : n));

  const setze = (neu: number[], merke: number | null) => { onStand?.({ art: "faden", knoten: neu }); setGewaehlt(merke); };
  const spalten = Array.from({ length: bis - von + 1 }, (_, i) => von + i);
  const naechste = (x: number, darf: (n: number) => boolean) => spalten.filter(darf).sort((a, b) => Math.abs(X(a) - x) - Math.abs(X(b) - x))[0] ?? null;
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      const n = naechste(p.x, () => true)!, da = knoten.includes(n);
      if (da && fest.includes(n)) { sag("Dieser Punkt sitzt schon fest."); return; }
      if (!da && voll && wahl === null) { sag(`Alle ${punkte} Punkte sind gesetzt. Tippe einen an, um ihn zu versetzen.`); return; }
      setZug({ alt: da ? n : voll ? wahl : null, x: n, weit: false });
    },
    fahr: (p) => setZug((q) => { if (!q || (!p.weit && !q.weit)) return q; const n = naechste(p.x, (k) => k === q.alt || !knoten.includes(k)); return n === null ? q : { ...q, x: n, weit: true }; }),
    hoch: () => {
      if (!zug) return;
      setZug(null);
      if (zug.alt === zug.x) setGewaehlt(!zug.weit && wahl === zug.x ? null : zug.x); else setze(liste, zug.x);
    },
    ab: () => setZug(null),
  });
  const schritt = (d: number) => { if (wahl === null) return null; let n = wahl + d; while (knoten.includes(n)) n += d; return n >= von && n <= bis ? () => setze(knoten.map((k) => (k === wahl ? n : k)), n) : null; };
  // fehlt in einem geschlossenen Faden ein Punkt, ist dort die Lücke, in die der nächste kommt
  const weg = () => { const i = knoten.indexOf(wahl!); setze(voll ? [...knoten.slice(i + 1), ...knoten.slice(0, i)] : knoten.filter((n) => n !== wahl), null); };
  useTasten(spielt, (taste) => {
    if (taste === "ArrowLeft" || taste === "ArrowRight") { const frei = knoten.filter((n) => !fest.includes(n)).sort((a, b) => a - b); if (wahl === null) { if (!frei.length) return false; setGewaehlt(taste === "ArrowLeft" ? frei.at(-1)! : frei[0]); } else schritt(taste === "ArrowLeft" ? -1 : 1)?.(); return true; }
    if ((taste === "Backspace" || taste === "Delete") && wahl !== null) { weg(); return true; }
    if (taste === "+" && !voll) { const n = naechste(X(0), (k) => !knoten.includes(k))!; setze([...knoten, n], n); return true; }
    return false;
  });

  // ---- Weg der Spinne ----
  const stuecke = stueckeVon(brett, liste), laengen = stuecke.map(([a, b]) => Math.hypot(X(a) - X(b), Y(a * a) - Y(b * b))), ganz = laengen.reduce((a, b) => a + b, 0), weit = t === null ? 0 : teil(t, 0.02, 0.86) * ganz, fertig = t === 1, gut = ablauf?.status === "ok" && t !== null;
  const ort = (() => { let r = weit; for (let i = 0; i < stuecke.length; i++) { const [a, b] = stuecke[i]; if (r <= laengen[i] || i === stuecke.length - 1) { const q = Math.min(1, r / laengen[i]); return { x: X(a) + (X(b) - X(a)) * q, y: Y(a * a) + (Y(b * b) - Y(a * a)) * q, w: (Math.atan2(Y(b * b) - Y(a * a), X(b) - X(a)) * 180) / Math.PI }; } r -= laengen[i]; } return null; })();
  const vorbei = stuecke.map(([a, b], i) => laengen.slice(0, i).reduce((p, q) => p + q, 0) + (laengen[i] * (linie - a)) / (b - a));
  const alle = getroffen(brett, liste), nass = tropfen.map((h) => (t === null ? !!brett.glanz && alle[tropfen.indexOf(h)] : stuecke.some((s, i) => schnitthoehe(linie, s) === h && vorbei[i] <= weit + 1e-6)));
  const pfad = (l: readonly number[]) => l.map((n) => `${X(n)},${Y(n * n)}`).join(" "), kurve = Array.from({ length: 97 }, (_, i) => von + ((bis - von) * i) / 96).map((x) => `${X(x)},${Y(x * x)}`).join(" ");
  const seite = (i: number) => (i % 2 ? 1 : -1), aktiv = zug ? zug.x : wahl;
  const faktoren = (h: number): string => { const s = stuecke.find((q) => schnitthoehe(linie, q) === h); if (!s) return ""; const [a, b] = [...s].sort((p, q) => p - q); return `${linie - a} · ${b - linie}${linie ? " + 1" : ""} = ${h}`; };
  return (
    <MitFuss
      klasse="knb-faden" spielt={spielt} hinweis={hinweis} noch={punkte - knoten.length} von={punkte - fest.length} wort={["Punkt", "Punkte"]}
      mehr={wahl !== null && spielt ? <Schieber name={`Punkt bei ${z(wahl)}`} links={schritt(-1)} rechts={schritt(1)} weg={weg}>x = {z(wahl)}</Schieber>
        : gut && fertig ? <p className="fa-mal">{[...tropfen].sort((p, q) => q - p).map((h) => <span key={h}>{faktoren(h)}</span>)}</p> : undefined}
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={`Parabel y = x² von ${z(von)} bis ${z(bis)}. Tropfen auf der Linie x = ${z(linie)} in den Höhen ${tropfen.join(", ")}. ${liste.length ? `Faden über x = ${liste.map(z).join(", ")}.` : "Noch kein Faden."}`} {...griff}>
            <rect className="himmel" x={1} y={1} width={WEIT - 2} height={H - 2} rx={14} />
            {spalten.map((n) => <g key={n} className={"spalte" + (n === aktiv ? " an" : "")}><path d={`M${X(n)},${Y(n * n) + 4}V${BODEN}`} /><text x={X(n)} y={BODEN + 16}>{z(n)}</text></g>)}
            <path className="achse" d={`M6,${BODEN}H${WEIT - 6}M${X(0)},${BODEN}V10`} />
            {linie !== 0 && <g className="linie"><path d={`M${X(linie)},${BODEN}V22`} /><text x={X(linie) + (linie > 0 ? 4 : -4)} y={14}>x = {z(linie)}</text></g>}
            <polyline className="zweig" points={kurve} />
            {spalten.map((n) => !liste.includes(n) && <circle key={n} className="stelle" cx={X(n)} cy={Y(n * n)} r={4.6} />)}
            {liste.length > 1 && (liste.length === punkte ? <polygon className="faden" points={pfad(liste)} /> : <polyline className="faden" points={pfad(liste)} />)}
            {tropfen.map((h, i) => {
              const fehlt = fertig && !gut && !nass[i];
              return (
                <g key={h} className={"tropfen" + (nass[i] ? " nass" : "") + (fehlt ? " fehlt" : "")} transform={`translate(${X(linie)} ${Y(h)})`}>
                  {fehlt && <circle className="ring" r={12} />}
                  <path d="M0,-9C4,-3 6.2,-.6 6.2,2.4A6.2,6.2 0 0 1 -6.2,2.4C-6.2,-.6 -4,-3 0,-9Z" />
                  {nass[i] && <path className="blink" d="M-3,2.4A3,3 0 0 0 -.4,5.4" />}
                  <text x={seite(i) * 19} y={0.5}>{h}</text>
                </g>
              );
            })}
            {liste.map((n) => <g key={n} className={"knoten" + (n === aktiv ? " gewaehlt" : "") + (fest.includes(n) ? " fest" : "")} transform={`translate(${X(n)} ${Y(n * n)})`}>{fest.includes(n) ? <rect x={-7.5} y={-7.5} width={15} height={15} rx={3} /> : <circle r={8} />}{n === aktiv && <circle className="ring" r={13} />}</g>)}
            {t !== null && ort && <Spinne {...ort} lauf={fertig ? 0 : weit} />}
            {zug?.weit && <g className="schild" transform={`translate(${Math.max(28, Math.min(WEIT - 28, X(zug.x)))} ${Math.max(24, Y(zug.x * zug.x) - 56)})`}><rect x={-25} y={-18} width={50} height={36} rx={10} /><text>{z(zug.x)}</text></g>}
          </svg>
        </div>
      }
    />
  );
}

function Spinne({ x, y, w, lauf }: { x: number; y: number; w: number; lauf: number }) {
  const s = Math.sin(lauf / 5) * 2;
  return (
    <g className="spinne" transform={`translate(${x} ${y}) rotate(${w}) translate(0 -5)`}>
      <path className="beine" d={`M-3,0Q${-10 + s},-11 ${-14 + s},4M-1,0Q${-5 - s},-14 ${-7 - s},5M2,0Q${6 + s},-14 ${7 + s},5M4,0Q${11 - s},-11 ${14 - s},4`} />
      <ellipse cx={-3.5} cy={-2} rx={7} ry={5.6} /><circle cx={5} cy={-1} r={4} /><circle className="auge" cx={6.6} cy={-2} r={1.1} />
    </g>
  );
}
