// Der Zug nach jedem Fund (Pflicht, große Bühne über den Karten): das Kind stellt selbst etwas ein und sieht, was passiert.
//   turm:   Höhe des Bruchs schätzen, ein Lichtstrahl zeigt dorthin, dann erscheint das Fenster an der richtigen Stelle.
//   himmel: Stern bei einem neuen x selbst setzen; erst danach wird die Linie durch den richtigen Punkt gezogen.
//   waage:  vorhersagen, wohin die Waage kippt, dann ein neues Schloss öffnen (Zahl einstellen, die Waage zeigt das Ergebnis).
// Punkte 0 bis 3, kein Herz, kein Zeitdruck. Weil die Bühne die Karten verdeckt, kann nichts abgelesen werden.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { fmt, fmtTex, punkteStern, punkteTurm, ZUG_MAX, type Code, type Trophaee } from "../paare";
import { Gitter, HOCH, HY, linie, MITTE, OBEN, Turmbau, UNTEN, halb, hoehe, px, py, stern } from "./PaareBuehne";
import { grosseBrueche } from "./PaareKarten";

export interface ZugProps {
  t: Trophaee;
  /** bereits gefundene Brüche als Anhaltspunkte am Turm */
  fenster: { z: number; n: number }[];
  /** Stufe 3 des Gleichungs-Memorys: auch „keine Zahl“ und „jede Zahl“ wählbar */
  sonderfaelle: boolean;
  /** Zu zweit: Name des Teams, das dran ist */
  team?: string;
  onFertig: (punkte: number) => void;
}

interface Teil { t: Trophaee; onErgebnis: (punkte: number, text: string) => void; punkte: number | null }

export function ZugBuehne({ t, fenster, sonderfaelle, team, onFertig }: ZugProps) {
  const [ergebnis, setErgebnis] = useState<{ punkte: number; text: string } | null>(null);
  const feld = useRef<HTMLDivElement>(null);
  const weiter = useRef<HTMLButtonElement>(null);
  const ernte = useRef<HTMLDivElement>(null);
  useEffect(() => { feld.current?.focus(); }, []);
  const onErgebnis = (punkte: number, text: string) => {
    setErgebnis({ punkte, text });
    klang(punkte >= 2 ? "treffer" : punkte === 1 ? "plopp" : "daneben");
  };
  useEffect(() => {
    if (!ergebnis) return;
    weiter.current?.focus({ preventScroll: true });
    if (ergebnis.punkte === ZUG_MAX && ernte.current) funken(ernte.current, { anzahl: 24, weite: 120, farben: ["#ffd166", "#fff3c4"] });
  }, [ergebnis]);
  const p: Teil = { t, onErgebnis, punkte: ergebnis?.punkte ?? null };
  const unten: ReactNode = ergebnis && (
    <div className="pz-ernte" ref={ernte} role="status">
      <p className="pz-punkte" aria-label={`${ergebnis.punkte} von ${ZUG_MAX} Punkten`}>
        {Array.from({ length: ZUG_MAX }, (_, i) => <span key={i} aria-hidden="true" className={i < ergebnis.punkte ? "voll" : ""} style={{ animationDelay: `${0.15 + i * 0.16}s` }}>{i < ergebnis.punkte ? "★" : "☆"}</span>)}
      </p>
      <p><RichText text={ergebnis.text} /></p>
      <button ref={weiter} type="button" className="button primary pz-knopf" onClick={() => onFertig(ergebnis.punkte)}>Weiter</button>
    </div>
  );
  return createPortal(
    <div className="pz-decke">
      <div className={`pz pz-${t.zug}`} role="dialog" aria-modal="true" aria-label="Dein Zug auf der Bühne" tabIndex={-1} ref={feld}>
        {team && <p className="pz-team">{team} ist dran</p>}
        {t.zug === "turm" && <TurmZug {...p} fenster={fenster} unten={unten} />}
        {t.zug === "himmel" && <SternZug {...p} unten={unten} />}
        {t.zug === "waage" && <WaageZug {...p} sonderfaelle={sonderfaelle} unten={unten} />}
      </div>
    </div>,
    document.body,
  );
}

