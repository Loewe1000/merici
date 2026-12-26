// Bausteine des Färbefelds: Päckchen, Steine, Bäume, Kinder und Lampen, Zaun, Werte am Rand der Reihen und lose Schilder.
import type { ReactNode } from "react";
import { farbName, haengtText, lampenStand, randstrecken, reihenAnteil, reihenAnzahl, reihenName, reihenSumme, reihenVon, schilderStand, type FaerbenBrett, type FarbTon, type Zelle } from "../../content/knobel";
import { formatNumber } from "../../content/check";

/** CSS-Farbe eines Tons (felder.css) */
export const TON: Readonly<Record<FarbTon, string>> = { blau: "var(--draw-1)", orange: "var(--draw-2)", rot: "var(--knb-rot)", gruen: "var(--knb-gruen)" };

/** Platz, den Werte rechts und unten brauchen (in Kästchen) */
export function randPlatz(brett: FaerbenBrett): { rechts: number; unten: number } {
  const r = brett.reihen;
  if (!r) return { rechts: 0, unten: 0 };
  const ziel = !!(r.zeilen || r.spalten);
  return { summe: ziel ? { rechts: 1.35, unten: 0.95 } : { rechts: 1.15, unten: 0.65 }, anzahl: ziel ? { rechts: 1.15, unten: 0.95 } : { rechts: 0.8, unten: 0.65 }, anteil: { rechts: 1.05, unten: 1.1 }, farben: { rechts: 1.1, unten: 0.95 } }[r.zeigt];
}

/** Text in der Zeichnung: groß gesetzt und verkleinert. Winzige Schriftgrößen (0,3 px) setzen Browser mit falschen Abständen. */
export const Schrift = ({ x, y, g, className, children }: { x: number; y: number; /** Größe in Kästchen */ g: number; className?: string; children: ReactNode }) => (
  <text className={className} transform={`translate(${x} ${y}) scale(.01)`} fontSize={g * 100}>{children}</text>
);

// ---------------------------------------------------------------------------
// Anteile und Schilder

/** gestapelter Bruch in der Zeichnung; „ganz“ und „nichts“ als Wort */
function BruchBild({ x, y, text, g = 0.3 }: { x: number; y: number; text: string; g?: number }) {
  const [oben, unten] = text.split("/");
  if (!unten) return <Schrift className="knb-anteil" x={x} y={y} g={g * 0.86}>{text}</Schrift>;
  const breit = Math.max(oben.length, unten.length) * g * 0.32 + 0.05;
  return (
    <g className="knb-anteil">
      <Schrift x={x} y={y - g * 0.56} g={g}>{oben}</Schrift>
      <line x1={x - breit} y1={y} x2={x + breit} y2={y} />
      <Schrift x={x} y={y + g * 0.62} g={g}>{unten}</Schrift>
    </g>
  );
}

/** lose Schilder unter dem Brett: hängende hinterlassen einen leeren Umriss */
export function SchilderHaufen({ brett, farben }: { brett: FaerbenBrett; farben: readonly number[] }) {
  const s = schilderStand(brett, farben);
  return (
    <div className="knb-schilder">
      {s.haufen.map((haufen, i) => (
        <div key={i} className="knb-haufen" role="group" aria-label={haufen.name ? `Schilder für ${haufen.name}` : "Schilder"}>
          {haufen.name && <span className="knb-haufenname">{haufen.name}</span>}
          {haufen.schilder.map((schild, k) => {
            const [oben, unten] = schild.text.split("/");
            return <span key={k} className={"knb-schild" + (schild.haengt ? " haengt" : "")} role="img" aria-label={haengtText(schild)}>{unten ? <span className="knb-bruch"><b>{oben}</b><b>{unten}</b></span> : <b>{schild.text}</b>}</span>;
          })}
        </div>
      ))}
    </div>
  );
}

