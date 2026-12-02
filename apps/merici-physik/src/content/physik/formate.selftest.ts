// Selbsttest der Formate „skala-ablesen“, „steigung-flaeche“ und „diagramm-umwandeln“ (Generatoren skala.ts, steigungFlaeche.ts,
// diagrammUmwandeln.ts) und der Ursprungsgeraden (CurveGap.throughOrigin) sowie des Streckenzugs (CurveGap poly linear):
// Musterlösungen richtig, Toleranz = halber Skalenteil, Zahlen unabhängig nachgerechnet, falsche Eingaben mit eigener Rückmeldung,
// Texte ohne Gedankenstriche und ohne Schrägstrich in gesetzten Einheiten und Achsenbeschriftungen.
import { checkGap, collectGaps, solutionInput } from "../check";
import { parseUnit } from "@schule/luecken/src/content/si";
import { SF_SPECS, SKALA_SPECS, UMWANDELN_SPECS } from "../../ui/physikSamples";
import { skalaAblesen, type SkalaSpec } from "./skala";
import { steigungFlaeche } from "./steigungFlaeche";
import { diagrammUmwandeln, type UmwandelPaar } from "./diagrammUmwandeln";
import { runKleinformateSelftest } from "./klein.selftest";
import { runLadungSelftest } from "./ladung.selftest";
import { runElektronenkreisSelftest } from "./elektronenkreis.selftest";
import { runSankeySelftest } from "./sankey.selftest";
import { deZahl, messwert, noniusLesen, oszillogramm, periodendauer, skalenteil, striche } from "./skalaGeo";
import { gleichungMath } from "./formelLatex";
import { texZahl, zahlText, zg } from "./formatkit";
import type { Content, CurveGap, GapInput, GroesseGap, NumberGap, Step } from "../types";

type Fail = (where: string, message: string) => void;
const lcg = (seed: number) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
const alleNodes = (steps: Step[], intro: Content[] = []): Content[] => [...intro, ...steps.flatMap((s) => s.content)];

/** Texte einer Aufgabe: Anweisungen, Hinweise, Erklärungen, Antwortoptionen und Rückmeldungen */
function texte(steps: Step[], intro: Content[]): string[] {
  const out: string[] = [];
  for (const st of steps) out.push(st.instruction, st.hint, st.explanation);
  for (const c of alleNodes(steps, intro)) {
    if (c.t === "text") out.push(...c.parts.filter((p): p is string => typeof p === "string"));
    if (c.t === "choice") out.push(...c.options, ...(c.mistakes ?? []).map((m) => m.message));
    if (c.t === "skala" && c.caption) out.push(c.caption);
  }
  return out;
}

function pruefeTexte(wo: string, steps: Step[], intro: Content[], fail: Fail) {
  for (const t of texte(steps, intro)) {
    if (/[—–]/.test(t)) fail(wo, `Gedankenstrich in „${t}“`);
    for (const m of t.matchAll(/\$([^$]*)\$/g)) if (m[1].includes("/")) fail(wo, `Schrägstrich in gesetzter Formel: ${m[0]}`);
  }
  for (const c of alleNodes(steps, intro)) if (c.t === "coord") {
    for (const lab of [c.xLabel, c.yLabel]) if (lab !== undefined && lab !== "" && (lab.includes("/") || !lab.includes("$"))) fail(wo, `Achsenbeschriftung „${lab}“ ohne gesetztes Zeichen oder mit Schrägstrich`);
  }
}

export function runPhysikFormateSelftest(fail: Fail) {
  ursprungsgerade(fail);
  streckenzug(fail);
  geometrie(fail);
  skala(fail);
  steigungFlaecheTest(fail);
  umwandeln(fail);
  formelsatz(fail);
  runKleinformateSelftest(fail);
  runLadungSelftest(fail);
  runElektronenkreisSelftest(fail);
  runSankeySelftest(fail);
}

// ---------------------------------------------------------------------------
// Formelsatz und Zahlen

