// Selbsttest der schlanken Physik-Formate (rechenformate.ts, begriffsformate.ts, kernformate.ts): alle Beispiele mit vielen Zufallswürfen
// (Musterlösung aller Lücken richtig, Auswahl ohne doppelte Optionen), Texte ohne Gedankenstriche und ohne Schrägstrich in gesetzten
// Formeln, Zahlen unabhängig nachgerechnet, falsche Eingaben des Aufrufs werfen.
import { checkGap, collectGaps, solutionInput } from "../check";
import { KLEIN_BAUER } from "../../ui/physikSamplesKlein";
import { messKennzahlen, schaetzen, umrechnenErgebnis, umrechnenKette, einheitenCheck, zehnerpotenzVorsatz } from "./rechenformate";
import { entscheidungsmatrix, matrixWerte } from "./begriffsformate";
import { HC_EV_NM, bahnErgebnis, bewegungsart, linie, maximumLage, nuklidTex, tochter, topfEnergie, uebergang } from "./kernformate";
import type { NumberGap } from "../types";

type Fail = (where: string, message: string) => void;
const lcg = (seed: number) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
const nah = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.max(Math.abs(b), 1e-12);

/** alle Zeichenketten eines Werts (ohne Schlüssel) */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

export function runKleinformateSelftest(fail: Fail) {
  // 1. alle Beispiele mit vielen Würfen
  for (const b of KLEIN_BAUER) {
    const wo = `Format ${b.format}: ${b.name}`;
    for (let seed = 1; seed <= 12; seed++) {
      let a;
      try { a = b.build(lcg(seed)); } catch (e) { fail(wo, `Wurf ${seed}: ${(e as Error).message}`); continue; }
      if (!a.steps.length) fail(wo, "keine Schritte");
      for (const st of a.steps) {
        const gaps = collectGaps(st);
        if (!gaps.length) fail(wo, `Schritt „${st.instruction}“ ohne Lücke`);
        for (const gap of gaps) {
          if (checkGap(gap, solutionInput(gap)).status !== "ok") fail(wo, `Schritt „${st.instruction}“: Musterlösung nicht richtig (Wurf ${seed})`);
        }
        for (const c of st.content) {
          if (c.t === "choice" && new Set(c.options).size !== c.options.length) fail(wo, `Auswahl „${st.instruction}“ mit doppelten Optionen`);
          if (c.t === "sort" && new Set(c.items).size !== c.items.length) fail(wo, `Sortieren „${st.instruction}“ mit doppelten Karten`);
          if (c.t === "match" && new Set(c.right).size !== c.right.length) fail(wo, `Zuordnen „${st.instruction}“ mit doppelten rechten Einträgen`);
        }
        if (!st.hint.trim() || !st.explanation.trim()) fail(wo, `Schritt „${st.instruction}“ ohne Hinweis oder Erklärung`);
      }
      if (seed === 1) for (const t of strings([a.intro, a.steps])) {
        if (/[—–]/.test(t)) fail(wo, `Gedankenstrich in „${t}“`);
        if ((t.match(/\$/g) ?? []).length % 2) fail(wo, `ungerade Zahl Dollarzeichen in „${t}“`);
        for (const m of t.matchAll(/\$([^$]*)\$/g)) if (m[1].includes("/")) fail(wo, `Schrägstrich in gesetzter Formel: ${m[0]}`);
        if (/\bverbraucht|Verlust|Lichtenergie|Wärmeenergie/.test(t)) fail(wo, `Fachsprache: „${t}“`);
      }
    }
  }

  // 2. Umrechnen
  {
    const w = "einheit-umrechnen";
    if (!nah(umrechnenErgebnis({ wert: 72, von: "km/h", nach: "m/s" }), 20)) fail(w, "72 km/h sind 20 m/s");
    if (!nah(umrechnenErgebnis({ wert: 2.5, von: "g/cm³", nach: "kg/m³" }), 2500)) fail(w, "2,5 g/cm³ sind 2500 kg/m³");
    if (!nah(umrechnenErgebnis({ wert: 350, von: "mm²", nach: "m²" }), 0.00035)) fail(w, "350 mm² sind 0,00035 m²");
    const wirft = (f: () => unknown) => { try { f(); return false; } catch { return true; } };
    if (!wirft(() => umrechnenErgebnis({ wert: 1, von: "m", nach: "s" }))) fail(w, "m in s müsste werfen");
    const basis = { stufe: 2 as const, wert: 72, von: "km/h", nach: "m/s" };
    if (!wirft(() => umrechnenKette({ ...basis, kette: [{ zaehler: "1000 m", nenner: "1 km" }] }))) fail(w, "unvollständige Kette müsste werfen");
    if (!wirft(() => umrechnenKette({ ...basis, kette: [{ zaehler: "100 m", nenner: "1 km" }, { zaehler: "1 h", nenner: "3600 s" }] }))) fail(w, "Bruch ungleich 1 müsste werfen");
    if (umrechnenKette({ ...basis, kette: [{ zaehler: "1000 m", nenner: "1 km" }, { zaehler: "1 h", nenner: "3600 s" }] }).includes("/")) fail(w, "Kette mit Schrägstrich");
    // Zehnerpotenz
    const sch = zehnerpotenzVorsatz({ art: "schreibweise", wert: 0.00025, einheit: "A", vorsatz: "µ" }, lcg(1));
    const g = collectGaps(sch.steps[0]) as NumberGap[];
    if (g[0].answer !== 2.5 || g[1].answer !== -4) fail("zehnerpotenz-vorsatz", `0,00025 gibt ${g[0].answer} · 10^${g[1].answer}`);
    if ((collectGaps(sch.steps[1])[0] as { answer: number }).answer !== 250) fail("zehnerpotenz-vorsatz", "250 µA erwartet");
    if (!wirft(() => zehnerpotenzVorsatz({ art: "vergleich", werte: [{ wert: 1, einheit: "mA" }, { wert: 0.001, einheit: "A" }] }, lcg(1)))) fail("zehnerpotenz-vorsatz", "gleiche Werte müssten werfen");
    // Einheiten-Probe
    if (!wirft(() => einheitenCheck({ art: "formel", frage: "?", gesucht: "m/s", kandidaten: [{ gleichung: "v = s : t", einheit: "m/s" }, { gleichung: "v = a · t", einheit: "m/s" }] }, lcg(1)))) fail("einheiten-check", "zwei passende Formeln müssten werfen");
    if (!wirft(() => einheitenCheck({ art: "einheit", frage: "?", ausdruck: "N·m", ergebnis: "J", falsche: ["J"] }, lcg(1)))) fail("einheiten-check", "gleichwertige falsche Antwort müsste werfen");
    if (!wirft(() => einheitenCheck({ art: "einheit", frage: "?", ausdruck: "N·m", ergebnis: "W", falsche: ["N"] }, lcg(1)))) fail("einheiten-check", "falsches Ergebnis müsste werfen");
  }

  // 3. Schätzen: Bereich genau von Wert/3 bis 3·Wert
  {
    const w = "schaetzen";
    const a = schaetzen({ stufe: 3, frage: "?", wert: 60, einheit: "W", vergleich: "x" }, lcg(1));
    const gap = collectGaps(a.steps[0])[0] as NumberGap;
    const ok = (x: number) => checkGap(gap, { kind: "number", text: String(x).replace(".", ",") }).status === "ok";
    for (const [x, soll] of [[20, true], [180, true], [60, true], [19, false], [181, false], [600, false], [6, false]] as const) if (ok(x) !== soll) fail(w, `${x} W: ${ok(x) ? "angenommen" : "abgelehnt"}, erwartet ${soll ? "angenommen" : "abgelehnt"}`);
    const s1 = schaetzen({ stufe: 1, frage: "?", wert: 100, einheit: "g", vergleich: "x" }, lcg(1));
    const ch = s1.steps[0].content[0];
    if (ch.t !== "choice" || !ch.options[ch.answer[0]].includes("10^{2}")) fail(w, "Größenordnung von 100 g ist 10²");
  }

  // 4. Messunsicherheit
  {
    const w = "messunsicherheit";
    const k = messKennzahlen([2.41, 2.55, 2.48, 2.44, 2.5]);
    if (!nah(k.mittel, 2.476, 1e-9) || !nah(k.spann, 0.14, 1e-9) || !nah(k.u1, 0.07, 1e-9) || k.dez !== 2 || k.x1 !== 2.48) fail(w, `Kennzahlen ${JSON.stringify(k)}`);
  }

  // 5. Matrix
  {
    const w = "entscheidungsmatrix";
    const spec = { aufgabe: "?", kriterien: [{ name: "a", gewicht: 2 }, { name: "b", gewicht: 3 }], optionen: [{ name: "X", noten: [4, 4] }, { name: "Y", noten: [2, 3] }, { name: "Z", noten: [5, 2] }] };
    const v = matrixWerte(spec);
    if (v.join() !== "20,13,16") fail(w, `Nutzwerte ${v.join()}`);
    try { entscheidungsmatrix({ ...spec, optionen: [spec.optionen[0], { name: "W", noten: [4, 4] }] }, lcg(1)); fail(w, "Gleichstand müsste werfen"); } catch { /* richtig */ }
  }

  // 6. Kern, Atom, Wellen, Bewegung
  {
    const w = "zerfall-nuklid";
    const U = { A: 238, Z: 92 };
    const arten = { alpha: [234, 90], "beta-": [238, 93], "beta+": [238, 91], gamma: [238, 92] } as const;
    for (const [art, [A, Z]] of Object.entries(arten)) { const t = tochter(U, art as keyof typeof arten); if (t.A !== A || t.Z !== Z) fail(w, `${art}: ${t.A}/${t.Z}, erwartet ${A}/${Z}`); }
    let k = U;
    for (const art of ["alpha", "beta-", "beta-", "alpha", "alpha", "alpha"] as const) k = tochter(k, art);
    if (k.A !== 222 || k.Z !== 86) fail(w, `Reihe endet bei ${k.A}/${k.Z}, erwartet Radon 222`);
    if (!nuklidTex(k).includes("Rn") || nuklidTex(k).includes("/")) fail(w, "Nuklid gesetzt");

    const e = "energieniveau";
    if (!nah(HC_EV_NM, 1239.84, 1e-5)) fail(e, `hc = ${HC_EV_NM}`);
    const u = uebergang({ niveaus: [-13.6, -3.4, -1.51, -0.85], von: 3, nach: 2 });
    if (!nah(u.dE, 1.89, 1e-9) || !u.emission || Math.abs(u.lambda - 656) > 1) fail(e, `3 nach 2: ${JSON.stringify(u)}`);
    const lyman = uebergang({ niveaus: [-13.6, -3.4], von: 2, nach: 1 });
    if (Math.abs(lyman.lambda - 121.6) > 0.5) fail(e, `Lyman alpha ${lyman.lambda} nm`);
    const absorp = uebergang({ niveaus: [-13.6, -3.4], von: 1, nach: 2 });
    if (absorp.emission) fail(e, "Aufwärtssprung ist keine Emission");

    const s = "spektrum";
    const balmer = [3, 4, 5, 6].map((n) => linie(2, n));
    for (const [got, soll] of balmer.map((x, i) => [x, [656, 486, 434, 410][i]] as const)) if (Math.abs(got - soll) > 1.5) fail(s, `Balmer ${got} nm, erwartet ${soll} nm`);

    const b = "bewegungsbild";
    if (bewegungsart([0, 12, 24, 36, 48]) !== "gleichförmig" || bewegungsart([0, 2, 8, 18, 32]) !== "beschleunigt" || bewegungsart([0, 18, 32, 42, 48]) !== "verzögert") fail(b, "Bewegungsart falsch erkannt");
    try { bewegungsart([0, 5, 3, 9, 12]); fail(b, "Rückwärts müsste werfen"); } catch { /* richtig */ }

    const bk = "bahnkurve";
    const r = bahnErgebnis({ art: "b-feld", teilchen: "Elektron", v: { wert: 2e7, einheit: "m/s" }, B: { wert: 1, einheit: "mT" } });
    if (!nah(r.wert, (9.109e-31 * 2e7) / (1.602e-19 * 1e-3), 2e-3)) fail(bk, `Radius ${r.wert} m`);
    const wurf = bahnErgebnis({ art: "wurf", v0: { wert: 4, einheit: "m/s" }, h: { wert: 1.25, einheit: "m" } });
    if (!nah(wurf.wert, 4 * Math.sqrt(2 * 1.25 / 9.81), 1e-4)) fail(bk, `Wurfweite ${wurf.wert} m`);
    const y = bahnErgebnis({ art: "e-feld", teilchen: "Elektron", U: { wert: 100, einheit: "V" }, d: { wert: 2, einheit: "cm" }, v0: { wert: 2e7, einheit: "m/s" }, l: { wert: 5, einheit: "cm" } });
    if (!nah(y.wert, 0.5 * (1.602e-19 * 100) / (9.109e-31 * 0.02) * (0.05 / 2e7) ** 2, 3e-3)) fail(bk, `Ablenkung ${y.wert} m`);

    const i = "interferenz-ordnungen";
    if (Math.abs(maximumLage({ stufe: 2, lambda: 600, g: 100, e: 2 }, 2) - 24) > 0.01) fail(i, "2. Maximum bei 600 nm, g = 100 µm, e = 2 m liegt bei 24 mm");

    const p = "potenzialtopf-zustand";
    if (Math.abs(topfEnergie(1, 1) - 0.376) > 0.001 || !nah(topfEnergie(1, 3), 9 * topfEnergie(1, 1), 1e-5)) fail(p, `E_1 ${topfEnergie(1, 1)} eV, E_3 ${topfEnergie(1, 3)} eV`);
  }
}
