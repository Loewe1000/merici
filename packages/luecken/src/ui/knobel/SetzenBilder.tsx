// Zeichnungen zur Brettart „setzen“: was gesetzte Punkte bedeuten und was nach „Prüfen“ passiert. Je Art eine Komponente, alle in Kästchen (y nach unten
// gedreht), px = Bildpunkte je Kästchen. t = Ablauf wie in useAblauf; solange t null ist, zeigt nichts, ob der Versuch stimmt.
import { useId, type ReactNode } from "react";
import type { Punkt } from "../../content/knobel";
import { beruehrt, dreieckeVon, gebiet, gesetzt, gradText, grenzenStimmen, istRecht, kreuz, punktNamens, quadrat, stellenName, vergleiche, type SetzenBrett, type SetzenStand, type SetzLinie } from "../../content/knobel/art-setzen";
import { alsPunkte } from "./Ebene";
import { teil } from "./lage";

interface BildProps { brett: SetzenBrett; stand: SetzenStand; px: number; t: number | null; ok: boolean; /** gewählter bzw. gezogener Punkt (Nummer als Text) */ gewaehlt: string | null }

const RAND = 0.5;
const weg = (a: Punkt, b: Punkt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const auf = (a: Punkt, b: Punkt, s: number): Punkt => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
const richtung = (a: Punkt, b: Punkt) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const pol = (m: Punkt, w: number, r: number): Punkt => [m[0] + r * Math.cos(w), m[1] + r * Math.sin(w)];
/** Drehung von a nach b auf dem kürzeren Weg */
const drehung = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; };
const strich = (a: Punkt, b: Punkt) => `M${a[0]} ${-a[1]}L${b[0]} ${-b[1]}`;
/** Bogen um m von Winkel a an um d, als Pfad */
const bogen = (m: Punkt, r: number, a: number, d: number) => { const p = pol(m, a, r), q = pol(m, a + d, r); return `M${p[0]} ${-p[1]}A${r} ${r} 0 ${Math.abs(d) > Math.PI ? 1 : 0} ${d > 0 ? 0 : 1} ${q[0]} ${-q[1]}`; };
/** Gerade durch zwei Punkte, bis zum Rand der Karte */
export function bisRand({ von, bis }: Pick<SetzLinie, "von" | "bis">, xMax: number, yMax: number): [Punkt, Punkt] {
  const dx = bis[0] - von[0], dy = bis[1] - von[1];
  let a = -Infinity, b = Infinity;
  for (const [d, p, min, max] of [[dx, von[0], -RAND, xMax + RAND], [dy, von[1], -RAND, yMax + RAND]]) {
    if (Math.abs(d) < 1e-9) continue;
    const u = (min - p) / d, v = (max - p) / d;
    a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
  }
  return [[von[0] + a * dx, von[1] + a * dy], [von[0] + b * dx, von[1] + b * dy]];
}
/** Beschriftung mit hellem Saum */
const Name = ({ bei, px, dx = 0, dy = 0, g = 17, klasse = "", children }: { bei: Punkt; px: number; dx?: number; dy?: number; g?: number; klasse?: string; children: ReactNode }) => {
  const f = Math.max(1, px / 62);
  return <text className={`name ${klasse}`} x={bei[0] + (dx * f) / px} y={-bei[1] + (dy * f) / px} fontSize={(g * f) / px} strokeWidth={(4.5 * f) / px}>{children}</text>;
};
const Ring = ({ bei, px, r }: { bei: Punkt; px: number; r: number }) => <circle className="wahlring" cx={bei[0]} cy={-bei[1]} r={r / px} strokeWidth={2.5 / px} strokeDasharray={`${5 / px} ${4 / px}`} />;

