// Getriebe über den Karten: Räder mit echter Zähnezahl von der Kurbel zur Fahne, zwei Räder auf einer Achse liegen hintereinander. Von jeder Achse
// führt eine Linie zu ihren Plätzen darunter, dort steht je Platz ein Strich in der Farbe des Rads. Nach „Prüfen“
// dreht die Kurbel einmal herum, alle Räder laufen mit, die Fahne zählt ihre Drehungen.
import { useMemo } from "react";
import { achsenVon, drehungen, platzOrte } from "../../content/knobel/bild-getriebe";
import { alsZahl, bruchText } from "../../content/knobel/bruch";
import type { KartenBildProps } from "./ansichten";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { eingriff, zahnradPfad } from "./zahnrad";
import "./getriebe.css";

const KOPF = 0.5, FUSS = 0.3, RAND = 0.12, GRAD = 180 / Math.PI;

/** Maßstab und Neigung: so groß, dass jede Belegung hineinpasst; die Achsen stehen abwechselnd tief und hoch */
function plan(zaehne: readonly number[], n: number, b: number, h: number) {
  const s = [...zaehne].sort((p, q) => q - p), lang = n === 3 ? 2 * s[0] + s[1] + s[2] : s.slice(0, n).reduce((p, q) => p + q, 0), ende = s[0] + s[1];
  let best = { modul: 0, w: 0 };
  for (let w = 0; w <= 1.15; w += 0.05) { const modul = Math.min((b - 2 * RAND) / (lang * Math.cos(w) + ende + 4), (h - KOPF - FUSS) / (ende * Math.sin(w) + 2 * s[0] + 4)); if (modul > best.modul) best = { modul, w }; }
  return best;
}

