// Bilder zu eingestellten Zahlen: Zahlenmaschine, Seerosenteich, Würfel aus kleinen Würfeln, Zahlenfolge als Säulen, Bruch-Automat.
import type { ReactNode } from "react";
import { dezimalText, dezimalzahl, genau, maschine, seerosen, summenfolge, verbaut, zahlAus, zeigZahl, type Maschine } from "../../content/knobel";

const Svg = ({ b, h, y = 0, klasse, name, children }: { b: number; h: number; y?: number; klasse: string; name: string; children: ReactNode }) => (
  <svg className={"knb-svg knb-zbild " + klasse} viewBox={`0 ${y} ${b} ${h}`} role="img" aria-label={name}>{children}</svg>
);

/** Oben (dort steht das Zahlenfeld) fällt die Zahl hinein, im Fenster steht die Rechnung, unten kommt das Ergebnis heraus. */
export function MaschinenBild({ regel, text, stellen }: { regel: Maschine; text: string; stellen: number }) {
  const voll = text.length === stellen, e = voll ? maschine(regel, text) : null, z = 0.74;
  const zahl = (ziffern: string, y: number) => (
    <g className="heraus">{Array.from({ length: Math.max(stellen, ziffern.length) }, (_, i, n = Math.max(stellen, ziffern.length)) => (
      <g key={i}><rect x={5 - (n * z) / 2 + i * z + 0.03} y={y} width={z - 0.06} height={0.86} rx={0.1} /><text x={5 - (n * z) / 2 + i * z + z / 2} y={y + 0.45} fontSize={0.6}>{ziffern[i] ?? ""}</text></g>
    ))}</g>
  );
  return (
    <Svg b={10} h={4.8} y={1.06} klasse="kb-maschine" name={e ? `Aus ${text} macht die Maschine ${e.ergebnis}. Rechnung: ${e.rechnung}` : "Die Maschine wartet auf deine Zahl."}>
      <path className="trichter" d="M2.9,1.12 H7.1 L6.1,1.86 H3.9 Z" />
      <rect className="kasten" x={1.1} y={1.84} width={7.8} height={2.2} rx={0.34} />
      <rect className="fenster" x={1.65} y={2.28} width={6.7} height={1.32} rx={0.16} />
      <text key={e?.rechnung ?? ""} className={"rechnung" + (e ? "" : " leise")} x={5} y={2.96} fontSize={e ? Math.min(0.66, 9.6 / e.rechnung.length) : 0.42}>{e?.rechnung ?? "Zahl einwerfen"}</text>
      {[1.38, 8.62].map((x) => <g key={x}><circle className="niete" cx={x} cy={2.14} r={0.08} /><circle className="niete" cx={x} cy={3.74} r={0.08} /></g>)}
      <path className="trichter" d="M3.9,4.02 H6.1 L6.5,4.6 H3.5 Z" />
      <g key={e?.ergebnis ?? "leer"}>{zahl(e?.ergebnis ?? "", 4.84)}</g>
    </Svg>
  );
}