/** Werte rechts neben den Zeilen und unter den Spalten */
export function Reihenwerte({ brett, farben, muster }: { brett: FaerbenBrett; farben: readonly number[]; /** Anfang der Muster-Namen */ muster: string }): ReactNode {
  const r = brett.reihen;
  if (!r) return null;
  const { rechts } = randPlatz(brett), haengt = brett.schilder ? schilderStand(brett, farben).reihen : [];
  const einheit = r.einheit ? "\u202f" + r.einheit : "";
  return reihenVon(brett).map((reihe, i) => {
    const zeile = reihe.art === "zeile", y0 = brett.zeilen + 0.1;
    const cx = zeile ? brett.spalten + 0.1 + (rechts - 0.1) / 2 : reihe.nr + 0.5;
    const soll = (zeile ? r.zeilen : r.spalten)?.[reihe.nr];
    const schluessel = `${reihe.art}${reihe.nr}`;
    if (r.zeigt === "anteil") {
      const text = reihenAnteil(farben, reihe), da = haengt[i], cy = zeile ? reihe.nr + 0.5 : y0 + 0.56, bx = zeile ? cx + 0.06 : cx;
      return (
        <g key={schluessel} role="img" aria-label={`${reihenName(reihe)}: ${text}${da ? ", Schild hängt" : ""}`}>
          {da && <g key={text} className="knb-haengeschild">{zeile ? <line x1={brett.spalten} y1={cy} x2={bx - 0.38} y2={cy} /> : <line x1={cx} y1={brett.zeilen} x2={cx} y2={cy - 0.42} />}<rect x={bx - 0.38} y={cy - 0.42} width={0.76} height={0.84} rx={0.12} /></g>}
          <g className={da ? "da" : "knb-still"}><BruchBild x={bx} y={cy} text={text} /></g>
        </g>
      );
    }
    if (r.zeigt === "farben") {
      const werte = [1, 2].map((f) => reihenSumme(brett, farben, reihe, f)), oben = zeile ? reihe.nr + 0.3 : y0 + 0.2;
      return (
        <g key={schluessel} role="img" aria-label={`${reihenName(reihe)}: ${werte.map((w, k) => `${farbName(brett, k + 1)} ${formatNumber(w)}${einheit}`).join(", ")}`}>
          {werte.map((w, k) => (
            <g key={k} className={`f${k + 1}`}>
              {/* eigener Nullpunkt: so sitzt der Punkt des Musters in der Mitte */}<g className={`f${k + 1}`} transform={`translate(${cx - 0.36} ${oben + k * 0.4 - 0.125})`}><rect className="knb-farbe still" width={0.25} height={0.25} rx={0.05} /><rect className="knb-mustern" width={0.25} height={0.25} rx={0.05} fill={`url(#${muster}${k + 1})`} /></g>
              <Schrift className="knb-randwert links" x={cx - 0.02} y={oben + k * 0.4} g={0.34}>{formatNumber(w)}</Schrift>
            </g>
          ))}
        </g>
      );
    }
    const ist = r.zeigt === "summe" ? reihenSumme(brett, farben, reihe) : reihenAnzahl(farben, reihe);
    return (
      <g key={schluessel} role="img" aria-label={`${reihenName(reihe)}: ${formatNumber(ist)}${soll === undefined ? einheit : ` von ${formatNumber(soll)}${einheit}`}`}>
        {soll === undefined
          ? <Schrift className="knb-randwert" x={cx} y={zeile ? reihe.nr + 0.52 : y0 + 0.24} g={0.34}>{formatNumber(ist)}<tspan className="knb-still" fontSize={25}>{einheit}</tspan></Schrift>
          : <><Schrift className="knb-randwert" x={cx} y={zeile ? reihe.nr + 0.32 : y0 + 0.22} g={0.4}>{formatNumber(ist)}</Schrift><Schrift className="knb-randziel" x={cx} y={zeile ? reihe.nr + 0.72 : y0 + 0.62} g={0.26}>von {formatNumber(soll)}{zeile ? einheit : ""}</Schrift></>}
      </g>
    );
  });
}

// ---------------------------------------------------------------------------
// Bilder in den Kästchen

export function Stein({ x, y }: { x: number; y: number }) {
  return (
    <g className="knb-stein-bild" transform={`translate(${x} ${y})`}>
      <path className="schatten" d="M.14 .8q.36 .14 .74 0l-.06 -.1h-.62z" />
      <path className="fels" d="M.13 .76l.05 -.28l.2 -.24l.24 -.06l.2 .16l.09 .26l-.05 .19q-.36 .1 -.73 -.03z" />
      <path className="licht" d="M.24 .5l.17 -.18l.18 -.05l-.06 .14l-.2 .1z" />
    </g>
  );
}