function formelsatz(fail: Fail) {
  const w = "Formelsatz";
  // Hochzahl nach dem Bruchstrich bleibt im Nenner: h/t² ist h durch t², nicht (h/t)²
  const gleichungen: [string, string][] = [
    ["g = 2·h/t²", "\\frac{h}{t^{2}}"],
    ["F = m·r/v²", "\\frac{r}{v^{2}}"],
    ["U = W/q", "\\frac{W}{q}"],
    ["a = (v₂ − v₁)/t", "\\frac{v_{2}-v_{1}}{t}"],
  ];
  for (const [eingabe, teil] of gleichungen) {
    const tex = gleichungMath(eingabe);
    if (!tex.includes(teil)) fail(w, `gleichungMath(${eingabe}) gibt ${tex}, erwartet ${teil}`);
  }
  if (gleichungMath("P = U·I").includes("\\frac")) fail(w, `gleichungMath(P = U·I) baut einen Bruch: ${gleichungMath("P = U·I")}`);
  // Tausendertrenner in gesetzter Größe als \,, sonst schluckt TeX das Leerzeichen und zeigt „10000“
  const g = zg(10000, "m");
  if (!g.includes("10\\,000")) fail(w, `zg(10000, m) gibt ${g}, erwartet „10\\,000“`);
  if (/ /.test(g.slice(1, -1))) fail(w, `zg(10000, m) enthält ein gewöhnliches Leerzeichen: ${g}`);
  if (texZahl(10000) !== "10\\,000") fail(w, `texZahl(10000) gibt ${texZahl(10000)}, erwartet „10\\,000“`);
  // Zahlen: Tausender-Abstand und typografisches Minus ab fünf Zeichen, darunter wie bisher, nie Exponentenform
  const zahlen: [number, number, string][] = [
    [10000, 4, "10 000"],
    [-4500, 4, "−4 500"],
    [3600, 4, "3600"],
    [0.5, 4, "0,5"],
    [-12, 4, "-12"],
    [0.0001234, 4, "0,0001234"],
  ];
  for (const [n, stellen, soll] of zahlen) {
    const got = zahlText(n, stellen);
    if (got !== soll) fail(w, `zahlText(${n}, ${stellen}) gibt „${got}“, erwartet „${soll}“`);
    if (/e/i.test(got)) fail(w, `zahlText(${n}) in Exponentenform: ${got}`);
  }
}

// ---------------------------------------------------------------------------
// Ursprungsgerade

function ursprungsgerade(fail: Fail) {
  const w = "Ursprungsgerade";
  const gap: CurveGap = { gap: "curve", kind: "line", answer: { m: 2, b: 0 }, throughOrigin: true };
  const v = (points: [number, number][]) => checkGap(gap, { kind: "curve", points, level: null }) as { status: string; code?: string };
  const code = (points: [number, number][]) => { const r = v(points); return r.status === "ok" ? "ok" : `${r.status}:${r.code ?? ""}`; };
  const faelle: [string, [number, number][], string][] = [
    ["P auf der Geraden", [[2, 4]], "ok"], ["anderer Punkt auf der Geraden", [[3, 6]], "ok"], ["leer", [], "empty:"],
    ["zu steil", [[2, 6]], "error:ursprung.steigung"], ["zu flach", [[4, 4]], "error:ursprung.steigung"], ["fällt statt zu steigen", [[2, -4]], "error:ursprung.vorzeichen"],
    ["P auf der y-Achse", [[0, 3]], "error:ursprung.senkrecht"], ["P im Ursprung", [[0, 0]], "error:ursprung.p-im-ursprung"],
  ];
  for (const [name, points, soll] of faelle) { const got = code(points); if (got !== soll) fail(w, `${name}: ${got}, erwartet ${soll}`); }
  const sol = solutionInput(gap);
  if (sol.kind !== "curve" || sol.points.length !== 1 || checkGap(gap, sol).status !== "ok") fail(w, "Musterlösung hat nicht genau einen Anfasser oder ist nicht richtig");
  // ohne throughOrigin bleibt es bei zwei Anfassern
  const frei: CurveGap = { gap: "curve", kind: "line", answer: { m: 2, b: 0 } };
  const einer = checkGap(frei, { kind: "curve", points: [[2, 4]], level: null });
  if (einer.status !== "remark") fail(w, "Gerade ohne throughOrigin: ein Punkt allein müsste nach dem zweiten Punkt fragen");
  if (checkGap(frei, { kind: "curve", points: [[1, 2], [3, 6]], level: null }).status !== "ok") fail(w, "Gerade ohne throughOrigin: Musterlösung nicht richtig");
}

