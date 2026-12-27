// Ansicht der Brettart „schienen“: Ecke antippen oder anfassen, dann erscheint ihre Schiene; dorthin rutscht sie. Eine Ecke des Umrisses antippen zeigt
// deren Schiene in Grau. Nach dem Lösen laufen die Züge noch einmal als Film ab, die Zwischenstände bleiben als Schatten stehen.
import { useMemo, useRef, useState } from "react";
import { abstand, gleicherPunkt, type Punkt } from "../../content/knobel";
import { aufWelchem, rutschWeg, schiene, schieneVon, type SchienenBrett } from "../../content/knobel/art-schienen";
import { alsPunkte, Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./schienen.css";

const STEINE = ["M-12 7Q-15 -3 -7 -9Q2 -13 9 -7Q15 0 11 7Q0 11 -12 7Z", "M-11 8Q-14 0 -10 -7Q-2 -12 7 -9Q14 -4 13 6Q3 11 -11 8Z", "M-13 6Q-12 -5 -3 -10Q8 -11 12 -2Q14 5 9 8Q-3 11 -13 6Z"];

/** Platz für die Buchstaben der Umrisse: im eigenen Dreieck, möglichst weit weg von allen Linien, von den Ecken des eigenen Dreiecks und von anderen Buchstaben */
function buchstabenOrte({ umrisse, start }: SchienenBrett): Punkt[] {
  const strecke = ([x, y]: Punkt, a: Punkt, b: Punkt) => { const u = b[0] - a[0], v = b[1] - a[1], s = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - s * u, y - a[1] - s * v); };
  const innen = (p: Punkt, [a, b, c]: readonly Punkt[]) => { const seite = (q: Punkt, r: Punkt) => (r[0] - q[0]) * (p[1] - q[1]) - (r[1] - q[1]) * (p[0] - q[0]), w = [seite(a, b), seite(b, c), seite(c, a)]; return w.every((x) => x > 0) || w.every((x) => x < 0); };
  const orte: Punkt[] = [];
  umrisse.forEach((d, i) => {
    let beste = -Infinity, ort: Punkt = d[0];
    for (let a = 1; a < 15; a++) for (let b = 1; a + b < 16; b++) {
      const g = [a / 16, b / 16, (16 - a - b) / 16], p: Punkt = [0, 1].map((k) => d.reduce((s, q, j) => s + q[k] * g[j], 0)) as unknown as Punkt;
      const wert = Math.min(0.5, ...umrisse.flatMap((e) => e.map((q, j) => strecke(p, q, e[(j + 1) % 3])))) + 0.3 * Math.min(0.9, ...start.map((q) => abstand(p, q))) + 0.3 * Math.min(1, ...orte.map((q) => abstand(p, q))) - (umrisse.some((e, j) => j !== i && innen(p, e)) ? 0.3 : 0);
      if (wert > beste + 1e-9) { beste = wert; ort = p; }
    }
    orte.push(ort);
  });
  return orte;
}

