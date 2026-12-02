// Jahrgang 12/13 · Kapitel 9 (Datei c): sigmareg-prognose-deuten, sigmareg-vertraeglichkeit, sigmareg-mehrere-stichproben (9.7).
// Siehe scratchpad q/DESIGN-KAP9.md. Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9c.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, choiceOpts, fml, nf, pick, randInt, rat, retry, rTex, sample, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { binomSigma, roundDec, safeRound } from "./util-k12-k9";
import { dText, dTex, mis, step } from "./util-k12-k9a";
import { balanceOpts, ZROWS, betaText, betaTex, loHiFields, progInt, RULE_SENTENCE, sitOf, zTable, zText, type ProgInt, type Sit, type ZRow } from "./util-k12-k9c";

type Draft = ReturnType<BlockDef["generate"]>;
const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
const ftex = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}");
const fmt = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",");
const zTex = (z: number): string => String(z).replace(".", "{,}");
const rowsOf = (...z: number[]): ZRow[] => z.map((v) => ZROWS.find((r) => r.z === v)!);
const bTx = (b: number): string => betaText(b);
const zSig = (z: number): string => (z === 1 ? "\\sigma" : `${zTex(z)}\\cdot\\sigma`);
const zNum = (z: number, v: string): string => (z === 1 ? v : `${zTex(z)}\\cdot ${v}`);
/** Name des Intervalls: „2σ“ bzw. „1,64σ“ */
const zWord = (z: number): string => (z === 1 ? "1σ" : `${zText(z)}σ`);

