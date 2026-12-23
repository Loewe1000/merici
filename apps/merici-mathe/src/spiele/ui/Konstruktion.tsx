// „Konstruktions-Werkstatt“ (Kl. 7, Kap. 5): frei konstruieren mit Zirkel und Lineal. Regeln und Aufgaben: ../konstruktion.ts.
// Tippen rastet auf Punkte und Schnittpunkte ein; Punkte setzen kostet nichts, jeder Zirkel-, Lineal- und Werkzeugschritt zählt.
// Geschafft ist eine Aufgabe, sobald das Ziel auf der Zeichenfläche steht. Wer viel mehr Schritte braucht als nötig, verliert ein Herz.
import { useMemo, useRef, useState } from "react";
import { RotateCcw, Star, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { Auftrag, Tipp, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import {
  abst, abstGerade, alleSchnitte, AUFGABEN, BREITE, erfuellt, fusspunkt, gerade, HOEHE, kreis, KONSTRUKTION_SPEZ, mittelpunkt, mittelsenkrechte,
  parallele, punkte, senkrechte, trifft, werkzeugeZuBeginn, WERKZEUG_INFO, WERKZEUG_SCHRITTE, winkelhalbierende, zuViele, ZIEL_TOL, type Aufgabe, type Linie, type Obj, type Pt, type Start, type Werkzeug,
} from "../konstruktion";
import "./konstruktion.css";

const E = 56, RAND = 26;
const VW = BREITE * E + 2 * RAND, VH = HOEHE * E + 2 * RAND;
const px = (x: number) => RAND + x * E;
const py = (y: number) => RAND + (HOEHE - y) * E;
/** Einrasten (Einheiten): Finger brauchen etwas Spielraum */
const RAST = 0.5;
const LINIE_RAST = 0.4;

/** wie viele Punkte bzw. eine Gerade ein Werkzeug braucht */
const BEDARF: Record<Werkzeug, ("p" | "g")[]> = {
  punkt: ["p"], gerade: ["p", "p"], kreis: ["p", "p"], abgreifen: ["p", "p", "p"], mittelsenkrechte: ["p", "p"], mittelpunkt: ["p", "p"],
  senkrechte: ["p", "g"], parallele: ["p", "g"], winkelhalbierende: ["p", "p", "p"],
};

const gleich = (o: Obj, n: Obj) => {
  if (o.typ !== n.typ) return false;
  if (o.typ === "punkt" && n.typ === "punkt") return abst(o.p, n.p) < 1e-6;
  if (o.typ === "kreis" && n.typ === "kreis") return abst(o.m, n.m) < 1e-6 && Math.abs(o.r - n.r) < 1e-6;
  if (o.typ === "gerade" && n.typ === "gerade") return abstGerade(n.a, o) < 1e-6 && abstGerade(n.b, o) < 1e-6;
  return false;
};

function Zeichen({ o, auswahl, gold }: { o: Obj; auswahl?: boolean; gold?: boolean }) {
  const kl = (o.gegeben ? "kwerk-gegeben" : "kwerk-eigen") + (auswahl ? " gewaehlt" : "") + (gold ? " gold" : "");
  const lang = o.gegeben ? undefined : 1;
  if (o.typ === "kreis") {
    const x = px(o.m[0]), y = py(o.m[1]), rr = o.r * E;
    return (
      <g>
        <circle cx={x} cy={y} r={rr} pathLength={lang} className={`kwerk-linie ${kl}`} />
        {!o.gegeben && (
          <g className="kwerk-zirkel" style={{ transformOrigin: `${x}px ${y}px` }} aria-hidden="true">
            <path d={`M${x} ${y} L${x + rr / 2} ${y - Math.min(60, 20 + rr * 0.3)} L${x + rr} ${y}`} />
            <circle cx={x + rr / 2} cy={y - Math.min(60, 20 + rr * 0.3)} r={6} /><circle cx={x + rr} cy={y} r={4} />
          </g>
        )}
      </g>
    );
  }
  if (o.typ !== "gerade") return null;
  const d: Pt = [o.b[0] - o.a[0], o.b[1] - o.a[1]], l = Math.hypot(d[0], d[1]);
  const weit = o.strecke ? 0 : 14;
  const a: Pt = [o.a[0] - (weit * d[0]) / l, o.a[1] - (weit * d[1]) / l], b: Pt = o.strecke ? o.b : [o.a[0] + (weit * d[0]) / l, o.a[1] + (weit * d[1]) / l];
  const mitte: Pt = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
  return (
    <g>
      <line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} pathLength={lang} className={`kwerk-linie ${kl}`} />
      {!o.gegeben && <rect className="kwerk-lineal" x={px(mitte[0]) - 170} y={py(mitte[1]) + 3} width={340} height={30} rx={5} transform={`rotate(${(-Math.atan2(d[1], d[0]) * 180) / Math.PI} ${px(mitte[0])} ${py(mitte[1])})`} aria-hidden="true" />}
    </g>
  );
}

const WZ_PFAD: Record<Werkzeug, string> = {
  punkt: "M16 12 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0",
  gerade: "M3 20 L29 4",
  kreis: "M10 22 L16 4 L22 22 M16 4 V1 M7 20 Q16 26 25 20",
  abgreifen: "M10 22 L16 4 L22 22 M10 22 H22",
  mittelsenkrechte: "M4 12 H28 M16 2 V22",
  mittelpunkt: "M4 12 H28 M16 8 V16 M4 9 V15 M28 9 V15",
  senkrechte: "M4 20 H28 M14 20 V3 M14 15 H19 V20",
  winkelhalbierende: "M4 12 L27 2 M4 12 L27 22 M4 12 H30",
  parallele: "M3 9 L27 3 M5 21 L29 15",
};
const WerkzeugBild = ({ w }: { w: Werkzeug }) => <svg viewBox="0 0 32 26" width={32} height={26} aria-hidden="true"><path d={WZ_PFAD[w]} /></svg>;

/** kleines Bild einer geschafften Konstruktion für die Werkstattwand */
function Mini({ objs }: { objs: Obj[] }) {
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true" className="kwerk-mini">
      {objs.map((o, i) => (o.typ === "punkt" ? null : <Zeichen key={i} o={{ ...o, gegeben: true }} />))}
    </svg>
  );
}

