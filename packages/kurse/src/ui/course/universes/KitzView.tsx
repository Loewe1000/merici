import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import {
  feldKey,
  hoehenwert,
  temperaturAn,
  type KitzSetup,
  type KitzState,
} from "../../../course/universes/kitz";
import type { UniverseViewProps } from "./UniverseView";
import "./kitz.css";

/**
 * Kitzrettung: die Wiese von oben (SVG, ohne Bilddateien). Abgesuchte Felder zeigen ihr Wärmebild mit Zahl, die
 * Flugspur läuft erst entlang der Spalten, dann entlang der Reihen (so fliegt die Drohne). Ein Kitz oder ein Stein
 * erscheint erst, wenn dort eine Fahne steckt. Alles wird in Bildpunkten gezeichnet, damit die Schrift lesbar bleibt.
 */

/** Ort der Drohne beim Flug: Spalte, Reihe (auch dazwischen) und Höhe von 0 (unten) bis 1 (oben). */
interface Pose {
  s: number;
  r: number;
  h: number;
}

/** Feldbreite und -höhe in Bildpunkten; `c` ist die kleinere Seite (Maß für Zeichen und Schrift). */
interface Geo {
  cw: number;
  ch: number;
  c: number;
  x0: number;
  y0: number;
}

const RAND_LINKS = 22;
const RAND_OBEN = 20;
const WEG = 6;
const FELD_MAX = 150;

const poseVon = (z: KitzState): Pose => ({ s: z.spalte, r: z.reihe, h: z.hoch ? 1 : 0 });
const mitteX = (g: Geo, s: number) => g.x0 + (s + 0.5) * g.cw;
const mitteY = (g: Geo, r: number) => g.y0 + (r + 0.5) * g.ch;
/** Größe der Schrift im Feld; nie unter 12 px. */
const schrift = (c: number) => Math.round(Math.min(34, Math.max(12, c * 0.32)));
/** Ab dieser Feldgröße ist Platz für Bild und Zahl übereinander. */
const gross = (c: number) => c >= 36;
/** Höhe der Flugspur und der Zahl im Feld: Die Spur läuft darüber, damit sie die Zahl nicht durchstreicht. */
const spurY = (g: Geo, r: number) => mitteY(g, r) - g.ch * (gross(g.c) ? 0.14 : 0.3);
const zahlY = (g: Geo, r: number) => mitteY(g, r) + g.ch * (gross(g.c) ? 0.3 : 0.12);
const zahl = (wert: number) => (wert < 0 ? `−${-wert}` : String(wert));
const stufe = (wert: number) => (wert >= 33 ? "heiss" : wert >= 18 ? "warm" : "kalt");

/** Füllung eines gemessenen Feldes. Bei verstellter Kamera nur hell bis dunkel: Die Farbe soll keine Grenze verraten. */
const fuellung = (setup: KitzSetup, wert: number) =>
  setup.kameraversatz !== undefined
    ? { fill: `hsl(255 16% ${Math.round(Math.min(68, Math.max(22, 62 - wert)))}%)` }
    : undefined;
const klasse = (setup: KitzSetup, wert: number) => (setup.kameraversatz !== undefined ? "neutral" : stufe(wert));