/** Ziehen im Bild: liefert die y-Stelle in Koordinaten des SVG */
function ziehen(an: boolean, setze: (y: number) => void) {
  const lies = (e: PointerEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM();
    if (m) setze((e.clientY - m.f) / m.d);
  };
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => { if (!an) return; e.currentTarget.setPointerCapture?.(e.pointerId); lies(e); },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => { if (an && e.buttons) lies(e); },
  };
}
const pfeile = (an: boolean, schritt: (r: 1 | -1) => void) => (e: KeyboardEvent) => {
  if (!an || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  schritt(e.key === "ArrowUp" ? 1 : -1);
};
const klemme = (v: number, max: number) => Math.min(max, Math.max(0, v));

// ---- Leuchtturm ----
function TurmZug({ t, fenster, onErgebnis, punkte, unten }: Teil & { fenster: { z: number; n: number }[]; unten: ReactNode }) {
  const [tipp, setTipp] = useState<number | null>(null);
  const { z, n } = t.turm!;
  const wert = z / n, offen = punkte === null;
  const bruch = `$\\dfrac{${z}}{${n}}$`;
  const leuchte = () => {
    if (tipp === null) return;
    const p = punkteTurm(tipp, wert);
    onErgebnis(p, `${p === 3 ? "Volltreffer!" : p > 0 ? "Nah dran." : tipp < wert ? "Zu tief." : "Zu hoch."} Teile die Höhe von 0 bis 1 in ${n} gleiche Teile und gehe ${z} davon nach oben.`);
  };
  const y = tipp === null ? null : hoehe(tipp);
  return (
    <>
      <p className="pz-frage"><RichText text={`Wie hoch liegt ${bruch}?`} /></p>
      <svg className="pb pb-turm pz-bild" viewBox="0 30 240 304" {...ziehen(offen, (py0) => setTipp(klemme((UNTEN - py0) / HOCH, 1)))}
        onKeyDown={pfeile(offen, (r) => setTipp((v) => klemme((v ?? 0.5) + r * 0.025, 1)))}
        {...(offen ? { role: "slider", tabIndex: 0, "aria-label": "Höhe am Leuchtturm wählen", "aria-valuemin": 0, "aria-valuemax": 1, "aria-valuenow": Math.round((tipp ?? 0.5) * 100) / 100 } : { role: "img", "aria-label": "Leuchtturm mit deinem Tipp und der richtigen Höhe" })}>
        <rect className="pb-nacht" x="0" y="30" width="240" height="304" rx="14" />
        {y !== null && <path className="pz-strahl" d={`M${MITTE} 46 L236 ${y - 13} L236 ${y + 13} Z`} />}
        <Turmbau />
        {[0, 1].map((w) => (
          <g key={w}>
            <line className="pb-marke" x1="14" x2={MITTE + halb(hoehe(w)) + 14} y1={hoehe(w)} y2={hoehe(w)} />
            <text className="pb-grenze" x="11" y={hoehe(w) + 6} textAnchor="end">{w}</text>
          </g>
        ))}
        <line className="pb-leiste" x1="21" x2="21" y1={UNTEN} y2={OBEN} />
        {fenster.map((f) => <rect key={`${f.z}/${f.n}`} className="pz-altfenster" x={MITTE - 7} y={hoehe(f.z / f.n) - 4} width="14" height="8" rx="4" />)}
        {y !== null && <><line className="pz-tipp" x1="21" x2="236" y1={y} y2={y} />{(offen || Math.abs(y - hoehe(wert)) > 34) && <text className="pz-schrift" x="232" y={y - 7} textAnchor="end">dein Tipp</text>}</>}
        {!offen && (
          <g className="pz-wahr">
            {Array.from({ length: n + 1 }, (_, i) => <line key={i} className="pz-teilung" x1="15" x2="27" y1={hoehe(i / n)} y2={hoehe(i / n)} />)}
            <rect className="pb-luke" x={MITTE - 11} y={hoehe(wert) - 7} width="22" height="14" rx="6" />
            <line className="pz-soll" x1={MITTE + 11} x2="160" y1={hoehe(wert)} y2={hoehe(wert)} />
            <rect className="pb-schild" x="160" y={hoehe(wert) - 22} width="46" height="44" rx="8" />
            <text className="pb-bruch gross" x="183" y={hoehe(wert) - 5} textAnchor="middle">{z}</text>
            <line className="pb-strich" x1="170" x2="196" y1={hoehe(wert)} y2={hoehe(wert)} />
            <text className="pb-bruch gross" x="183" y={hoehe(wert) + 17} textAnchor="middle">{n}</text>
          </g>
        )}
      </svg>
      <div className="pz-unten">
        {offen ? (
          <>
            <p className="pz-hilfe">Tippe oder ziehe am Turm, dann leuchte.</p>
            <button type="button" className="button primary pz-knopf" disabled={tipp === null} onClick={leuchte}>Hier leuchten</button>
          </>
        ) : unten}
      </div>
    </>
  );
}

// ---- Sternenhimmel ----
function SternZug({ t, onErgebnis, punkte, unten }: Teil & { unten: ReactNode }) {
  const [tipp, setTipp] = useState<number | null>(null);
  const h = t.himmel!;
  const offen = punkte === null;
  const runde = (v: number) => klemme(Math.round(v * 2) / 2, 24);
  const setze = () => {
    if (tipp === null) return;
    const p = punkteStern(tipp, h.y);
    const k = h.kurve, x = fmtTex(h.x), y = fmtTex(h.y);
    const weg = k.typ === "prop" ? `y = ${fmtTex(k.k)} \\cdot ${x} = ${y}` : k.typ === "anti" ? `y = ${k.k} : ${x} = ${y}` : `y = ${k.k} \\cdot ${x} + ${k.b} = ${y}`;
    onErgebnis(p, `${p === 3 ? "Genau getroffen!" : p > 0 ? "Knapp daneben." : "Daneben."} $${weg}$`);
  };
  const sx = px(h.x);
  return (
    <>
      <div className="pz-frage">
        <p className="pz-geschichte">{h.geschichte}</p>
        <p><RichText text={`Setze den Stern bei $x = ${fmtTex(h.x)}$.`} /></p>
      </div>
      <svg className="pb pb-himmel pz-bild" viewBox="0 0 300 300" {...ziehen(offen, (y0) => setTipp(runde(((HY - y0) / (HY - py(24))) * 24)))}
        onKeyDown={pfeile(offen, (r) => setTipp((v) => runde((v ?? 12) + r * 0.5)))}
        {...(offen ? { role: "slider", tabIndex: 0, "aria-label": "Höhe des Sterns", "aria-valuemin": 0, "aria-valuemax": 24, "aria-valuenow": tipp ?? 12 } : { role: "img", "aria-label": "Linie mit dem richtigen Punkt" })}>
        <rect className="pb-nacht" x="0" y="0" width="300" height="300" rx="16" />
        {Array.from({ length: 26 }, (_, i) => <circle key={i} className="pb-funkel" cx={(i * 97 + 23) % 292 + 4} cy={(i * 61 + 11) % 252 + 6} r={i % 5 === 0 ? 1.8 : 1} style={{ animationDelay: `${(i % 7) * 0.4}s` }} />)}
        <Gitter ohne={h.x} />
        {Array.from({ length: 23 }, (_, i) => i + 1).map((v) => <line key={v} className="pz-teilung" x1={px(0)} x2={px(0) + (v % 4 === 0 ? 8 : 4)} y1={py(v)} y2={py(v)} />)}
        <line className="pz-spalte" x1={sx} x2={sx} y1={HY} y2={py(24)} />
        <text className="pz-schrift" x={sx} y={HY + 18} textAnchor="middle">{fmt(h.x)}</text>
        {!offen && <path className="pb-linie pz-linie" d={linie(h.kurve)} pathLength={1} />}
        {tipp !== null && (
          <g>
            <line className="pz-tipp" x1={px(0)} x2={sx} y1={py(tipp)} y2={py(tipp)} />
            <polygon className={offen || punkte === 3 ? "pz-stern" : "pz-stern daneben"} points={stern(sx, py(tipp), 13)} />
          </g>
        )}
        {!offen && punkte !== 3 && <polygon className="pz-stern wahr" points={stern(sx, py(h.y), 13)} />}
        {!offen && <text className="pz-schrift" x={Math.min(sx + 16, 268)} y={Math.min(py(h.y) + 5, HY - 6)}>{fmt(h.y)}</text>}
      </svg>
      <div className="pz-unten">
        {offen ? (
          <>
            <p className="pz-hilfe">Ziehe den Stern auf die richtige Höhe.</p>
            <div className="pz-steller">
              <button type="button" className="button" aria-label="Stern tiefer" onClick={() => setTipp((v) => runde((v ?? 12) - 0.5))}>−</button>
              <output aria-live="polite">y = {tipp === null ? "?" : fmt(tipp)}</output>
              <button type="button" className="button" aria-label="Stern höher" onClick={() => setTipp((v) => runde((v ?? 12) + 0.5))}>+</button>
            </div>
            <button type="button" className="button primary pz-knopf" disabled={tipp === null} onClick={setze}>Stern setzen</button>
          </>
        ) : unten}
      </div>
    </>
  );
}

// ---- Waage ----
/** Term aus der TeX-Schreibweise in Klartext für die Waagschale */
const klar = (t: string) => t.replace(/\\frac\{x\}\{(\d+)\}/g, "x : $1").replace(/-/g, "−");
const seitenName = ["links ist schwerer", "im Gleichgewicht", "rechts ist schwerer"] as const;

/** Waage im Keller: werte = null heißt noch nicht gewogen (gerade, mit Termen) */
function GrosseWaage({ links, rechts, werte, x }: { links: string; rechts: string; werte: [number, number] | null; x: string | null }) {
  const neigung = werte ? Math.max(-10, Math.min(10, (werte[1] - werte[0]) * 3)) : 0;
  const L = 82, R = 238, M = 160, Y = 46;
  const dy = Math.sin((neigung * Math.PI) / 180) * (M - L);
  const schale = (sx: number, sy: number, term: string, wert: number | null) => (
    <g className="pb-schale" style={{ transform: `translate(${sx}px, ${sy}px)` }}>
      <path className="pb-seil" d="M-60 56 L0 0 L60 56" />
      <path className="pb-teller" d="M-72 56 H72 q-10 18 -72 18 t-72 -18Z" />
      <rect className="pb-karton" x="-72" y="20" width="144" height="36" rx="9" />
      <text className="pb-term" x="0" y="45" textAnchor="middle">{wert === null ? klar(term) : fmt(wert)}</text>
    </g>
  );
  return (
    <svg className="pb pb-tresor pz-bild" viewBox="0 0 320 180" role="img" aria-label={werte ? `Waage: links ${fmt(werte[0])}, rechts ${fmt(werte[1])}` : "Waage mit den beiden Seiten der Gleichung"}>
      <rect className="pb-keller" x="0" y="0" width="320" height="180" rx="14" />
      <path className="pb-saeule" d={`M${M} ${Y} V168 M${M - 34} 168 H${M + 34}`} />
      <line className="pb-balken" x1={L} y1={Y - dy} x2={R} y2={Y + dy} />
      <circle className="pb-gelenk" cx={M} cy={Y} r="8" />
      {schale(L, Y - dy, links, werte ? werte[0] : null)}
      {schale(R, Y + dy, rechts, werte ? werte[1] : null)}
      {x && <text className="pb-probe" x={M} y="24" textAnchor="middle">{x}</text>}
    </svg>
  );
}

function WaageZug({ t, sonderfaelle, onErgebnis, punkte, unten }: Teil & { sonderfaelle: boolean; unten: ReactNode }) {
  const { probe, schloss } = t.waage!;
  const [schritt, setSchritt] = useState<1 | 2>(1);
  const [vorher, setVorher] = useState<number | null>(null);
  const [zahl, setZahl] = useState(0);
  const [versuche, setVersuche] = useState(0);
  const [gewogen, setGewogen] = useState<number | null>(null);
  const ist = probe.links > probe.rechts ? 0 : probe.links === probe.rechts ? 1 : 2;
  const richtigVorher = vorher === ist ? 1 : 0;
  const offen = punkte === null;
  const stelle = (d: number) => { setZahl((v) => Math.min(30, Math.max(-20, v + d))); setGewogen(null); };
  const drehe = (code: Code) => {
    const passt = code === schloss.code;
    if (typeof code === "number") setGewogen(code);
    const gleichung = `$${schloss.linksTerm} = ${schloss.rechtsTerm}$`;
    if (passt) {
      const p = richtigVorher + (versuche === 0 ? 2 : 1);
      klang("fanfare");
      onErgebnis(p, `Das Schloss springt auf. ${code === "alle" ? `Jede Zahl passt in ${gleichung}.` : code === "keine" ? `Keine Zahl passt in ${gleichung}.` : `$x = ${fmtTex(code)}$ löst ${gleichung}.`}`);
      return;
    }
    if (versuche === 0) { setVersuche(1); klang("daneben"); return; }
    const c = schloss.code;
    onErgebnis(richtigVorher, `${c === "alle" ? "Richtig wäre: jede Zahl. Beide Seiten sind derselbe Term." : c === "keine" ? "Richtig wäre: keine Zahl. Die Seiten sind immer verschieden." : `Richtig wäre $x = ${fmtTex(c)}$.`}`);
  };
  if (schritt === 1) {
    const gesagt = vorher !== null;
    return (
      <>
        <p className="pz-frage"><RichText text={`Setze $x = ${probe.x}$ ein. Wohin kippt die Waage?`} /></p>
        <GrosseWaage links={probe.linksTerm} rechts={probe.rechtsTerm} werte={gesagt ? [probe.links, probe.rechts] : null} x={`x = ${fmt(probe.x)}`} />
        <div className="pz-unten">
          {!gesagt ? (
            <div className="pz-wahl">
              {seitenName.map((s, i) => <button key={s} type="button" className="button" onClick={() => { setVorher(i); klang(i === ist ? "treffer" : "daneben"); }}>{s}</button>)}
            </div>
          ) : (
            <div className="pz-ernte" role="status">
              <p><RichText text={`${vorher === ist ? "Richtig vorhergesagt, 1 Punkt." : "Anders als gedacht."} Links $${fmtTex(probe.links)}$, rechts $${fmtTex(probe.rechts)}$.`} /></p>
              <button type="button" className="button primary pz-knopf" onClick={() => setSchritt(2)}>Zum neuen Schloss</button>
            </div>
          )}
        </div>
      </>
    );
  }
  const werte: [number, number] | null = !offen && typeof schloss.code === "number" ? [schloss.links(schloss.code), schloss.rechts(schloss.code)]
    : gewogen !== null ? [schloss.links(gewogen), schloss.rechts(gewogen)] : null;
  const wx = !offen && typeof schloss.code === "number" ? schloss.code : gewogen;
  return (
    <>
      <p className="pz-frage"><RichText text={grosseBrueche(`Neues Schloss: $${schloss.linksTerm} = ${schloss.rechtsTerm}$`)} /></p>
      <GrosseWaage links={schloss.linksTerm} rechts={schloss.rechtsTerm} werte={werte} x={wx === null ? null : `x = ${fmt(wx)}`} />
      <div className="pz-unten">
        {offen ? (
          <>
            <p className="pz-hilfe" role="status">{versuche ? "Klemmt noch. Schau auf die Waage, du hast einen Versuch." : "Mit welcher Zahl ist die Waage im Gleichgewicht?"}</p>
            <div className="pz-steller">
              <button type="button" className="button" aria-label="5 weniger" onClick={() => stelle(-5)}>−5</button>
              <button type="button" className="button" aria-label="1 weniger" onClick={() => stelle(-1)}>−</button>
              <output aria-live="polite">{fmt(zahl)}</output>
              <button type="button" className="button" aria-label="1 mehr" onClick={() => stelle(1)}>+</button>
              <button type="button" className="button" aria-label="5 mehr" onClick={() => stelle(5)}>+5</button>
            </div>
            <div className="pz-wahl">
              {sonderfaelle && <><button type="button" className="button" onClick={() => drehe("keine")}>keine Zahl passt</button><button type="button" className="button" onClick={() => drehe("alle")}>jede Zahl passt</button></>}
              <button type="button" className="button primary pz-knopf" onClick={() => drehe(zahl)}>Schloss drehen</button>
            </div>
          </>
        ) : unten}
      </div>
    </>
  );
}