const Sterne = ({ n }: { n: number }) => <span className="kwerk-sterne" role="img" aria-label={`${n} von 3 Sternen`}>{[1, 2, 3].map((i) => <Star key={i} size={14} className={i <= n ? "voll" : ""} aria-hidden="true" />)}</span>;

interface Werk { titel: string; objs: Obj[]; sterne: number }

/** Beschriftung einer gegebenen Strecke/Geraden: am Ende bzw. in der Mitte, etwas daneben */
function Name({ o }: { o: Obj }) {
  if (!o.name) return null;
  if (o.typ === "punkt") return <text x={px(o.p[0]) + 9} y={py(o.p[1]) - 9} className="kwerk-name">{o.name}</text>;
  if (o.typ === "gerade") {
    const m: Pt = o.strecke ? [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2] : [o.a[0] + (o.b[0] - o.a[0]) * 0.92, o.a[1] + (o.b[1] - o.a[1]) * 0.92];
    const d: Pt = [o.b[0] - o.a[0], o.b[1] - o.a[1]], l = Math.hypot(d[0], d[1]);
    return <text x={px(m[0] - (0.38 * d[1]) / l)} y={py(m[1] + (0.38 * d[0]) / l) + 6} className="kwerk-name klein">{o.name}</text>;
  }
  return null;
}