// ---------------------------------------------------------------------------
// Streckenzug (poly linear)

function streckenzug(fail: Fail) {
  const w = "Streckenzug";
  // Abschnitte: Stufen (Sprünge dazwischen), je zwei Anfasser
  const stufen: CurveGap = {
    gap: "curve", kind: "poly", linear: "abschnitte", xs: [0, 2, 2, 5, 5, 6], answer: { pts: [[0, 4], [2, 4], [2, 0], [5, 0], [5, -2], [6, -2]] }, points: [[0, 4], [2, 4], [2, 0], [5, 0], [5, -2], [6, -2]],
    abschnitte: [{ name: "Abschnitt A", falsch: "Hier fährt das Auto gleichmäßig vorwärts." }, { name: "Abschnitt B" }, { name: "Abschnitt C" }], tolerance: 1e-6,
  };
  const eingabe = (ys: number[]): GapInput => ({ kind: "curve", points: stufen.xs!.map((x, i) => [x!, ys[i]!] as [number, number]), level: null });
  const r = (ys: number[]) => checkGap(stufen, eingabe(ys)) as { status: string; code?: string; message?: string };
  if (r([4, 4, 0, 0, -2, -2]).status !== "ok") fail(w, "abschnitte: Musterlösung nicht richtig");
  const sol = solutionInput(stufen);
  if (sol.kind !== "curve" || sol.points.length !== 6 || checkGap(stufen, sol).status !== "ok") fail(w, "abschnitte: solutionInput nicht richtig");
  const a = r([4, 6, 0, 0, -2, -2]);
  if (a.status !== "error" || a.code !== "verlauf.art" || !a.message?.startsWith("Abschnitt A: Hier fährt")) fail(w, `abschnitte: steigender Abschnitt A müsste die eigene Meldung zu A geben (${a.code}: ${a.message})`);
  const b = r([4, 4, 1, 1, -2, -2]);
  if (b.code !== "verlauf.hoehe" || !b.message?.startsWith("Abschnitt B")) fail(w, `abschnitte: richtige Art, falsche Höhe in B (${b.code}: ${b.message})`);
  const c = r([4, 4, 0, 0, -2, 1]);
  if (c.code !== "verlauf.art" || !c.message?.startsWith("Abschnitt C")) fail(w, `abschnitte: C müsste waagerecht sein (${c.code}: ${c.message})`);
  if ((checkGap(stufen, { kind: "curve", points: [[0, 4], [2, 4]], level: null }) as { status: string }).status !== "remark") fail(w, "abschnitte: zu wenige Punkte müssten nach den übrigen fragen");
  // verbunden: Streckenzug durch alle Punkte
  const zug: CurveGap = { gap: "curve", kind: "poly", linear: "verbunden", xs: [0, 2, 4, 7], answer: { pts: [[0, 1], [2, 5], [4, 5], [7, 2]] }, points: [[0, 1], [2, 5], [4, 5], [7, 2]], tolerance: 1e-6, snapY: 1 };
  const z = (ys: number[]) => checkGap(zug, { kind: "curve", points: zug.xs!.map((x, i) => [x!, ys[i]!] as [number, number]), level: null }) as { status: string; code?: string; message?: string };
  if (z([1, 5, 5, 2]).status !== "ok") fail(w, "verbunden: Musterlösung nicht richtig");
  if (z([1, 5, 3, 2]).code !== "verlauf.art" || !z([1, 5, 3, 2]).message?.startsWith("Abschnitt B")) fail(w, "verbunden: fallender statt waagerechter Abschnitt B nicht erkannt");
  if (z([2, 6, 6, 3]).code !== "verlauf.hoehe") fail(w, "verbunden: alles um 1 zu hoch müsste die Höhe melden");
  // falsche Stelle auf der Zeitachse
  const verschoben = checkGap(zug, { kind: "curve", points: [[0, 1], [3, 5], [4, 5], [7, 2]], level: null }) as { code?: string };
  if (verschoben.code !== "verlauf.stelle") fail(w, "verbunden: Anfasser an falscher Stelle nicht erkannt");
}