export default function GetriebeBild({ bild, b, h, ort, v }: KartenBildProps<"getriebe">) {
  const t = useAblauf(), n = v.plaetze, zaehne = Array.from({ length: n }, (_, i) => v.wert(i)), achsen = useMemo(() => achsenVon(n), [n]);
  const { modul, w } = useMemo(() => plan(bild.zaehne, n, b, h), [bild.zaehne, n, b, h]), mittel = useMemo(() => [...bild.zaehne].sort((p, q) => p - q)[Math.floor(bild.zaehne.length / 2)], [bild.zaehne]);
  const groesse = (i: number) => zaehne[i] ?? mittel;
  // Mittelpunkte der Achsen, danach in die Mitte der Zeichnung gerückt
  const lage = useMemo(() => {
    const orte: [number, number][] = [[0, 0]], dreh: number[] = [0], richtung: number[] = [1], quote: number[] = [1];
    for (let a = 1; a < achsen.length; a++) {
      const treibt = achsen[a - 1][achsen[a - 1].length - 1], folgt = achsen[a][0], um = a % 2 ? -w : w, d = (groesse(treibt) + groesse(folgt)) * modul;
      orte.push([orte[a - 1][0] + d * Math.cos(um), orte[a - 1][1] + d * Math.sin(um)]);
      dreh[folgt] = eingriff(dreh[treibt], groesse(treibt), groesse(folgt), um);
      richtung[folgt] = -richtung[treibt]; quote[folgt] = (quote[treibt] * groesse(treibt)) / groesse(folgt);
      const hinten = achsen[a][1];
      if (hinten !== undefined) { dreh[hinten] = 0; richtung[hinten] = richtung[folgt]; quote[hinten] = quote[folgt]; }
    }
    const r = achsen.map((nr) => Math.max(...nr.map(groesse)) * modul + modul * 1.5), xs = [Math.min(...orte.map(([x], a) => x - r[a])), Math.max(...orte.map(([x], a) => x + r[a]))], ys = [Math.min(...orte.map(([, y], a) => y - r[a])), Math.max(...orte.map(([, y], a) => y + r[a]))];
    const mx = b / 2 - (xs[0] + xs[1]) / 2, my = KOPF + (h - KOPF - FUSS) / 2 - (ys[0] + ys[1]) / 2;
    return { orte: orte.map(([x, y]): [number, number] => [x + mx, y + my]), dreh, richtung, quote };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zaehne.join(), achsen, modul, w, b, h]);
  const ergebnis = drehungen(zaehne), kurbel = t === null ? 0 : teil(t, 0.03, 0.93), winkel = (i: number) => lage.dreh[i] * GRAD + lage.richtung[i] * lage.quote[i] * kurbel * 360;
  const letzte = achsen.length - 1, zaehlt = t === null || !ergebnis ? null : t >= 0.93 ? bruchText(ergebnis, true) : String(Math.floor(alsZahl(ergebnis) * kurbel + 1e-9));
  const { x: plaetze } = platzOrte(n), farbe = (i: number) => "r" + (i === 0 ? "0" : i === n - 1 ? "9" : i % 2 ? "1" : "2");
  // Je zwei Räder, die ineinandergreifen, liegen in einer Ebene. Auf jeder gemeinsamen Achse liegt das kleinere vorn, so verdeckt kein großes Rad ein ganzes Paar.
  const achseVon = (i: number) => achsen.findIndex((nr) => nr.includes(i)), tiefe: number[] = [0];
  for (let e = 1; n > 3 && e < n / 2; e++) tiefe[e] = tiefe[e - 1] + (groesse(2 * e - 1) <= groesse(2 * e) ? 1 : -1);
  const hinten = (i: number) => (zaehne[i] === null ? -9 : n > 3 ? tiefe[Math.floor(i / 2)] : 0), ebenen = Array.from({ length: n }, (_, i) => i).sort((p, q) => hinten(q) - hinten(p));
  const rad = (i: number) => {
    const z = zaehne[i], r = groesse(i) * modul;
    if (z === null) return <circle key={i} className="leer" r={r} />;
    const loecher = r > 0.62 ? 5 : r > 0.36 ? 4 : 0;
    return (
      <g key={i} className={`rad ${farbe(i)}`} transform={`rotate(${winkel(i).toFixed(2)})`}>
        <path className="zaehne" d={zahnradPfad(z, modul)} />
        {Array.from({ length: loecher }, (_, k) => { const q = ((k + 0.5) * 2 * Math.PI) / loecher; return <circle key={k} className="loch" cx={r * 0.58 * Math.cos(q)} cy={r * 0.58 * Math.sin(q)} r={r * (loecher === 5 ? 0.2 : 0.22)} />; })}
        <path className="marke" d={`M${r * 0.3},0H${r - modul * 2.6}`} />
      </g>
    );
  };
  return (
    <svg className="knb-kbild kb-getriebe" style={ort} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Getriebe: ${zaehne.map((z, i) => `Rad ${i + 1} ${z === null ? "fehlt" : `mit ${z} Zähnen`}`).join(", ")}${t === 1 && ergebnis ? `. Die Fahne hat sich ${bruchText(ergebnis, true)}-mal gedreht` : ""}`}>
      {achsen.map((nr, a) => {
        const [x, y] = lage.orte[a], r = Math.max(...nr.map(groesse)) * modul + modul, m = (plaetze[nr[0]] + plaetze[nr[nr.length - 1]] + 1) / 2;
        return (
          <g key={`p${a}`}>
            <path className="zuordnung" d={`M${x},${y + r}V${h - 0.27}H${m}V${h - 0.06}`} />
            {nr.map((i) => <rect key={i} className={`platzfarbe ${farbe(i)}`} x={plaetze[i] + 0.1} y={h - 0.11} width={0.8} height={0.12} rx={0.05} />)}
          </g>
        );
      })}
      {ebenen.map((i) => { const [x, y] = lage.orte[achseVon(i)]; return <g key={i} transform={`translate(${x} ${y})`}>{rad(i)}</g>; })}
      {lage.orte.map(([x, y], a) => <circle key={`m${a}`} className="achse" cx={x} cy={y} r={0.075} />)}
      {/* Kurbel und Fahne über allen Rädern, sonst verschwinden sie hinter einem großen */}
      {[0, letzte].map((a) => (
        <g key={`v${a}`} transform={`translate(${lage.orte[a][0]} ${lage.orte[a][1]})`}>
          {a === 0 && <g className="kurbel" transform={`rotate(${(winkel(0) - 60).toFixed(2)})`}><path className="hof" d="M0,0H.62" /><path d="M0,0H.62" /><circle cx={0.62} cy={0} r={0.13} /></g>}
          {a === letzte && <g className="fahne" transform={`rotate(${((zaehne[n - 1] === null ? 0 : winkel(n - 1) - lage.dreh[n - 1] * GRAD) - 90).toFixed(2)})`}><path className="hof" d="M0,0H.8" /><path d="M0,0H.8" /><path className="tuch" d="M.8,.02V.44L.62,.3 .44,.44V.02Z" /></g>}
        </g>
      ))}
      <Schild x={RAND} b={2.0} wort="Kurbel" wert={t === null ? null : t >= 0.93 ? "1" : "0"} />
      <Schild x={b - RAND - (zaehlt?.includes(" ") ? 2.35 : 2.0)} b={zaehlt?.includes(" ") ? 2.35 : 2.0} wort="Fahne" wert={zaehlt} fahne />
    </svg>
  );
}
/** Zähler oben in der Ecke: Name, nach „Prüfen“ die Drehungen */
function Schild({ x, b, wort, wert, fahne }: { x: number; b: number; wort: string; wert: string | null; fahne?: boolean }) {
  const bruch = !!wert && wert.includes("/");
  return (
    <g className={"schild" + (fahne ? " fahnenfarbe" : "") + (wert === null ? "" : " zaehlt")} transform={`translate(${x} .06)`}>
      <rect width={b} height={bruch ? 0.64 : 0.46} rx={0.12} />
      <g transform={`translate(.14 ${bruch ? 0.32 : 0.23}) scale(.01)`}><text className="links" fontSize={27}>{wort}</text></g>
      {wert !== null && <g transform={`translate(${b - 0.12} ${bruch ? 0.32 : 0.23}) scale(.01)`}><SvgTerm text={wert} x={-50} y={0} g={bruch ? 24 : 33} anker="rechts" /><g className="mal"><text x={0} y={0} fontSize={24}>-mal</text></g></g>}
    </g>
  );
}
