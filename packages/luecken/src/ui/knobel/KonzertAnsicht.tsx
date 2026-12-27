// Ansicht der Brettart „konzert“: unten die Straße mit ihren Spuren, darüber die Hauswand. Antippen stellt einen Lautsprecher, noch einmal ein Merkkreuz.
// Nach „Prüfen“ läuft von jedem Lautsprecher eine Schallwelle los, über die Straße und die Wand hinauf; wer sie hört, reagiert.
import { useId, useRef } from "react";
import { boxenVon, naechsteQ, type KonzertBrett } from "../../content/knobel/art-konzert";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./konzert.css";

/** Einheiten: Spaltenbreite 100, Höhe eines Stockwerks und einer Spur, Rand links für die Zahlen, Dach, Gehweg, Fußzeile */
const B = 100, STOCK = 66, SPUR = 94, LINKS = 62, DACH = 24, WEG = 12, UNTEN = 38, RECHTS = 8;

type Zustand = "still" | "gut" | "schlecht";
function Fan({ zustand, hopp }: { zustand: Zustand; hopp: number }) {
  return (
    <g className="fan">
      <circle className="haut" cx={-16} cy={2} r={15} /><path className="haar" d="M-31 0a15 15 0 0 1 30 0q-15-9-30 0Z" />
      <circle className="punkt" cx={-21} cy={3} r={1.9} /><circle className="punkt" cx={-11} cy={3} r={1.9} />
      <path className="mund" d={zustand === "schlecht" ? "M-22 12q6-6 12 0" : "M-22 8q6 7 12 0"} />
      <g transform={`translate(0 ${-8 * Math.abs(Math.sin(hopp * Math.PI * 3))})`}><path className="note" d="M14 12V-13L29-17V8" /><ellipse className="notenkopf" cx={9.5} cy={12} rx={5.6} ry={4.4} /><ellipse className="notenkopf" cx={24.5} cy={8} rx={5.6} ry={4.4} /></g>
    </g>
  );
}
const Wach = () => <g className="fan"><circle className="haut" cx={-10} cy={1} r={16} /><circle className="auge" cx={-16} cy={-1} r={4.6} /><circle className="auge" cx={-4} cy={-1} r={4.6} /><circle className="punkt" cx={-16} cy={-1} r={1.9} /><circle className="punkt" cx={-4} cy={-1} r={1.9} /><ellipse className="maul" cx={-10} cy={10} rx={3.6} ry={4.4} /><path className="ruf" d="M20-15V4M20 13V13.5" /></g>;
const Box = () => <g className="box"><rect x={-24} y={-36} width={48} height={72} rx={7} /><circle className="ton1" cy={-17} r={10} /><circle className="ton1" cy={13} r={16} /><circle className="ton2" cy={-17} r={3.6} /><circle className="ton2" cy={13} r={6.5} /></g>;