export default function SchienenAnsicht({ brett, stand, onStand }: BrettProps<SchienenBrett>) {
  const { xMax, yMax, umrisse, steine = [] } = brett, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: 0.74 }, zuege = stand.zuege, stelle = JSON.stringify(zuege), weg = rutschWeg(brett, zuege), ecken = weg.at(-1)!;
  const [hinweis, sag] = useHinweis(stelle), noch = brett.zuege - zuege.length, t = useAblauf(), { ablauf } = useLage();
  const [vor, setVor] = useState<{ i: number; p: Punkt } | null>(null), [grau, setGrau] = useState<[number, number] | null>(null), offen = useRef<{ i: number; p: Punkt } | null>(null), zeiger = useRef(false);
  const viele = umrisse.length > 1, orte = useMemo(() => (umrisse.length > 1 ? buchstabenOrte(brett) : []), [brett]), ziel = aufWelchem(brett, ecken), fertig = ablauf?.status === "ok" && ziel >= 0;

  const gilt = (i: number, p: Punkt) => {
    offen.current = null;
    setVor(null);
    if (gleicherPunkt(ecken[i], p)) return;
    if (noch <= 0) { sag(`Alle ${brett.zuege} Züge sind gemacht. „Zurück“ nimmt den letzten weg.`); return; }
    if (!schieneVon(brett, ecken, i).some((q) => gleicherPunkt(p, q))) { sag("Diese Stelle liegt nicht auf der Schiene der Ecke."); return; }
    setGrau(null);
    onStand?.({ art: "schienen", zuege: [...zuege, [i, p[0], p[1]]] });
  };
  const los = () => { zeiger.current = false; if (offen.current) gilt(offen.current.i, offen.current.p); };
  // beim Ziehen klebt die Ecke auf ihrer Schiene
  const zieh = (i: number, nach: Punkt) => { const p = schieneVon(brett, ecken, i).reduce((a, b) => (abstand(b, nach) < abstand(a, nach) ? b : a)); offen.current = { i, p }; setVor(offen.current); };
  const tippe = (p: Punkt) => {
    const u = umrisse.findIndex((d) => d.some((q) => gleicherPunkt(p, q))), k = u < 0 ? -1 : umrisse[u].findIndex((q) => gleicherPunkt(p, q));
    setGrau(u < 0 || (grau?.[0] === u && grau[1] === k) ? null : [u, k]);
  };
  const n = zuege.length, film = t !== null && t < 1 && n > 0, s = film ? Math.min(n - 1, Math.floor(t * n)) : n - 1, u = film ? teil(t * n - s, 0.05, 0.75) : 1;
  const form: Punkt[] = film ? weg[s].map((p, k): Punkt => { const q = weg[s + 1][k]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }) : ecken.map((p, k): Punkt => (vor?.i === k ? vor.p : p));
  const linie = (punkte: readonly Punkt[], klasse: string, px: number, hier?: Punkt) => {
    const [a, b] = [punkte[0], punkte.at(-1)!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = ((b[0] - a[0]) / l) * 0.28, y = ((b[1] - a[1]) / l) * 0.28;
    return (
      <g className={`schiene ${klasse}`}>
        <line className="bett" x1={a[0] - x} y1={-a[1] + y} x2={b[0] + x} y2={-b[1] - y} strokeWidth={13 / px} />
        <line className="gleis" x1={a[0] - x} y1={-a[1] + y} x2={b[0] + x} y2={-b[1] - y} strokeWidth={2 / px} />
        {punkte.map((p) => !gleicherPunkt(p, hier) && <circle key={p.join()} cx={p[0]} cy={-p[1]} r={6.5 / px} strokeWidth={2 / px} />)}
      </g>
    );
  };
  const text = (l: readonly (readonly number[])[]) => l.map((p) => p.join(" | ")).join(", ");
  return (
    <MitFuss
      klasse="knb-schienen" spielt={!!onStand} hinweis={hinweis} noch={noch} von={brett.zuege} wort={["Zug", "Züge"]}
      feld={
        <div className="knb-eckenfang" onPointerDownCapture={() => { zeiger.current = true; }} onPointerUp={los} onPointerCancel={() => { zeiger.current = false; offen.current = null; setVor(null); }}>
          <Ebene
            flaeche={flaeche} erlaubt={{ gitter: 1 }} spielt={!!onStand} fuss={FUSS}
            griffe={onStand ? form.map((p, i) => ({ id: String(i), bei: p, name: `Ecke ${i + 1} des Dreiecks` })) : []}
            name={`Dreieck ${text(ecken)}. ${viele ? umrisse.map((d, i) => `Umriss ${String.fromCharCode(65 + i)} ${text(d)}`).join("; ") : `Umriss ${text(umrisse[0])}`}.${steine.length ? ` Steine ${text(steine)}.` : ""}`}
            onTipp={tippe} onGriff={(id, nach) => { if (zeiger.current) zieh(Number(id), nach); else gilt(Number(id), nach); }}
          >
            {({ px, gewaehlt, zieht }) => {
              const aktiv = zieht ?? gewaehlt, k = Math.max(1, px / 52) / px;
              return (
                <>
                  <Gitter flaeche={flaeche} />
                  <Achsen xMax={xMax} yMax={yMax} px={px} />
                  {grau && !film && linie(schiene(brett, umrisse[grau[0]][grau[1]], umrisse[grau[0]][(grau[1] + 1) % 3], umrisse[grau[0]][(grau[1] + 2) % 3]), "leise", px, umrisse[grau[0]][grau[1]])}
                  {aktiv !== null && !film && noch > 0 && linie(schieneVon(brett, ecken, Number(aktiv)), "", px)}
                  {steine.map((p, i) => <path key={p.join()} className="stein" d={STEINE[(i * 7 + p[0]) % 3]} transform={`translate(${p[0]} ${-p[1]}) scale(${k * 0.92})`} strokeWidth={1.8} />)}
                  {t !== null && fertig && weg.slice(0, film ? s + 1 : -1).map((d, i) => <polygon key={i} className="spur" points={alsPunkte(d)} strokeWidth={1.5 / px} />)}
                  {vor && <polygon className="vorher" points={alsPunkte(ecken)} strokeWidth={1.5 / px} strokeDasharray={`${4 / px} ${4 / px}`} />}
                  <polygon className={"dreieck" + (fertig && t === 1 ? " da" : "")} points={alsPunkte(form)} strokeWidth={3 / px} />
                  {umrisse.map((d, i) => <polygon key={i} className={"umriss" + (fertig && t === 1 && i === ziel ? " da" : "")} points={alsPunkte(d)} strokeWidth={2.6 / px} strokeDasharray={`${8 / px} ${5 / px}`} />)}
                  {orte.map(([x, y], i) => <text key={i} className="buchstabe" x={x} y={-y} fontSize={18 * k} strokeWidth={5 * k}>{String.fromCharCode(65 + i)}</text>)}
                  {!onStand && form.map((p, i) => <circle key={i} className="ecke" cx={p[0]} cy={-p[1]} r={5 / px} />)}
                </>
              );
            }}
          </Ebene>
        </div>
      }
    />
  );
}