/** Seerosenblatt: rund mit schmalem Einschnitt, jedes etwas anders gedreht */
const Blatt = ({ x, y, r, nr, klasse = "blatt" }: { x: number; y: number; r: number; nr: number; klasse?: string }) => {
  const w = (nr * 137) % 360, an = (grad: number, l = r) => `${(x + l * Math.cos((grad * Math.PI) / 180)).toFixed(3)},${(y + l * Math.sin((grad * Math.PI) / 180)).toFixed(3)}`;
  return <g className={klasse}><path d={`M${an(w, r * 0.12)} L${an(w + 11)} A${r},${r} 0 1 1 ${an(w - 11)} Z`} />{r > 0.6 && <path className="ader" strokeWidth={r * 0.06} d={[90, 145, 215, 270].map((g) => `M${an(w + g, r * 0.16)} L${an(w + g, r * 0.72)}`).join(" ")} />}</g>;
};
/** Teich an einem Abend. Platz ist für genau ziel Blätter, was nicht hineinpasst, liegt am Ufer. Leere Plätze zeigt nur der letzte Abend. */
export function Teichbild({ blaetter, ziel, letzter }: { blaetter: number; ziel: number; letzter: boolean }) {
  const spalten = Math.ceil(Math.sqrt(ziel)), reihen = Math.ceil(ziel / spalten), s = 9 / Math.max(spalten, reihen), im = Math.min(blaetter, ziel), ufer = Math.min(blaetter - im, 40);
  const ort = (i: number): [number, number] => [5 + ((i % spalten) - (spalten - 1) / 2) * s, 5 + (Math.floor(i / spalten) - (reihen - 1) / 2) * s];
  const us = Math.min(1, 9.4 / Math.ceil(ufer / 2 || 1));
  return (
    <svg className="knb-teichbild" viewBox="0 0 10 12.4" aria-hidden="true">
      <rect className="ufer" x={0} y={0} width={10} height={12.4} rx={1.1} />
      <rect className="wasser" x={0.18} y={0.18} width={9.64} height={9.64} rx={1} />
      {letzter && Array.from({ length: ziel - im }, (_, i) => { const [x, y] = ort(im + i); return <circle key={i} className="frei" cx={x} cy={y} r={s * 0.3} />; })}
      {Array.from({ length: im }, (_, i) => { const [x, y] = ort(i); return <Blatt key={i} nr={i} x={x} y={y} r={s * 0.43} />; })}
      {Array.from({ length: ufer }, (_, i) => <Blatt key={`u${i}`} nr={i} klasse="blatt daneben" x={0.7 + Math.floor(i / 2) * us} y={10.55 + (i % 2) * 1.05} r={Math.min(0.46, us * 0.45)} />)}
    </svg>
  );
}
export const abende = (faktor: number, zahlen: readonly (number | null)[]): number[] => seerosen(faktor, zahlen.map((z) => z ?? 0));

/** ein Würfel aus k · k · k kleinen, linke untere vordere Ecke bei (x, y) */
function Wuerfel({ x, y, k, s }: { x: number; y: number; k: number; s: number }) {
  const t = s * 0.42, a = k * s, d = k * t, linien = Array.from({ length: k - 1 }, (_, i) => i + 1);
  return (
    <g className="kb-klotz" strokeWidth={Math.min(0.035, s * 0.07)}>
      <rect className="vorn" x={x} y={y - a} width={a} height={a} />
      <path className="oben" d={`M${x},${y - a} l${d},${-d} h${a} l${-d},${d} Z`} />
      <path className="seite" d={`M${x + a},${y} l${d},${-d} v${-a} l${-d},${d} Z`} />
      <path className="gitter" d={linien.map((i) => `M${x + i * s},${y} v${-a} l${d},${-d} M${x},${y - i * s} h${a} l${d},${-d} M${x + i * t},${y - a - i * t} h${a} v${a}`).join(" ")} />
    </g>
  );
}
/** kleines Bild neben dem Zähler: ein Würfel mit dieser Kante, alle im selben Maßstab */
export function KantenBild({ kante, groesste }: { kante: number; groesste: number }) {
  const s = 1 / (groesste * 1.42), w = kante * s * 1.42;
  return <Svg b={1.04} h={1.04} klasse="kb-wuerfelbau kb-kante" name={`Würfel mit Kante ${kante}`}><Wuerfel x={0.52 - w / 2} y={1.02} k={kante} s={s} /></Svg>;
}