/** (n, p)-Situation mit σ > 3 und Prognoseintervall zum Faktor z */
function intSit(rng: Rng, z: number, ns: readonly number[], pMin = 0.1, pMax = 0.9, sMin = 3.4): { s: Sit; pi: ProgInt } {
  return retry(() => {
    const s = sitOf(rng, ns, (n, p) => p >= pMin && p <= pMax && binomSigma(n, p) >= sMin);
    const pi = progInt(s.n, s.p, z);
    return pi && pi.lo >= 2 ? { s, pi } : null;
  });
}
/** p und 1 − p als Text (Dezimalzahl bzw. Bruch bei Zufallsgeräten) */
function pqText(s: Sit): { p: string; q: string } {
  if (s.kind === "dev") { const [a, b] = s.pText.split("/").map(Number); return { p: s.pText, q: `${b - a}/${b}` }; }
  return { p: dText(roundDec(s.p, 2)), q: dText(roundDec(1 - s.p, 2)) };
}
/** zweiter Tipp zu den Rohgrenzen: nur nicht-ganze Rohgrenzen nennen, sonst wären es die Grenzen selbst */
function rawBoundsRetry(pi: ProgInt): string {
  const sg = roundDec(pi.sigma, 2);
  const lo = pi.mu - pi.z * sg, hi = pi.mu + pi.z * sg;
  const nonInt = (x: number): boolean => Math.abs(x - Math.round(x)) > 1e-9;
  const zs = pi.z === 1 ? "" : `${zText(pi.z)} · `;
  const parts: string[] = [];
  if (nonInt(lo)) parts.push(`${dText(pi.mu)} − ${zs}${fmt(sg, 2)} ≈ ${fmt(lo, 2)}`);
  if (nonInt(hi)) parts.push(`${dText(pi.mu)} + ${zs}${fmt(sg, 2)} ≈ ${fmt(hi, 2)}`);
  return parts.length ? `Die Rohgrenzen sind ${parts.join(" und ")}. Welche ganzen Trefferzahlen bleiben?` : `Rechne ${dText(pi.mu)} ± ${zs}${fmt(sg, 2)}.`;
}
function muSigmaLoHi(s: Sit, pi: ProgInt, rule: boolean): ReturnType<typeof step>[] {
  const mu = step("Bestimme den Erwartungswert μ.", [text("μ = ", nf(pi.mu, { unit: s.unit }))], `Setze n = ${s.n} und p = ${s.pText} in μ = n · p ein.`, `μ = ${dText(pi.mu)}`,
    [wl("Erwartungswert", "Erwartungswert einer Binomialverteilung.", `\\mu=n\\cdot p=${s.n}\\cdot ${s.kind === "dev" ? rTex(rat(Number(s.pText.split("/")[0]), Number(s.pText.split("/")[1])), "frac") : dTex(s.p)}=${dTex(pi.mu)}\\,\\text{${s.unit}}`)]);
  const v = roundDec(s.n * s.p * (1 - s.p), 2);
  const sg = { ...step("Bestimme σ. Runde auf Hundertstel.", [text("σ = ", nf(pi.sigma, { round: 2, unit: s.unit, mistakes: [mis(roundDec(s.n * s.p * (1 - s.p), 2), "Das ist die Varianz. Ziehe noch die Wurzel.", "σ ist die Wurzel aus der Varianz.", "Wurzel ziehen.")].filter((m) => roundDec(m.value, 2) !== roundDec(pi.sigma, 2)) }))],
    `Setze n = ${s.n} und p = ${s.pText} in σ = √(n · p · (1 − p)) ein.`, `σ ≈ ${fmt(pi.sigma, 2)}`,
    [wl("Standardabweichung", "Wurzel aus der Varianz.", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}\\approx ${ftex(pi.sigma, 2)}\\,\\text{${s.unit}}`)]),
    hintRetry: `Unter der Wurzel steht ${s.n} · ${pqText(s).p} · ${pqText(s).q}, das ergibt ${fmt(v, 2)}. Daraus ziehst du nun die Wurzel.` };
  void rule;
  return [mu, sg];
}
function loHiStep(s: Sit, pi: ProgInt, instruction: string): ReturnType<typeof step> {
  const raw = (v: number) => ftex(v, 2);
  return { ...step(instruction, [loHiFields(pi, s.unit)], `n = ${s.n}, p = ${s.pText}: Welche ganzen Trefferzahlen bleiben?`, `[${pi.lo}; ${pi.hi}]`,
    [wl("Rohgrenzen", `Das Prognoseintervall reicht von μ − ${pi.z === 1 ? "" : zText(pi.z) + " · "}σ bis μ + ${pi.z === 1 ? "" : zText(pi.z) + " · "}σ.`, aligned([`\\mu-${zSig(pi.z)}&=${dTex(pi.mu)}\\,\\text{${s.unit}}-${zNum(pi.z, ftex(pi.sigma, 2))}\\,\\text{${s.unit}}\\approx ${raw(pi.mu - pi.z * roundDec(pi.sigma, 2))}\\,\\text{${s.unit}}`, `\\mu+${zSig(pi.z)}&=${dTex(pi.mu)}\\,\\text{${s.unit}}+${zNum(pi.z, ftex(pi.sigma, 2))}\\,\\text{${s.unit}}\\approx ${raw(pi.mu + pi.z * roundDec(pi.sigma, 2))}\\,\\text{${s.unit}}`])),
      wl("Ganze Trefferzahlen", "Untere Grenze aufrunden, obere abrunden.", `[\\,${raw(pi.mu - pi.z * roundDec(pi.sigma, 2))};\\ ${raw(pi.mu + pi.z * roundDec(pi.sigma, 2))}\\,]\\;\\Rightarrow\\;[\\,${pi.lo}\\,\\text{${s.unit}};\\ ${pi.hi}\\,\\text{${s.unit}}\\,]`)]),
    hintRetry: rawBoundsRetry(pi) };
}

// ===========================================================================
// sigmareg-prognose-deuten

interface Stm { t: string; msg?: string }
function deutStufe1(rng: Rng): Draft {
  const z = pick(rng, [1, 2, 2, 3]);
  const { s, pi } = intSit(rng, z, [100, 150, 200, 250, 300, 400, 500, 600]);
  const beta = ZROWS.find((r) => r.z === z)!.beta;
  const out = roundDec(100 - beta, 1);
  const goods: Stm[] = [
    { t: `Mit einer Wahrscheinlichkeit von etwa ${bTx(beta)} liegt X im Intervall.` },
    { t: `Bei sehr vielen Durchführungen liegen etwa ${bTx(out)} der Ergebnisse außerhalb des Intervalls.` },
    { t: "Es ist möglich, dass X außerhalb des Intervalls liegt." },
    { t: "Das Intervall kann man angeben, bevor das Experiment durchgeführt wird." },
  ];
  const bads: Stm[] = [
    { t: "X liegt sicher im Intervall.", msg: "Auch ein Intervall mit 99,7 % enthält das Ergebnis nicht mit Sicherheit." },
    { t: `X ist mindestens ${pi.lo}.`, msg: "Das Intervall gibt nur die wahrscheinliche Lage an; kleinere Werte sind möglich." },
    { t: "X nimmt genau den Wert μ an.", msg: "μ ist der Erwartungswert; X kann davon abweichen." },
    { t: "Liegt X außerhalb des Intervalls, hat man sich verrechnet.", msg: "Zufallsergebnisse können außerhalb liegen, ohne dass ein Fehler vorliegt." },
    { t: "Je größer β, desto schmaler ist das Intervall.", msg: "Je größer β, desto breiter das Intervall." },
  ];
  const nOk = pick(rng, [1, 2, 2, 3]);
  const oks = sample(rng, goods, nOk), no = sample(rng, bads, 4 - nOk);
  const opts: MOpt[] = [...oks.map((x) => ({ text: x.t, ok: true })), ...no.map((x) => ({ text: x.t, ok: false, msg: x.msg }))];
  const intro = [text(`${s.lead} ${s.xDef} Das ${bTx(beta)}-Prognoseintervall für X ist [${pi.lo}; ${pi.hi}].`)];
  const s1 = step("Welche Aussagen sind richtig?", [choiceOpts(rng, opts, true)], `Prüfe jede Aussage am Intervall [${pi.lo}; ${pi.hi}]. Ist X dort sicher?`, "Richtig: " + oks.map((x) => `„${x.t}“`).join("; "),
    [wl("Deutung", "Ein Prognoseintervall mit der Sicherheit β enthält X mit der Wahrscheinlichkeit von etwa β, aber nicht mit Sicherheit.", `P(${pi.lo}\\le X\\le ${pi.hi})\\approx ${betaTex(beta)}`)]);
  return { intro, steps: [s1], context: `deut1 ${s.id} z=${z}` };
}

function deutStufe2(rng: Rng): Draft {
  const row = pick(rng, rowsOf(1, 1.64, 1.96, 2, 2.58, 3));
  const q = roundDec((100 - row.beta) / 100, 4);
  const ms = [10, 20, 30, 40, 50, 100, 200, 250, 300, 400, 500, 1000, 2000].filter((m) => Math.abs(m * q * 10 - Math.round(m * q * 10)) < 1e-9 && m * q >= 1.1 && m * q <= 60);
  const m = pick(rng, ms);
  const { s, pi } = intSit(rng, row.z, [100, 150, 200, 300, 400, 500, 600]);
  const x = roundDec(m * q, 1);
  const inside = roundDec(m - x, 1);
  const intro = [text(`${s.lead} ${s.xDef} Das ${bTx(row.beta)}-Prognoseintervall für X ist [${pi.lo}; ${pi.hi}]. ${m} Gruppen führen das Experiment unabhängig voneinander durch.`)];
  const s1 = step("Wie viele Gruppen liegen im Mittel mit ihrem Ergebnis außerhalb des Intervalls?", [text("Im Mittel ", nf(x, { mistakes: [mis(inside, "Das sind die Gruppen innerhalb des Intervalls.", "Gefragt sind die Gruppen außerhalb.", "Welcher Anteil liegt außerhalb?")] }), " Gruppen")],
    `Bei β = ${betaText(row.beta)}: Wie groß ist der Anteil außerhalb, bevor du ihn auf ${m} Gruppen beziehst?`, `${dText(x)} Gruppen`,
    [wl("Anteil außerhalb", "Außerhalb liegt der Rest zu β.", `1-\\beta=100\\,\\%-${betaTex(row.beta)}=${betaTex(roundDec(100 - row.beta, 1))}`), wl("Erwartete Anzahl", "Anzahl der Gruppen mal Wahrscheinlichkeit.", `${m}\\,\\text{Gruppen}\\cdot ${dTex(q)}=${dTex(x)}\\,\\text{Gruppen}`)]);
  const opts: MOpt[] = [
    { text: `Im Mittel liegen etwa ${dText(x)} Gruppen außerhalb; einzelne Durchführungen weichen ab.`, ok: true },
    { text: `In jeder Durchführung liegen genau ${Math.round(x)} Gruppen außerhalb des Prognoseintervalls.`, ok: false, msg: "Zufall: Die Zahl schwankt von Durchführung zu Durchführung." },
    { text: "Keine einzige Gruppe liegt außerhalb, weil das Intervall als sicher gilt.", ok: false, msg: "Mit der Wahrscheinlichkeit 1 − β liegt jede Gruppe außerhalb." },
    { text: `Es liegen im Mittel ${dText(inside)} Gruppen außerhalb des Prognoseintervalls.`, ok: false, msg: "Das ist die Zahl der Gruppen innerhalb des Intervalls." },
  ];
  const s2 = step("Wie ist das Ergebnis zu verstehen?", [choiceOpts(rng, opts)], `Der Wert gilt als Mittel über ${m} Durchführungen. Was bedeutet das für eine einzelne Durchführung?`, `Im Mittel etwa ${dText(x)} Gruppen`, [wl("Deutung", "Der Wert ist ein Mittelwert über viele Durchführungen, kein genauer Wert für eine einzelne.")]);
  return { intro, steps: [s1, s2], context: `deut2 ${s.id} z=${row.z}` };
}

function deutStufe3(rng: Rng): Draft {
  const small = rng() < 0.45;
  const s = retry(() => sitOf(rng, small ? [20, 24, 25, 28, 30, 32, 36, 40, 45] : [40, 60, 80, 100, 150, 200, 300], (n, p) => { const sg = binomSigma(n, p); return small ? sg >= 1.5 && sg <= 2.95 && p >= 0.1 : sg >= 3.5 && sg <= 9; }));
  const sg = binomSigma(s.n, s.p);
  const intro = [text(`${s.lead} ${s.xDef} Die Sigma-Regeln sollen auf diese Zufallsgröße angewendet werden.`)];
  const s1 = { ...step("Bestimme σ. Runde auf Hundertstel.", [text("σ = ", nf(sg, { round: 2, unit: s.unit, mistakes: [mis(roundDec(s.n * s.p * (1 - s.p), 2), "Das ist die Varianz. Ziehe noch die Wurzel.", "σ ist die Wurzel aus der Varianz.", "Wurzel ziehen.")].filter((m) => roundDec(m.value, 2) !== roundDec(sg, 2)) }))],
    `Setze n = ${s.n} und den Anteil aus der Aufgabe in σ = √(n · p · (1 − p)) ein.`, `σ ≈ ${fmt(sg, 2)}`,
    [wl("Standardabweichung", "Wurzel aus der Varianz.", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}\\approx ${ftex(sg, 2)}\\,\\text{${s.unit}}`)]),
    hintRetry: `Unter der Wurzel steht ${s.n} · ${pqText(s).p} · ${pqText(s).q}, das ergibt ${fmt(roundDec(s.n * s.p * (1 - s.p), 2), 2)}. Daraus ziehst du nun die Wurzel.` };
  const ok = sg > 3;
  const s2 = step("Ist die Sigma-Regel hier gut anwendbar?", [choiceFixed(["Ja, die Näherung ist gut.", "Nein, die Näherung ist schlecht."], [ok ? 0 : 1], { [ok ? 1 : 0]: "Die Sigma-Regel gilt gut, wenn σ größer als 3 ist. Vergleiche σ mit 3." })],
    `Vergleiche dein σ ≈ ${fmt(sg, 2)} mit 3. Was folgt für die Sigma-Regel?`, ok ? "Ja" : "Nein",
    [wl("Faustregel", "Die Sigma-Regeln sind eine gute Näherung für σ > 3.", `\\sigma\\approx ${ftex(sg, 2)}\\,\\text{${s.unit}}\\;${ok ? ">" : "\\le"}\\;3\\,\\text{${s.unit}}`)]);
  const [ra, rb] = sample(rng, rowsOf(1, 1.64, 1.96, 2, 2.58, 3), 2).sort((a, b) => a.z - b.z);
  const kind = pick(rng, ["mixed", "all", "none"] as const);
  const wr = (t: string) => ({ text: t, ok: false });
  let sit: string, opts: MOpt[];
  if (kind === "mixed") {
    sit = `Ein Ergebnis k ist mit einer behaupteten Wahrscheinlichkeit p bei β = ${bTx(ra.beta)} nicht verträglich, bei β = ${bTx(rb.beta)} aber schon.`;
    opts = [{ text: "Das Ergebnis hängt von der Sicherheit ab; verträglich ist nicht bewiesen.", ok: true }, { ...wr("p ist damit endgültig widerlegt, weil es bei der kleineren Sicherheit nicht passt."), msg: "Verträglich bedeutet nur: Das Ergebnis spricht bei dieser Sicherheit nicht gegen p." }, { ...wr("p ist damit bewiesen, weil es bei der größeren Sicherheit verträglich ist."), msg: "Verträglich heißt nur: Das Ergebnis spricht nicht gegen p." }, { ...wr("Das Ergebnis ist ungültig, weil die beiden Aussagen einander widersprechen."), msg: "Beide Aussagen sind möglich; sie gehören zu verschiedenen Sicherheiten." }];
  } else if (kind === "all") {
    sit = `Ein Ergebnis k ist mit einer behaupteten Wahrscheinlichkeit p sowohl bei β = ${bTx(ra.beta)} als auch bei β = ${bTx(rb.beta)} verträglich.`;
    opts = [{ text: "Das Ergebnis spricht nicht gegen p; bewiesen ist p damit aber nicht.", ok: true }, { ...wr("p ist damit bewiesen, weil das Ergebnis in beiden Intervallen liegt."), msg: "Verträglich heißt nur: Das Ergebnis spricht nicht gegen p." }, { ...wr("p ist nur bei der größeren Sicherheit wirklich verträglich, bei der kleineren nicht."), msg: "Laut Aufgabe ist p bei beiden Sicherheiten verträglich." }, { ...wr("Die Stichprobe ist fehlerhaft, weil sie in beiden Intervallen liegt."), msg: "Nichts in der Aufgabe deutet auf einen Fehler hin." }];
  } else {
    sit = `Ein Ergebnis k ist mit einer behaupteten Wahrscheinlichkeit p weder bei β = ${bTx(ra.beta)} noch bei β = ${bTx(rb.beta)} verträglich.`;
    opts = [{ text: "Das Ergebnis spricht gegen p; sicher widerlegt ist p damit aber nicht.", ok: true }, { ...wr("p ist damit sicher widerlegt, weil das Ergebnis in keinem Intervall liegt."), msg: "Auch bei großer Sicherheit bleibt ein Rest an Zufall." }, { ...wr("p ist damit bewiesen, weil das Ergebnis außerhalb der Intervalle liegt."), msg: "Das Ergebnis spricht gegen p, nicht dafür." }, { ...wr("Das Ergebnis ist bei jeder anderen Sicherheit trotzdem verträglich."), msg: "Laut Aufgabe ist es bei diesen beiden nicht verträglich." }];
  }
  const right = opts.find((o) => o.ok)!.text;
  const s3 = step(`${sit} Was folgt?`, [choiceOpts(rng, opts)], `Frage bei jeder Option: Folgt aus β = ${bTx(rb.beta)} mehr als eine Wahrscheinlichkeit für p?`, right, [wl("Entscheidung", "Eine Prüfung mit Prognoseintervall liefert nie Sicherheit, nur Wahrscheinlichkeiten.")]);
  return { intro, steps: [s1, s2, s3], context: `deut3 ${s.id} ${small ? "klein" : "gross"} ${kind}` };
}
export const prognoseDeutenBlock: BlockDef = blk("sigmareg-prognose-deuten", (level, rng) => (level === 1 ? deutStufe1(rng) : level === 2 ? deutStufe2(rng) : deutStufe3(rng)));