function Runde({ aufgabe, start, werkzeuge, stufe, r, onGeloest, frisch, wand }: { aufgabe: Aufgabe; start: Start; werkzeuge: Werkzeug[]; stufe: GegnerStufe; r: Runden; onGeloest: (w: Werk) => void; frisch: Werkzeug | null; wand: Werk[] }) {
  const [objs, setObjs] = useState<Obj[]>(start.objs);
  const [verlauf, setVerlauf] = useState<{ objs: Obj[]; schritte: number }[]>([]);
  const [schritte, setSchritte] = useState(0);
  const [werkzeug, setWerkzeug] = useState<Werkzeug>("kreis");
  const [wahl, setWahl] = useState<({ p: Pt } | { g: Linie })[]>([]);
  const [geloest, setGeloest] = useState(false);
  const svg = useRef<SVGSVGElement | null>(null);
  /** Startpunkt des Fingers: ein Wisch (Scrollen) ist kein Tipp */
  const druck = useRef<[number, number] | null>(null);
  const sperre = r.wartet || r.vorbei || geloest;

  const schnitte = useMemo(() => alleSchnitte(objs), [objs]);
  const pkte = useMemo(() => punkte(objs), [objs]);

  const waehleWerkzeug = (w: Werkzeug) => { setWerkzeug(w); setWahl([]); };

  const neu = () => { setObjs(start.objs); setVerlauf([]); setSchritte(0); setWahl([]); r.info("Neu begonnen. Die Schritte zählen wieder von vorn."); };
  const zurueck = () => {
    const v = verlauf[verlauf.length - 1];
    if (!v) return;
    setObjs(v.objs); setSchritte(v.schritte); setVerlauf(verlauf.slice(0, -1)); setWahl([]);
  };

  /** neue Objekte eintragen (Punkte auf Schnittpunkten gratis), Schritte zählen, Ziel prüfen */
  const zeichne = (neue: Obj[], kosten: number, punkteDazu: Pt[]) => {
    let next = [...objs];
    for (const p of punkteDazu) if (!next.some((o) => o.typ === "punkt" && abst(o.p, p) < 1e-6)) next.push({ typ: "punkt", p });
    const echtNeu = neue.filter((n) => !next.some((o) => gleich(o, n)));
    if (echtNeu.length === 0 && kosten > 0) { r.info("Das ist schon gezeichnet."); setObjs(next); return; }
    next = [...next, ...echtNeu];
    if (echtNeu.length) klang("plopp");
    const s = schritte + (echtNeu.length ? kosten : 0);
    setVerlauf([...verlauf, { objs, schritte }]);
    setObjs(next);
    setSchritte(s);
    if (erfuellt(next, start.ziel)) {
      if (zuViele(aufgabe, s, stufe)) {
        r.falsch(`Gelöst, aber mit ${s} statt ${aufgabe.meister} Schritten. Das kostet ein Herz. Versuch es kürzer.`);
        setObjs(start.objs); setVerlauf([]); setSchritte(0); setWahl([]);
        return;
      }
      setGeloest(true);
      const lob = s <= aufgabe.meister ? `Geschafft in ${s} ${s === 1 ? "Schritt" : "Schritten"}, besser geht es nicht!` : `Geschafft in ${s} Schritten (es geht auch mit ${aufgabe.meister}).`;
      onGeloest({ titel: aufgabe.titel, objs: next, sterne: s <= aufgabe.meister ? 3 : s <= aufgabe.meister + 2 ? 2 : 1 });
      klang("fanfare");
      if (svg.current) funken(svg.current, { anzahl: 22, weite: 150, farben: ["#f2c53d", "#ffe28a", "#c9922a"] });
      r.richtig(`${lob} ${aufgabe.merke}`);
    }
  };

  /** Tippstelle in Einheiten */
  const ort = (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const el = svg.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width * VW - RAND) / E, HOEHE - ((e.clientY - rect.top) / rect.height * VH - RAND) / E];
  };
  /** einrasten: das Nähere von Punkt und Schnittpunkt (ein ungenau gesetzter Punkt darf den Schnittpunkt nicht verdecken) */
  const raste = (q: Pt): { p: Pt; neu: boolean } | null => {
    const best = (ps: Pt[]) => ps.reduce<Pt | null>((b, p) => (abst(p, q) < RAST && (!b || abst(p, q) < abst(b, q)) ? p : b), null);
    const p = best(pkte), s = best(schnitte);
    if (p && (!s || abst(p, q) <= abst(s, q) + 1e-6)) return { p, neu: false };
    return s ? { p: s, neu: !pkte.some((x) => abst(x, s) < 1e-6) } : null;
  };
  const linieBei = (q: Pt): Linie | null => objs.filter((o): o is Linie => o.typ === "gerade").reduce<Linie | null>((b, g) => (abstGerade(q, g) < LINIE_RAST && (!b || abstGerade(q, g) < abstGerade(q, b)) ? g : b), null);

  const tippe = (e: React.PointerEvent<SVGSVGElement>) => {
    if (sperre) return;
    const q = ort(e);
    if (!q) return;
    const bedarf = BEDARF[werkzeug];
    const naechstes = bedarf[wahl.length];

    if (werkzeug === "punkt") {
      const s = raste(q);
      if (s) { if (s.neu) zeichne([], 0, [s.p]); else r.info("Hier ist schon ein Punkt."); return; }
      // auf eine Linie oder einen Kreis setzen
      let best: { p: Pt; d: number } | null = null;
      for (const o of objs) {
        if (o.typ === "gerade") { const f = fusspunkt(q, o); const d = abst(f, q); if (d < LINIE_RAST && (!best || d < best.d)) best = { p: f, d }; }
        if (o.typ === "kreis") { const d0 = abst(q, o.m); if (d0 < 1e-6) continue; const f: Pt = [o.m[0] + ((q[0] - o.m[0]) * o.r) / d0, o.m[1] + ((q[1] - o.m[1]) * o.r) / d0]; const d = abst(f, q); if (d < LINIE_RAST && (!best || d < best.d)) best = { p: f, d }; }
      }
      if (best) zeichne([], 0, [best.p]);
      else r.info("Tippe auf eine Linie, einen Kreis oder einen Schnittpunkt.");
      return;
    }

    if (naechstes === "g") {
      const g = linieBei(q);
      if (!g) { r.info("Tippe jetzt auf eine Gerade."); return; }
      fertig([...wahl, { g }], []);
      return;
    }

    // Zirkel: zweiter Tipp darf frei sein (freier Radius)
    if (werkzeug === "kreis" && wahl.length === 1) {
      const s = raste(q);
      const m = (wahl[0] as { p: Pt }).p;
      const durch = s ? s.p : q;
      if (abst(durch, m) < 0.2) { r.info("Der Radius ist zu klein. Tippe weiter weg vom Mittelpunkt."); return; }
      fertig([...wahl, { p: durch }], s?.neu ? [s.p] : []);
      return;
    }

    const s = raste(q);
    if (!s) { r.info("Tippe auf einen Punkt oder einen Schnittpunkt."); return; }
    if (wahl.some((w) => "p" in w && abst(w.p, s.p) < 1e-6) && !(werkzeug === "abgreifen" && wahl.length === 2)) { r.info("Diesen Punkt hast du schon gewählt. Tippe auf einen anderen."); return; }
    const neuWahl = [...wahl, { p: s.p }];
    const dazu = s.neu ? [s.p] : [];
    if (neuWahl.length < bedarf.length) {
      if (dazu.length) zeichne([], 0, dazu);
      setWahl(neuWahl);
      return;
    }
    fertig(neuWahl, dazu);
  };

  const fertig = (w: ({ p: Pt } | { g: Linie })[], dazu: Pt[]) => {
    const p = (i: number) => (w[i] as { p: Pt }).p;
    const g = (i: number) => (w[i] as { g: Linie }).g;
    const kosten = WERKZEUG_INFO[werkzeug].schritte;
    setWahl([]);
    switch (werkzeug) {
      case "gerade": zeichne([gerade(p(0), p(1))], kosten, dazu); break;
      case "kreis": zeichne([kreis(p(0), abst(p(0), p(1)))], kosten, dazu); break;
      case "abgreifen": zeichne([kreis(p(2), abst(p(0), p(1)))], kosten, dazu); break;
      case "mittelsenkrechte": zeichne([mittelsenkrechte(p(0), p(1))], kosten, dazu); break;
      case "mittelpunkt": zeichne([mittelpunkt(p(0), p(1))], kosten, dazu); break;
      case "senkrechte": zeichne([senkrechte(p(0), g(1))], kosten, dazu); break;
      case "parallele": zeichne([parallele(p(0), g(1))], kosten, dazu); break;
      case "winkelhalbierende": zeichne([winkelhalbierende(p(0), p(1), p(2))], kosten, dazu); break;
      default: break;
    }
  };

  const gewaehltePunkte = wahl.flatMap((w) => ("p" in w ? [w.p] : []));

  const alleZiele = start.ziel.flat();
  /** der gesuchte Punkt ist als Schnittpunkt schon konstruiert, aber noch nicht gesetzt */
  const setzen = !geloest && alleZiele.some((z) => z.art === "punkt" && schnitte.some((s) => abst(s, z.p) < ZIEL_TOL));
  return (
    <div className="kwerk-buehne">
      <div className="kwerk-oben">
        <Auftrag kennzahl={<>Schritte <strong>{schritte}</strong> · Meister {aufgabe.meister}</>}>
          <strong>{aufgabe.titel}.</strong> {aufgabe.auftrag}
        </Auftrag>
        <Rueckmeldung r={r} />
      </div>
      <div className="kwerk-feld">
        <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} className="kwerk-svg" role="img" aria-label={`Zeichenfläche. ${aufgabe.auftrag}`} onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const d = druck.current; druck.current = null; if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return; tippe(e); }}>
          <defs><clipPath id="kwerk-clip"><rect x={px(0)} y={py(HOEHE)} width={BREITE * E} height={HOEHE * E} rx={6} /></clipPath></defs>
          <rect x={px(0)} y={py(HOEHE)} width={BREITE * E} height={HOEHE * E} rx={6} className="kwerk-papier" />
          {[[px(0) + 14, py(HOEHE) + 14], [px(BREITE) - 14, py(HOEHE) + 14], [px(0) + 14, py(0) - 14], [px(BREITE) - 14, py(0) - 14]].map(([x, y], i) => <g key={i} className="kwerk-nagel" aria-hidden="true"><circle cx={x} cy={y} r={7} /><path d={`M${x - 4} ${y + 1} l8 -2`} /></g>)}
          <g clipPath="url(#kwerk-clip)">
            {objs.map((o, i) => <Zeichen key={i} o={o} auswahl={wahl.some((w) => "g" in w && w.g === o)} gold={geloest && !o.gegeben && alleZiele.some((z) => trifft(o, z))} />)}
            {schnitte.filter((s) => !pkte.some((p) => abst(p, s) < 1e-6)).map((s, i) => <circle key={`s${i}`} cx={px(s[0])} cy={py(s[1])} r={5} className="kwerk-schnitt" />)}
            {objs.map((o, i) => (o.typ === "punkt" && !(o.gegeben && o.name === "") ? <circle key={`p${i}`} cx={px(o.p[0])} cy={py(o.p[1])} r={o.gegeben ? 7 : 6} className={(o.gegeben ? "kwerk-punkt gegeben" : "kwerk-punkt") + (geloest && !o.gegeben && alleZiele.some((z) => trifft(o, z)) ? " gold" : "")} /> : o.typ === "punkt" ? <circle key={`p${i}`} cx={px(o.p[0])} cy={py(o.p[1])} r={5} className="kwerk-punkt ende" /> : null))}
            {gewaehltePunkte.map((p, i) => <circle key={`w${i}`} cx={px(p[0])} cy={py(p[1])} r={15} className="kwerk-wahl" />)}
          </g>
          {objs.map((o, i) => <Name key={`n${i}`} o={o} />)}
        </svg>
      </div>
      <div className="kwerk-seite">
        <div className="kwerk-werkzeuge" role="group" aria-label="Werkzeuge">
          {werkzeuge.map((w) => (
            <button key={w} type="button" className={"kwerk-wz" + (w === werkzeug ? " an" : "") + (GRUND_SET.has(w) ? "" : " eigen") + (w === frisch ? " frisch" : "") + (setzen && w === "punkt" && werkzeug !== "punkt" ? " jetzt" : "")} aria-pressed={w === werkzeug} onClick={() => waehleWerkzeug(w)} disabled={sperre}>
              <WerkzeugBild w={w} /><span>{WERKZEUG_INFO[w].name}</span>
            </button>
          ))}
        </div>
        {!geloest && (
          <>
            {setzen
              ? <p className="kwerk-schritt kwerk-setzen" aria-live="polite"><strong>Der gesuchte Schnittpunkt ist da.</strong> {werkzeug === "punkt" ? "Tippe ihn an, um den Punkt zu setzen." : "Nimm das Werkzeug Punkt und tippe ihn an."}</p>
              : <p className="kwerk-schritt" aria-live="polite"><strong>{WERKZEUG_INFO[werkzeug].name}.</strong> {WERKZEUG_SCHRITTE[werkzeug][wahl.length] ?? WERKZEUG_SCHRITTE[werkzeug][0]}</p>}
            <div className="kwerk-knoepfe">
              <button type="button" className="button sm-knopf" onClick={zurueck} disabled={sperre || verlauf.length === 0}><Undo2 size={18} aria-hidden="true" /> Rückgängig</button>
              <button type="button" className="button sm-knopf" onClick={neu} disabled={sperre || verlauf.length === 0}><RotateCcw size={18} aria-hidden="true" /> Neu</button>
              <Tipp>{aufgabe.tipp}</Tipp>
            </div>
          </>
        )}
        {wand.length > 0 && (
          <div className="kwerk-wand" aria-label="Deine Werkstattwand">
            {wand.map((w, i) => <figure key={i} title={w.titel}><Mini objs={w.objs} /><Sterne n={w.sterne} /></figure>)}
          </div>
        )}
      </div>
    </div>
  );
}

