// Gestell aus Stäben mit runden Gelenken: Antippen setzt oder entfernt eine Querstrebe. Gedrückt wird erst nach „Prüfen“ (und einmal kurz am Anfang):
// Waagerechte Stäbe einer Spalte und senkrechte einer Reihe drehen sich gemeinsam, eine Strebe hält beide zusammen. Im dritten Rätsel bricht reihum
// jede Strebe, beim ersten Wackeln bleibt es stehen.
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { istFenster, istStrebeFest, loseTeile, schwacheStrebe, warStrebe, type GestellBrett } from "../../content/knobel/art-gestell";
import { teil, useAblauf, useLage, wenigerBewegung } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E } from "./zellenzug";
import "./gestell.css";

const RAND = 0.46, KIPP = 12;
/** so weit bleibt nach einem Fehlversuch gekippt, was lose ist: daran sieht man auch in Ruhe, was zusammen wackelt */
const RUHE = 0.6;
/** Winkel je losem Teil in Grad: das größte bleibt stehen, die anderen kippen abwechselnd */
const neigung = (nr: number): number => (nr === 0 ? 0 : (nr % 2 ? 1 : -1) * KIPP * (1 - 0.22 * Math.floor((nr - 1) / 2)));

export default function GestellAnsicht({ brett, stand, onStand, stellen }: BrettProps<GestellBrett>) {
  const t = useAblauf(), { ablauf } = useLage(), spielt = !!onStand, { spalten, zeilen } = brett, n = spalten * zeilen, ruhig = wenigerBewegung();
  // am Anfang einmal kurz dagegen drücken
  const [auftakt, setAuftakt] = useState(1);
  useEffect(() => {
    if (!spielt || ruhig) return;
    let bild = 0;
    const warte = window.setTimeout(() => {
      const start = performance.now();
      bild = requestAnimationFrame(function weiter(jetzt) { const s = Math.min(1, Math.max(0, (jetzt - start) / 1400)); setAuftakt(s); if (s < 1) bild = requestAnimationFrame(weiter); });
    }, 500);
    return () => { window.clearTimeout(warte); cancelAnimationFrame(bild); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // beim nächsten Griff richtet es sich weich wieder auf
  const [auf, setAuf] = useState(0), schief = t !== null && ablauf?.status === "falsch";
  useEffect(() => {
    if (!schief || ruhig) return;
    return () => { const start = performance.now(); requestAnimationFrame(function weiter(jetzt) { const s = Math.min(1, Math.max(0, (jetzt - start) / 220)); setAuf(s < 1 ? 1 - s * (2 - s) : 0); if (s < 1) requestAnimationFrame(weiter); }); };
  }, [schief, ruhig]);
  const streben = stand.streben.flatMap((s, i) => (s ? [i] : [])), ganz = useMemo(() => loseTeile(brett, stand.streben), [brett, stand]);
  const schwach = useMemo(() => (brett.bruch && ablauf && ganz.anzahl === 1 ? schwacheStrebe(brett, stand.streben) : -1), [brett, stand, ablauf, ganz]);
  // Ablauf in Schritten: reihum bricht eine Strebe, dann wackelt es (oder hält)
  let gebrochen = -1, faellt = 0, stoss = 0;
  if (t !== null && t < 1) {
    if (brett.bruch && ganz.anzahl === 1) {
      const nr = t / 0.076, jetzt = Math.floor(nr), halt = schwach < 0 ? streben.length : streben.indexOf(schwach);
      if (jetzt < halt) { gebrochen = streben[jetzt] ?? -1; faellt = nr - jetzt; }
      else if (schwach >= 0) { gebrochen = schwach; faellt = Math.min(1, nr - halt); const s = (t - (halt + 1) * 0.076) / (1 - (halt + 1) * 0.076); stoss = s <= 0 ? 0 : Math.sin(s * Math.PI * 5) * (1 - s * 0.6) * (1 - teil(s, 0.8, 1)) + RUHE * teil(s, 0.8, 1); }
    } else stoss = Math.sin(t * Math.PI * (brett.bruch ? 6 : 5)) * (1 - teil(t, 0.75, 1)) + (schief && ganz.anzahl > 1 ? RUHE * teil(t, 0.8, 1) : 0);
  } else if (t === null && auftakt < 1) stoss = Math.sin(auftakt * Math.PI * 4) * (1 - auftakt) * 0.8;
  else if (schief) { if (schwach >= 0) gebrochen = schwach; if (schwach >= 0 || ganz.anzahl > 1) stoss = RUHE; }
  else if (t === null && auf > 0 && ganz.anzahl > 1) stoss = RUHE * auf;
  const lose = gebrochen >= 0 && (faellt >= 1 || t === 1) ? loseTeile(brett, stand.streben.map((s, i) => (i === gebrochen ? 0 : s))) : ganz;
  // ist alles fest, zittert das Gestell beim Drücken nur
  const winkel = (nr: number) => (stoss * (lose.anzahl === 1 ? 0.7 : neigung(nr)) * Math.PI) / 180;
  const spalte = lose.spalten.map(winkel), zeile = lose.zeilen.map(winkel);
  const knoten = (x: number, y: number): [number, number] => {
    let px = 0, py = 0;
    for (let j = 0; j < x; j++) { px += Math.cos(spalte[j]) * E; py += Math.sin(spalte[j]) * E; }
    for (let i = 0; i < y; i++) { px -= Math.sin(zeile[i]) * E; py += Math.cos(zeile[i]) * E; }
    return [px, py];
  };
  const alle = Array.from({ length: (spalten + 1) * (zeilen + 1) }, (_, i) => knoten(i % (spalten + 1), Math.floor(i / (spalten + 1))));
  const mx = (Math.min(...alle.map((p) => p[0])) + Math.max(...alle.map((p) => p[0]))) / 2 - (spalten * E) / 2, my = (Math.min(...alle.map((p) => p[1])) + Math.max(...alle.map((p) => p[1]))) / 2 - (zeilen * E) / 2;
  const p = (x: number, y: number): [number, number] => { const q = alle[y * (spalten + 1) + x]; return [q[0] - mx, q[1] - my]; };
  const wechsle = (i: number) => onStand?.({ art: "gestell", streben: stand.streben.map((s, j) => (j === i ? 1 - s : s)) });
  const taste = (e: KeyboardEvent, i: number) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); wechsle(i); };
  const ruht = stoss === 0 || t === 1;
  return (
    <div className="knb knb-gestell" style={masse(spalten + 2 * RAND, zeilen + 2 * RAND)}>
      <svg className="knb-svg" viewBox={`${-RAND * E} ${-RAND * E} ${(spalten + 2 * RAND) * E} ${(zeilen + 2 * RAND) * E}`} role="group" aria-label={`Gestell mit ${zeilen} Reihen zu je ${spalten} Feldern`}>
        <g className={"zahlen" + (ruht ? "" : " aus")} aria-hidden="true">
          {Array.from({ length: spalten }, (_, x) => <text key={`x${x}`} x={(x + 0.5) * E} y={-20}>{x + 1}</text>)}
          {Array.from({ length: zeilen }, (_, y) => <text key={`y${y}`} x={-30} y={(y + 0.5) * E + 9}>{y + 1}</text>)}
        </g>
        {Array.from({ length: n }, (_, i) => {
          const x = i % spalten, y = Math.floor(i / spalten), a = p(x, y), b = p(x + 1, y), c = p(x + 1, y + 1), d = p(x, y + 1), eck = [a, b, c, d].map((q) => q.join(",")).join(" "), ort = `Reihe ${y + 1}, Feld ${x + 1}`;
          if (istFenster(brett, i)) {
            const in_ = (q: [number, number], r: [number, number], s: number) => [q[0] + (r[0] - q[0]) * s, q[1] + (r[1] - q[1]) * s].join(",");
            return <g key={i} className="fenster" role="img" aria-label={`${ort}, Fenster`}><polygon points={eck} /><polyline points={`${in_(a, c, 0.5)} ${in_(a, c, 0.24)}`} /><polyline points={`${in_(b, d, 0.42)} ${in_(b, d, 0.58)}`} /></g>;
          }
          const da = stand.streben[i] === 1, fest = istStrebeFest(brett, i), rot = i === gebrochen || !!stellen?.some((s) => s[0] === x && s[1] === y), weg = i === gebrochen ? faellt : 0;
          return (
            <g key={i} className={"fach" + (rot ? " rot" : "")} {...(spielt && !fest ? { role: "button", tabIndex: 0, "data-feld": i, onClick: () => wechsle(i), onKeyDown: (e: KeyboardEvent) => taste(e, i) } : { role: "img" })} aria-label={`${ort}, ${da ? "Strebe" : "leer"}${fest ? " mit Schloss" : ""}`}>
              <polygon className="flaeche" points={eck} />
              {!da && warStrebe(brett, i) && <line className="spur" x1={d[0]} y1={d[1]} x2={b[0]} y2={b[1]} />}
              {da && <g transform={weg ? `translate(0 ${weg * weg * 70}) rotate(${weg * 24} ${(b[0] + d[0]) / 2} ${(b[1] + d[1]) / 2})` : undefined} opacity={weg > 0.55 ? Math.max(0, 1 - (weg - 0.55) / 0.45) : 1}><line className="strebe" x1={d[0]} y1={d[1]} x2={b[0]} y2={b[1]} /><line className="glanz" x1={d[0]} y1={d[1]} x2={b[0]} y2={b[1]} /></g>}
              {fest && <g className="schloss" transform={`translate(${(b[0] + d[0]) / 2} ${(b[1] + d[1]) / 2})`} aria-hidden="true"><path d="M-8 -5v-6a8 8 0 0 1 16 0v6" /><rect x={-14} y={-6} width={28} height={21} rx={4} /></g>}
            </g>
          );
        })}
        <g className="stangen">
          {Array.from({ length: (zeilen + 1) * spalten }, (_, i) => { const x = i % spalten, y = Math.floor(i / spalten), a = p(x, y), b = p(x + 1, y); return <line key={`w${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />; })}
          {Array.from({ length: (spalten + 1) * zeilen }, (_, i) => { const x = i % (spalten + 1), y = Math.floor(i / (spalten + 1)), a = p(x, y), b = p(x, y + 1); return <line key={`s${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />; })}
          {alle.map((q, i) => <circle key={i} cx={q[0] - mx} cy={q[1] - my} r={8.5} />)}
        </g>
      </svg>
    </div>
  );
}
