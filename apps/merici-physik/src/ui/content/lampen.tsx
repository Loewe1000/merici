// Lampenrätsel (t: "lampen", Klasse 5). ansicht "brett": Lampen auf einem Brett, Leitungen verdeckt; Antippen dreht eine Lampe heraus oder wieder
// hinein, die anderen Lampen reagieren sofort (Netz aus content/physik/lampen.ts). Nichts davon wird gespeichert oder geprüft: Das Brett ist der
// Versuch, geprüft wird die Frage danach. ansicht "plan": Schaltplan des Netzes mit Batterie (als Auswahl-Kärtchen und im Lösungsweg).
import { Fragment, useState, type ReactNode } from "react";
import type { LampenContent, LampenNetz } from "../../content";
import { istLampe, lampenIn, leuchtende } from "../../content/physik/lampen";
import "./kleinformate.css";

export function LampenView({ node }: { node: LampenContent }) {
  return node.ansicht === "plan" ? <LampenPlan netz={node.netz} caption={node.caption} /> : <LampenBrett key={JSON.stringify(node.netz)} netz={node.netz} caption={node.caption} />;
}

// ---------------------------------------------------------------------------
// Brett

function Birne({ an, weg }: { an: boolean; weg: boolean }) {
  return (
    <svg className="lp-birne" viewBox="0 0 60 84" aria-hidden="true">
      {an && <circle cx="30" cy="28" r="27" className="lp-schein" />}
      <g transform={weg ? "translate(14 -6) rotate(24 30 40)" : undefined}>
        <path d="M30 6 a20 20 0 0 1 12 36 v8 h-24 v-8 a20 20 0 0 1 12 -36z" className={"lp-glas" + (an ? " an" : "")} />
        <path d="M24 30 l3 6 l3 -6 l3 6 l3 -6" className="lp-faden" />
        <rect x="18" y="50" width="24" height="10" rx="2" className="lp-gewinde" />
      </g>
      <rect x="14" y="62" width="32" height="16" rx="3" className="lp-fassung" />
    </svg>
  );
}

