// Gemeinsamer Kern aller Bretter im Raum: drehen, Punkte antippen (liegen zwei fast übereinander, fragt eine kleine Auswahl nach), Sichten auf Knopfdruck,
// Liste mit Koordinaten darunter, Achsen, Kasten und Ebenen. Parallelprojektion: parallele Geraden bleiben parallel.
// Gezeichnet wird in „Handypixeln“ (viewBox 366 breit), siehe finger.ts. So benutzt man es: useRaum rechnet, RaumBrett rahmt, Beispiel SternbildAnsicht.tsx.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { kreuz, laenge3, minus3, ortKurz, ortLaut, schnittvieleck, skalar, type Ebene3, type V, type V3 } from "../../content/knobel/raum";
import { useFinger, type Stelle } from "./finger";
import { teil, useAblauf, wenigerBewegung } from "./lage";
import { useTasten } from "./useZiehen";
import "./raum.css";

export const WEIT = 366;
const GRAD = Math.PI / 180;
/** Blickrichtung in Grad: dreh um die senkrechte Achse, kipp = Höhe des Auges (0 = waagerecht von vorn, 90 = von oben) */
export interface Sicht { dreh: number; kipp: number }
export const VON_OBEN: Sicht = { dreh: 0, kipp: 90 }, VON_VORN: Sicht = { dreh: 0, kipp: 0 };
/** Sicht genau in Richtung v: Punkte, die sich um ein Vielfaches von v unterscheiden, liegen dann übereinander */
export const laengs = (v: V): Sicht => { const [a, b, c] = v[2] < 0 ? [-v[0], -v[1], -v[2]] : v; return { dreh: a || b ? Math.atan2(b, a) / GRAD : 0, kipp: Math.asin(c / laenge3(v)) / GRAD }; };
/** Zwischenstand zweier Sichten (u von 0 bis 1), auf dem kürzeren Weg */
export const zwischen = (a: Sicht, b: Sicht, u: number): Sicht => { const d = ((((b.dreh - a.dreh) % 360) + 540) % 360) - 180; return { dreh: a.dreh + d * u, kipp: a.kipp + (b.kipp - a.kipp) * u }; };
/** r nach rechts, hoch nach oben, zu = zum Auge hin */
export function blick({ dreh, kipp }: Sicht): { r: V3; hoch: V3; zu: V3 } {
  const [c, s, ck, sk] = [Math.cos(dreh * GRAD), Math.sin(dreh * GRAD), Math.cos(kipp * GRAD), Math.sin(kipp * GRAD)];
  return { r: [-s, c, 0], hoch: [-c * sk, -s * sk, ck], zu: [c * ck, s * ck, sk] };
}

export interface RaumPunkt { id: string; bei: V; /** Buchstabe; ohne Namen steht in der Auswahl nur der Ort */ name?: string }
export interface Raum {
  /** Stelle in der Zeichnung */
  P: (p: V) => [number, number];
  /** Weg für path: „x y L x y …“ */
  weg: (punkte: readonly V[]) => string;
  /** wie weit hinten: 0 = ganz vorn, 1 = ganz hinten */
  fern: (p: V) => number;
  /** > 0: zeigt zum Auge hin (für Flächen mit Normale n) */
  zu: (n: V) => number;
  /** Bildpunkte je Einheit */
  S: number;
  sicht: Sicht;
  /** weich zu einer anderen Sicht drehen */
  zeige: (ziel: Sicht) => void;
  hoehe: number;
  /** nur für RaumBrett */
  intern: { finger: ReturnType<typeof useFinger>; start: Sicht; spielt: boolean; frage: { x: number; y: number; ids: string[] } | null; punkte: readonly RaumPunkt[]; waehle: (id: string | null) => void };
}

/**
 * mitte und radius: Kugel, in der alles liegt; sie passt bei jeder Drehung ins Bild. fahrt: Sicht während des Ablaufs nach „Prüfen“, t von 0 bis 1,
 * ab = Sicht der Person. fahrt(1, ab) bleibt danach stehen (bei einem falschen Versuch also wieder ab), gedreht werden darf dann weiter.
 */