// ===========================================================================
// sigmareg-vertraeglichkeit

/** Folgerung in Worten: je nach Fall verschiedene Richtigantwort */
function conclusion(rng: Rng, inside: boolean): Content {
  const bad = (text: string, msg: string): MOpt => ({ text, ok: false, msg });
  const opts: MOpt[] = inside
    ? balanceOpts(rng, { text: "Das Ergebnis spricht nicht gegen p; bewiesen ist p damit aber nicht.", ok: true }, [bad("p ist damit bewiesen, weil das Ergebnis im Intervall liegt.", "Verträglich heißt nur: Das Ergebnis spricht nicht gegen p."), bad("p ist damit sicher falsch, weil X vom Erwartungswert abweicht.", "Das Ergebnis liegt im Prognoseintervall: Es spricht nicht gegen p."), bad("Die Stichprobe ist fehlerhaft, weil X nicht genau μ ist.", "Abweichungen von μ sind normal; nichts deutet auf einen Fehler hin."), bad("p ist sicher.", "Das Ergebnis beweist p nicht."), bad("Die Stichprobe war zu klein, daher darf man aus dem Ergebnis überhaupt nichts schließen.", "Das Prognoseintervall wurde für diese Stichprobengröße berechnet.")])
    : balanceOpts(rng, { text: "Das Ergebnis spricht gegen p; ganz sicher ist das aber nicht.", ok: true }, [bad("p ist damit sicher widerlegt, weil X außerhalb des Intervalls liegt.", "Auch ein Ergebnis außerhalb des Intervalls kommt mit kleiner Wahrscheinlichkeit zufällig vor."), bad("p ist damit bewiesen, weil sich das Ergebnis deutlich unterscheidet.", "Das Ergebnis liegt außerhalb des Prognoseintervalls."), bad("Das Ergebnis ist ungültig, weil es außerhalb des Intervalls liegt.", "Auch ein Ergebnis außerhalb des Intervalls ist ein gültiges Ergebnis."), bad("p ist bewiesen.", "Das Ergebnis liegt außerhalb des Prognoseintervalls."), bad("Das Ergebnis spricht gegen p, und man weiß jetzt sicher, welches p stattdessen gilt.", "Man kennt nur, dass das Ergebnis schlecht zu p passt.")]);
  return choiceOpts(rng, opts);
}
const kOf = (mu: number, sigma: number, d: number): number => Math.round(mu + d * sigma);