/** Richtung für den Namen eines Punkts: möglichst w, aber nicht über Achsenzahlen und Rand */
const namensRichtung = (p: Punkt, w: number, weite: number, { xMax, yMax }: SetzenBrett, meide: readonly (Punkt | null)[] = []): number => {
  for (let k = 0; k <= 12; k++) for (const v of [1, -1]) { const u = w + (v * k * Math.PI) / 12, [x, y] = pol(p, u, weite); if (x >= -0.12 && y >= -0.05 && x <= xMax + 0.3 && y <= yMax + 0.32 && meide.every((q) => !q || weg(q, [x, y]) >= 1.3 * weite)) return u; }
  return w;
};
/** Achsenzahlen: die Tipps nennen Koordinaten */
export function Achsen({ xMax, yMax, px }: { xMax: number; yMax: number; px: number }) {
  const g = Math.max(12 / px, 0.24);
  return (
    <g className="achsen" aria-hidden="true">
      {Array.from({ length: xMax + 1 }, (_, x) => <text key={`x${x}`} x={x} y={0.56} fontSize={g}>{x}</text>)}
      {Array.from({ length: yMax + 1 }, (_, y) => <text key={`y${y}`} x={-0.56} y={-y} fontSize={g}>{y}</text>)}
    </g>
  );
}