// ---------------------------------------------------------------------------
// Geometrie der Messgeräte

function geometrie(fail: Fail) {
  const w = "Skalen";
  for (let k = 0; k <= 400; k++) {
    const wert = k / 10, n = noniusLesen(wert);
    if (Math.abs(n.ganz + n.strich / 10 - wert) > 1e-9 || n.strich < 0 || n.strich > 9) fail(w, `Nonius ${wert}: ${n.ganz} + ${n.strich}/10`);
  }
  const s = striche(-20, 40, 2, 5);
  if (s.length !== 31 || s[0]!.wert !== -20 || s[30]!.wert !== 40 || s.filter((x) => x.art === "gross").map((x) => x.wert).join() !== "-20,-10,0,10,20,30,40") fail(w, "Striche −20 bis 40: Zahlen an den falschen Stellen");
  const osz = { form: "sinus" as const, amplitude: 2, periode: 4, phase: 1 };
  if (Math.abs(oszillogramm(osz, 1)) > 1e-9 || Math.abs(oszillogramm(osz, 2) - 2) > 1e-9 || Math.abs(oszillogramm(osz, 4) + 2) > 1e-9) fail(w, "Oszillogramm: Nullstelle, Hochpunkt oder Tiefpunkt an falscher Stelle");
  for (const form of ["dreieck", "rechteck"] as const) {
    const k = { form, amplitude: 2, periode: 4 };
    const werte = Array.from({ length: 400 }, (_, i) => oszillogramm(k, i / 40));
    if (Math.max(...werte) > 2 + 1e-9 || Math.min(...werte) < -2 - 1e-9 || Math.max(...werte) < 1.9) fail(w, `Oszillogramm ${form}: Scheitelwert nicht ${2}`);
  }
  if (deZahl(-0.25) !== "−0,25") fail(w, "deZahl: Minus und Komma");
}

// ---------------------------------------------------------------------------
// skala-ablesen