function vertrStufe1(rng: Rng): Draft {
  const inside = rng() < 0.5;
  const { s, pi, k } = retry(() => {
    const { s: ss, pi: p } = intSit(rng, 2, [150, 200, 250, 300, 400, 500, 600], 0.1, 0.8, 4);
    const d = inside ? (rng() * 1.4 - 0.7) * 2 : (rng() < 0.5 ? 1 : -1) * (2.4 + rng() * 1.4);
    const kk = kOf(p.mu, p.sigma, d);
    const okk = kk >= p.lo && kk <= p.hi;
    return okk === inside && kk >= 0 && Math.min(Math.abs(kk - p.loRaw), Math.abs(kk - p.hiRaw)) >= 1.2 ? { s: ss, pi: p, k: kk } : null;
  });
  const intro = [text(`${s.lead} ${s.xDef} Bei einer Stichprobe wird X = ${k} beobachtet. Prüfe mit β = 95,4 %, ob die Angabe p = ${s.pText} damit verträglich ist.`)];
  const [s1, s2] = muSigmaLoHi(s, pi, true);
  const s3 = loHiStep(s, pi, `Bestimme das 95,4 %-Prognoseintervall. ${RULE_SENTENCE}`);
  const s4 = step("Liegt X = " + k + " im Intervall, und ist p verträglich?", [choiceOpts(rng, verdictOpts(inside, `${k}`, `[${pi.lo}; ${pi.hi}]`))], `X = ${k}: Welche Grenzen hat dein eben berechnetes Intervall?`, inside ? "im Intervall, verträglich" : "außerhalb, nicht verträglich",
    [wl("Vergleich", `${k} ${inside ? "liegt im" : "liegt nicht im"} Intervall.`, `${k}\\,\\text{${s.unit}}${inside ? "\\in" : "\\notin"}[${pi.lo};\\ ${pi.hi}]`)]);
  const s5 = step("Was folgt aus dem Ergebnis?", [conclusion(rng, inside)], `Bei X = ${k} und β = 95,4 %: Folgt aus dem Ergebnis Sicherheit über p?`, inside ? "spricht nicht gegen p" : "spricht gegen p", [wl("Folgerung", "Ein Prognoseintervall liefert Wahrscheinlichkeiten, keine Sicherheit.")]);
  return { intro, steps: [s1, s2, s3, s4, s5], context: `vertr1 ${s.id} ${inside}` };
}
/** vier Kombinationen (k im Intervall? p verträglich?) als MOpt-Liste */
function verdictOpts(inside: boolean, kText: string, iv: string): MOpt[] {
  const inn = `${kText} liegt innerhalb des Intervalls ${iv}`, out = `${kText} liegt außerhalb des Intervalls ${iv}`;
  return [
    { text: `${inn}; p ist verträglich.`, ok: inside, msg: "Vergleiche k noch einmal mit den Grenzen." },
    { text: `${inn}; p ist nicht verträglich.`, ok: false, msg: "Liegt k im Intervall, spricht das Ergebnis nicht gegen p." },
    { text: `${out}; p ist verträglich.`, ok: false, msg: "Liegt k außerhalb des Intervalls, ist p nicht verträglich." },
    { text: `${out}; p ist nicht verträglich.`, ok: !inside, msg: "Vergleiche k noch einmal mit den Grenzen." },
  ];
}