export default function KonzertAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<KonzertBrett>) {
  const { spalten, spuren, stoecke, reichweite: R, fans, schlaefer } = brett, spielt = !!onStand, t = useAblauf(), id = `knk${useId().replace(/\W/g, "")}`;
  const wandUnten = DACH + stoecke * STOCK, strasse = wandUnten + WEG, breite = LINKS + spalten * B + RECHTS, hoehe = strasse + spuren * SPUR + UNTEN, mx = (x: number) => LINKS + (x - 0.5) * B, my = (spur: number) => strasse + (spur - 0.5) * SPUR, wy = (stock: number) => wandUnten - (stock - 0.5) * STOCK;
  const zug = useRef<{ start: number; felder: number[]; mit: number; box: number | null; bewegt: boolean } | null>(null);
  const gib = (felder: number[], mit = false) => onStand?.({ art: "konzert", felder }, mit);
  const { svg, zeiger, feld } = useZellen({
    spalten, zeilen: spuren, spielt,
    wo: (x, y) => { const sx = Math.floor((x - LINKS) / B), sy = Math.floor((y - strasse) / SPUR); return sx < 0 || sy < 0 || sx >= spalten || sy >= spuren ? null : sy * spalten + sx; },
    beginn: (i) => { const f = stand.felder[i]; zug.current = { start: i, felder: stand.felder, mit: f === 2 ? 0 : 2, box: f === 1 ? i : null, bewegt: false }; },
    weiter: (i) => {
      const z = zug.current!;
      if (z.box !== null) {
        // ein Lautsprecher lässt sich verschieben
        if (z.felder[i] === 1) return;
        const von = z.box; z.felder = z.felder.map((f, j) => (j === von ? 0 : j === i ? 1 : f)); z.box = i;
      } else {
        const neu = z.felder.map((f, j) => ((j === i || j === z.start) && f !== 1 ? z.mit : f));
        if (neu.every((f, j) => f === z.felder[j])) return;
        z.felder = neu;
      }
      gib(z.felder, z.bewegt); z.bewegt = true;
    },
    ende: (gewischt) => { const z = zug.current; zug.current = null; if (z && !gewischt) gib(stand.felder.map((f, j) => (j === z.start ? (f + 1) % 3 : f))); },
  });
  const boxen = boxenVon(brett, stand.felder), r = t === null ? 0 : R * teil(t, 0, 0.72), da = t !== null && t > 0.72, nach = t === null ? 0 : teil(t, 0.72, 1);
  const fenster = Array.from({ length: spalten * stoecke }, (_, i): [number, number] => [(i % spalten) + 1, Math.floor(i / spalten) + 1]);
  const ist = (liste: readonly (readonly number[])[], [x, y]: [number, number]) => liste.some((p) => p[0] === x && p[1] === y);
  return (
    <div className="knb knb-konzert" style={masse(breite / 100, hoehe / 100, spielt || imSpiel ? 40 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${breite} ${hoehe}`} role="group" aria-label={`Hauswand und Straße. Fans: ${fans.map((f) => `Spalte ${f[0]} Stock ${f[1]}`).join(", ")}. Schlafende: ${schlaefer.map((f) => `Spalte ${f[0]} Stock ${f[1]}`).join(", ")}.`} {...zeiger}>
        <defs>
          <clipPath id={`${id}w`}><rect x={LINKS} y={DACH} width={spalten * B} height={stoecke * STOCK} /></clipPath>
          <clipPath id={`${id}s`}><rect x={LINKS} y={strasse} width={spalten * B} height={spuren * SPUR} /></clipPath>
        </defs>
        <path className="dach" d={`M${LINKS - 10} ${DACH}l16 -20h${spalten * B - 12}l16 20Z`} />
        <rect className="wand" x={LINKS} y={DACH} width={spalten * B} height={stoecke * STOCK} />
        <g clipPath={`url(#${id}w)`}>{boxen.map(([x, spur], k) => { const w = r > spur ? Math.sqrt(r * r - spur * spur) : 0; return w > 0 && <ellipse key={k} className="hall" cx={mx(x)} cy={wandUnten + STOCK / 2} rx={w * B} ry={w * STOCK} />; })}</g>
        <path className="sims" d={Array.from({ length: stoecke - 1 }, (_, k) => `M${LINKS} ${DACH + (k + 1) * STOCK}h${spalten * B}`).join("")} />
        {fenster.map((f) => {
          const fan = ist(fans, f), schlaf = ist(schlaefer, f), q = naechsteQ(boxen, f), hoert = t !== null && r * r >= q - 1e-9 && r > 0, stoert = schlaf && hoert, fehlt = fan && da && !hoert;
          return (
            <g key={String(f)} transform={`translate(${mx(f[0])} ${wy(f[1])})`} className={`fenster ${fan ? "mitfan" : schlaf ? "nacht" : "leer"}${hoert && (fan || schlaf) ? " an" : ""}`}>
              <rect className="scheibe" x={-39} y={-26} width={78} height={52} rx={5} />
              {fan ? <Fan zustand={hoert ? "gut" : fehlt ? "schlecht" : "still"} hopp={hoert && t < 1 ? nach || 0.3 : 0} /> : schlaf ? stoert ? <Wach /> : <g className="zzz"><path className="mond" d="M-24-14a13 13 0 1 0 12 18a11 11 0 0 1-12-18Z" /><text x={14} y={2} fontSize={27}>Zzz</text></g> : <path className="kreuz" d="M0-26V26M-39 0H39" />}
              {(fehlt || (stoert && da)) && <rect className="mangel" x={-43} y={-30} width={86} height={60} rx={8} style={{ opacity: nach }} />}
            </g>
          );
        })}
        <rect className="gehweg" x={LINKS} y={wandUnten} width={spalten * B} height={WEG} />
        <rect className="asphalt" x={LINKS} y={strasse} width={spalten * B} height={spuren * SPUR} />
        <g clipPath={`url(#${id}s)`}>{r > 0 && boxen.map(([x, spur], k) => <g key={k}>{[1, 0.66, 0.33].map((a) => <ellipse key={a} className="welle" cx={mx(x)} cy={my(spur)} rx={r * a * B} ry={r * a * SPUR} />)}</g>)}</g>
        <path className="spurlinie" d={Array.from({ length: spuren - 1 }, (_, k) => `M${LINKS} ${strasse + (k + 1) * SPUR}h${spalten * B}`).join("")} />
        {stand.felder.map((f, i) => {
          const x = (i % spalten) + 1, y = Math.floor(i / spalten) + 1;
          return (
            <g key={i}>
              <rect className="platz" x={mx(x) - 42} y={my(y) - 38} width={84} height={76} rx={10} />
              {f === 1 && <g transform={`translate(${mx(x)} ${my(y)})`}><Box /></g>}{f === 2 && <path className="merk" d={`M${mx(x) - 14} ${my(y) - 14}l28 28m0 -28l-28 28`} />}
              <rect {...feld(i)} className="feld" x={mx(x) - 46} y={my(y) - 42} width={92} height={84} rx={12} aria-label={`Spalte ${x}, Spur ${y}, ${["leer", "Lautsprecher", "Kreuz"][f]}`} />
            </g>
          );
        })}
        <g className="zahlen" aria-hidden="true">
          {Array.from({ length: stoecke }, (_, k) => <text key={`s${k}`} x={LINKS - 15} y={wy(k + 1)} fontSize={28}>{k + 1}</text>)}
          {Array.from({ length: spuren }, (_, k) => <text key={`p${k}`} x={LINKS - 15} y={my(k + 1)} fontSize={28}>{k + 1}</text>)}
          {Array.from({ length: spalten }, (_, k) => <text key={`x${k}`} x={mx(k + 1)} y={hoehe - 17} fontSize={28}>{k + 1}</text>)}
          <text className="wort" transform={`translate(16 ${DACH + (stoecke * STOCK) / 2}) rotate(-90)`} fontSize={27}>Stock</text><text className="wort" transform={`translate(16 ${strasse + (spuren * SPUR) / 2}) rotate(-90)`} fontSize={27}>Spur</text>
        </g>
      </svg>
      {(spielt || imSpiel) && <p className={"knb-legende" + (spielt ? "" : " aus")}>Zweimal tippen setzt ein Kreuz, Wischen viele.</p>}
    </div>
  );
}