/** Baum von schräg vorn, Fuß bei (x, y), etwa 1 hoch (auch im Schrägbild der Würfel) */
export function Baum({ x, y, g = 1 }: { x: number; y: number; g?: number }) {
  return (
    <g className="knb-baum" transform={`translate(${x} ${y}) scale(${g})`}>
      <path className="stamm" d="M-.06 0l.02 -.36h.08l.02 .36z" />
      <circle className="laub" cx={0} cy={-0.62} r={0.27} /><circle className="laub" cx={-0.18} cy={-0.46} r={0.18} /><circle className="laub" cx={0.18} cy={-0.46} r={0.18} />
      <circle className="hell" cx={-0.07} cy={-0.7} r={0.12} />
    </g>
  );
}

/** Päckchen: Karton mit Klebeband, das Gewicht steht darauf */
export function Paket({ x, y }: { x: number; y: number }) {
  return (
    <g className="knb-paket" transform={`translate(${x} ${y})`}>
      <rect className="karton" x={0.08} y={0.08} width={0.84} height={0.84} rx={0.07} />
    </g>
  );
}
export const Klebeband = ({ x, y }: { x: number; y: number }) => <path className="knb-band" d={`M${x + 0.4} ${y + 0.08}h.2v.2l-.05 -.03l-.05 .03l-.05 -.03l-.05 .03z`} />;