function vertrStufe2(rng: Rng): Draft {
  const [ra, rb] = sample(rng, rowsOf(1.64, 1.96, 2, 2.58, 3), 2).sort((a, b) => a.z - b.z);
  const kind = pick(rng, ["both", "big", "none"] as const);
  const { s, p1, p2, k } = retry(() => {
    const ss = sitOf(rng, [100, 150, 200, 250, 300, 400, 500], (n, p) => p >= 0.1 && p <= 0.9 && binomSigma(n, p) >= 4);
    const a = progInt(ss.n, ss.p, ra.z), b = progInt(ss.n, ss.p, rb.z);
    if (!a || !b || a.lo < 2 || a.lo === b.lo || a.hi === b.hi) return null;
    const cand = [] as number[];
    for (let kk = b.lo - 4; kk <= b.hi + 4; kk++) {
      const inA = kk >= a.lo && kk <= a.hi, inB = kk >= b.lo && kk <= b.hi;
      if (kind === "both" && inA) cand.push(kk);
      if (kind === "big" && !inA && inB) cand.push(kk);
      if (kind === "none" && !inB) cand.push(kk);
    }
    if (!cand.length) return null;
    const kk = pick(rng, cand);
    return { s: ss, p1: a, p2: b, k: kk };
  });
  const intro = [text(`${s.lead} ${s.xDef} Bei einer Stichprobe wird X = ${k} beobachtet. Prüfe, bei welcher Sicherheit ${bTx(ra.beta)} oder ${bTx(rb.beta)} die Angabe p = ${s.pText} verträglich ist.`)];
  const [s1, s2] = muSigmaLoHi(s, p1, true);
  const s3 = loHiStep(s, p1, `Bestimme das ${bTx(ra.beta)}-Prognoseintervall. ${RULE_SENTENCE}`);
  const s4 = loHiStep(s, p2, `Bestimme das ${bTx(rb.beta)}-Prognoseintervall. ${RULE_SENTENCE}`);
  const labels = [`bei ${bTx(ra.beta)}`, `bei ${bTx(rb.beta)}`, "bei beiden", "bei keiner der beiden"];
  const ans = kind === "both" ? 2 : kind === "big" ? 1 : 3;
  const msgs: Record<number, string> = {};
  labels.forEach((_, i) => { if (i !== ans) msgs[i] = "Prüfe für jedes der beiden Intervalle, ob X im Intervall liegt."; });
  const s5 = step("Bei welcher Sicherheit ist p mit dem Ergebnis verträglich?", [choiceFixed(labels, [ans], msgs)], `X = ${k}: Prüfe für jedes der beiden Intervalle, ob ${k} darin liegt.`, labels[ans],
    [wl("Vergleich", `Intervalle: [${p1.lo}; ${p1.hi}] bei ${bTx(ra.beta)} und [${p2.lo}; ${p2.hi}] bei ${bTx(rb.beta)}; X = ${k}.`)]);
  return { intro, steps: [s1, s2, s3, s4, s5], context: `vertr2 ${s.id} ${kind}` };
}