/** Alle gebauten Würfel nebeneinander, die größten zuerst, darunter der Rest als Häufchen */
export function WuerfelBild({ kanten, kleine, zahlen }: { kanten: number[]; kleine: number; zahlen: readonly (number | null)[] }) {
  const anzahl = kanten.map((_, i) => zahlen[i] ?? 0), rest = kleine - verbaut(kanten, anzahl);
  const alle = kanten.flatMap((k, i) => Array.from({ length: Math.min(anzahl[i], 200) }, () => k)).sort((a, b) => b - a);
  const B = 12, H = 5.6;
  // größter Maßstab, bei dem alle in Reihen passen
  const packe = (s: number) => {
    const orte: { x: number; y: number; k: number }[] = [];
    let x = 0, y = 0, hoch = 0, reihe: typeof orte = [];
    // jede Reihe steht auf einer Linie und sitzt in der Mitte
    const schluss = () => { for (const o of reihe) orte.push({ ...o, x: o.x + (B - x) / 2, y: y + hoch }); y += hoch; x = 0; hoch = 0; reihe = []; };
    for (const k of alle) {
      const w = k * s * 1.42 + 0.12;
      if (w > B) return null;
      if (x + w > B) schluss();
      reihe.push({ x, y: 0, k }); x += w; hoch = Math.max(hoch, w);
    }
    schluss();
    return y <= H ? orte : null;
  };
  let s = 0.72, orte = packe(s);
  while (!orte && s > 0.04) { s *= 0.94; orte = packe(s); }
  // die unterste Reihe steht auf dem Boden, jede weitere auf einem eigenen Brett
  const boden = 5.9, dy = boden - Math.max(0, ...(orte ?? []).map((o) => o.y)), bretter = [...new Set((orte ?? []).map((o) => o.y + dy))].filter((y) => y < boden - 0.01);
  // Rest: so klein, dass am Anfang alle unter den Boden passen; die Größe bleibt beim Bauen gleich
  const zeigt = Math.max(0, rest), c = [0.36, 0.32, 0.28, 0.26, 0.24, 0.22, 0.2].find((q) => Math.ceil(kleine / Math.floor(11.6 / q)) * q * 0.95 <= 1.22) ?? 0.18, lagen = Math.max(1, Math.floor(1.22 / (c * 0.95))), jeReihe = Math.min(Math.floor(11.6 / c), Math.ceil(kleine / lagen)); // ein Stapel, keine lange Zeile
  return (
    <Svg b={B} h={8.1} klasse="kb-wuerfelbau" name={`${alle.length ? `Gebaut: ${kanten.flatMap((k, i) => (anzahl[i] ? [`${anzahl[i]} mit Kante ${k}`] : [])).join(", ")}. ` : ""}${rest >= 0 ? `Noch ${rest} kleine Würfel übrig.` : `Es fehlen ${-rest} kleine Würfel.`}`}>
      {[...bretter, boden].map((y) => <line key={y} className="boden" x1={0} y1={y} x2={B} y2={y} />)}
      {(orte ?? []).map((o, i) => <Wuerfel key={i} x={o.x + 0.06} y={o.y + dy - 0.02} k={o.k} s={s} />)}
      <g className="rest">{Array.from({ length: zeigt }, (_, i) => { const n = Math.min(jeReihe, zeigt - Math.floor(i / jeReihe) * jeReihe); return <Wuerfel key={i} x={B / 2 - (n * c) / 2 + (i % jeReihe) * c} y={7.4 - Math.floor(i / jeReihe) * c * 0.95} k={1} s={c * 0.72} />; })}</g>
      {!alle.length && <text className="schrift" x={B / 2} y={5.3} fontSize={0.42}>Noch nichts gebaut</text>}
      <text className={"schrift" + (rest < 0 ? " fehlt" : "")} x={B / 2} y={rest > 0 ? 7.8 : 6.95} fontSize={0.46}>{rest > 0 ? `Noch ${rest} übrig` : rest === 0 ? "Alle verbaut" : `Es ${rest === -1 ? "fehlt" : "fehlen"} ${-rest} ${rest === -1 ? "kleiner Würfel" : "kleine Würfel"}`}</text>
    </Svg>
  );
}

