// „Konstruktions-Werkstatt“ (Kl. 7, Kap. 5): frei konstruieren mit Zirkel und Lineal. Regeln und Aufgaben: ../konstruktion.ts.
// Tippen rastet auf Punkte und Schnittpunkte ein; Punkte setzen kostet nichts, jeder Zirkel-, Lineal- und Werkzeugschritt zählt.
// Geschafft ist eine Aufgabe, sobald das Ziel auf der Zeichenfläche steht. Wer viel mehr Schritte braucht als nötig, verliert ein Herz.
import { useMemo, useRef, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { Auftrag, Knopfleiste, Tipp, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import {
  abst, abstGerade, alleSchnitte, AUFGABEN, BREITE, erfuellt, fusspunkt, gerade, HOEHE, kreis, KONSTRUKTION_SPEZ, mittelpunkt, mittelsenkrechte,
  parallele, punkte, senkrechte, werkzeugeZuBeginn, WERKZEUG_INFO, WERKZEUG_SCHRITTE, winkelhalbierende, zuViele, type Aufgabe, type Linie, type Obj, type Pt, type Start, type Werkzeug,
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

function Zeichen({ o, auswahl }: { o: Obj; auswahl?: boolean }) {
  const kl = o.gegeben ? "kwerk-gegeben" : "kwerk-eigen";
  if (o.typ === "kreis") return <circle cx={px(o.m[0])} cy={py(o.m[1])} r={o.r * E} className={`kwerk-linie ${kl}`} />;
  if (o.typ === "gerade") {
    if (o.strecke) return <line x1={px(o.a[0])} y1={py(o.a[1])} x2={px(o.b[0])} y2={py(o.b[1])} className={`kwerk-linie ${kl}${auswahl ? " gewaehlt" : ""}`} />;
    const d: Pt = [o.b[0] - o.a[0], o.b[1] - o.a[1]], l = Math.hypot(d[0], d[1]);
    const a: Pt = [o.a[0] - (40 * d[0]) / l, o.a[1] - (40 * d[1]) / l], b: Pt = [o.a[0] + (40 * d[0]) / l, o.a[1] + (40 * d[1]) / l];
    return <line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} className={`kwerk-linie ${kl}${auswahl ? " gewaehlt" : ""}`} />;
  }
  return null;
}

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

function Runde({ aufgabe, start, werkzeuge, stufe, r, onGeloest }: { aufgabe: Aufgabe; start: Start; werkzeuge: Werkzeug[]; stufe: GegnerStufe; r: Runden; onGeloest: () => void }) {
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
      onGeloest();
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
  /** einrasten: vorhandener Punkt vor Schnittpunkt */
  const raste = (q: Pt): { p: Pt; neu: boolean } | null => {
    const best = (ps: Pt[]) => ps.reduce<Pt | null>((b, p) => (abst(p, q) < RAST && (!b || abst(p, q) < abst(b, q)) ? p : b), null);
    const p = best(pkte);
    if (p) return { p, neu: false };
    const s = best(schnitte);
    return s ? { p: s, neu: true } : null;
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

  return (
    <div className="kwerk">
      <Auftrag kennzahl={<>Schritte <strong>{schritte}</strong> · bestmöglich {aufgabe.meister}</>}>
        <strong>{aufgabe.titel}.</strong> {aufgabe.auftrag}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="kwerk-werkzeuge" role="group" aria-label="Werkzeuge">
        {werkzeuge.map((w) => (
          <button key={w} type="button" className={"kwerk-wz" + (w === werkzeug ? " an" : "") + (GRUND_SET.has(w) ? "" : " eigen")} aria-pressed={w === werkzeug} onClick={() => waehleWerkzeug(w)} disabled={sperre}>
            {WERKZEUG_INFO[w].name}
          </button>
        ))}
      </div>
      <p className="kwerk-schritt" aria-live="polite"><strong>{WERKZEUG_INFO[werkzeug].name}.</strong> {WERKZEUG_SCHRITTE[werkzeug][wahl.length] ?? WERKZEUG_SCHRITTE[werkzeug][0]}</p>
      <div className="kwerk-feld">
        <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} className="kwerk-svg" role="img" aria-label={`Zeichenfläche. ${aufgabe.auftrag}`} onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const d = druck.current; druck.current = null; if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return; tippe(e); }}>
          <defs><clipPath id="kwerk-clip"><rect x={px(0)} y={py(HOEHE)} width={BREITE * E} height={HOEHE * E} rx={10} /></clipPath></defs>
          <rect x={px(0)} y={py(HOEHE)} width={BREITE * E} height={HOEHE * E} rx={10} className="kwerk-papier" />
          <g clipPath="url(#kwerk-clip)">
            {objs.map((o, i) => <Zeichen key={i} o={o} auswahl={wahl.some((w) => "g" in w && w.g === o)} />)}
            {schnitte.filter((s) => !pkte.some((p) => abst(p, s) < 1e-6)).map((s, i) => <circle key={`s${i}`} cx={px(s[0])} cy={py(s[1])} r={4} className="kwerk-schnitt" />)}
            {objs.map((o, i) => (o.typ === "punkt" && !(o.gegeben && o.name === "") ? <circle key={`p${i}`} cx={px(o.p[0])} cy={py(o.p[1])} r={o.gegeben ? 6 : 5} className={o.gegeben ? "kwerk-punkt gegeben" : "kwerk-punkt"} /> : o.typ === "punkt" ? <circle key={`p${i}`} cx={px(o.p[0])} cy={py(o.p[1])} r={4} className="kwerk-punkt ende" /> : null))}
            {gewaehltePunkte.map((p, i) => <circle key={`w${i}`} cx={px(p[0])} cy={py(p[1])} r={13} className="kwerk-wahl" />)}
          </g>
          {objs.map((o, i) => <Name key={`n${i}`} o={o} />)}
        </svg>
      </div>
      <Knopfleiste>
        <button type="button" className="button sm-knopf" onClick={zurueck} disabled={sperre || verlauf.length === 0}><Undo2 size={18} aria-hidden="true" /> Rückgängig</button>
        <button type="button" className="button sm-knopf" onClick={neu} disabled={sperre || verlauf.length === 0}><RotateCcw size={18} aria-hidden="true" /> Neu</button>
      </Knopfleiste>
      <Tipp>{aufgabe.tipp}</Tipp>
    </div>
  );
}

const GRUND_SET = new Set<Werkzeug>(["punkt", "gerade", "kreis", "abgreifen"]);

export function Konstruktion({ stufe, onFertig }: SoloProps) {
  const aufgaben = AUFGABEN[stufe];
  const r = useRunden({ runden: aufgaben.length, fehler: KONSTRUKTION_SPEZ[stufe].fehler, onFertig, pause: 3200 });
  const [starts] = useState(() => { const rnd = zufall(); return aufgaben.map((a) => a.start(rnd)); });
  const [werkzeuge, setWerkzeuge] = useState<Werkzeug[]>(() => werkzeugeZuBeginn(stufe));
  const i = Math.min(r.runde, aufgaben.length - 1);
  const aufgabe = aufgaben[i];
  return (
    <div className="kwerk-spiel">
      <RundenKopf r={r} />
      <Runde key={`${r.runde}-${r.fehler}`} aufgabe={aufgabe} start={starts[i]} werkzeuge={werkzeuge} stufe={stufe} r={r}
        onGeloest={() => { if (aufgabe.frei && !werkzeuge.includes(aufgabe.frei)) setWerkzeuge((w) => [...w, aufgabe.frei!]); }} />
    </div>
  );
}