function vertrStufe3(rng: Rng): Draft {
  const bucket = pick(rng, [0, 1, 2, 3]);
  const lim = [[0.3, 0.9], [1.25, 1.8], [2.2, 2.8], [3.3, 3.9]][bucket];
  const { s, pis, k, sg } = retry(() => {
    const ss = sitOf(rng, [200, 250, 300, 400, 500, 600], (n, p) => p >= 0.1 && p <= 0.9 && binomSigma(n, p) >= 4.5);
    const arr = [1, 2, 3].map((z) => progInt(ss.n, ss.p, z));
    if (arr.some((x) => !x || x.lo < 2)) return null;
    const mu = ss.n * ss.p, sigma = binomSigma(ss.n, ss.p);
    const dd = lim[0] + rng() * (lim[1] - lim[0]);
    const kk = Math.round(mu + (rng() < 0.5 ? 1 : -1) * dd * sigma);
    return kk >= 0 && kk <= ss.n ? { s: ss, pis: arr as ProgInt[], k: kk, sg: sigma } : null;
  });
  const inn = pis.map((p) => k >= p.lo && k <= p.hi);
  const rows = rowsOf(1, 2, 3);
  const accepted = rows.map((_, i) => inn[i]);
  const intro = [text(`${s.lead} ${s.xDef} Bei einer Stichprobe wird X = ${k} beobachtet. Prüfe, bei welchen Sicherheiten die Angabe p = ${s.pText} damit verträglich ist.`)];
  const s1 = { ...step("Bestimme σ. Runde auf Hundertstel.", [text("σ = ", nf(sg, { round: 2, unit: s.unit, mistakes: [mis(roundDec(s.n * s.p * (1 - s.p), 2), "Das ist die Varianz. Ziehe noch die Wurzel.", "σ ist die Wurzel aus der Varianz.", "Wurzel ziehen.")].filter((m) => roundDec(m.value, 2) !== roundDec(sg, 2)) }))],
    `Setze n = ${s.n} und den Anteil aus der Aufgabe in σ = √(n · p · (1 − p)) ein.`, `σ ≈ ${fmt(sg, 2)}`,
    [wl("Standardabweichung", "Wurzel aus der Varianz.", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}\\approx ${ftex(sg, 2)}\\,\\text{${s.unit}}`)]),
    hintRetry: `Unter der Wurzel steht ${s.n} · ${pqText(s).p} · ${pqText(s).q}, das ergibt ${fmt(roundDec(s.n * s.p * (1 - s.p), 2), 2)}. Daraus ziehst du nun die Wurzel.` };
  const labels = ["bei 68,3 %", "bei 95,4 %", "bei 99,7 %", "bei keiner dieser Sicherheiten"];
  const none = !accepted.some(Boolean);
  const ansIdx = none ? [3] : accepted.flatMap((a, i) => (a ? [i] : []));
  const mistakes: { option: number; message: string }[] = [];
  const mu = s.n * s.p;
  for (const i of [0, 1, 2]) if (!ansIdx.includes(i)) mistakes.push({ option: i, message: "Prüfe, ob X im Prognoseintervall dieser Sicherheit liegt." });
  const sel: Content = { t: "choice", options: labels, answer: ansIdx, multiple: true, mistakes: [...mistakes, ...(none ? [] : [{ option: 3, message: "Bei mindestens einer der Sicherheiten liegt X im Intervall." }])] };
  const s2 = step("Bei welchen Sicherheitswahrscheinlichkeiten ist p mit dem Ergebnis verträglich?", [sel], `Vergleiche X = ${k} mit den Grenzen zu 68,3 %, 95,4 % und 99,7 %.`,
    none ? "bei keiner" : ansIdx.map((i) => labels[i]).join(", "),
    [wl("Intervalle", "Für jede Sicherheit das Prognoseintervall bestimmen: untere Grenze aufrunden, obere abrunden.", aligned(rows.map((r, i) => `${zWord(r.z)}\\text{-Intervall}&:\\ [${pis[i].lo};\\ ${pis[i].hi}]`))),
      wl("Vergleich", `X = ${k} liegt in ${accepted.filter(Boolean).length} der drei Intervalle.`, aligned(rows.map((r, i) => `${k}&${inn[i] ? "\\in" : "\\notin"}[${pis[i].lo};\\ ${pis[i].hi}]\\quad(${betaTex(r.beta)})`)))]);
  void mu;
  const nAcc = accepted.filter(Boolean).length;
  const c3: MOpt[] = nAcc === 3
    ? [{ text: "p ist bei allen drei Sicherheiten verträglich; bewiesen ist p dadurch nicht.", ok: true }, { text: "Das Ergebnis hängt davon ab, welche der drei Sicherheiten man wählen würde.", ok: false, msg: "Hier ist p bei allen drei Sicherheiten verträglich." }, { text: "p ist damit bewiesen, weil das Ergebnis in allen drei Intervallen liegt.", ok: false, msg: "Verträglich heißt nur: Das Ergebnis spricht nicht gegen p." }, { text: "p ist bei keiner der drei Sicherheiten wirklich mit dem Ergebnis verträglich.", ok: false, msg: "Prüfe, ob X in den Intervallen liegt." }]
    : nAcc === 0
      ? [{ text: "Bei allen drei Sicherheiten spricht das Ergebnis gegen p; sicher widerlegt ist p nicht.", ok: true }, { text: "p ist damit endgültig und sicher widerlegt, weil X in keinem der drei Intervalle liegt.", ok: false, msg: "Auch ein Ergebnis weit außerhalb ist mit kleiner Wahrscheinlichkeit möglich." }, { text: "p ist damit bewiesen, weil sich das Ergebnis so deutlich vom Erwartungswert μ unterscheidet.", ok: false, msg: "Das Ergebnis liegt außerhalb aller drei Intervalle." }, { text: "Bei der größten Sicherheit von 99,7 % wäre p mit dem Ergebnis dagegen noch verträglich.", ok: false, msg: "X liegt auch außerhalb des 99,7 %-Intervalls." }]
      : [{ text: "Das Ergebnis hängt von der Sicherheit ab; verträglich ist nicht bewiesen.", ok: true }, { text: "p ist damit endgültig widerlegt, weil es bei der kleinsten Sicherheit nicht passt.", ok: false, msg: "Bei mindestens einer Sicherheit ist p verträglich." }, { text: "p ist damit bewiesen, weil es bei der größten Sicherheit verträglich ist.", ok: false, msg: "Verträglich heißt nur: Das Ergebnis spricht nicht gegen p." }, { text: "Das Ergebnis ist ungültig, weil es zu verschiedenen Entscheidungen führt.", ok: false, msg: "Das Ergebnis ist gültig; verschiedene Sicherheiten führen zu verschiedenen Entscheidungen." }];
  const s3 = step("Welche Aussage ist richtig?", [choiceOpts(rng, c3)], `Bei X = ${k}: Prüfe für jede Option, ob sie aus einem Prognoseintervall folgen kann.`, c3.find((o) => o.ok)!.text, [wl("Entscheidung", "Eine Prüfung mit Prognoseintervall liefert nie Sicherheit, nur Wahrscheinlichkeiten.")]);
  return { intro, steps: [s1, s2, s3], context: `vertr3 ${s.id} n=${nAcc}` };
}
export const vertraeglichkeitBlock: BlockDef = blk("sigmareg-vertraeglichkeit", (level, rng) => (level === 1 ? vertrStufe1(rng) : level === 2 ? vertrStufe2(rng) : vertrStufe3(rng)));

// ===========================================================================
// sigmareg-mehrere-stichproben

const NOUNS = [
  { pl: "Gruppen", intro: (m: number, b: string) => `Eine Lehrkraft lässt ${m} Gruppen dasselbe Zufallsexperiment durchführen. Jede Gruppe prüft, ob ihr Ergebnis im ${b}-Prognoseintervall liegt.`, intro3: (b: string) => `Mehrere Gruppen führen unabhängig voneinander dasselbe Zufallsexperiment durch. Das Ergebnis jeder Gruppe liegt mit ${b} im Prognoseintervall.` },
  { pl: "Chargen", intro: (m: number, b: string) => `Ein Betrieb prüft ${m} Chargen. Für jede Charge gilt: Die Zahl der defekten Teile liegt mit ${b} im Prognoseintervall.`, intro3: (b: string) => `Ein Betrieb prüft mehrere Chargen. Für jede Charge gilt: Die Zahl der defekten Teile liegt mit ${b} im Prognoseintervall.` },
  { pl: "Messreihen", intro: (m: number, b: string) => `Eine Fachschaft vergleicht ${m} unabhängige Messreihen. Jede liegt mit ${b} im Prognoseintervall.`, intro3: (b: string) => `Eine Fachschaft vergleicht mehrere unabhängige Messreihen. Jede liegt mit ${b} im Prognoseintervall.` },
  { pl: "Umfragen", intro: (m: number, b: string) => `Ein Institut führt ${m} unabhängige Umfragen durch. Jedes Ergebnis liegt mit ${b} im Prognoseintervall.`, intro3: (b: string) => `Ein Institut führt mehrere unabhängige Umfragen durch. Jedes Ergebnis liegt mit ${b} im Prognoseintervall.` },
];
const bDec = (b: number): number => roundDec(b / 100, 4);
/** nicht abbrechende Dezimalzahl als Text (0,954) */
const bTexDec = (b: number): string => String(bDec(b)).replace(".", "{,}");

function mehrStufe1(rng: Rng): Draft {
  const noun = pick(rng, NOUNS);
  const row = pick(rng, rowsOf(1.64, 1.96, 2, 2.58));
  const b = bDec(row.beta);
  const { m, all, out } = retry(() => {
    const mm = randInt(rng, 3, 10);
    const a = b ** mm;
    const o = 1 - a;
    return safeRound(a, 3, [roundDec(a, 3)]) && safeRound(o, 3, [1 - roundDec(a, 3)]) ? { m: mm, all: a, out: o } : null;
  });
  const q = roundDec(1 - b, 4);
  const intro = [text(noun.intro(m, bTx(row.beta)))];
  const s1 = step("Mit welcher Wahrscheinlichkeit liegt ein einzelnes Ergebnis außerhalb des Prognoseintervalls?", [text("P(außerhalb) = ", nf(q, { mistakes: [mis(b, "Das ist die Wahrscheinlichkeit für innerhalb.", "Gefragt ist die Wahrscheinlichkeit für außerhalb.", "Bilde das Gegenereignis.")] }))],
    `β = ${betaText(row.beta)}: Welche Wahrscheinlichkeit bleibt für außerhalb?`, `${dText(q)}`, [wl("Gegenereignis", "Wahrscheinlichkeit außerhalb.", `1-${bTexDec(row.beta)}=${dTex(q)}`)]);
  const s2 = { ...step(`Wie groß ist die Wahrscheinlichkeit, dass alle ${m} ${noun.pl} im Intervall liegen? Runde auf Tausendstel.`, [text("P(alle innerhalb) = ", nf(all, { round: 3 }))],
    `Jede der ${m} ${noun.pl} liegt mit ${betaText(row.beta)} im Intervall. Wie verknüpfst du diese Wahrscheinlichkeiten?`, `P ≈ ${fmt(all, 3)}`,
    [wl("Pfadregel", "Unabhängige Ereignisse: Wahrscheinlichkeiten multiplizieren.", `P(\\text{alle innerhalb})=${bTexDec(row.beta)}^{${m}}\\approx ${ftex(all, 3)}`)]),
    hintRetry: `Schreibe ${m} mal den Faktor ${dText(b)} hintereinander. Die ersten beiden ergeben ${fmt(b * b, 4)}.` };
  const sum = roundDec(m * q, 3);
  const mi: Mistake[] = [mis(sum, "Wahrscheinlichkeiten überlappender Ereignisse dürfen nicht addiert werden.", "Mehrere Ergebnisse können gleichzeitig außerhalb liegen.", "Nimm das Gegenereignis von „alle innerhalb“.")].filter((x) => roundDec(x.value, 3) !== roundDec(out, 3));
  const s3 = { ...step(`Wie groß ist die Wahrscheinlichkeit, dass mindestens eine der ${m} ${noun.pl} außerhalb liegt? Runde auf Tausendstel.`, [text("P(mindestens eine außerhalb) = ", nf(out, { round: 3, mistakes: mi }))],
    `Für ${m} ${noun.pl}: Was ist das Gegenteil von „alle liegen innerhalb“?`, `P ≈ ${fmt(out, 3)}`,
    [wl("Gegenereignis", "Mindestens eine außerhalb ist das Gegenteil von „alle innerhalb“.", `P=1-${bTexDec(row.beta)}^{${m}}\\approx 1-${ftex(all, 3)}=${ftex(out, 3)}`)]),
    hintRetry: `Alle ${m} ${noun.pl} liegen mit ${fmt(all, 3)} innerhalb. Was fehlt dann noch bis 1?` };
  return { intro, steps: [s1, s2, s3], context: `mehr1 ${noun.pl} ${row.z}` };
}

function mehrStufe2(rng: Rng): Draft {
  const noun = pick(rng, NOUNS);
  const row = pick(rng, rowsOf(1.64, 1.96, 2, 2.58));
  const b = bDec(row.beta);
  const { m, out } = retry(() => {
    const mm = randInt(rng, 8, 40);
    const o = 1 - b ** mm;
    const pct = o * 100;
    const edges = [10, 45, 55, 90];
    return safeRound(pct, 1, [(1 - roundDec(b ** mm, 4)) * 100]) && edges.every((e) => Math.abs(pct - e) > 3) ? { m: mm, out: o } : null;
  });
  const intro = [text(noun.intro(m, bTx(row.beta)))];
  const bt = bTexDec(row.beta), qt = dTex(roundDec(1 - b, 4));
  const opts: MOpt[] = [
    { text: `$1-${bt}^{${m}}$`, ok: true },
    { text: `$${bt}^{${m}}$`, ok: false, msg: "Das ist die Wahrscheinlichkeit, dass alle innerhalb liegen." },
    { text: `$${m}\\cdot ${qt}$`, ok: false, msg: "Wahrscheinlichkeiten überlappender Ereignisse dürfen nicht addiert werden." },
    { text: `$${qt}^{${m}}$`, ok: false, msg: "Das wäre die Wahrscheinlichkeit, dass alle außerhalb liegen." },
  ];
  const s1 = step(`Welcher Term gibt die Wahrscheinlichkeit, dass mindestens eine der ${m} ${noun.pl} außerhalb liegt?`, [choiceOpts(rng, opts)], `Für ${m} ${noun.pl}: Was ist das Gegenteil von „alle liegen innerhalb“?`, `1 − ${dText(b)}^${m}`,
    [wl("Ansatz", "Mindestens eine außerhalb: Gegenereignis von „alle innerhalb“.", `P=1-${bt}^{${m}}`)]);
  const mi: Mistake[] = [mis(roundDec(b ** m * 100, 1), "Das ist die Wahrscheinlichkeit, dass alle innerhalb liegen.", "Gefragt ist das Gegenereignis.", "Ziehe von 100 % ab.")];
  const s2 = { ...step("Berechne die Wahrscheinlichkeit. Runde auf Zehntel Prozent.", [text("P = ", nf(out * 100, { round: 1, unit: "%", mistakes: mi.filter((x) => roundDec(x.value, 1) !== roundDec(out * 100, 1)) }))],
    `Was beschreibt $${bt}^{${m}}$, und was fehlt zu 1?`, `P ≈ ${fmt(out * 100, 1)} %`,
    [wl("Rechnen", "Potenz bilden und von 1 abziehen.", `P=1-${bt}^{${m}}\\approx 1-${ftex(b ** m, 4)}\\approx ${ftex(out * 100, 1)}\\,\\%`)]),
    hintRetry: `Der Anteil, dass alle ${m} ${noun.pl} innerhalb liegen, ist ${fmt(b ** m, 4)}. Was fehlt bis 1?` };
  const labels = ["sehr unwahrscheinlich (unter 10 %)", "eher unwahrscheinlich (10 % bis 45 %)", "etwa so wahrscheinlich wie nicht (45 % bis 55 %)", "eher wahrscheinlich (55 % bis 90 %)", "sehr wahrscheinlich (über 90 %)"];
  const pct = out * 100;
  const idx = pct < 10 ? 0 : pct < 45 ? 1 : pct < 55 ? 2 : pct < 90 ? 3 : 4;
  const msgs: Record<number, string> = {};
  labels.forEach((_, i) => { if (i !== idx) msgs[i] = i < idx ? "Die Wahrscheinlichkeit ist größer." : "Die Wahrscheinlichkeit ist kleiner."; });
  const s3 = step(`Dass mindestens eine der ${m} ${noun.pl} außerhalb liegt, ist …`, [choiceFixed(labels, [idx], msgs)], `Ordne dein Ergebnis für ${m} ${noun.pl} in einen der fünf Prozentbereiche ein.`, labels[idx],
    [wl("Deutung", `Mit ${fmt(pct, 1)} % liegt das Ergebnis im Bereich „${labels[idx]}“.`)]);
  return { intro, steps: [s1, s2, s3], context: `mehr2 ${noun.pl} ${row.z}` };
}

function mehrStufe3(rng: Rng): Draft {
  const noun = pick(rng, NOUNS);
  const { row, b, target, m, mm, ratio } = retry(() => {
    const rw = pick(rng, rowsOf(1.64, 1.96, 2, 2.58));
    const bb = bDec(rw.beta);
    const tg = pick(rng, [0.8, 0.9, 0.95]);
    const r = Math.log(1 - tg) / Math.log(bb);
    if (Math.abs(r - Math.round(r)) < 0.1 || r < 6 || r > 100) return null;
    const mmin = Math.ceil(r);
    const off = randInt(rng, 2, 4);
    if (mmin - off < 2) return null;
    // Randprüfung der Bedingung bei mmin − 1 und mmin
    if (Math.abs(bb ** mmin - (1 - tg)) < 1e-4 || Math.abs(bb ** (mmin - 1) - (1 - tg)) < 1e-4) return null;
    const v = 1 - bb ** (mmin - off);
    return safeRound(v, 4, [1 - roundDec(bb ** (mmin - off), 4)]) ? { row: rw, b: bb, target: tg, m: mmin, mm: mmin - off, ratio: r } : null;
  });
  const tgt = String(target).replace(".", "{,}");
  const intro = [text(`${noun.intro3(bTx(row.beta))} Wie viele ${noun.pl} braucht man, damit mit einer Wahrscheinlichkeit von mindestens ${String(target * 100).replace(".", ",")} % mindestens eine außerhalb des Intervalls liegt?`)];
  const bt = bTexDec(row.beta);
  const s1 = { ...step("Forme um: Für welchen Wert muss die Potenz höchstens betragen?", [fml([`1-${bt}^{m}\\ge ${tgt}\\;\\Leftrightarrow\\;${bt}^{m}\\le `, nf(roundDec(1 - target, 2), { mistakes: [mis(target, "Beim Umformen von 1 − a ≥ t gilt a ≤ 1 − t.", "Die Potenz steht auf der anderen Seite des Gegenereignisses.", "Bringe die Potenz auf eine Seite.")] })])],
    `Für mindestens ${String(target * 100).replace(".", ",")} %: Wie bringst du die Potenz allein auf eine Seite?`, `${dText(roundDec(1 - target, 2))}`,
    [wl("Umformen", "Subtrahiere die 1 und kehre das Ungleichheitszeichen um.", `1-${bt}^{m}\\ge ${tgt}\\;\\Leftrightarrow\\;${bt}^{m}\\le ${ftex(1 - target, 2)}`)]),
    hintRetry: `Stelle um, dann steht die Potenz allein: ${dText(b)}^m ≤ 1 − ${dText(target)}. Rechne die rechte Seite danach aus.` };
  const val = 1 - b ** mm;
  const s2 = { ...step(`Probiere ${mm} ${noun.pl}. Wie groß ist die Wahrscheinlichkeit, dass mindestens eine außerhalb liegt? Runde auf vier Stellen.`, [text(`P bei m = ${mm}: `, nf(val, { round: 4 }))],
    `Rechne die Wahrscheinlichkeit für m = ${mm} mit der Sicherheit ${betaText(row.beta)} aus.`, `P ≈ ${fmt(val, 4)}`,
    [wl("Probe", `Mit ${mm} reicht es noch nicht.`, `1-${bt}^{${mm}}\\approx 1-${ftex(b ** mm, 4)}=${ftex(val, 4)}`)]),
    hintRetry: `${dText(b)}^${mm} ≈ ${fmt(b ** mm, 4)}. Das ist die Wahrscheinlichkeit, dass alle ${mm} ${noun.pl} innerhalb liegen.` };
  const mi: Mistake[] = [mis(m - 1, `Mit m = ${m - 1} gilt die Bedingung noch nicht.`, "Die Wahrscheinlichkeit bleibt dort noch unter dem Ziel.", "Probiere die nächste ganze Zahl."), mis(roundDec(ratio, 1), "m muss eine ganze Zahl sein: Welche ganze Zahl erfüllt die Bedingung gerade?", "Ein Zwischenergebnis mit Nachkommastellen ist keine Anzahl.", "Runde passend.")].filter((x) => x.value !== m);
  const s3 = { ...step("Bestimme die kleinste Anzahl, die genügt.", [text(`m = `, nf(m, { mistakes: mi }), ` ${noun.pl}`)], `Für welches m wird die Wahrscheinlichkeit bei ${betaText(row.beta)} zum ersten Mal mindestens ${String(target * 100).replace(".", ",")} %?`, `m = ${m}`,
    [wl("Probieren", "Die Wahrscheinlichkeit wächst mit m: Das erste m, das die Bedingung erfüllt, ist gesucht.", aligned([`${bt}^{${m - 1}}&\\approx ${ftex(b ** (m - 1), 4)}>${ftex(1 - target, 2)}`, `${bt}^{${m}}&\\approx ${ftex(b ** m, 4)}\\le ${ftex(1 - target, 2)}`])),
      wl("Kontrolle", "Mit dem Logarithmus ergibt sich dasselbe.", `m\\ge\\frac{\\ln(${ftex(1 - target, 2)})}{\\ln(${bt})}\\approx ${ftex(ratio, 1)}\\;\\Rightarrow\\;m=${m}`)]),
    hintRetry: `Bei m = ${mm} liegt die Wahrscheinlichkeit bei ${fmt(val, 4)}. Erhöhe m dann schrittweise, bis das Ziel erreicht ist.` };
  return { intro, steps: [s1, s2, s3], context: `mehr3 ${noun.pl} ${row.z} ${target}` };
}
export const mehrereStichprobenBlock: BlockDef = blk("sigmareg-mehrere-stichproben", (level, rng) => (level === 1 ? mehrStufe1(rng) : level === 2 ? mehrStufe2(rng) : mehrStufe3(rng)));
export { zTable, shuffle };