export function useRaum({ spielt, start, mitte, radius, hoehe = 292, rand = 16, punkte, onTipp, onLeer, fahrt, passend, greif, oben = 0 }: {
  spielt: boolean; start: Sicht; mitte: V; radius: number; hoehe?: number; /** Platz für Beschriftungen in px */ rand?: number;
  /** antippbare Punkte */ punkte: readonly RaumPunkt[]; onTipp: (id: string) => void; /** daneben getippt; mit punkte: [] kommt jeder Tipp hier an */ onLeer?: (p: Stelle) => void;
  fahrt?: (t: number, ab: Sicht) => Sicht;
  /** so viele px bleiben über der Zeichnung frei, z. B. für eine Zeile mit Knöpfen */ oben?: number;
  /** Ecken eines Quaders, der bei jeder Drehung das Bild füllt: für lange, schmale Räume (radius zählt dann nur noch für fern) */ passend?: [V, V];
  /** Finger setzt auf: Gibt es hier etwas zu ziehen, kommt zurück, was beim Ziehen zu tun ist. Sonst dreht der Finger den Raum. */ greif?: (p: Stelle) => ((p: Stelle) => void) | null | undefined;
}): Raum {
  const t = useAblauf(), [eigen, setEigen] = useState(start), [zug, setZug] = useState<{ x: number; y: number; ab: Sicht } | null>(null), [frage, setFrage] = useState<Raum["intern"]["frage"]>(null), uhr = useRef(0), griff = useRef<((p: Stelle) => void) | null>(null), seit = useRef(0);
  const laeuft = t !== null && t < 1, sicht = fahrt && laeuft ? fahrt(t, eigen) : eigen;
  useLayoutEffect(() => { if (t === 1 && fahrt) setEigen((ab) => fahrt(1, ab)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [t === 1]);
  useEffect(() => () => cancelAnimationFrame(uhr.current), []);
  useEffect(() => { if (!spielt) setFrage(null); }, [spielt]);
  useEffect(() => {
    if (!frage) return;
    const hoere = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setFrage(null); } };
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, [frage]);

  const { r, hoch, zu } = blick(sicht), halb = (v: V) => (passend ? [0, 1, 2].reduce((s, k) => s + (Math.abs(v[k]) * (passend[1][k] - passend[0][k])) / 2, 0) : 1);
  const S = passend ? Math.min((WEIT / 2 - rand) / halb(r), ((hoehe - oben) / 2 - rand) / halb(hoch)) : (Math.min(hoehe - oben, WEIT) / 2 - rand) / radius;
  const P = (p: V): [number, number] => { const q = minus3(p, mitte); return [WEIT / 2 + skalar(q, r) * S, (hoehe + oben) / 2 - skalar(q, hoch) * S]; };
  const tief = (p: V) => skalar(minus3(p, mitte), zu);

  const zeige = (ziel: Sicht) => {
    cancelAnimationFrame(uhr.current);
    setFrage(null);
    if (wenigerBewegung()) { setEigen(ziel); return; }
    const ab = eigen, beginn = performance.now();
    uhr.current = requestAnimationFrame(function weiter(jetzt) {
      const u = Math.max(0, Math.min(1, (jetzt - beginn) / 420));
      setEigen(u === 1 ? ziel : zwischen(ab, ziel, teil(u, 0, 1)));
      if (u < 1) uhr.current = requestAnimationFrame(weiter);
    });
  };
  const drehe = (ab: Sicht, dx: number, dy: number): Sicht => ({ dreh: ab.dreh - dx * 0.55, kipp: Math.max(-90, Math.min(90, ab.kipp + dy * 0.45)) });
  const tippe = (p: Stelle) => {
    if (frage) { setFrage(null); return; }
    if (!spielt) return;
    const nah = punkte.map((o) => { const [x, y] = P(o.bei); return { id: o.id, d: Math.hypot(x - p.x, y - p.y), t: tief(o.bei) }; }).filter((o) => o.d <= Math.max(24 * p.je, 14)).sort((a, b) => a.d - b.d);
    if (!nah.length) { onLeer?.(p); return; }
    // eindeutig, wenn der nächste deutlich näher liegt als der zweite
    const dicht = nah.filter((o) => o.d - nah[0].d < (p.finger ? 11 : 6) * p.je);
    if (dicht.length === 1) { onTipp(nah[0].id); return; }
    seit.current = performance.now();
    setFrage({ x: p.x, y: p.y, ids: dicht.sort((a, b) => b.t - a.t).slice(0, 4).map((o) => o.id) });
  };
  const finger = useFinger(!laeuft, {
    runter: (p) => { cancelAnimationFrame(uhr.current); griff.current = (spielt && !frage && greif?.(p)) || null; setZug({ x: p.x / p.je, y: p.y / p.je, ab: eigen }); },
    fahr: (p) => { if (p.weit && griff.current) griff.current(p); else if (p.weit && zug) { setFrage(null); setEigen(drehe(zug.ab, p.x / p.je - zug.x, p.y / p.je - zug.y)); } },
    hoch: (p) => { setZug(null); if (!p.weit) tippe(p); },
    ab: () => setZug(null),
  });
  useTasten(spielt && !laeuft, (taste) => {
    const w = ({ ArrowLeft: [-18, 0], ArrowRight: [18, 0], ArrowUp: [0, -18], ArrowDown: [0, 18] } as Record<string, [number, number]>)[taste];
    if (w) setEigen((ab) => drehe(ab, ...w));
    return !!w;
  });

  return {
    P, S, sicht, zeige, hoehe, weg: (l) => l.map((p) => P(p).map((x) => x.toFixed(1)).join(" ")).join("L"), fern: (p) => Math.max(0, Math.min(1, 0.5 - tief(p) / (2 * radius))), zu: (n) => skalar(n, zu),
    intern: {
      finger, start, spielt, frage, punkte,
      // der Klick, den der Browser nach demselben Fingertipp schickt, darf die eben geöffnete Auswahl nicht gleich beantworten
      waehle: (id) => { if (performance.now() - seit.current < 150) return; setFrage(null); if (id !== null) onTipp(id); },
    },
  };
}

const Knopf = ({ name, d, an, tun }: { name: string; d: ReactNode; an: boolean; tun: () => void }) => <button type="button" className={an ? "an" : ""} data-keep-enter aria-label={name} title={name} onClick={tun}><svg viewBox="-12 -12 24 24" aria-hidden="true">{d}</svg></button>;

/**
 * Bild mit Sichtknöpfen rechts, eigenen Bedienteilen links (links) und fester Fläche darunter (unten, z. B. Punktliste). Höhen von unten in px:
 * eng = am Handy, weit = ab 600 px Breite. name = Bild in Worten.
 */
export function RaumBrett({ raum, klasse, name, links, unten, eng = 0, weit = eng, sichten, children }: {
  raum: Raum; klasse: string; name: string; links?: ReactNode; unten?: ReactNode; eng?: number; weit?: number;
  /** statt „Von oben“ und „Von vorn“, z. B. „Längs der Stange“ */ sichten?: { name: string; sicht: Sicht; bild: ReactNode }[]; children: ReactNode;
}) {
  const { intern: { finger, start, spielt, frage, punkte, waehle }, sicht, zeige, hoehe } = raum, gleich = (s: Sicht) => Math.abs(zwischen(s, sicht, 1).dreh - s.dreh) + Math.abs(s.kipp - sicht.kipp) < 1;
  const alle = sichten ?? [{ name: "Von oben", sicht: VON_OBEN, bild: <path d="M0 -9V-1M-3.6 -4.2L0 -0.6L3.6 -4.2M-8 5L0 1.6L8 5L0 8.6Z" /> }, { name: "Von vorn", sicht: VON_VORN, bild: <path d="M-7 -8H7V3H-7ZM0 10V5M-3 7.6L0 4.8L3 7.6" /> }];
  return (
    <div className={`knb knb-raum ${klasse}`} style={{ "--b": WEIT / 40, "--h": hoehe / 40, "--eng": `${eng}px`, "--weit": `${weit}px` } as CSSProperties}>
      <div className="rw-bild">
        <svg ref={finger.svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${hoehe}`} role="group" aria-label={name} {...finger.griff}>{children}</svg>
        {links && <div className="rw-links">{links}</div>}
        <div className="rw-sichten" role="group" aria-label="Sicht">
          <Knopf name="Startansicht" an={gleich(start)} tun={() => zeige(start)} d={<path d="M-6.5 -3.4A7.4 7.4 0 1 1 -7 3M-7.4 -9V-3H-1.4" />} />
          {alle.map((s) => <Knopf key={s.name} name={s.name} an={gleich(s.sicht)} tun={() => zeige(s.sicht)} d={s.bild} />)}
        </div>
        {frage && (
          <div className="rw-frage" role="dialog" aria-label="Welcher Punkt?" style={{ "--x": frage.x / WEIT, "--y": frage.y / hoehe, "--n": frage.ids.length } as CSSProperties} data-oben={frage.y > hoehe / 2 || undefined}>
            {frage.ids.map((id) => { const p = punkte.find((o) => o.id === id); return p && <button key={id} type="button" data-keep-enter aria-label={`${p.name ? `${p.name}: ` : ""}${ortLaut(p.bei)}`} onClick={() => waehle(id)}><Ort name={p.name} bei={p.bei} /></button>; })}
          </div>
        )}
      </div>
      {unten && <div className={"rw-unten" + (spielt ? "" : " aus")}>{unten}</div>}
    </div>
  );
}

/** „C 4|1|0“: Buchstabe in Textschrift, Koordinaten gesetzt */
export const Ort = ({ name, bei }: { name?: string; bei: V }) => <>{name && <b>{name}</b>}<span className="rw-ort">{ortKurz(bei)}</span></>;

/** Liste aller Punkte: Antippen wirkt wie im Bild. spalten = [Handy, ab 600 px]. klasse und marke je Punkt zeigen, was gesetzt ist */
export function Punktliste({ punkte, spalten, spielt, onTipp, klasse, marke, an, zwei }: {
  punkte: readonly RaumPunkt[]; spalten: [number, number]; spielt: boolean; onTipp: (id: string) => void; klasse?: (id: string) => string; marke?: (id: string) => ReactNode; an: (id: string) => boolean;
  /** am Handy Buchstabe über den Koordinaten: sechs statt vier Spalten */ zwei?: boolean;
}) {
  return (
    <div className={"rw-liste" + (zwei ? " zwei" : "")} role="group" aria-label="Punkte" style={{ "--sp": spalten[0], "--spw": spalten[1] } as CSSProperties}>
      {punkte.map((p) => <button key={p.id} type="button" data-keep-enter disabled={!spielt} aria-pressed={an(p.id)} aria-label={`${p.name ?? "Punkt"}: ${ortLaut(p.bei)}`} className={(an(p.id) ? "an " : "") + (klasse?.(p.id) ?? "")} onClick={() => onTipp(p.id)}>{marke?.(p.id)}<Ort name={p.name} bei={p.bei} /></button>)}
    </div>
  );
}
/** Höhe der Liste in px: n Punkte in so vielen Spalten */
export const listenHoehe = (n: number, spalten: number): number => { const z = Math.ceil(n / spalten); return z * 44 + (z - 1) * 4; };

// ---- Zeichnen ----
const KANTEN = [0, 1, 2].flatMap((a) => { const [i, j] = [0, 1, 2].filter((k) => k !== a); return [0, 1].flatMap((m) => [0, 1].map((n) => { const p = [0, 0, 0], q = [0, 0, 0]; p[i] = q[i] = m; p[j] = q[j] = n; q[a] = 1; const seite = (k: number, e: number): V3 => [0, 1, 2].map((x) => (x === k ? (e ? 1 : -1) : 0)) as V3; return { p, q, an: [seite(i, m), seite(j, n)] }; })); });
/** Quader von … bis …: verdeckte Kanten dünn gestrichelt. teil = "hinten" vor den Punkten zeichnen, "vorn" danach. gitter: Linien auf dem Boden im Abstand 1 */
export function Kasten({ raum, von, bis, teil: was, gitter }: { raum: Raum; von: V; bis: V; teil?: "hinten" | "vorn"; gitter?: boolean }) {
  const ort = (p: V) => p.map((x, k) => (x ? bis[k] : von[k])), linien = gitter && was !== "vorn" ? [0, 1].flatMap((a) => Array.from({ length: bis[a] - von[a] + 1 }, (_, i) => [0, 1].map((e) => { const p = [0, 0, von[2]]; p[a] = von[a] + i; p[1 - a] = e ? bis[1 - a] : von[1 - a]; return p; }))) : [];
  return (
    <g className="rw-kasten">
      {linien.length > 0 && <path className="boden" d={linien.map((l) => `M${raum.weg(l)}`).join("")} />}
      {KANTEN.map((k, i) => { const vorn = k.an.some((n) => raum.zu(n) > 0.001); return was && (was === "vorn") !== vorn ? null : <path key={i} className={vorn ? "" : "hinten"} d={`M${raum.weg([ort(k.p), ort(k.q)])}`} />; })}
    </g>
  );
}
/** Achsen x₁, x₂, x₃ aus dem Ursprung bis zur Zahl bis (oder je Achse eine eigene), mit Zahlen im Abstand schritt; dazu = so weit ragt die Spitze darüber hinaus */
export function Achsen({ raum, bis, schritt = 1, dazu = 0.7, von = 0 }: { raum: Raum; bis: number | V; schritt?: number; dazu?: number; /** Anfang der Achse, z. B. −3 */ von?: number }) {
  const [ox, oy] = raum.P([0, 0, 0]);
  return (
    <g className="rw-achsen">
      {[0, 1, 2].map((a) => {
        const ende = typeof bis === "number" ? bis : bis[a], e = (n: number): V3 => [0, 1, 2].map((k) => (k === a ? n : 0)) as V3, [x, y] = raum.P(e(ende + dazu)), l = Math.hypot(x - ox, y - oy), kurz = l < 14, [u, w] = l ? [(x - ox) / l, (y - oy) / l] : [0, 0];
        // Zahlen auf die Seite, die von den anderen beiden Achsen weg zeigt
        const mitte = [0, 1, 2].filter((k) => k !== a).reduce((s, k) => { const [p, q] = raum.P([0, 1, 2].map((m) => (m === k ? 1 : 0))); return [s[0] + p - ox, s[1] + q - oy]; }, [0, 0]), seite = mitte[0] * -w + mitte[1] * u > 0 ? -1 : 1, [nx, ny] = [-w * seite, u * seite];
        return (
          <g key={a}>
            <path className="achse" d={`M${raum.weg([e(von), e(ende + dazu)])}`} />
            {!kurz && <path className="spitze" d={`M${x} ${y}L${x - 8 * u - 3.6 * w} ${y - 8 * w + 3.6 * u}L${x - 8 * u + 3.6 * w} ${y - 8 * w - 3.6 * u}Z`} />}
            {!kurz && Array.from({ length: Math.floor((ende - von) / schritt) + 1 }, (_, i) => von + i * schritt).filter((n) => n !== 0).map((n) => { const [px, py] = raum.P(e(n)); return <g key={n}><path className="strich" d={`M${px - 2.6 * nx} ${py - 2.6 * ny}L${px + 2.6 * nx} ${py + 2.6 * ny}`} />{l / (ende + dazu) * schritt > 9 && <text x={px + 10 * nx} y={py + 9.5 * ny} fontSize={11}>{String(n).replace("-", "−")}</text>}</g>; })}
            <text className="name" x={x + (kurz ? 0 : 9 * u) + (kurz ? 11 * nx : 0)} y={y + (kurz ? -10 : 9 * w)} fontSize={15}>x<tspan dy={6.5} fontSize={9.5}>{a + 1}</tspan></text>
          </g>
        );
      })}
    </g>
  );
}
/** Ebene als halbdurchsichtiges Vieleck, abgeschnitten am Quader von … bis … */
export function EbeneImKasten({ raum, ebene, von, bis, klasse = "" }: { raum: Raum; ebene: Ebene3; von: V; bis: V; klasse?: string }) {
  const ecken = schnittvieleck(ebene, von, bis);
  return ecken.length < 3 ? null : <path className={`rw-ebene ${klasse}`} d={`M${raum.weg(ecken)}Z`} />;
}
/** Sicht, aus der eine Ebene nur noch ein Strich ist, möglichst nah an ab */
export function kanteVon(n: V, ab: Sicht): Sicht {
  // Blickrichtung ab auf die Ebene projizieren
  const { zu, r } = blick(ab), l = skalar(n, n), p = minus3(zu, [0, 1, 2].map((k) => (n[k] * skalar(zu, n)) / l) as V3), v = laenge3(p) > 0.05 ? p : kreuz(n, r);
  // das Auge darf auch von unten schauen, der Raum steht nie auf dem Kopf
  return { dreh: Math.abs(v[0]) + Math.abs(v[1]) < 1e-6 ? ab.dreh : Math.atan2(v[1], v[0]) / GRAD, kipp: Math.asin(Math.max(-1, Math.min(1, v[2] / laenge3(v)))) / GRAD };
}