function skala(fail: Fail) {
  const arten: SkalaSpec["art"][] = ["zeiger", "thermometer", "messzylinder", "kraftmesser", "lineal", "messschieber", "oszilloskop"];
  for (const art of arten) for (const stufe of [1, 2, 3] as const) for (const eingabe of ["groesse", "zahl"] as const) {
    const name = `Skala ${art}, Stufe ${stufe}, ${eingabe}`;
    for (let seed = 1; seed <= 30; seed++) {
      let a;
      try { a = skalaAblesen({ art, stufe, eingabe }, lcg(seed)); } catch (e) { fail(name, `Wurf ${seed}: ${(e as Error).message}`); continue; }
      const g = a.geraet;
      // Gerät in der Aufgabe, jede Aufgabe lösbar
      if (!alleNodes(a.steps, a.intro).some((c) => c.t === "skala")) fail(name, "kein Gerät in der Aufgabe");
      if (!a.steps.length) fail(name, "keine Schritte");
      for (const st of a.steps) {
        const gaps = collectGaps(st);
        if (!gaps.length) fail(name, `Schritt „${st.instruction}“ ohne Lücke`);
        for (const gap of gaps) if (checkGap(gap, solutionInput(gap)).status !== "ok") fail(name, `Schritt „${st.instruction}“: Musterlösung nicht richtig`);
      }
      pruefeTexte(name, a.steps, a.intro, fail);
      // Wert auf der Skala und nicht am Rand
      if (g.art === "zeiger") { const b = g.bereiche[g.bereich]!; if (!(g.wert > 0.05 * b.max && g.wert < 0.95 * b.max)) fail(name, `Zeiger zu nah am Rand: ${g.wert} von ${b.max}`); }
      if (g.art === "thermometer" && (g.wert <= g.min || g.wert >= g.max || g.wert === 0)) fail(name, `Thermometer: Wert ${g.wert} am Rand oder 0`);
      if (g.art === "messzylinder" && (g.wert <= 0 || g.wert >= g.max)) fail(name, `Messzylinder: Wert ${g.wert}`);
      if (g.art === "kraftmesser" && (g.wert <= 0 || g.wert >= g.max)) fail(name, `Kraftmesser: Wert ${g.wert}`);
      if (g.art === "lineal" && !(g.bis <= g.max && g.von >= 0 && g.bis > g.von)) fail(name, `Lineal: von ${g.von} bis ${g.bis}`);
      if (g.art === "messschieber" && !(g.wert > 0 && g.wert < g.max)) fail(name, `Messschieber: ${g.wert}`);
      if (g.art === "oszilloskop" && !(g.kurve.amplitude > 0 && g.kurve.amplitude < 4 && g.kurve.periode * 2 <= 10)) fail(name, "Oszilloskop: Kurve passt nicht auf den Schirm");
      // Toleranz: halber Skalenteil. Der Wert selbst und beide Nachbarstriche (bei Werten zwischen den Strichen) sind richtig, ein ganzer Skalenteil daneben ist falsch
      if (art !== "messschieber" && art !== "oszilloskop") {
        const teil = skalenteil(g);
        const gap = a.steps.flatMap((st) => collectGaps(st)).filter((x) => "gap" in x && (x.gap === "groesse" || x.gap === "number")).pop();
        if (!gap || !("gap" in gap)) { fail(name, "kein Eingabefeld"); continue; }
        const lesen = (v: number): string => {
          const input: GapInput = gap.gap === "groesse"
            ? { kind: "groesse", value: String(v).replace(".", ","), unit: (gap as GroesseGap).unit }
            : { kind: "number", text: String(v).replace(".", ",") };
          return checkGap(gap, input).status;
        };
        const sollWert = a.wert;
        const unit = gap.gap === "groesse" ? (gap as GroesseGap).unit : (gap as NumberGap).unit;
        if (unit && parseUnit(unit) && g.art !== "lineal" && Math.abs(sollWert - messwert(g)) > 1e-9) fail(name, `Lösung ${sollWert} ≠ Anzeige ${messwert(g)}`);
        if (lesen(sollWert) !== "ok") fail(name, "Lösungswert nicht richtig");
        if (lesen(Number((sollWert + 0.45 * teil).toPrecision(8))) !== "ok") fail(name, `halber Skalenteil nach oben (${0.45 * teil}) wird abgelehnt`);
        if (lesen(Number((sollWert - 0.45 * teil).toPrecision(8))) !== "ok") fail(name, "halber Skalenteil nach unten wird abgelehnt");
        if (lesen(Number((sollWert + 1.2 * teil).toPrecision(8))) === "ok") fail(name, "mehr als ein Skalenteil daneben wird angenommen");
        if (lesen(Number((sollWert - 1.2 * teil).toPrecision(8))) === "ok") fail(name, "mehr als ein Skalenteil darunter wird angenommen");
      }
      // Werte der Stufe 1 liegen genau auf einem Strich
      if (stufe === 1 && (g.art === "thermometer" || g.art === "messzylinder" || g.art === "kraftmesser")) {
        const q = g.wert / g.teil;
        if (Math.abs(q - Math.round(q)) > 1e-6) fail(name, `Stufe 1: Wert ${g.wert} nicht auf einem Strich (Skalenteil ${g.teil})`);
      }
      // Oszilloskop: Periodendauer und Scheitelwert stimmen mit den gesuchten Zahlen überein
      if (g.art === "oszilloskop") {
        const t = a.gesucht.map((x) => x.wert);
        const T = periodendauer(g) * (g.zeit < 1e-4 ? 1e6 : 1e3);
        if (!t.some((x) => Math.abs(x - T) < 1e-6)) fail(name, `Periodendauer ${T} fehlt unter ${t.join(", ")}`);
        if (!t.some((x) => Math.abs(x - g.kurve.amplitude * g.spannung) < 1e-9)) fail(name, "Scheitelwert fehlt");
      }
    }
  }
  // Beispiele
  for (const spec of SKALA_SPECS) if (!spec.art) fail("Skala", "Beispiel ohne Gerät");
}

