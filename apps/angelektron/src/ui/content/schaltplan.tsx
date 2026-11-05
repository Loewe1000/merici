// Schaltplan (t: "schaltplan"): Schaltungen bauen, lesen und mit Werten rechnen.
// Bauen (iPad zuerst, alles durch Antippen): Bauteil in der Leiste wählen und einen Rasterpunkt antippen; Klemme antippen und dann die zweite Klemme
// antippen verbindet sie (noch einmal dieselben zwei antippen löscht die Leitung); ein Bauteil antippen wählt es (Drehen, Entfernen), Ziehen verschiebt es.
// Lesen: die Lampen antippen, die leuchten. Stellen: Schalter antippen (umlegen) und Lampen antippen (herausdrehen).
// Ohne Lücke (draw) ist der Schaltplan nur eine Anzeige, auch mit Messwerten (marken) für die Variante „Werte“.
// Geprüft wird nie hier, sondern mit „Prüfen“ (content/physik/schaltplan.ts); Lampen leuchten in der Anzeige nur, wo es nichts verrät.
import { useRef, useState, type PointerEvent } from "react";
import { RotateCw, Trash2, X } from "lucide-react";
import type { GapInput, SchaltArt, SchaltGap, SchaltplanContent } from "../../content";
import { anfangsZustand, ARTWORT, berechne, darfUmlegen, gesamtnetz, nameMath, schaltLeer, schaltSolution, stelleZustand } from "../../content/physik/schaltplan";
import { abstandStrecke, ankerFuerMitte, belegtePunkte, drahtPfad, klemmenAusgang, klemmenPunkte, koerperMitte, type Pkt } from "../../content/physik/schaltgeo";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { FormulaStatic } from "@schule/luecken/src/ui/content/formulaMath";
import { MarkenText, SC, Schaltzeichen, TeilName } from "./schaltzeichen";
import "./schaltung.css";

type SchaltInput = Extract<GapInput, { kind: "schaltplan" }>;
type Dreh = 0 | 90 | 180 | 270;
const NO_GAP: SchaltGap = { gap: "schaltplan", modus: "lesen", aufbau: { breite: 1, hoehe: 1 } };
const RAND = 40;

type Auswahl = { art: "teil"; i: number } | { art: "draht"; k: number } | null;

/** Kurzname für Leiste und Bildschirmleser: „Lampe L1“ */
const teilLabel = (art: SchaltArt, name?: string) => (name ? `${ARTWORT[art]} ${name.replace("_", "")}` : ARTWORT[art]);

function LeistenSymbol({ art }: { art: SchaltArt }) {
  const hoch = art === "wechsler";
  return (
    <svg className="sp-mini" viewBox={hoch ? "-10 -16 124 136" : "-10 -36 124 72"} width={hoch ? 40 : 66} height={hoch ? 44 : 36} aria-hidden="true">
      <Schaltzeichen art={art} z={{ zu: false }} />
    </svg>
  );
}