/** Säulen mit Zahl darüber und Stelle darunter; Linien bei den gesuchten Zahlen, Säulen genau auf einer Linie sind kräftig */
export function FolgenBild({ linien, stellen, zahlen }: { linien: number[]; stellen?: number; zahlen: readonly (number | null)[] }) {
  const [a, b] = zahlen, da = !!a && !!b, folge = da ? summenfolge(a, b, stellen === undefined ? { bis: Math.max(...linien) } : { stellen }) : [];
  const B = 12, H = 6.6, unten = 5.9, n = Math.max(stellen ?? 7, folge.length), w = Math.min(1.5, (B - 1.3) / n), hoechste = Math.max(...linien) * 1.32, y = (z: number) => unten - (Math.min(z, hoechste) / hoechste) * 5.1;
  return (
    <Svg b={B} h={H} klasse="kb-folge" name={da ? `Folge: ${folge.join(", ")}` : "Hier erscheint deine Folge."}>
      {linien.map((l) => <g key={l} className="linie"><line x1={0} y1={y(l)} x2={B - 1} y2={y(l)} /><rect x={B - 0.95} y={y(l) - 0.27} width={0.95} height={0.54} rx={0.12} /><text x={B - 0.475} y={y(l) + 0.02} fontSize={0.4}>{l}</text></g>)}
      {Array.from({ length: n }, (_, i) => {
        const z = folge[i], x = 0.1 + i * w, trifft = z !== undefined && linien.includes(z) && (stellen === undefined || i === stellen - 1);
        return (
          <g key={i} className={(z === undefined ? "offen" : trifft ? "trifft" : "") + (stellen === i + 1 ? " gesucht" : "")}>
            <rect className="saeule" x={x + w * 0.1} y={z === undefined ? unten - 0.12 : y(z)} width={w * 0.8} height={z === undefined ? 0.12 : unten - y(z)} rx={0.08} />
            {z !== undefined && z > hoechste && <path className="bruch" d={`M${x},${y(z) + 0.36} l${w / 4},-.16 l${w / 4},.16 l${w / 4},-.16 l${w / 4},.16`} />}
            {z !== undefined && <text className="zahl" x={x + w / 2} y={y(z) - 0.26} fontSize={Math.min(0.46, w * 0.5)}>{z}</text>}
            <text className="stelle" x={x + w / 2} y={unten + 0.36} fontSize={Math.min(0.34, w * 0.4)}>{i + 1}.</text>
          </g>
        );
      })}
    </Svg>
  );
}

/** Anzeige des Automaten, darunter (wenn ein Bereich gesucht ist) der Zahlenstrahl mit dem eigenen Punkt */
export function AutomatBild({ zaehler, nenner, von, bis }: { zaehler: number | null; nenner: number | null; von?: string; bis?: string }) {
  const zahl = zaehler !== null && nenner ? dezimalzahl(zaehler, nenner) : null, text = zahl ? dezimalText(zahl) : "";
  const a = von === undefined ? null : zahlAus(von), b = bis === undefined ? null : zahlAus(bis);
  const strahl = a !== null && b !== null, d = strahl ? b - a : 1, links = strahl ? Math.max(0, genau(a - 2 * d)) : 0, rechts = strahl ? genau(links + 5 * d) : 1;
  const x = (z: number) => 0.8 + ((z - links) / (rechts - links)) * 8.4, wert = zahl && zaehler !== null && nenner ? zaehler / nenner : null, drin = wert !== null && wert >= links && wert <= rechts, h = strahl ? 5.2 : 2.9;
  return (
    <Svg b={10} h={h} klasse="kb-automat" name={text ? `Der Automat zeigt ${text}${strahl ? `. Gesucht ist eine Zahl zwischen ${von} und ${bis}` : ""}` : "Der Automat wartet auf deinen Bruch."}>
      <rect className="kasten" x={0.2} y={0.15} width={9.6} height={2.6} rx={0.36} />
      <rect className="schlitz" x={4} y={0.4} width={2} height={0.14} rx={0.07} />
      <rect className="fenster" x={0.75} y={0.8} width={8.5} height={1.5} rx={0.16} />
      <text key={text} className="anzeige" x={5} y={1.57} fontSize={Math.min(0.92, 15.5 / Math.max(1, text.length))}>{text}</text>
      {strahl && (
        <g className="strahl">
          <rect className="bereich" x={x(a)} y={3.75} width={x(b) - x(a)} height={0.36} />
          <line x1={0.5} y1={3.93} x2={9.5} y2={3.93} />
          {Array.from({ length: 6 }, (_, i) => genau(links + i * d)).map((z) => <g key={z}><line x1={x(z)} y1={3.72} x2={x(z)} y2={4.14} /><text className={z === a || z === b ? "grenze" : ""} x={x(z)} y={4.55} fontSize={0.42}>{zeigZahl(z)}</text></g>)}
          {wert !== null && (drin
            ? <path className="zeiger" d={`M${x(wert)},3.9 l-.2,-.42 h.4 Z`} />
            : <path className="zeiger" d={wert > rechts ? "M9.85,3.93 l-.36,-.2 v.4 Z" : "M0.15,3.93 l.36,-.2 v.4 Z"} />)}
        </g>
      )}
    </Svg>
  );
}