const GRUND_SET = new Set<Werkzeug>(["punkt", "gerade", "kreis", "abgreifen"]);

export function Konstruktion({ stufe, onFertig }: SoloProps) {
  const aufgaben = AUFGABEN[stufe];
  const r = useRunden({ runden: aufgaben.length, fehler: KONSTRUKTION_SPEZ[stufe].fehler, onFertig, pause: 4200 });
  const [starts] = useState(() => { const rnd = zufall(); return aufgaben.map((a) => a.start(rnd)); });
  const [werkzeuge, setWerkzeuge] = useState<Werkzeug[]>(() => werkzeugeZuBeginn(stufe));
  const i = Math.min(r.runde, aufgaben.length - 1);
  const [wand, setWand] = useState<Werk[]>([]);
  const [frisch, setFrisch] = useState<Werkzeug | null>(null);
  const aufgabe = aufgaben[i];
  return (
    <div className="kwerk-spiel">
      <RundenKopf r={r} />
      <Runde key={`${r.runde}-${r.fehler}`} aufgabe={aufgabe} start={starts[i]} werkzeuge={werkzeuge} stufe={stufe} r={r} wand={wand} frisch={frisch}
        onGeloest={(werk) => {
          setWand((w) => [...w, werk]);
          const neu = aufgabe.frei && !werkzeuge.includes(aufgabe.frei) ? aufgabe.frei : null;
          setFrisch(neu);
          if (neu) setWerkzeuge((w) => [...w, neu]);
        }} />
    </div>
  );
}