function weniger() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export default function KitzView({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as KitzSetup;
  const initial = useMemo(() => createState(task).universe as KitzState, [task]);
  const welt = (state.universe ?? initial) as KitzState;

  // ---------------------------------------------------------------- Flug
  // `gezeigt` hinkt während eines Flugs hinterher: Wärmebild und Fahnen erscheinen erst, wenn die Drohne da ist.
  const [gezeigt, setGezeigt] = useState<KitzState>(welt);
  const [flug, setFlug] = useState<Pose | null>(null);
  const vorher = useRef<{ task: unknown; welt: KitzState }>({ task, welt });
  const tempo = useRef(speed);
  tempo.current = speed;
  const steps = useRef(state.steps);
  steps.current = state.steps;

  useEffect(() => {
    const von = vorher.current;
    vorher.current = { task, welt };
    const ruhe = () => {
      setFlug(null);
      setGezeigt(welt);
    };
    const start = poseVon(von.welt);
    const ziel = poseVon(welt);
    const weit = Math.abs(ziel.s - start.s) + Math.abs(ziel.r - start.r);
    if (
      von.task !== task ||
      steps.current === 0 ||
      welt.spur.length < von.welt.spur.length ||
      (weit === 0 && start.h === ziel.h) ||
      weniger()
    ) {
      ruhe();
      return;
    }
    const dauer = Math.min(400, 240 + 12 * weit) / Math.max(tempo.current, 0.25);
    const beginn = performance.now();
    const quer = Math.abs(ziel.s - start.s);
    let bild = 0;
    setGezeigt(von.welt);
    setFlug(start);
    onAnimationBusyChange(true);
    const schritt = (jetzt: number) => {
      const t = Math.min(1, (jetzt - beginn) / dauer);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      if (t < 1) {
        const weg = e * weit;
        setFlug({
          s: start.s + (ziel.s - start.s) * (quer ? Math.min(1, weg / quer) : 1),
          r: start.r + (ziel.r - start.r) * (weit > quer ? Math.max(0, weg - quer) / (weit - quer) : 1),
          h: start.h + (ziel.h - start.h) * e,
        });
        bild = requestAnimationFrame(schritt);
      } else {
        ruhe();
        onAnimationBusyChange(false);
      }
    };
    bild = requestAnimationFrame(schritt);
    return () => {
      cancelAnimationFrame(bild);
      onAnimationBusyChange(false);
    };
  }, [welt, task, onAnimationBusyChange]);

  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);

  // ---------------------------------------------------------------- Größe
  const buehne = useRef<HTMLDivElement>(null);
  const [mass, setMass] = useState({ b: 0, h: 0 });
  useEffect(() => {
    const element = buehne.current;
    if (!element) return;
    const messen = () => setMass({ b: element.clientWidth, h: element.clientHeight });
    const beobachter = new ResizeObserver(messen);
    beobachter.observe(element);
    messen();
    return () => beobachter.disconnect();
  }, []);

  const { spalten, reihen } = setup;
  const platzB = Math.max(8, Math.min((mass.b - RAND_LINKS - 2 * WEG) / spalten, FELD_MAX));
  const platzH = Math.max(8, Math.min((mass.h - RAND_OBEN - 2 * WEG) / reihen, FELD_MAX));
  // Felder dürfen etwas breiter als hoch sein: So bleiben die Zahlen auch bei vielen Reihen lesbar.
  const cw = Math.floor(Math.min(platzB, platzH * 1.45));
  // Ein oder zwei Reihen dürfen deutlich höher sein, sonst bleibt nur ein flacher Streifen.
  const ch = Math.floor(Math.min(platzH, reihen <= 2 ? cw * 2.5 : platzB * 1.15));
  const breit = RAND_LINKS + spalten * cw + 2 * WEG;
  const hoch = RAND_OBEN + reihen * ch + 2 * WEG;
  const geo = useMemo<Geo>(() => ({ cw, ch, c: Math.min(cw, ch), x0: RAND_LINKS + WEG, y0: RAND_OBEN + WEG }), [cw, ch]);

  const pose = flug ?? poseVon(gezeigt);
  const landet = welt.gelandet && !flug;

  // ---------------------------------------------------------------- Akku
  const knapp = !welt.gelandet && welt.akku < setup.akku * 0.25;
  const heimweg =
    task.chapterId === "welt-kitz"
      ? (welt.spalte + welt.reihe) * (welt.hoch ? 1 : (setup.tiefkosten ?? 1))
      : null;

  return (
    <div
      className="kitz-view"
      role="group"
      aria-label={`Kitzrettung: Wiese mit ${spalten} Spalten und ${reihen} Reihen. Die Drohne ist in Spalte ${welt.spalte}, Reihe ${welt.reihe}, ${welt.gelandet ? "gelandet" : welt.hoch ? "oben" : "unten"}.`}
    >
      <div className={`kitz-akku${knapp ? " is-knapp" : ""}`}>
        <span className="kitz-akku-text">
          {knapp && (
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 1.5 15 14.5H1Z" />
              <path d="M8 6v4M8 12v.4" />
            </svg>
          )}
          Akku {welt.akku} von {setup.akku}
        </span>
        <span className="kitz-akku-balken" aria-hidden="true">
          <span style={{ width: `${(100 * welt.akku) / setup.akku}%` }} />
        </span>
        {heimweg !== null && <span className="kitz-heimweg">Heimweg: {heimweg}</span>}
      </div>
      <div className="kitz-buehne" ref={buehne}>
        {mass.b > 0 && (
          <svg className="kitz-svg" width={breit} height={hoch} viewBox={`0 0 ${breit} ${hoch}`} aria-hidden="true">
            <Wiese setup={setup} geo={geo} />
            <Messungen setup={setup} welt={gezeigt} geo={geo} />
            {!welt.gelandet && <Hoehenblick setup={setup} pose={pose} geo={geo} fliegt={!!flug} />}
            <Drohne pose={pose} geo={geo} fliegt={!!flug} gelandet={landet} erfolg={state.status === "success"} />
          </svg>
        )}
      </div>
      <ul className="kitz-nur-vorlesen">
        {gezeigt.abgesucht.map((key) => {
          const [s, r] = key.split(",").map(Number);
          return (
            <li key={key}>
              Spalte {s}, Reihe {r}: {temperaturAn(setup, s, r)} °C
              {gezeigt.fahnen.includes(key) ? ", Fahne" : ""}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ Wiese (ändert sich nur mit Level und Größe)

const Wiese = memo(function Wiese({ setup, geo }: { setup: KitzSetup; geo: Geo }) {
  const id = useId().replace(/:/g, "");
  const { c, cw, ch, x0, y0 } = geo;
  const { spalten, reihen } = setup;
  const b = spalten * cw;
  const h = reihen * ch;
  const grob = setup.steigkosten !== undefined;

  // Hohes Gras: je Feld drei Büschel, Lage fest aus Spalte und Reihe.
  let gras = "";
  for (let s = 0; s < spalten; s++)
    for (let r = 0; r < reihen; r++)
      for (let i = 0; i < 3; i++) {
        const x = x0 + (s + 0.2 + 0.3 * i + (((s * 7 + r * 3 + i * 5) % 7) - 3) * 0.02) * cw;
        const y = y0 + (r + 0.42 + (((s * 3 + r * 11 + i * 7) % 9) / 9) * 0.5) * ch;
        const t = c * 0.26;
        const p = (n: number) => n.toFixed(1);
        gras +=
          `M${p(x)} ${p(y)}q0 ${p(-t * 0.6)} ${p(-t * 0.45)} ${p(-t)}` +
          `M${p(x)} ${p(y)}q${p(t * 0.05)} ${p(-t * 0.7)} ${p(t * 0.1)} ${p(-t * 1.2)}` +
          `M${p(x)} ${p(y)}q0 ${p(-t * 0.6)} ${p(t * 0.5)} ${p(-t * 0.9)}`;
      }

  let fein = "";
  let dick = "";
  for (let s = 1; s < spalten; s++) {
    const d = `M${x0 + s * cw} ${y0}v${h}`;
    if (grob && s % 3 === 0) dick += d;
    else fein += d;
  }
  for (let r = 1; r < reihen; r++) {
    const d = `M${x0} ${y0 + r * ch}h${b}`;
    if (grob && r % 3 === 0) dick += d;
    else fein += d;
  }

  // Bei sehr schmalen Feldern nur jede zweite Nummer.
  const sprungS = cw < 17 || (cw < 21 && spalten > 10) ? 2 : 1;
  const sprungR = ch < 14 ? 2 : 1;
  const achse = Math.round(Math.min(18, Math.max(12, c * 0.24)));

  return (
    <g>
      <defs>
        <linearGradient id={`${id}-morgen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="kitz-morgen-hell" />
          <stop offset="0.55" className="kitz-morgen-mitte" />
          <stop offset="1" className="kitz-morgen-tief" />
        </linearGradient>
      </defs>
      <rect x={x0 - WEG / 2} y={y0 - WEG / 2} width={b + WEG} height={h + WEG} rx={WEG} className="kitz-weg" strokeWidth={WEG} />
      <rect x={x0} y={y0} width={b} height={h} fill={`url(#${id}-morgen)`} />
      <path d={gras} className="kitz-gras" strokeWidth={Math.max(0.8, c * 0.022)} />
      <path d={fein} className="kitz-linie" />
      {dick && <path d={dick} className="kitz-linie is-grob" />}
      {grob &&
        Array.from({ length: Math.ceil(spalten / 3) * Math.ceil(reihen / 3) }, (_, i) => {
          const s = (i % Math.ceil(spalten / 3)) * 3 + 1;
          const r = Math.floor(i / Math.ceil(spalten / 3)) * 3 + 1;
          return s < spalten && r < reihen ? (
            <circle key={i} cx={mitteX(geo, s)} cy={mitteY(geo, r)} r={Math.max(2, c * 0.06)} className="kitz-mitte" />
          ) : null;
        })}
      <g className="kitz-achse" style={{ fontSize: achse }}>
        {Array.from({ length: spalten }, (_, s) =>
          s % sprungS ? null : (
            <text key={s} x={mitteX(geo, s)} y={y0 - WEG - 3} textAnchor="middle">
              {s}
            </text>
          ),
        )}
        {Array.from({ length: reihen }, (_, r) =>
          r % sprungR ? null : (
            <text key={r} x={x0 - WEG - 3} y={mitteY(geo, r)} textAnchor="end" dominantBaseline="central">
              {r}
            </text>
          ),
        )}
      </g>
    </g>
  );
});

// ------------------------------------------------------------------ Wärmebild, Flugspur, Fahnen, Funde

const Messungen = memo(function Messungen({ setup, welt, geo }: { setup: KitzSetup; welt: KitzState; geo: Geo }) {
  const { c, cw, ch, x0, y0 } = geo;
  const fs = schrift(c);
  const abgesucht = new Set(welt.abgesucht);
  const rand = Math.max(1, c * 0.05);

  // Stellen, an denen die Drohne von oben geschaut hat.
  const oben = new Map<string, [number, number]>();
  welt.spur.forEach(([s, r, h], i) => {
    const davor = welt.spur[i - 1];
    if (h && davor && (s || r) && (davor[0] !== s || davor[1] !== r || (s % 3 === 1 && r % 3 === 1)))
      oben.set(feldKey(s, r), [s, r]);
  });

  // Flugspur: erst entlang der Spalte, dann entlang der Reihe; die letzten Strecken deutlicher.
  const strecken = welt.spur.slice(1).flatMap(([s, r, h], i) => {
    const [s0, r0] = welt.spur[i];
    return s === s0 && r === r0
      ? []
      : [{ d: `M${mitteX(geo, s0)} ${spurY(geo, r0)}H${mitteX(geo, s)}V${spurY(geo, r)}`, oben: h }];
  });

  return (
    <g>
      {[...oben].map(([key, [s, r]]) => {
        const wert = hoehenwert(setup, s, r);
        const a = Math.max(0, s - 1);
        const b = Math.max(0, r - 1);
        const x = x0 + a * cw;
        const y = y0 + b * ch;
        const w = (Math.min(setup.spalten - 1, s + 1) - a + 1) * cw;
        const h = (Math.min(setup.reihen - 1, r + 1) - b + 1) * ch;
        const art = klasse(setup, wert);
        return (
          <g key={key}>
            <rect
              x={x + 2}
              y={y + 2}
              width={w - 4}
              height={h - 4}
              rx={c * 0.2}
              className={`kitz-fleck is-${art}`}
              style={fuellung(setup, wert)}
            />
            {art === "heiss" && (
              <g className="kitz-doppel" strokeWidth={Math.max(1.5, c * 0.035)}>
                <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx={c * 0.18} />
                <rect x={x + 7} y={y + 7} width={w - 14} height={h - 14} rx={c * 0.12} />
              </g>
            )}
          </g>
        );
      })}

      {welt.abgesucht.map((key) => {
        const [s, r] = key.split(",").map(Number);
        if (s === 0 && r === 0) return null;
        const wert = temperaturAn(setup, s, r);
        const x = x0 + s * cw;
        const y = y0 + r * ch;
        return (
          <g key={key}>
            <rect
              x={x + 1}
              y={y + 1}
              width={cw - 2}
              height={ch - 2}
              rx={c * 0.14}
              className={`kitz-kachel is-${klasse(setup, wert)}`}
              style={fuellung(setup, wert)}
            />
            {setup.kameraversatz === undefined && wert >= 33 && (
              <g className="kitz-doppel" strokeWidth={Math.max(1, c * 0.025)}>
                <rect x={x + 2.5} y={y + 2.5} width={cw - 5} height={ch - 5} rx={c * 0.12} />
                {c >= 30 && <rect x={x + 3.5 + rand} y={y + 3.5 + rand} width={cw - 7 - 2 * rand} height={ch - 7 - 2 * rand} rx={c * 0.08} />}
              </g>
            )}
          </g>
        );
      })}

      {strecken.map((strecke, i) => (
        <path
          key={i}
          d={strecke.d}
          className={`kitz-spur${strecke.oben ? " is-oben" : ""}${i < strecken.length - 6 ? " is-alt" : ""}`}
          strokeWidth={Math.max(2, Math.min(4, c * 0.045))}
        />
      ))}

      {[...oben].map(([key, [s, r]]) =>
        abgesucht.has(key) ? null : (
          <text key={key} x={mitteX(geo, s)} y={zahlY(geo, r)} className="kitz-zahl is-blass" style={{ fontSize: fs }}>
            {zahl(hoehenwert(setup, s, r))}°
          </text>
        ),
      )}

      <Landeplatz geo={geo} besetzt={welt.spalte === 0 && welt.reihe === 0} />

      {(setup.meldestellen ?? []).map(([s, r]) =>
        abgesucht.has(feldKey(s, r)) ? null : (
          <g key={feldKey(s, r)} className="kitz-verdacht">
            <circle cx={mitteX(geo, s)} cy={mitteY(geo, r)} r={Math.max(9, c * 0.38)} />
            <text x={mitteX(geo, s)} y={mitteY(geo, r)} style={{ fontSize: Math.round(Math.max(15, c * 0.46)) }}>
              ?
            </text>
          </g>
        ),
      )}

      {welt.abgesucht.map((key) => {
        const [s, r] = key.split(",").map(Number);
        if (s === 0 && r === 0) return null;
        return (
          <text key={key} x={mitteX(geo, s)} y={zahlY(geo, r)} className="kitz-zahl" style={{ fontSize: fs }}>
            {zahl(temperaturAn(setup, s, r))}
            {gross(c) ? "°" : ""}
          </text>
        );
      })}

      {welt.fahnen.map((key) => {
        const [s, r] = key.split(",").map(Number);
        const quelle = setup.kitze.find((q) => q[0] === s && q[1] === r);
        const ding = setup.gegenstaende?.find((q) => q[0] === s && q[1] === r);
        const g = gross(c);
        // Kleine Felder: Fahne und Kitzkopf mit Mindestgröße über die oberen Ecken.
        const x = x0 + (s + 1) * cw - (g ? c * 0.09 : 1);
        const y = y0 + r * ch + (g ? c * 0.58 : 13);
        return (
          <g key={key}>
            {g ? (
              <g transform={`translate(${mitteX(geo, s) - c / 2} ${y0 + r * ch}) scale(${c / 100})`}>
                {quelle ? (
                  <g transform="translate(36 34) scale(.56)">
                    <Rehkitz />
                  </g>
                ) : ding ? (
                  <g transform="translate(36 34) scale(.56)">{ding[2] % 2 ? <Stein /> : <Huegel />}</g>
                ) : null}
              </g>
            ) : (
              quelle && (
                <g transform={`translate(${x0 + s * cw + 7} ${y0 + r * ch + 5})`}>
                  <Kitzkopf />
                </g>
              )
            )}
            <g transform={`translate(${x} ${y}) scale(${g ? c / 100 : Math.max(0.42, c / 100)})`}>
              <path d="M0 4V-40" className="kitz-stab-rand" />
              <path d="M0 4V-40" className="kitz-stab" />
              <path d="M0 -40 -32 -28 0 -16Z" className={`kitz-fahne${g ? "" : " is-klein"}`} />
            </g>
          </g>
        );
      })}
    </g>
  );
});

/** Steht die Drohne auf dem Platz, rückt das H nach unten, damit es sichtbar bleibt. */
function Landeplatz({ geo, besetzt }: { geo: Geo; besetzt: boolean }) {
  const { c } = geo;
  return (
    <g>
      <circle cx={mitteX(geo, 0)} cy={mitteY(geo, 0)} r={c * 0.46} className="kitz-platz" strokeWidth={Math.max(1.5, c * 0.03)} />
      <text
        x={mitteX(geo, 0)}
        y={mitteY(geo, 0) + (gross(c) && besetzt ? c * 0.24 : 0)}
        className="kitz-h"
        style={{ fontSize: Math.max(12, c * (gross(c) ? (besetzt ? 0.3 : 0.46) : 0.55)) }}
      >
        H
      </text>
    </g>
  );
}

// ------------------------------------------------------------------ Kitz, Stein, Maulwurfshügel (Maße -50 bis 50)

function Rehkitz() {
  return (
    <g className="kitz-tier">
      <ellipse cx="6" cy="12" rx="38" ry="28" />
      <path d="M-30 -18-44 -46-20 -34Z" />
      <path d="M-12 -26-4 -50 6 -26Z" />
      <circle cx="-20" cy="-12" r="22" />
      <circle cx="-28" cy="-14" r="3.5" className="kitz-auge" />
      <ellipse cx="-38" cy="-2" rx="6" ry="5" className="kitz-auge" />
      <g className="kitz-punkte">
        <circle cx="4" cy="2" r="5" />
        <circle cx="21" cy="4" r="5" />
        <circle cx="12" cy="18" r="5" />
        <circle cx="30" cy="18" r="5" />
      </g>
    </g>
  );
}

/** Vereinfachtes Kitz für kleine Felder (Bildpunkte, etwa 16 breit). */
const Kitzkopf = () => (
  <g className="kitz-kopf">
    <path d="M-4 -3-9 -8-2 -7ZM4 -3 9 -8 2 -7Z" />
    <circle r="7" />
    <circle cx="-2.6" cy="-1" r="1.2" className="kitz-auge" />
    <circle cx="2.6" cy="-1" r="1.2" className="kitz-auge" />
    <ellipse cy="3.5" rx="2.2" ry="1.6" className="kitz-auge" />
  </g>
);

const Stein = () => (
  <g className="kitz-stein">
    <path d="M-40 24-28 -10 -4 -26 26 -18 42 8 36 26Z" />
    <path d="M-28 -10-2 0 26 -18M-2 0 6 26" />
  </g>
);

const Huegel = () => (
  <g className="kitz-huegel">
    <path d="M-44 28C-30 28-24-24 0-24S30 28 44 28Z" />
    <circle cx="-10" cy="4" r="5" />
    <circle cx="14" cy="12" r="5" />
    <circle cx="4" cy="-8" r="4" />
  </g>
);

// ------------------------------------------------------------------ Blick von oben und Drohne

/** So weit schwebt die Drohne über der Feldmitte, damit die Zahl darunter lesbar bleibt. */
const anheben = (c: number, h: number, r: number) =>
  gross(c) ? c * (0.16 + 0.12 * h) : c * (r < 1 ? 0.3 : 0.55);
const drohneGroesse = (c: number, h: number) => Math.min(92, Math.max(18, c * (gross(c) ? 0.62 : 0.9))) * (1 + 0.3 * h);

function Hoehenblick({ setup, pose, geo, fliegt }: { setup: KitzSetup; pose: Pose; geo: Geo; fliegt: boolean }) {
  if (pose.h < 0.5) return null;
  const { c, cw, ch, x0, y0 } = geo;
  const s = Math.round(pose.s);
  const r = Math.round(pose.r);
  const wert = hoehenwert(setup, s, r);
  const heiss = setup.kameraversatz === undefined && wert >= 33;
  const links = Math.max(0, pose.s - 1);
  const oben = Math.max(0, pose.r - 1);
  const fs = Math.round(Math.min(30, Math.max(13, c * 0.4)));
  const text = `max ${zahl(wert)}°`;
  const bw = text.length * fs * 0.6 + fs * 0.7;
  const bh = fs * 1.45;
  const bx = Math.min(Math.max(mitteX(geo, pose.s), x0 + bw / 2), x0 + setup.spalten * cw - bw / 2);
  const by = Math.min(mitteY(geo, pose.r) + ch * 0.3 + (c < 36 ? bh * 0.5 : 0), y0 + setup.reihen * ch - bh / 2);
  return (
    <g>
      <rect
        x={x0 + links * cw}
        y={y0 + oben * ch}
        width={(Math.min(setup.spalten, pose.s + 2) - links) * cw}
        height={(Math.min(setup.reihen, pose.r + 2) - oben) * ch}
        rx={c * 0.2}
        className="kitz-blick"
      />
      {!fliegt && (
        <g className={`kitz-schild${heiss ? " is-heiss" : ""}`}>
          <rect x={bx - bw / 2} y={by - bh / 2} width={bw} height={bh} rx={bh / 2} />
          {heiss && <rect x={bx - bw / 2 + 3} y={by - bh / 2 + 3} width={bw - 6} height={bh - 6} rx={bh / 2 - 3} className="kitz-schild-innen" />}
          <text x={bx} y={by} style={{ fontSize: fs }}>
            {text}
          </text>
        </g>
      )}
    </g>
  );
}

function Drohne({
  pose,
  geo,
  fliegt,
  gelandet,
  erfolg,
}: {
  pose: Pose;
  geo: Geo;
  fliegt: boolean;
  gelandet: boolean;
  erfolg: boolean;
}) {
  const { c } = geo;
  const d = drohneGroesse(c, pose.h);
  const x = mitteX(geo, pose.s);
  const boden = mitteY(geo, pose.r);
  const y = boden - (gelandet ? (gross(c) ? c * 0.14 : 0) : anheben(c, pose.h, pose.r));
  const fs = 12;
  return (
    <g>
      {!gelandet && (
        <ellipse
          cx={x + 3 + c * 0.45 * pose.h}
          cy={y + d * 0.2 + 3 + c * 0.45 * pose.h}
          rx={d * 0.38 * (1 - 0.3 * pose.h)}
          ry={d * 0.22 * (1 - 0.3 * pose.h)}
          className="kitz-schatten"
          opacity={0.35 - 0.12 * pose.h}
        />
      )}
      <g transform={`translate(${x} ${y}) scale(${d / 100})`} className={`kitz-drohne${fliegt ? " is-fliegt" : ""}${gelandet ? " is-gelandet" : ""}`}>
        <path d="M-30 -30 30 30M30 -30-30 30" className="kitz-arm-rand" />
        <path d="M-30 -30 30 30M30 -30-30 30" className="kitz-arm" />
        {[
          [-30, -30],
          [30, -30],
          [-30, 30],
          [30, 30],
        ].map(([a, b]) => (
          <g key={`${a},${b}`} transform={`translate(${a} ${b})`}>
            <circle r="19" className="kitz-rotor" />
            <path d="M-16 0H16" className="kitz-blatt" />
          </g>
        ))}
        <rect x="-17" y="-17" width="34" height="34" rx="11" className="kitz-rumpf" />
        <circle r="8" className="kitz-linse" />
      </g>
      {gelandet && erfolg && (
        <g transform={`translate(${x + c * 0.3} ${boden - c * 0.3})`} className="kitz-haken">
          <circle r={Math.max(7, c * 0.14)} />
          <path d="M-4 0-1 3.5 4.5-3.5" transform={`scale(${Math.max(1, c * 0.02)})`} />
        </g>
      )}
      {pose.h >= 0.5 && !fliegt && (
        <text x={x} y={Math.max(fs, y - d * 0.5 - 2)} className="kitz-oben" style={{ fontSize: fs }}>
          oben
        </text>
      )}
    </g>
  );
}