// ---------- Zwilling ----------
export function ZwillingBild({ brett, stand, px, t, ok, gewaehlt }: BildProps) {
  const [a, b] = dreieckeVon(brett, stand), ganz = (d: (Punkt | null)[]): d is Punkt[] => d.every(Boolean), klar = ganz(a) && ganz(b) && kreuz(a[0], a[1], a[2]) !== 0 && kreuz(b[0], b[1], b[2]) !== 0;
  const g = klar && t !== null ? vergleiche(a, b) : null, marken = g ? g.seiten.length + g.winkel.length : 0, an = (k: number) => (t === null ? 0 : teil(t, 0.04 + (0.5 * k) / Math.max(1, marken), 0.16 + (0.5 * k) / Math.max(1, marken)));
  const umriss = (d: (Punkt | null)[], klasse: string) => (ganz(d) ? <polygon className={`dreieck ${klasse}`} points={alsPunkte(d)} strokeWidth={(klasse.startsWith("eigen") ? 3 : 3.2) / px} strokeDasharray={klasse === "eigen deckt" ? `${8 / px} ${7 / px}` : undefined} /> : [0, 1, 2].map((i) => { const p = d[i], q = d[(i + 1) % 3]; return p && q && <path key={i} className={`kante ${klasse}`} d={strich(p, q)} strokeWidth={3 / px} />; }));
  // Gleich lange Seiten sind in derselben Farbe kräftig nachgezogen (das zweite Paar gepunktet), gleiche Winkel gleich gefüllt. Querstriche kennen die Schüler nicht.
  const seite = (d: readonly Punkt[], i: number, n: number, k: number) => {
    const p = d[(i + 1) % 3], q = d[(i + 2) % 3];
    return <path key={`s${d === a ? "a" : "b"}${k}`} className={`paar p${n}`} style={{ opacity: an(k) }} strokeWidth={6.5 / px} strokeDasharray={n === 2 ? `${0.1 / px} ${10 / px}` : n === 3 ? `${12 / px} ${9 / px}` : undefined} d={strich(p, q)} />;
  };
  const ecke = (d: readonly Punkt[], i: number, n: number, k: number) => {
    const s = d[i], p = d[(i + 1) % 3], q = d[(i + 2) % 3], w = richtung(s, p), um = drehung(w, richtung(s, q)), r = Math.min(26 / px, 0.55 * weg(s, p), 0.55 * weg(s, q));
    return <path key={`w${d === a ? "a" : "b"}${k}`} className={`eck e${n}`} style={{ opacity: an(k) }} strokeWidth={2 / px} d={`${bogen(s, r, w, um)}L${s[0]} ${-s[1]}Z`} />;
  };
  // Pendel: gleicher Winkel, eine anliegende Seite gleich, die Seite gegenüber gleich. Dann liegt der Zwilling auf dem eigenen Dreieck, und die Seite schwingt.
  // Liegt dabei etwas außerhalb der Karte, wird umgekehrt das eigene Dreieck auf das blaue gelegt.
  let pendel: { drehpunkt: Punkt; zwilling: Punkt; eigen: Punkt; scheitel: Punkt; blau: boolean } | null = null;
  const drin = (p: Punkt) => p[0] >= -0.4 && p[1] >= -0.4 && p[0] <= brett.xMax + 0.4 && p[1] <= brett.yMax + 0.4;
  if (g && ok && ganz(a) && ganz(b)) for (const w of g.winkel) for (const [x, y] of [[1, 2], [2, 1]]) for (const [u, v] of [[1, 2], [2, 1]]) {
    const A = (k: number) => a[(w.a + k) % 3], B = (k: number) => b[(w.b + k) % 3];
    const gestreckt = weg(A(0), A(y)) / weg(B(0), B(v));
    if (!pendel && quadrat(A(0), A(x)) === quadrat(B(0), B(u)) && quadrat(A(x), A(y)) === quadrat(B(u), B(v)) && quadrat(A(0), A(y)) !== quadrat(B(0), B(v)))
      pendel = drin(auf(B(0), B(v), gestreckt)) || !drin(auf(A(0), A(y), 1 / gestreckt)) ? { drehpunkt: B(u), eigen: B(v), scheitel: B(0), zwilling: auf(B(0), B(v), gestreckt), blau: true } : { drehpunkt: A(x), eigen: auf(A(0), A(y), 1 / gestreckt), scheitel: A(0), zwilling: A(y), blau: false };
  }
  // Liegt das eigene Dreieck genau auf dem blauen (so beginnt Stufe 1), bleibt es ein gestrichelter Umriss. Sonst sähe man kein blaues Dreieck.
  const deckt = [...a, ...b].every(Boolean) && a.every((p) => b.some((q) => p![0] === q![0] && p![1] === q![1]));
  const schwung = pendel && t !== null ? teil(t, 0.68, 0.98) : 0, von = pendel ? richtung(pendel.drehpunkt, pendel.zwilling) : 0, um = pendel ? drehung(von, richtung(pendel.drehpunkt, pendel.eigen)) : 0, laenge = pendel ? weg(pendel.drehpunkt, pendel.eigen) : 0;
  const mitte = (d: (Punkt | null)[]): Punkt => { const da = d.filter((p): p is Punkt => !!p); return [da.reduce((s, p) => s + p[0], 0) / Math.max(1, da.length), da.reduce((s, p) => s + p[1], 0) / Math.max(1, da.length)]; };
  const namen = [...(brett.fest ?? []).map((f) => f.name!), ...(brett.setze ?? []).map((s) => s.name)];
  return (
    <>
      {umriss(a, "blau")}{umriss(b, deckt ? "eigen deckt" : "eigen")}
      {pendel && t !== null && t > 0.6 && (
        <g className="pendel" style={{ opacity: teil(t, 0.6, 0.68) }}>
          <polygon className={pendel.blau ? "zwilling" : "zwilling eigen"} points={alsPunkte([pendel.scheitel, pendel.drehpunkt, pendel.blau ? pendel.zwilling : pendel.eigen])} strokeWidth={2 / px} strokeDasharray={`${6 / px} ${5 / px}`} />
          <path className="bahn" d={bogen(pendel.drehpunkt, laenge, von, um * Math.max(0.001, schwung))} strokeWidth={2 / px} strokeDasharray={`${2 / px} ${5 / px}`} />
          <path className="arm" d={strich(pendel.drehpunkt, pol(pendel.drehpunkt, von + um * schwung, laenge))} strokeWidth={4 / px} />
        </g>
      )}
      {g && ganz(a) && ganz(b) && <>{g.winkel.map((w, k) => [ecke(a, w.a, w.n, g.seiten.length + k), ecke(b, w.b, w.n, g.seiten.length + k)])}{g.seiten.map((s, k) => [seite(a, s.a, s.n, k), seite(b, s.b, s.n, k)])}</>}
      {brett.dreiecke?.[0].every((e) => typeof e !== "string") && (a as Punkt[]).map((p, i) => <circle key={i} className="ecke blau" cx={p[0]} cy={-p[1]} r={4.5 / px} />)}
      {namen.map((name) => {
        const p = punktNamens(brett, stand, name), i = brett.setze?.findIndex((s) => s.name === name) ?? -1;
        if (!p) return null;
        const d = [a, b].filter((x, k) => brett.dreiecke![k].includes(name) || (k === 1 && x.includes(p as never))), m = mitte(d.length ? d.flat() : [p]), w = weg(m, p) < 1e-9 ? Math.PI / 2 : richtung(m, p);
        return (
          <g key={name}>
            {gewaehlt === String(i) && <Ring bei={p} px={px} r={18} />}
            <circle className={i < 0 ? "ecke fest" : "ecke frei"} cx={p[0]} cy={-p[1]} r={(i < 0 ? 5.5 : 9) / px} strokeWidth={2.2 / px} />
            {(() => { const ab = i < 0 ? 18 : 23, u = namensRichtung(p, w, (ab * Math.max(1, px / 62)) / px, brett); return <Name bei={p} px={px} dx={ab * Math.cos(u)} dy={-ab * Math.sin(u)}>{name}</Name>; })()}
          </g>
        );
      })}
    </>
  );
}