function LampenBrett({ netz, caption }: { netz: LampenNetz; caption?: string }) {
  const [weg, setWeg] = useState<Set<number>>(() => new Set());
  const lampen = lampenIn(netz).sort((a, b) => a - b);
  const an = leuchtende(netz, weg);
  const dreh = (l: number) => setWeg((alt) => { const neu = new Set(alt); if (neu.has(l)) neu.delete(l); else neu.add(l); return neu; });
  const leuchtenText = an.size === 0 ? "Keine Lampe leuchtet." : `Es leuchten: ${lampen.filter((l) => an.has(l)).map((l) => `L${l}`).join(", ")}.`;
  return (
    <div className="ct-lampen">
      <p className="pb-caption">{caption ?? "Die Leitungen liegen unter dem Brett. Tippe eine Lampe an: Sie wird herausgedreht. Noch einmal tippen dreht sie wieder hinein."}</p>
      <div className="lp-brett">
        <span className="lp-batterie" aria-label="Batterie"><span className="lp-pol">+</span><span className="lp-pol">−</span></span>
        <div className="lp-reihe">
          {lampen.map((l) => (
            <button key={l} type="button" className={"lp-lampe" + (an.has(l) ? " an" : "") + (weg.has(l) ? " weg" : "")} onClick={() => dreh(l)} aria-pressed={weg.has(l)}
              aria-label={`Lampe L${l}: ${weg.has(l) ? "herausgedreht" : an.has(l) ? "leuchtet" : "leuchtet nicht"}. Antippen dreht sie ${weg.has(l) ? "hinein" : "heraus"}.`}>
              <Birne an={an.has(l)} weg={weg.has(l)} />
              <span className="lp-name">L<sub>{l}</sub></span>
              <small>{weg.has(l) ? "heraus" : an.has(l) ? "leuchtet" : "aus"}</small>
            </button>
          ))}
        </div>
      </div>
      <p className="match-sr" role="status" aria-live="polite">{leuchtenText}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Schaltplan

const U = 30, ZEILE = 1.7, LAMPE = 2.2, VERB = 0.6;
interface Lage { w: number; h: number; zeichne: (x: number, y: number) => ReactNode }

function lage(n: LampenNetz): Lage {
  if (istLampe(n)) {
    return {
      w: LAMPE, h: 1,
      zeichne: (x, y) => (
        <g key={`l${n.lampe}`}>
          <line className="lp-draht" x1={x * U} y1={y * U} x2={(x + LAMPE / 2 - 0.45) * U} y2={y * U} />
          <line className="lp-draht" x1={(x + LAMPE / 2 + 0.45) * U} y1={y * U} x2={(x + LAMPE) * U} y2={y * U} />
          <circle className="lp-symbol" cx={(x + LAMPE / 2) * U} cy={y * U} r={0.45 * U} />
          <path className="lp-symbol" d={`M ${(x + LAMPE / 2 - 0.32) * U} ${(y - 0.32) * U} L ${(x + LAMPE / 2 + 0.32) * U} ${(y + 0.32) * U} M ${(x + LAMPE / 2 - 0.32) * U} ${(y + 0.32) * U} L ${(x + LAMPE / 2 + 0.32) * U} ${(y - 0.32) * U}`} />
          <text className="lp-plan-name" x={(x + LAMPE / 2) * U} y={(y - 0.62) * U}>L<tspan dy="4" fontSize="11">{n.lampe}</tspan></text>
        </g>
      ),
    };
  }
  if ("reihe" in n) {
    const ks = n.reihe.map(lage);
    return {
      w: ks.reduce((s, k) => s + k.w, 0) + VERB * (ks.length - 1), h: Math.max(...ks.map((k) => k.h)),
      zeichne: (x, y) => {
        let cx = x;
        return <g>{ks.map((k, i) => { const el = <Fragment key={i}>{i > 0 && <line className="lp-draht" x1={(cx - VERB) * U} y1={y * U} x2={cx * U} y2={y * U} />}{k.zeichne(cx, y)}</Fragment>; cx += k.w + VERB; return el; })}</g>;
      },
    };
  }
  const ks = n.parallel.map(lage);
  const W = Math.max(...ks.map((k) => k.w));
  return {
    w: W + 2 * VERB, h: ks.reduce((s, k) => s + k.h, 0),
    zeichne: (x, y) => {
      const ys: number[] = [];
      let off = 0;
      for (const k of ks) { ys.push(y + off * ZEILE); off += k.h; }
      const last = ys[ys.length - 1]!, r = x + W + 2 * VERB;
      return (
        <g>
          <line className="lp-draht" x1={x * U} y1={y * U} x2={x * U} y2={last * U} />
          <line className="lp-draht" x1={r * U} y1={y * U} x2={r * U} y2={last * U} />
          {ks.map((k, i) => (
            <Fragment key={i}>
              <line className="lp-draht" x1={x * U} y1={ys[i]! * U} x2={(x + VERB) * U} y2={ys[i]! * U} />
              {k.zeichne(x + VERB, ys[i]!)}
              <line className="lp-draht" x1={(x + VERB + k.w) * U} y1={ys[i]! * U} x2={r * U} y2={ys[i]! * U} />
              {i < ks.length - 1 && <><circle className="lp-punkt" cx={x * U} cy={ys[i]! * U} r={4} /><circle className="lp-punkt" cx={r * U} cy={ys[i]! * U} r={4} /></>}
            </Fragment>
          ))}
        </g>
      );
    },
  };
}

function LampenPlan({ netz, caption }: { netz: LampenNetz; caption?: string }) {
  const l = lage(netz);
  const x0 = 1.6, y0 = 1.1, xb = 0.6;
  const yb = y0 + ZEILE * (l.h - 1) + 1.3;
  const xr = x0 + l.w + 0.6;
  const ym = (y0 + yb) / 2;
  return (
    <div className="ct-lampen plan">
      <svg className="ct-svg lp-plan" viewBox={`0 0 ${(xr + 0.6) * U} ${(yb + 0.6) * U}`} role="img" aria-label="Schaltplan mit Batterie und Lampen">
        {l.zeichne(x0, y0)}
        {/* Batterie links, senkrecht: langer Strich = Pluspol oben */}
        <polyline className="lp-draht" points={`${x0 * U},${y0 * U} ${xb * U},${y0 * U} ${xb * U},${(ym - 0.25) * U}`} />
        <polyline className="lp-draht" points={`${(x0 + l.w) * U},${y0 * U} ${xr * U},${y0 * U} ${xr * U},${yb * U} ${xb * U},${yb * U} ${xb * U},${(ym + 0.25) * U}`} />
        <line className="lp-symbol" x1={(xb - 0.5) * U} y1={(ym - 0.25) * U} x2={(xb + 0.5) * U} y2={(ym - 0.25) * U} />
        <line className="lp-symbol dick" x1={(xb - 0.25) * U} y1={(ym + 0.25) * U} x2={(xb + 0.25) * U} y2={(ym + 0.25) * U} />
      </svg>
      {caption && <p className="pb-caption">{caption}</p>}
    </div>
  );
}