// ---------------------------------------------------------------------------
// steigung-flaeche

function steigungFlaecheTest(fail: Fail) {
  for (const basis of SF_SPECS) for (const stufe of [1, 2, 3] as const) {
    const spec = { ...basis, stufe };
    const name = `${spec.art === "flaeche" ? "Fläche" : "Steigung"} ${spec.y.name} gegen ${spec.x.name}, Stufe ${stufe}`;
    for (let seed = 1; seed <= 25; seed++) {
      let a;
      try { a = steigungFlaeche(spec, lcg(seed)); } catch (e) { fail(name, `Wurf ${seed}: ${(e as Error).message}`); continue; }
      for (const st of a.steps) {
        const gaps = collectGaps(st);
        if (!gaps.length) fail(name, `Schritt „${st.instruction}“ ohne Lücke`);
        for (const gap of gaps) if (checkGap(gap, solutionInput(gap)).status !== "ok") fail(name, `Schritt „${st.instruction}“: Musterlösung nicht richtig (${"gap" in gap ? gap.gap : gap.t})`);
      }
      pruefeTexte(name, a.steps, a.intro, fail);
      // unabhängig nachgerechnet: Fläche durch feine Summe, Steigung als Quotient, jeweils in der Einheit des Ergebnisses
      const ux = parseUnit(spec.x.einheit)!, uy = parseUnit(spec.y.einheit)!, ur = parseUnit(spec.ergebnis.einheit)!;
      let flaeche = 0;
      const teile: number[] = [];
      for (let i = 0; i + 1 < a.knoten.length; i++) {
        const [x0, y0] = a.knoten[i]!, [x1, y1] = a.knoten[i + 1]!;
        let part = 0;
        for (let k = 0; k < 2000; k++) { const xa = x0 + ((x1 - x0) * k) / 2000, xb = x0 + ((x1 - x0) * (k + 1)) / 2000; part += (xb - xa) * ((y0 + ((y1 - y0) * (xa - x0)) / (x1 - x0)) + (y0 + ((y1 - y0) * (xb - x0)) / (x1 - x0))) / 2; }
        teile.push(spec.art === "flaeche" ? (part * ux.f * uy.f) / ur.f : ((y1 - y0) / (x1 - x0)) * (uy.f / ux.f / ur.f));
        flaeche += part;
      }
      const sollTeile = teile;
      if (a.teile.length !== sollTeile.length || a.teile.some((t, i) => Math.abs(t - sollTeile[i]!) > 1e-6 * Math.max(1, Math.abs(t)))) fail(name, `Teile ${a.teile.join(", ")} statt ${sollTeile.join(", ")}`);
      if (spec.art === "flaeche") {
        if (a.gesamt === null || Math.abs(a.gesamt - sollTeile.reduce((x, y) => x + y, 0)) > 1e-6 * Math.max(1, Math.abs(a.gesamt))) fail(name, "Gesamtfläche stimmt nicht mit der Summe der Teile");
        void flaeche;
        // falsche Eingaben: doppelter Wert, falsche Größe
        const gap = a.steps.flatMap((st) => collectGaps(st)).filter((x) => "gap" in x && x.gap === "groesse").pop() as GroesseGap | undefined;
        if (gap) {
          const falsch = checkGap(gap, { kind: "groesse", value: String(gap.answer * 2).replace(".", ","), unit: gap.unit }).status;
          if (falsch === "ok") fail(name, "doppelte Fläche wird angenommen");
          const andere = parseUnit(gap.unit)!.d.join() !== parseUnit(spec.y.einheit)!.d.join() ? checkGap(gap, { kind: "groesse", value: String(gap.answer).replace(".", ","), unit: spec.y.einheit }).status : "error";
          if (andere === "ok") fail(name, `Einheit ${spec.y.einheit} statt ${gap.unit} wird angenommen`);
        }
      }
      // Diagramm: Knoten innerhalb des Fensters, Achsenbeschriftung gesetzt
      for (const c of alleNodes(a.steps)) if (c.t === "coord") for (const l of c.lines ?? []) for (const [px, py] of l.points) {
        if (px < (c.xMin ?? 0) || px > c.xMax || py < (c.yMin ?? 0) || py > c.yMax) fail(name, `Knoten (${px} | ${py}) außerhalb des Fensters`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// diagramm-umwandeln

function umwandeln(fail: Fail) {
  const paare: UmwandelPaar[] = ["s-v", "v-s", "v-a", "a-v", "phi-u", "q-i"];
  const faelle: { paar: UmwandelPaar; stufe: 1 | 2 | 3; krumm?: boolean }[] = paare.flatMap((paar) => ([1, 2, 3] as const).map((stufe) => ({ paar, stufe })));
  faelle.push({ paar: "v-s", stufe: 1, krumm: true }, { paar: "v-s", stufe: 2, krumm: true }, { paar: "v-s", stufe: 3, krumm: true });
  for (const f of faelle) {
    const name = `Diagramm umwandeln ${f.paar}${f.krumm ? " gekrümmt" : ""}, Stufe ${f.stufe}`;
    for (let seed = 1; seed <= 40; seed++) {
      let a;
      try { a = diagrammUmwandeln(f, lcg(seed)); } catch (e) { fail(name, `Wurf ${seed}: ${(e as Error).message}`); continue; }
      // ableitende Stufe 3 berechnet vor dem Zeichnen die Steigung je Abschnitt (eigener Schritt)
      // Stufe 1 zeigt mindestens zwei verschiedene Abschnittsarten in einem Diagramm
      if (f.stufe === 1 && new Set(a.arten).size < 2) fail(name, `Stufe 1 zeigt nur eine Abschnittsart: ${a.arten.join(", ")}`);
      const mitSteigung = a.zeichnen && !(f.paar === "v-s" || f.paar === "a-v");
      const erwartet = mitSteigung ? 2 : 1;
      if (a.steps.length !== erwartet) fail(name, `${a.steps.length} Schritte, erwartet ${erwartet}`);
      pruefeTexte(name, a.steps, a.intro, fail);
      const st = a.steps[a.steps.length - 1]!;
      const gaps = collectGaps(st);
      const n = a.dauern.length;
      for (const step of a.steps) for (const gap of collectGaps(step)) if (checkGap(gap, solutionInput(gap)).status !== "ok") fail(name, "Musterlösung nicht richtig");
      if (mitSteigung) {
        const steigungsGaps = collectGaps(a.steps[0]!).filter((g): g is GroesseGap => "gap" in g && g.gap === "groesse");
        if (steigungsGaps.length !== n) fail(name, `${steigungsGaps.length} Steigungslücken für ${n} Abschnitte`);
      }
      const quelle = st.content.find((c) => c.t === "coord");
      if (!quelle || quelle.t !== "coord") { fail(name, "kein Quelldiagramm"); continue; }
      if (a.zeichnen) {
        if (gaps.length !== 1 || !("gap" in gaps[0]!) || gaps[0].gap !== "curve" || gaps[0].kind !== "poly" || !gaps[0].linear) { fail(name, "zu zeichnen ist nicht genau ein Streckenzug"); continue; }
        const gap = gaps[0];
        const pts = (gap.answer as { pts: [number, number][] }).pts;
        // unabhängig nachgerechnet aus dem Quelldiagramm
        const ableitend = !(f.paar === "v-s" || f.paar === "a-v");
        const vz = f.paar === "phi-u" ? -1 : 1;
        const lines = quelle.lines ?? [];
        if (ableitend) {
          const zug = lines[0]!.points;
          if (pts.length !== 2 * n || zug.length !== n + 1) { fail(name, "Zahl der Anfasser oder Knoten stimmt nicht"); continue; }
          for (let k = 0; k < n; k++) {
            const rate = (vz * (zug[k + 1]![1] - zug[k]![1])) / (zug[k + 1]![0] - zug[k]![0]);
            if (Math.abs(pts[2 * k]![1] - rate) > 1e-9 || Math.abs(pts[2 * k + 1]![1] - rate) > 1e-9) fail(name, `Abschnitt ${k + 1}: Höhe ${pts[2 * k]![1]} statt ${rate}`);
            if (pts[2 * k]![0] !== zug[k]![0] || pts[2 * k + 1]![0] !== zug[k + 1]![0]) fail(name, `Abschnitt ${k + 1}: Anfasser nicht an den Abschnittsgrenzen`);
          }
        } else {
          if (pts.length !== n + 1 || lines.length !== n) { fail(name, "Zahl der Anfasser oder Stufen stimmt nicht"); continue; }
          // Start steht in der Aufgabe (nur bei Geschwindigkeit ungleich null): die erste Höhe ist die Anfangshöhe
          let y = pts[0]![1];
          for (let k = 0; k < n; k++) {
            const [[ta, r], [tb]] = lines[k]!.points as [[number, number], [number, number]];
            y += r * (tb - ta);
            if (Math.abs(pts[k + 1]![1] - y) > 1e-9) fail(name, `Abschnitt ${k + 1}: Höhe ${pts[k + 1]![1]} statt ${y}`);
          }
        }
        // abschnittsweise Prüfung: eine Höhe verschieben meldet genau den Abschnitt
        for (let h = 0; h < pts.length; h++) {
          const falsch = pts.map(([x, yy], i) => [x, i === h ? yy + gap.snapY! : yy] as [number, number]);
          const r = checkGap(gap, { kind: "curve", points: falsch, level: null }) as { status: string; message?: string };
          if (r.status !== "error") { fail(name, `Anfasser ${h + 1} um einen Schritt verschoben wird angenommen`); continue; }
          const abschnitt = ableitend ? Math.floor(h / 2) : Math.min(h, n - 1);
          const abschnitt2 = ableitend ? abschnitt : Math.max(0, h - 1);
          const gemeldet = /^Abschnitt ([A-Z])/.exec(r.message ?? "")?.[1];
          const erlaubt = [String.fromCharCode(65 + abschnitt), String.fromCharCode(65 + abschnitt2)];
          if (!gemeldet || !erlaubt.includes(gemeldet)) fail(name, `Anfasser ${h + 1}: Meldung „${r.message}“ nennt nicht Abschnitt ${erlaubt.join(" oder ")}`);
        }
        // alles auf null gesetzt ist nur richtig, wenn die Lösung nur aus Nullen besteht
        const nullen = checkGap(gap, { kind: "curve", points: pts.map(([x]) => [x, 0] as [number, number]), level: null }).status;
        if (nullen === "ok" && pts.some(([, yy]) => yy !== 0)) fail(name, "lauter Nullen werden angenommen");
      } else {
        const chs = st.content.filter((c) => c.t === "choice");
        if (chs.length !== n) fail(name, `${chs.length} Auswahlen für ${n} Abschnitte`);
        for (const c of chs) {
          if (c.t !== "choice") continue;
          if (!c.cards || c.cards.length !== c.options.length) fail(name, "Auswahl ohne Kärtchen");
          if (new Set(c.options).size !== c.options.length) fail(name, "doppelte Optionen");
          const richtig = c.answer[0]!;
          for (let o = 0; o < c.options.length; o++) {
            const v = checkGap(c, { kind: "choice", indices: [o] }) as { status: string; message?: string };
            if (o === richtig ? v.status !== "ok" : v.status !== "error") fail(name, `Option „${c.options[o]}“: ${v.status}`);
            else if (o !== richtig && !/^Abschnitt [A-Z]: /.test(v.message ?? "")) fail(name, `Rückmeldung ohne Abschnitt: „${v.message}“`);
          }
        }
        // die gewählten Arten passen zur Aufgabe: bei ableitend nie „steigende Gerade“ als richtige Art ohne krumm
        for (const c of chs) if (c.t === "choice" && !f.krumm && (f.paar === "s-v" || f.paar === "v-a" || f.paar === "phi-u" || f.paar === "q-i") && /Gerade/.test(c.options[c.answer[0]!]!)) fail(name, "richtige Art „Gerade“ bei Rate");
      }
    }
  }
  for (const spec of UMWANDELN_SPECS) if (spec.krumm && spec.paar !== "v-s") fail("Diagramm umwandeln", "krumm nur für v-s");
}