// ---------- Brunnen ----------
const Brunnen = ({ bei, px, name, fest }: { bei: Punkt; px: number; name?: string; fest?: boolean }) => {
  const f = Math.max(1, px / 62) / px;
  return (
    <g className={"brunnen" + (fest ? " fest" : "")} transform={`translate(${bei[0]} ${-bei[1]}) scale(${f})`}>
      <circle className="stein" r={name ? 13 : 12} strokeWidth={2} /><circle className="wasser" r={name ? 10.6 : 7.8} />
      {name ? <text className="buchstabe" y={0.6} fontSize={14}>{name}</text> : <path className="glanz" d="M-4.6 -1.8A5 5 0 0 1 -0.6 -4.8" strokeWidth={1.7} />}
    </g>
  );
};
export function BrunnenBild({ brett, stand, px, t, gewaehlt }: BildProps) {
  const id = useId().replace(/[^\w-]/g, ""), alle = gesetzt(brett, stand), flaeche = [-RAND, -RAND, brett.xMax + RAND, brett.yMax + RAND], felder = t === null ? [] : alle.map((_, i) => gebiet(alle, i, flaeche));
  const weit = t === null ? 0 : teil(t, 0, 0.8) * 13, da = t === null ? 0 : teil(t, 0.68, 0.95), stimmt = t === null ? [] : grenzenStimmen(brett, alle);
  // eigene Grenzen: Kanten der Gebiete, die nicht am Rand der Karte liegen
  const amRand = (p: Punkt, q: Punkt) => [[0, flaeche[0]], [0, flaeche[2]], [1, flaeche[1]], [1, flaeche[3]]].some(([k, x]) => Math.abs(p[k] - x) < 1e-6 && Math.abs(q[k] - x) < 1e-6);
  const kanten = new Map<string, [Punkt, Punkt]>();
  for (const f of felder) f.forEach((p, i) => { const q = f[(i + 1) % f.length], rund = (x: Punkt) => x.map((y) => Math.round(y * 1000)).join(); if (weg(p, q) > 1e-6 && !amRand(p, q)) kanten.set([rund(p), rund(q)].sort().join("|"), [p, q]); });
  return (
    <>
      <rect className="karte" x={-RAND} y={-brett.yMax - RAND} width={brett.xMax + 2 * RAND} height={brett.yMax + 2 * RAND} />
      {felder.map((f, i) => (
        <g key={i}>
          <clipPath id={`${id}-${i}`}><polygon points={alsPunkte(f)} /></clipPath>
          <circle className={`gebiet g${i % 4}`} clipPath={`url(#${id}-${i})`} cx={alle[i][0]} cy={-alle[i][1]} r={weit} />
        </g>
      ))}
      {(brett.linien ?? []).map((l, i) => <path key={i} className="grenze" d={strich(l.von, l.bis)} strokeWidth={5 / px} />)}
      {da > 0 && [...kanten.values()].map(([p, q], i) => <path key={i} className="eigengrenze" style={{ opacity: da }} d={strich(p, q)} strokeWidth={3 / px} strokeDasharray={`${9 / px} ${6 / px}`} />)}
      {da > 0 && (brett.linien ?? []).map((l, i) => { if (!stimmt[i]) return null; const m = [0.5, 0.35, 0.65, 0.2, 0.8].map((s) => auf(l.von, l.bis, s)).find((q) => brett.stellen?.every((p) => weg(p, q) > 23 / px) ?? true) ?? auf(l.von, l.bis, 0.5), k = 10 / px; return <g key={i} className="haken" style={{ opacity: da }}><circle cx={m[0]} cy={-m[1]} r={k} /><path d={`M${m[0] - 0.45 * k} ${-m[1] + 0.05 * k}l${0.32 * k} ${0.34 * k}l${0.6 * k} ${-0.72 * k}`} strokeWidth={2.4 / px} /></g>; })}
      {brett.stellen?.map((p, i) => (alle.some((q) => q[0] === p[0] && q[1] === p[1]) ? null : <g key={i} className="stelle"><circle cx={p[0]} cy={-p[1]} r={(12 * Math.max(1, px / 62)) / px} strokeWidth={1.8 / px} /><Name bei={p} px={px} dy={0.6} g={14}>{stellenName(i)}</Name></g>))}
      {alle.map((p, i) => { const frei = i - (brett.fest?.length ?? 0), n = brett.stellen?.findIndex((q) => q[0] === p[0] && q[1] === p[1]) ?? -1; return <g key={i}>{gewaehlt === String(frei) && <Ring bei={p} px={px} r={20} />}<Brunnen bei={p} px={px} fest={frei < 0} name={n >= 0 ? stellenName(n) : undefined} /></g>; })}
    </>
  );
}