const HAUT = ["#f3c9a5", "#c98d62", "#8a5a3c", "#eab98f"], HAAR = ["#4a3222", "#1f1a18", "#a5662a", "#d8b04c", "#6b3f2a"];
/** Kind mit Nummer auf dem Pulli; wer drückt, streckt den Arm zum Knopf über sich */
export function Kind({ x, y, nr, drueckt }: { x: number; y: number; nr: number; drueckt: boolean }) {
  const haut = HAUT[(nr * 7) % HAUT.length], haar = HAAR[(nr * 3) % HAAR.length], lang = nr % 3 === 1;
  return (
    <g className={"knb-kind" + (drueckt ? " an" : "")} transform={`translate(${x} ${y})`} aria-hidden="true">
      {drueckt ? <><path d="M.72 .66L.84 .34" className="arm" /><path d="M.28 .66L.16 .34" className="arm" /><circle cx={0.84} cy={0.32} r={0.055} fill={haut} /><circle cx={0.16} cy={0.32} r={0.055} fill={haut} /></> : null}
      {lang && <path d="M.31 .3q0 -.2 .19 -.2t.19 .2v.2h-.38z" fill={haar} />}
      <path className="pulli" d="M.2 .94v-.24q0 -.16 .16 -.16h.28q.16 0 .16 .16v.24z" />
      <circle cx={0.5} cy={0.32} r={0.165} fill={haut} />
      <path d="M.33 .31q-.01 -.2 .17 -.2t.17 .2q-.06 -.1 -.17 -.1t-.17 .1z" fill={haar} />
      <circle cx={0.44} cy={0.33} r={0.018} className="auge" /><circle cx={0.56} cy={0.33} r={0.018} className="auge" />
      <path className="mund" d={drueckt ? "M.44 .39q.06 .07 .12 0" : "M.45 .4h.1"} />
      <Schrift x={0.5} y={0.75} g={0.27} className="nummer">{nr}</Schrift>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Lampen

const LAMPE_H = 1.12, VORHANG_H = 1.02;
/** Lampen je Reihe: so breit wie das Feld, sonst gleichmäßig auf zwei oder drei Reihen verteilt */
export function lampenMasse(brett: FaerbenBrett): { jeReihe: number; reihen: number; hoehe: number } {
  const n = (brett.lampen?.anzahl ?? 0) - (brett.lampen?.verdeckt ?? 0);
  let reihen = 1;
  while (Math.ceil(n / reihen) > brett.spalten) reihen++;
  return { jeReihe: Math.ceil(n / reihen), reihen, hoehe: brett.lampen ? reihen * LAMPE_H + (brett.lampen.verdeckt ? VORHANG_H + 0.1 : 0) + 0.18 : 0 };
}

function Lampe({ cx, y, nr, an, soll }: { cx: number; y: number; nr: number; an: boolean; soll: boolean }) {
  const strahlen = Array.from({ length: 8 }, (_, i) => { const w = (i * Math.PI) / 4 + Math.PI / 8; return <line key={i} x1={cx + Math.cos(w) * 0.4} y1={y + 0.56 + Math.sin(w) * 0.4} x2={cx + Math.cos(w) * 0.48} y2={y + 0.56 + Math.sin(w) * 0.48} />; });
  return (
    <g className={"knb-lampe" + (an ? " an" : "") + (soll ? " soll" : "")} role="img" aria-label={`Lampe ${nr}: ${an ? "an" : "aus"}${soll ? ", mit Ring" : ""}`}>
      <line className="kabel" x1={cx} y1={y} x2={cx} y2={y + 0.16} /><rect className="fassung" x={cx - 0.09} y={y + 0.12} width={0.18} height={0.17} rx={0.04} />
      {an && <g className="strahlen">{strahlen}</g>}
      {soll && <circle className="ring" cx={cx} cy={y + 0.56} r={0.335} />}
      <circle className="birne" cx={cx} cy={y + 0.56} r={0.27} />
      <Schrift x={cx} y={y + 0.57} g={0.26}>{nr}</Schrift>
    </g>
  );
}

/** Lampen über dem Feld (y von −hoehe bis 0), vorn die verdeckten hinter einem Vorhang */
export function Lampenreihen({ brett, farben, offen }: { brett: FaerbenBrett; farben: readonly number[]; offen: boolean }) {
  const { jeReihe, hoehe, reihen } = lampenMasse(brett), l = brett.lampen!, verdeckt = l.verdeckt ?? 0, breit = brett.spalten;
  const alle = lampenStand({ ...brett, lampen: { ...l, verdeckt: 0 } }, farben).sichtbar;
  const oben = -hoehe + 0.05, unter = oben + (verdeckt ? VORHANG_H + 0.1 : 0);
  const falten = 14, offenBreit = 0.42;
  const stoff = (x: number, w: number, n: number) => Array.from({ length: n }, (_, i) => <rect key={i} className={i % 2 ? "falte" : "stoff"} x={x + (i * w) / n} y={oben + 0.04} width={w / n + 0.01} height={VORHANG_H - 0.1} />);
  return (
    <g className="knb-lampen">
      {verdeckt > 0 && (
        <g className="knb-vorhang" role="img" aria-label={offen ? "Der Vorhang ist offen" : `Vorhang vor den Lampen 1 bis ${verdeckt}`}>
          {offen && <><line className="leitung" x1={0} y1={oben} x2={breit} y2={oben} />{alle.slice(0, verdeckt).map((q, i) => <Lampe key={q.nr} cx={offenBreit + ((i + 0.5) * (breit - 2 * offenBreit)) / verdeckt} y={oben} {...q} soll={false} />)}</>}
          {offen ? <>{stoff(0, offenBreit, 4)}{stoff(breit - offenBreit, offenBreit, 4)}</> : stoff(0, breit, falten * 2)}
          <line className="stange" x1={-0.03} y1={oben + 0.02} x2={breit + 0.03} y2={oben + 0.02} />
          {!offen && <><rect className="zettel" x={breit / 2 - 1.2} y={oben + 0.24} width={2.4} height={0.5} rx={0.08} /><Schrift x={breit / 2} y={oben + 0.5} g={0.27}>Lampen 1 bis {verdeckt}</Schrift></>}
        </g>
      )}
      {Array.from({ length: reihen }, (_, r) => <line key={r} className="leitung" x1={0.1} y1={unter + r * LAMPE_H} x2={breit - 0.1} y2={unter + r * LAMPE_H} />)}
      {alle.slice(verdeckt).map((q, i) => <Lampe key={q.nr} cx={(((i % jeReihe) + 0.5) * breit) / jeReihe} y={unter + Math.floor(i / jeReihe) * LAMPE_H} {...q} />)}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Zaun: Latten auf den Kästchenseiten, Pfosten auf den Kreuzungen

export function Zaun({ figuren }: { figuren: readonly (readonly Zelle[])[] }) {
  const strecken = new Map(figuren.flatMap((f) => randstrecken(f)).map((s) => [String(s), s]));
  const pfosten = new Map([...strecken.values()].flat().map((p) => [String(p), p]));
  return (
    <g className="knb-zaun" aria-hidden="true">
      {[...strecken].map(([k, [a, b]]) => <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
      {[...pfosten].map(([k, [x, y]]) => <circle key={k} cx={x} cy={y} r={0.075} />)}
    </g>
  );
}