export function SchaltplanView({ node }: { node: SchaltplanContent }) {
  const gap = node.draw;
  const aufbau = gap?.aufbau ?? node.aufbau ?? { breite: 6, hoehe: 4 };
  const g = gap ?? NO_GAP;
  const view = useGap(g, schaltLeer(g) as SchaltInput);
  const modus = gap?.modus;
  const leiste = gap?.leiste ?? [];
  const roh = view.input;
  const input: SchaltInput = { kind: "schaltplan", teile: leiste.map((_, j) => roh.teile?.[j] ?? null), drahte: roh.drahte ?? [], wahl: roh.wahl ?? [], umgelegt: roh.umgelegt ?? [] };
  const loesungAn = !!gap && view.mode === "solution" && !view.ownCorrect;
  const eff = loesungAn ? schaltSolution(gap!) : input;
  const m = gesamtnetz(gap ? { aufbau, leiste } : { aufbau }, eff);
  const nFest = m.nFest;
  const z = modus === "stellen" ? stelleZustand(m, eff.umgelegt) : anfangsZustand(m);
  const e = berechne(m, z);
  const offen = view.mode === "edit";
  // Lampen leuchten in der Anzeige und beim Stellen; beim Lesen erst nach der Antwort; beim Bauen nie (es gibt keinen Schalterzustand)
  const glut = !gap || modus === "stellen" || (modus === "lesen" && !offen);
  const editierbar = !!gap && view.editable && !loesungAn;
  const fehler = !!gap && view.mark === "error" && view.mode === "edit";

  const B = aufbau.breite, Hh = aufbau.hoehe;
  // Messwert-Marken stehen über waagerechten Teilen (mehrere übereinander) bzw. rechts von senkrechten; oben bleibt dafür Platz
  const markenJeTeil = new Map<number, number>();
  for (const mk of aufbau.marken ?? []) markenJeTeil.set(mk.teil, (markenJeTeil.get(mk.teil) ?? 0) + 1);
  const hochMarken = Math.max(0, ...[...markenJeTeil].filter(([i]) => { const t = m.teile[i]; return t && (t.dreh === 0 || t.dreh === 180); }).map(([, k]) => k));
  const OBEN = RAND + Math.max(0, hochMarken - 1) * 26, MARKE_RAND = 10;
  const W = (B - 1) * SC + 2 * RAND + (markenJeTeil.size ? 70 : 0), H = (Hh - 1) * SC + RAND + OBEN;
  const px = (x: number) => RAND + x * SC, py = (y: number) => OBEN + y * SC;
  const svgRef = useRef<SVGSVGElement>(null);
  const [wahlLeiste, setWahlLeiste] = useState<number | null>(null);
  const [dreh, setDreh] = useState<Dreh>(0);
  const [auswahl, setAuswahl] = useState<Auswahl>(null);
  const [wartet, setWartet] = useState<[number, number] | null>(null);
  const [hinweis, setHinweis] = useState("");
  const drag = useRef<{ i: number; von: Pkt; bewegt: boolean } | null>(null);
  const [dragZiel, setDragZiel] = useState<Pkt | null>(null);

  const set = (next: Partial<Omit<SchaltInput, "kind">>) => { view.activate(); view.set({ ...input, ...next }); };
  const zuGitter = (ev: PointerEvent<SVGSVGElement>): Pkt | null => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return [((ev.clientX - r.left) / r.width * W - RAND) / SC, ((ev.clientY - r.top) / r.height * H - RAND) / SC];
  };

  /** liegen alle belegten Punkte im Raster und frei (ausser = Teil, das verschoben wird)? */
  const frei = (art: SchaltArt, platz: { x: number; y: number; dreh: Dreh }, ausser = -1): boolean => {
    const punkte = belegtePunkte(art, platz);
    if (klemmenPunkte(art, platz).some(([x, y]) => x < 0 || y < 0 || x > B - 1 || y > Hh - 1)) return false;
    const belegt = new Set<string>();
    m.teile.forEach((t, i) => { if (t.gesetzt && i !== ausser) belegtePunkte(t.art, t).forEach((p) => belegt.add(p)); });
    return punkte.every((p) => !belegt.has(p));
  };

  const setzeTeil = (j: number, platz: { x: number; y: number; dreh: Dreh } | null) => {
    const teile = [...input.teile];
    teile[j] = platz;
    // beim Entfernen auch die Leitungen des Teils löschen
    const drahte = platz ? input.drahte : input.drahte.filter((d) => d[0] !== nFest + j && d[2] !== nFest + j);
    set({ teile, drahte });
  };

  const klemmeAn = (p: Pkt): [number, number] | null => {
    let best: [number, number] | null = null, bd = 0.62;
    m.teile.forEach((t, i) => {
      if (!t.gesetzt) return;
      klemmenPunkte(t.art, t).forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = [i, k]; } });
    });
    return best;
  };
  const teilAn = (p: Pkt, radius = 0.85): number => {
    let best = -1, bd = radius;
    m.teile.forEach((t, i) => {
      if (!t.gesetzt) return;
      const c = koerperMitte(t.art, t);
      const d = Math.hypot(c[0] - p[0], c[1] - p[1]);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const drahtAn = (p: Pkt): number => {
    let best = -1, bd = 0.28;
    input.drahte.forEach((d, k) => {
      const pfad = drahtGitter(d);
      for (let s = 0; s + 1 < pfad.length; s++) { const a = abstandStrecke(p, pfad[s]!, pfad[s + 1]!); if (a < bd) { bd = a; best = k; } }
    });
    return best;
  };
  const klemmenPos = (i: number, k: number): Pkt => klemmenPunkte(m.teile[i]!.art, m.teile[i]!)[k]!;
  /** Leitungsverlauf in Rasterkoordinaten */
  const drahtGitter = (d: [number, number, number, number]): Pkt[] => {
    const a = klemmenPos(d[0], d[1]), b = klemmenPos(d[2], d[3]);
    const ta = m.teile[d[0]]!, aus = klemmenAusgang(ta.art, d[1], ta.dreh);
    const waagerecht = ta.art === "knoten" ? (m.teile[d[2]]!.art === "knoten" ? true : klemmenAusgang(m.teile[d[2]]!.art, d[3], m.teile[d[2]]!.dreh)[0] !== 0) : aus[0] !== 0;
    return drahtPfad(a, b, waagerecht);
  };

  const verbinde = (a: [number, number], b: [number, number]) => {
    const vorhanden = input.drahte.findIndex((d) => (d[0] === a[0] && d[1] === a[1] && d[2] === b[0] && d[3] === b[1]) || (d[0] === b[0] && d[1] === b[1] && d[2] === a[0] && d[3] === a[1]));
    if (vorhanden >= 0) { set({ drahte: input.drahte.filter((_, k) => k !== vorhanden) }); setHinweis("Die Leitung ist gelöscht."); }
    else { set({ drahte: [...input.drahte, [a[0], a[1], b[0], b[1]]] }); setHinweis(""); }
  };

  const onDown = (ev: PointerEvent<SVGSVGElement>) => {
    if (!editierbar) return;
    const p = zuGitter(ev);
    if (!p) return;
    ev.preventDefault();
    try { ev.currentTarget.setPointerCapture?.(ev.pointerId); } catch { /* weiter */ }
    view.activate();
    if (modus === "lesen") {
      const i = teilAn(p, 0.95);
      if (i >= 0 && (m.teile[i]!.art === "lampe" || m.teile[i]!.art === "led" || m.teile[i]!.art === "motor")) {
        const w = input.wahl.filter((x) => x >= 0);
        set({ wahl: w.includes(i) ? w.filter((x) => x !== i) : [...w, i] });
      }
      return;
    }
    if (modus === "stellen") {
      const i = teilAn(p, 0.95);
      if (i >= 0 && darfUmlegen(g, m.teile[i]!.art)) {
        set({ umgelegt: input.umgelegt.includes(i) ? input.umgelegt.filter((x) => x !== i) : [...input.umgelegt, i] });
      }
      return;
    }
    // bauen
    if (wahlLeiste !== null) {
      const art = leiste[wahlLeiste]!.art;
      const mitte: Pkt = [Math.round(p[0]), Math.round(p[1])];
      const a = ankerFuerMitte(art, mitte, dreh);
      const platz = { x: a[0], y: a[1], dreh };
      if (!frei(art, platz)) { setHinweis("Dort ist kein Platz. Tippe auf einen anderen Punkt im Raster."); return; }
      setzeTeil(wahlLeiste, platz);
      setAuswahl({ art: "teil", i: nFest + wahlLeiste });
      setWahlLeiste(null);
      setDreh(0);
      setHinweis("");
      return;
    }
    const kl = klemmeAn(p);
    if (kl) {
      if (wartet && wartet[0] === kl[0] && wartet[1] === kl[1]) { setWartet(null); setHinweis(""); return; }
      if (wartet) { verbinde(wartet, kl); setWartet(null); setAuswahl(null); return; }
      setWartet(kl); setAuswahl(null);
      setHinweis("Tippe jetzt auf die zweite Klemme.");
      return;
    }
    setWartet(null);
    const i = teilAn(p);
    if (i >= 0) {
      setAuswahl({ art: "teil", i }); setHinweis("");
      if (i >= nFest) drag.current = { i, von: p, bewegt: false };
      return;
    }
    const k = drahtAn(p);
    if (k >= 0) { setAuswahl({ art: "draht", k }); setHinweis(""); return; }
    setAuswahl(null); setHinweis("");
  };
  const onMove = (ev: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = zuGitter(ev);
    if (!p) return;
    if (!d.bewegt && Math.hypot(p[0] - d.von[0], p[1] - d.von[1]) < 0.4) return;
    d.bewegt = true;
    setDragZiel([Math.round(p[0]), Math.round(p[1])]);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    const ziel = dragZiel;
    setDragZiel(null);
    if (!d || !d.bewegt || !ziel) return;
    const t = m.teile[d.i]!;
    const a = ankerFuerMitte(t.art, ziel, t.dreh);
    const platz = { x: a[0], y: a[1], dreh: t.dreh };
    if (frei(t.art, platz, d.i)) setzeTeil(d.i - nFest, platz);
    else setHinweis("Dort ist kein Platz.");
  };

  const drehen = () => {
    const neu = (v: Dreh): Dreh => ((v + 90) % 360) as Dreh;
    if (auswahl?.art === "teil" && auswahl.i >= nFest) {
      const t = m.teile[auswahl.i]!;
      const nd = neu(t.dreh), c = koerperMitte(t.art, t), a = ankerFuerMitte(t.art, c, nd);
      const platz = { x: a[0], y: a[1], dreh: nd };
      if (frei(t.art, platz, auswahl.i)) setzeTeil(auswahl.i - nFest, platz); else setHinweis("Gedreht ist kein Platz.");
    } else setDreh(neu(dreh));
  };
  const entfernen = () => {
    if (auswahl?.art === "teil" && auswahl.i >= nFest) { setzeTeil(auswahl.i - nFest, null); setAuswahl(null); }
    else if (auswahl?.art === "draht") { set({ drahte: input.drahte.filter((_, k) => k !== auswahl.k) }); setAuswahl(null); }
  };

  const wahlSet = new Set(input.wahl.filter((x) => x >= 0));
  const keine = input.wahl.includes(-1);

  // ---- Zeichnen
  const zeichneTeil = (i: number) => {
    const t = m.teile[i]!;
    if (!t.gesetzt) return null;
    const mid = koerperMitte(t.art, t);
    const vertikal = t.dreh === 90 || t.dreh === 270;
    const hell = glut && (t.art === "lampe" || t.art === "led" || t.art === "motor") ? e.hell[i]! : 0;
    const waehlbar = editierbar && ((modus === "lesen" && (t.art === "lampe" || t.art === "led" || t.art === "motor")) || (modus === "stellen" && darfUmlegen(g, t.art)));
    const gewaehlt = (modus === "lesen" && wahlSet.has(i)) || (modus === "stellen" && eff.umgelegt.includes(i));
    const sel = auswahl?.art === "teil" && auswahl.i === i;
    const zeigeDrag = dragZiel && drag.current?.i === i;
    const namePos: Pkt = vertikal ? [px(mid[0]) - 0.78 * SC, py(mid[1])] : [px(mid[0]), py(mid[1]) + (t.art === "wechsler" ? 1.15 : 0.72) * SC];
    return (
      <g key={"t" + i} className={"sp-teil" + (sel ? " gewaehlt" : "") + (waehlbar ? " tippbar" : "") + (gewaehlt ? " umgelegt" : "") + (zeigeDrag ? " zieht" : "")}
        role={waehlbar ? "button" : undefined} tabIndex={waehlbar ? 0 : undefined} aria-pressed={waehlbar ? gewaehlt : undefined}
        aria-label={waehlbar ? `${teilLabel(t.art, t.name)}${gewaehlt ? (modus === "lesen" ? ", leuchtet (deine Vermutung)" : ", umgelegt") : ""}` : undefined}
        onKeyDown={waehlbar ? (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleTaste(i); } } : undefined}>
        {t.art !== "knoten" && <g transform={`translate(${px(t.x)} ${py(t.y)}) rotate(${t.dreh})`}><Schaltzeichen art={t.art} dreh={t.dreh} z={{ zu: z.zu[i], weg: z.weg[i], hell }} /></g>}
        {t.art === "knoten" && <circle className="sp-knoten" cx={px(t.x)} cy={py(t.y)} r={6.5} />}
        {(sel || gewaehlt) && t.art !== "knoten" && <circle className={"sp-ring" + (gewaehlt ? " vermutung" : "")} cx={px(mid[0])} cy={py(mid[1])} r={0.8 * SC} />}
        {waehlbar && <circle className="sp-treffer" cx={px(mid[0])} cy={py(mid[1])} r={0.95 * SC} />}
        {t.name && t.art !== "knoten" ? <TeilName name={t.name} x={namePos[0]} y={namePos[1]} /> : null}
      </g>
    );
  };
  const toggleTaste = (i: number) => {
    if (!editierbar) return;
    if (modus === "lesen") { const w = input.wahl.filter((x) => x >= 0); set({ wahl: w.includes(i) ? w.filter((x) => x !== i) : [...w, i] }); }
    else if (modus === "stellen") set({ umgelegt: input.umgelegt.includes(i) ? input.umgelegt.filter((x) => x !== i) : [...input.umgelegt, i] });
  };

  // Verbindungsstellen, an denen mindestens drei Leitungsenden zusammenlaufen, bekommen einen Punkt
  const enden = new Map<string, number>();
  m.drahte.forEach((d) => { for (const [i, k] of [[d[0], d[1]], [d[2], d[3]]] as const) enden.set(`${i}.${k}`, (enden.get(`${i}.${k}`) ?? 0) + 1); });
  const draehteAnzeige = [...(aufbau.drahte ?? []).map((d, k) => ({ d, k: -1 - k })), ...input.drahte.map((d, k) => ({ d, k }))].filter(({ d }) => m.teile[d[0]]?.gesetzt && m.teile[d[2]]?.gesetzt);

  const beschr = modus === "lesen" ? "Schaltplan: Tippe die Lampen an, die leuchten." : modus === "stellen" ? "Schaltplan: Schalter umlegen und Lampen herausdrehen." : modus === "bauen" ? "Schaltplan bauen." : "Schaltplan.";
  const standardHinweis = modus === "bauen"
    ? (wahlLeiste !== null ? `Tippe auf einen Punkt im Raster, um ${teilLabel(leiste[wahlLeiste]!.art, leiste[wahlLeiste]!.name)} zu setzen.` : wartet ? "Tippe jetzt auf die zweite Klemme." : "Wähle ein Bauteil in der Leiste. Verbinde zwei Klemmen, indem du erst die eine und dann die andere antippst.")
    : modus === "lesen" ? "Tippe die Lampen an, die leuchten." : modus === "stellen" ? "Tippe auf Schalter, um sie umzulegen, und auf Lampen, um sie herauszudrehen." : "";

  return (
    <div className={"ct-schalt" + (gap ? markClass(view) : "")} data-gap={gap && view.index >= 0 ? view.index : undefined}>
      <svg ref={svgRef} className={"ct-svg sp-svg" + (editierbar ? " editierbar" : "") + (fehler ? " is-error" : "")} viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: Math.min(W * 1.5, 760) }}
        role="group" aria-label={beschr}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; setDragZiel(null); }}>
        <rect className="sp-flaeche" x={0} y={0} width={W} height={H} rx={8} />
        {modus === "bauen" && Array.from({ length: B * Hh }, (_, n) => <circle key={"g" + n} className="sp-gitter" cx={px(n % B)} cy={py(Math.floor(n / B))} r={2.2} />)}
        {draehteAnzeige.map(({ d, k }, n) => {
          const pfad = drahtGitter(d).map((q) => `${px(q[0])},${py(q[1])}`).join(" ");
          const sel = auswahl?.art === "draht" && auswahl.k === k;
          return (
            <g key={"d" + n} className={"sp-draht-g" + (sel ? " gewaehlt" : "")}>
              <polyline className="sp-draht" points={pfad} />
              {editierbar && k >= 0 && <polyline className="sp-draht-treffer" points={pfad} />}
            </g>
          );
        })}
        {m.teile.map((_, i) => zeichneTeil(i))}
        {m.teile.flatMap((t, i) => {
          if (!t.gesetzt || t.art === "knoten") return [];
          return klemmenPunkte(t.art, t).map((q, k) => {
            const verbunden = enden.has(`${i}.${k}`);
            const hier = wartet && wartet[0] === i && wartet[1] === k;
            const viele = (enden.get(`${i}.${k}`) ?? 0) >= 3;
            return (
              <g key={`k${i}.${k}`} className="sp-klemme-g">
                {modus === "bauen" && editierbar && <circle className="sp-klemme-hof" cx={px(q[0])} cy={py(q[1])} r={13} />}
                <circle className={"sp-klemme" + (verbunden ? " verbunden" : " frei") + (hier ? " wartet" : "") + (viele ? " viele" : "")} cx={px(q[0])} cy={py(q[1])} r={viele ? 6 : 4.8} />
              </g>
            );
          });
        })}
        {dragZiel && drag.current && (() => { const t = m.teile[drag.current.i]!; const a = ankerFuerMitte(t.art, dragZiel, t.dreh); return klemmenPunkte(t.art, { x: a[0], y: a[1], dreh: t.dreh }).map((q, k) => <circle key={"dz" + k} className="sp-geist" cx={px(q[0])} cy={py(q[1])} r={9} />); })()}
        {(() => {
          const gezaehlt = new Map<number, number>();
          return (aufbau.marken ?? []).map((mk, n) => {
            const t = m.teile[mk.teil];
            if (!t) return null;
            const k = gezaehlt.get(mk.teil) ?? 0, anzahl = markenJeTeil.get(mk.teil) ?? 1;
            gezaehlt.set(mk.teil, k + 1);
            const mid = koerperMitte(t.art, t);
            const vertikal = t.dreh === 90 || t.dreh === 270;
            // senkrecht: rechts vom Teil, Zeilen um die Mitte verteilt; waagerecht: über dem Teil, die erste Marke am nächsten
            return <MarkenText key={"m" + n} symbol={mk.symbol} wert={mk.wert} size={20} x={vertikal ? px(mid[0]) + 1.55 * SC : px(mid[0])} y={vertikal ? py(mid[1]) + (k - (anzahl - 1) / 2) * 26 : py(mid[1]) - 0.8 * SC - k * 26 - MARKE_RAND * 0} />;
          });
        })()}
      </svg>

      {modus === "bauen" && editierbar && (
        <div className="pb-leiste sp-leiste" role="group" aria-label="Bauteile">
          {leiste.map((t, j) => {
            const gesetzt = !!input.teile[j];
            const gew = wahlLeiste === j || (auswahl?.art === "teil" && auswahl.i === nFest + j);
            return (
              <button key={j} type="button" className={"pb-chip sp-chip" + (gew ? " gewaehlt" : "") + (gesetzt ? " fertig" : "")} aria-pressed={gew}
                aria-label={`${teilLabel(t.art, t.name)}${gesetzt ? ", schon gesetzt" : ""}`}
                onClick={() => {
                  view.activate();
                  if (gesetzt) { setAuswahl({ art: "teil", i: nFest + j }); setWahlLeiste(null); setWartet(null); return; }
                  setWahlLeiste(wahlLeiste === j ? null : j); setAuswahl(null); setWartet(null);
                }}>
                <LeistenSymbol art={t.art} />
                <span className="sp-chip-text">{t.name ? <FormulaStatic latex={nameMath(t.name).slice(1, -1)} fallback={t.name} /> : ARTWORT[t.art]}</span>
              </button>
            );
          })}
        </div>
      )}
      {modus === "bauen" && editierbar && (
        <div className="pb-leiste sp-werkzeug" role="group" aria-label="Werkzeuge">
          <button type="button" className="pb-chip" onClick={drehen} disabled={!(wahlLeiste !== null || (auswahl?.art === "teil" && auswahl.i >= nFest))} aria-label="Bauteil drehen"><RotateCw size={18} aria-hidden="true" /><span>Drehen</span></button>
          <button type="button" className="pb-chip" onClick={entfernen} disabled={!((auswahl?.art === "teil" && auswahl.i >= nFest) || auswahl?.art === "draht")} aria-label={auswahl?.art === "draht" ? "Leitung löschen" : "Bauteil entfernen"}><Trash2 size={18} aria-hidden="true" /><span>{auswahl?.art === "draht" ? "Leitung löschen" : "Entfernen"}</span></button>
          <button type="button" className="pb-chip" disabled={!wartet && wahlLeiste === null} onClick={() => { setWartet(null); setWahlLeiste(null); setHinweis(""); }} aria-label="Abbrechen"><X size={18} aria-hidden="true" /><span>Abbrechen</span></button>
        </div>
      )}
      {modus === "lesen" && editierbar && (
        <div className="pb-leiste" role="group" aria-label="Antwort">
          <button type="button" className={"pb-chip" + (keine ? " gewaehlt" : "")} aria-pressed={keine} onClick={() => set({ wahl: keine ? [] : [-1] })}>Keine Lampe leuchtet</button>
        </div>
      )}
      {gap && (hinweis || standardHinweis) && editierbar && <p className="ze-hinweis" aria-live="polite">{hinweis || standardHinweis}</p>}
      {gap && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
    </div>
  );
}