// ---------- Seile ----------
export function SeileBild({ brett, stand, px, t, ok, gewaehlt }: BildProps) {
  const [a, b] = stand.punkte, knicke = brett.fest ?? [], f = Math.max(1, px / 62), kreis = a && b && ok && t !== null ? teil(t, 0.62, 1) : 0, m = a && b ? auf(a, b, 0.5) : null;
  return (
    <>
      {(brett.linien ?? []).map((l, i) => { const [p, q] = bisRand(l, brett.xMax, brett.yMax), name = brett.setze?.filter((s) => s.nur === i).map((s) => s.name).join(" und "), w = richtung(p, q); return (
        <g key={i} className={`mauer ${l.ton ?? "grau"}`}><path d={strich(p, q)} strokeWidth={13 / px} /><path className="fuge" d={strich(p, q)} strokeWidth={9 / px} strokeDasharray={`${1.6 / px} ${15 / px}`} />
          {l.ton && !stand.punkte[brett.setze?.findIndex((s) => s.nur === i) ?? -1] && <Name bei={pol(auf(p, q, name === "A" ? 0.07 : 0.93), w + Math.PI / 2, (18 * f) / px)} px={px} g={17}>{name}</Name>}</g>
      ); })}
      {kreis > 0 && m && a && b && <><path className="thaleskreis" d={`${bogen(m, weg(a, b) / 2, richtung(m, a), Math.PI * kreis * 0.9999)}${bogen(m, weg(a, b) / 2, richtung(m, b), Math.PI * kreis * 0.9999)}`} strokeWidth={3 / px} /><circle className="mittelpunkt" cx={m[0]} cy={-m[1]} r={4 / px} style={{ opacity: kreis }} /></>}
      {kreis > 0 && a && b && <path className="durchmesser" style={{ opacity: kreis }} d={strich(a, b)} strokeWidth={2 / px} strokeDasharray={`${5 / px} ${5 / px}`} />}
      {knicke.map((k, i) => <g key={i} className={`seil s${i}`}>{[a, b].map((p, j) => p && <path key={j} d={strich(p, k.bei)} strokeWidth={3.4 / px} strokeDasharray={i === 1 ? `${10 / px} ${5 / px}` : i === 2 ? `${0.1 / px} ${6.5 / px}` : undefined} />)}</g>)}
      {knicke.map((k, i) => {
        const recht = a && b && istRecht(k.bei, a, b), da = a && b && t !== null ? teil(t, 0.05 + (0.5 * i) / knicke.length, 0.25 + (0.5 * i) / knicke.length) : 0;
        if (!a || !b || t === null) return null;
        const u = richtung(k.bei, a), um = drehung(u, richtung(k.bei, b)), halb = u + um / 2, r = 17 / px, z = pol(k.bei, halb, (40 * f) / px);
        return (
          <g key={i} className={"winkel" + (recht ? " recht" : "")} style={{ opacity: da }}>
            <path strokeWidth={2.6 / px} d={recht ? (() => { const p = pol(k.bei, u, r), e = pol(k.bei, halb, r * Math.SQRT2), q = pol(k.bei, u + um, r); return `${strich(p, e)}L${q[0]} ${-q[1]}`; })() : bogen(k.bei, r * 1.15, u, um * da)} />
            <Name bei={z} px={px} g={15} klasse="grad">{gradText(k.bei, a, b)}</Name>
          </g>
        );
      })}
      {knicke.map((k, i) => { const w = namensRichtung(k.bei, a && b ? richtung(k.bei, auf(a, b, 0.5)) + Math.PI : Math.PI / 2, (18 * f) / px, brett, [a, b]); return <g key={i} className="knick"><circle cx={k.bei[0]} cy={-k.bei[1]} r={6 / px} strokeWidth={3 / px} /><Name bei={k.bei} px={px} dx={18 * Math.cos(w)} dy={-18 * Math.sin(w)}>{k.name}</Name></g>; })}
      {stand.punkte.map((p, i) => p && <g key={i} className={`pflock ${brett.linien?.[brett.setze?.[i].nur ?? -1]?.ton ?? ""}`}>{gewaehlt === String(i) && <Ring bei={p} px={px} r={20} />}<circle cx={p[0]} cy={-p[1]} r={(12 * f) / px} strokeWidth={2 / px} /><Name bei={p} px={px} dy={0.6} g={15}>{brett.setze?.[i].name}</Name></g>)}
    </>
  );
}

// ---------- Blasen ----------
export function BlasenBild({ brett, stand, px, t, gewaehlt }: BildProps) {
  const id = useId().replace(/[^\w-]/g, ""), punkte = stand.punkte.filter((p): p is [number, number] => !!p), nadeln = brett.fest ?? [], b = t === null ? [] : punkte.map((p) => beruehrt(brett, p)), groesste = Math.max(0.5, ...b.map((x) => x.r)), f = Math.max(1, px / 62);
  const seite = (l: SetzLinie) => Math.sign(kreuz(l.von, l.bis, nadeln[0].bei)) || 1;
  return (
    <>
      <defs><radialGradient id={`${id}-haut`}><stop offset="0.55" className="innen" /><stop offset="0.82" className="haut1" /><stop offset="0.93" className="haut2" /><stop offset="1" className="haut3" /></radialGradient></defs>
      {(brett.linien ?? []).map((l, i) => {
        const [p, q] = bisRand(l, brett.xMax, brett.yMax), lang = weg(p, q), w = richtung(p, q), aussen = w - seite(l) * Math.PI / 2, n = Math.floor((lang * px) / 11);
        return <g key={i} className="wand"><path className="schraffur" strokeWidth={1.8 / px} d={Array.from({ length: n }, (_, k) => { const s = auf(p, q, (k + 0.5) / n); return strich(s, pol(s, aussen + 0.6, 11 / px)); }).join("")} /><path d={strich(p, q)} strokeWidth={5 / px} /></g>;
      })}
      {punkte.map((p, i) => {
        if (t === null) return null;
        const x = b[i], ende = 0.72 * (x.r / groesste), r = Math.min(x.r, (t / 0.72) * groesste), platzt = !x.alles && t >= ende ? Math.min(1, (t - ende) / 0.16) : 0, steht = x.alles && t >= ende ? teil(t, ende, Math.min(1, ende + 0.2)) : 0;
        return (
          <g key={i} className={"blase" + (x.alles ? " heil" : "")}>
            {platzt === 0 && r > 0 && <><circle cx={p[0]} cy={-p[1]} r={r} fill={`url(#${id}-haut)`} strokeWidth={2.4 / px} /><path className="glanz" d={bogen(p, r * 0.8, Math.PI * 0.62, Math.PI * 0.26)} strokeWidth={Math.min(5 / px, r * 0.2)} /></>}
            {platzt > 0 && <circle className="rest" cx={p[0]} cy={-p[1]} r={x.r} strokeWidth={1.8 / px} strokeDasharray={`${4 / px} ${6 / px}`} style={{ opacity: platzt }} />}
            {platzt > 0 && platzt < 1 && <path className="tropfen" strokeWidth={(5 * (1 - platzt)) / px} d={Array.from({ length: 14 }, (_, k) => { const w = (k * Math.PI) / 7, c = x.r + ((4 + (k % 3) * 5) * platzt * 2) / px; return strich(pol(p, w, c), pol(p, w, c + 7 / px)); }).join("")} />}
            {(platzt > 0 || steht > 0) && x.punkte.map((q, k) => (
              <g key={k} className="beruehrung" style={{ opacity: Math.max(platzt, steht) }}>
                {x.alles ? <circle cx={q[0]} cy={-q[1]} r={(5 + 5 * (1 - steht)) / px} strokeWidth={2.4 / px} /> : <path strokeWidth={3 / px} d={strich([q[0] - 6 / px, q[1] - 6 / px], [q[0] + 6 / px, q[1] + 6 / px]) + strich([q[0] - 6 / px, q[1] + 6 / px], [q[0] + 6 / px, q[1] - 6 / px])} />}
              </g>
            ))}
          </g>
        );
      })}
      {nadeln.map((n, i) => { const s = n.bei[0] > brett.xMax - 1 ? -1 : 1, u = n.bei[1] > brett.yMax - 1 ? -1 : 1, k = pol(n.bei, Math.atan2(u, s * 0.62), (24 * f) / px); return <g key={i} className="nadel"><path d={strich(n.bei, k)} strokeWidth={(2.4 * f) / px} /><circle className="kopf" cx={k[0]} cy={-k[1]} r={(6 * f) / px} strokeWidth={1.4 / px} /><circle className="spitze" cx={n.bei[0]} cy={-n.bei[1]} r={(2.8 * f) / px} /></g>; })}
      {punkte.map((p, i) => <g key={i} className="mitte">{gewaehlt === String(i) && <Ring bei={p} px={px} r={18} />}<circle cx={p[0]} cy={-p[1]} r={((punkte.length > 1 || brett.gesucht !== 1 ? 11 : 9) * f) / px} strokeWidth={2.2 / px} />{brett.gesucht === 1 ? <circle className="kern" cx={p[0]} cy={-p[1]} r={(2.6 * f) / px} /> : <Name bei={p} px={px} dy={0.6} g={14}>{i + 1}</Name>}</g>)}
    </>
  );
}
