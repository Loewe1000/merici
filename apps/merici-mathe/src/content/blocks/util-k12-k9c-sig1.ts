// Jahrgang 12/13 · Kapitel 9 (Datei c): binkenn-umgebung-wahrscheinlichkeit (9.6), sigmareg-regeln-zuordnen, sigmareg-intervall-berechnen (9.7).
// Siehe scratchpad q/DESIGN-KAP9.md. Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9c.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, choiceOpts, nf, pick, randInt, rat, retry, rTex, sample, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { binomCdf, binomRange, binomSigma, roundDec, safeRound } from "./util-k12-k9";
import { dText, dTex, mis, step } from "./util-k12-k9a";
import { withWheel } from "./util-k12-k9a-b3";
import { NICE, ZROWS, betaText, betaTex, loHiFields, progInt, RULE_SENTENCE, sitFor, sitOf, zIntervalTex, zTable, zText, type ProgInt, type Sit, type ZRow } from "./util-k12-k9c";

type Draft = ReturnType<BlockDef["generate"]>;
const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
const ftex = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}");
const fmt = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",");
const t4 = (v: number): string => roundDec(v, 4).toFixed(4).replace(".", "{,}");
const zOf = (beta: number): ZRow => ZROWS.find((r) => r.beta === beta)!;
const zTex = (z: number): string => String(z).replace(".", "{,}");
const sigWord = (z: number): string => (z === 1 ? "σ" : `${zText(z)}σ`);
/** z-faches von σ als TeX: \sigma bzw. 2\cdot\sigma */
const zSig = (z: number): string => (z === 1 ? "\\sigma" : `${zTex(z)}\\cdot\\sigma`);
const zNum = (z: number, v: string): string => (z === 1 ? v : `${zTex(z)}\\cdot ${v}`);

/** NICE-Paar (ganzzahliges σ, ganzzahliges μ) mit passender Situation */
function nicePair(rng: Rng, nMax = 900): { s: Sit; sigma: number } {
  for (let t = 0; t < 4000; t++) {
    const q = pick(rng, NICE);
    if (q.n > nMax || (q.n * q.pct) % 100 !== 0) continue;
    const s = sitFor(rng, q.n, q.pct / 100);
    if (s) return { s, sigma: q.sigma };
  }
  throw new Error("nicePair");
}

// ---- gemeinsame Schritte ----
/** p und 1 − p als TeX (Dezimalzahl bzw. gekürzter Bruch bei Zufallsgeräten) */
function pqTex(s: Sit): { p: string; q: string } {
  if (s.kind === "dev") { const [a, b] = s.pText.split("/").map(Number); return { p: rTex(rat(a, b), "frac"), q: rTex(rat(b - a, b), "frac") }; }
  return { p: dTex(s.p), q: dTex(1 - s.p) };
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
function sigmaStep(s: Sit, sigma: number, rounded: boolean): ReturnType<typeof step> {
  const v = s.n * s.p * (1 - s.p);
  const mi: Mistake[] = [mis(roundDec(v, 2), "Das ist die Varianz. Ziehe noch die Wurzel.", "σ ist die Wurzel aus der Varianz n · p · (1 − p).", "Wurzel ziehen."), mis(roundDec(Math.sqrt(s.n * s.p), 2), "Der Faktor (1 − p) fehlt unter der Wurzel.", "σ = √(n · p · (1 − p)).", "Multipliziere unter der Wurzel noch mit 1 − p.")].filter((m) => (rounded ? roundDec(sigma, 2) !== roundDec(m.value, 2) : Math.abs(m.value - sigma) > 1e-9));
  return { ...step(rounded ? "Bestimme σ. Runde auf Hundertstel." : "Bestimme σ.", [text("σ = ", nf(sigma, { ...(rounded ? { round: 2 } : {}), unit: s.unit, mistakes: mi }))],
    `Setze n = ${s.n} und p = ${s.pText} in σ = √(n · p · (1 − p)) ein.`, rounded ? `σ ≈ ${fmt(sigma, 2)}` : `σ = ${dText(sigma)}`,
    [wl("Standardabweichung", "Wurzel aus der Varianz.", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}=\\sqrt{${s.n}\\cdot ${pqTex(s).p}\\cdot ${pqTex(s).q}}${rounded ? `\\approx ${ftex(sigma, 2)}` : `=${dTex(sigma)}`}\\,\\text{${s.unit}}`)]),
    hintRetry: `Unter der Wurzel steht ${s.n} · ${pqText(s).p} · ${pqText(s).q}, das ergibt ${fmt(v, 2)}. Daraus ziehst du nun die Wurzel.` };
}
function muStep(s: Sit, mu: number): ReturnType<typeof step> {
  return step("Bestimme den Erwartungswert μ.", [text("μ = ", nf(mu, { unit: s.unit }))], `Bei n = ${s.n} und p = ${s.pText}: Was bedeutet μ = n · p in Worten?`, `μ = ${dText(mu)}`,
    [wl("Erwartungswert", "Erwartungswert einer Binomialverteilung.", `\\mu=n\\cdot p=${s.n}\\cdot ${pqTex(s).p}=${dTex(mu)}\\,\\text{${s.unit}}`)]);
}
function intervalStep(s: Sit, pi: ProgInt, instruction: string, hint: string, rounding: boolean): ReturnType<typeof step> {
  const raw = (v: number) => ftex(v, 2);
  const worked = rounding
    ? [wl("Rohgrenzen", `Das Prognoseintervall reicht von μ − ${pi.z === 1 ? "" : zText(pi.z) + " · "}σ bis μ + ${pi.z === 1 ? "" : zText(pi.z) + " · "}σ.`, aligned([`\\mu-${zSig(pi.z)}&=${dTex(pi.mu)}\\,\\text{${s.unit}}-${zNum(pi.z, ftex(pi.sigma, 2))}\\,\\text{${s.unit}}\\approx ${raw(pi.mu - pi.z * roundDec(pi.sigma, 2))}\\,\\text{${s.unit}}`, `\\mu+${zSig(pi.z)}&=${dTex(pi.mu)}\\,\\text{${s.unit}}+${zNum(pi.z, ftex(pi.sigma, 2))}\\,\\text{${s.unit}}\\approx ${raw(pi.mu + pi.z * roundDec(pi.sigma, 2))}\\,\\text{${s.unit}}`])),
      wl("Ganze Trefferzahlen", "Untere Grenze aufrunden, obere abrunden.", `[\\,${raw(pi.mu - pi.z * roundDec(pi.sigma, 2))};\\ ${raw(pi.mu + pi.z * roundDec(pi.sigma, 2))}\\,]\\;\\Rightarrow\\;[\\,${pi.lo}\\,\\text{${s.unit}};\\ ${pi.hi}\\,\\text{${s.unit}}\\,]`)]
    : [wl("Grenzen", `Das Prognoseintervall reicht von μ − σ bis μ + σ.`, aligned([`\\mu-\\sigma&=${dTex(pi.mu)}\\,\\text{${s.unit}}-${dTex(pi.sigma)}\\,\\text{${s.unit}}=${pi.lo}\\,\\text{${s.unit}}`, `\\mu+\\sigma&=${dTex(pi.mu)}\\,\\text{${s.unit}}+${dTex(pi.sigma)}\\,\\text{${s.unit}}=${pi.hi}\\,\\text{${s.unit}}`]))];
  return { ...step(instruction, [loHiFields(pi, s.unit, { rounding })], hint, `[${pi.lo}; ${pi.hi}]`, worked), hintRetry: rawBoundsRetry(pi) };
}

/** Wahrscheinlichkeit des Intervalls in Prozent, mit Rundungsfalle-Prüfung */
function intervalP(pi: ProgInt): { P: number; pct: number; derived: number; cHi: number; cLo: number } {
  const cHi = binomCdf(pi.n, pi.p, pi.hi), cLo = binomCdf(pi.n, pi.p, pi.lo - 1);
  const P = binomRange(pi.n, pi.p, pi.lo, pi.hi);
  return { P, pct: P * 100, derived: (roundDec(cHi, 4) - roundDec(cLo, 4)) * 100, cHi, cLo };
}
function percentStep(_s: Sit, pi: ProgInt, places: number, instruction: string, hint: string): ReturnType<typeof step> {
  const { P, pct, cHi, cLo } = intervalP(pi);
  const noShift = binomRange(pi.n, pi.p, pi.lo + 1, pi.hi) * 100;
  const mi: Mistake[] = [mis(roundDec(noShift, places), `Die ${pi.lo} gehört zum Intervall: Es müssen alle Werte bis ${pi.lo - 1} abgezogen werden.`, "Es wurde bis zur unteren Grenze abgezogen statt bis zum Wert davor. Dann fehlt eine Trefferzahl.", "Welche Werte gehören nicht mehr zum Intervall?"),
    mis(roundDec(100 - pct, places), "Das ist die Wahrscheinlichkeit für außerhalb des Intervalls.", "Gefragt ist die Wahrscheinlichkeit für das Intervall selbst.", "Bilde nicht das Gegenereignis.")].filter((m) => roundDec(m.value, places) !== roundDec(pct, places));
  const sgn = pi.lo - 1;
  return { ...step(instruction, [text(`P(${pi.lo} ≤ X ≤ ${pi.hi}) = `, nf(pct, { round: places, unit: "%", mistakes: mi }))], hint, `P ≈ ${fmt(pct, places)} %`,
    [wl("Differenz", `Bis ${pi.hi} summieren und die Werte bis ${sgn} abziehen.`, `P(${pi.lo}\\le X\\le ${pi.hi})=P(X\\le ${pi.hi})-P(X\\le ${sgn})`),
      wl("Rechnen", "Mit dem Rechner.", `\\approx ${t4(cHi)}-${t4(cLo)}\\approx ${ftex(P * 100, places)}\\,\\%`)]),
    hintRetry: `Zähle zuerst alle Werte bis ${pi.hi} zusammen: P(X ≤ ${pi.hi}) ≈ ${fmt(cHi, 4)}. Was ziehst du davon ab?` };
}
const pctSafe = (pi: ProgInt, places: number): boolean => { const x = intervalP(pi); return safeRound(x.pct, places, [x.derived]) && x.pct > 1; };

// ===========================================================================
// binkenn-umgebung-wahrscheinlichkeit

function umgStufe1(rng: Rng): Draft {
  const { s, sigma, pi } = retry(() => {
    const { s: ss, sigma: sg } = nicePair(rng, 600);
    const p = progInt(ss.n, ss.p, 1, true);
    return p && pctSafe(p, 1) && p.sigma === sg ? { s: ss, sigma: sg, pi: p } : null;
  });
  const intro = withWheel([text(`${s.lead} ${s.xDef} Gesucht ist die Wahrscheinlichkeit, dass X im 1σ-Intervall um den Erwartungswert liegt.`)], s, s.lead);
  const s1 = sigmaStep(s, sigma, false);
  const s2 = intervalStep(s, pi, "Bestimme die Grenzen des 1σ-Intervalls [μ − σ; μ + σ].", `Von n = ${s.n} und p = ${s.pText} aus: Wie weit liegen die Grenzen links und rechts von μ?`, false);
  const s3 = percentStep(s, pi, 1, "Berechne die Wahrscheinlichkeit, dass X im Intervall liegt. Runde auf Zehntel Prozent.", `Bei n = ${s.n}: Welche Trefferzahlen liegen außerhalb des Intervalls?`);
  const pr = roundDec(intervalP(pi).pct, 1);
  const outRounded = roundDec(100 - pr, 1);
  const opts: MOpt[] = [
    { text: pctTextOf(outRounded), ok: true },
    { text: pctTextOf(pr), ok: false, msg: "Das ist die Wahrscheinlichkeit für das Intervall selbst." },
    { text: pctTextOf(roundDec(outRounded / 2, 1)), ok: false, msg: "Beide Seiten (zu kleine und zu große Trefferzahlen) gehören zu „außerhalb“." },
  ];
  const s4 = step("Mit welcher Wahrscheinlichkeit liegt X außerhalb des Intervalls?", [choiceOpts(rng, opts)], `Bei n = ${s.n}: Innen und außen ergeben zusammen 100 %. Welcher Anteil fehlt also außen?`, pctTextOf(outRounded),
    [wl("Gegenereignis", "Innerhalb und außerhalb ergeben zusammen 100 %.", `100\\,\\%-${ftex(pr, 1)}\\,\\%=${ftex(outRounded, 1)}\\,\\%`)]);
  return { intro, steps: [s1, s2, s3, s4], context: `umg1 ${s.id}` };
}
const pctTextOf = (v: number): string => `${fmt(v, 1)} %`;

function umgStufe2(rng: Rng): Draft {
  const whole = rng() < 0.3;
  const { s, pi } = retry(() => {
    const ss = sitOf(rng, Array.from({ length: 11 }, (_, i) => 30 + 5 * i), (n, p) => p >= 0.15 && p <= 0.5 && n * p * (1 - p) > 9, {});
    const z = whole ? 1 : 2;
    const p = progInt(ss.n, ss.p, z);
    if (!p || p.lo < 2) return null;
    const x = intervalP(p);
    return pctSafe(p, whole ? 0 : 1) && binomCdf(p.n, p.p, p.lo - 1) > 0.001 && Math.abs(x.pct - 100) > 0.3 && safeRound(x.cHi, 4) && safeRound(x.cLo, 4) ? { s: ss, pi: p } : null;
  });
  const intro = withWheel([text(`${s.lead} ${s.xDef} Gesucht ist die Wahrscheinlichkeit, dass X im ${whole ? "1σ" : "2σ"}-Intervall um den Erwartungswert liegt.`)], s, s.lead);
  const s1 = sigmaStep(s, pi.sigma, true);
  const s2 = intervalStep(s, pi, `Bestimme das ${whole ? "1σ" : "2σ"}-Intervall. ${RULE_SENTENCE}`, `Rohgrenzen zu n = ${s.n} und p = ${s.pText}: Welche ganzen Trefferzahlen gehören auf der sicheren Seite dazu?`, true);
  const x = intervalP(pi);
  const s3 = step("Bestimme die kumulierten Wahrscheinlichkeiten. Runde auf vier Stellen.",
    [text(`P(X ≤ ${pi.hi}) = `, nf(x.cHi, { round: 4 })), text(`P(X ≤ ${pi.lo - 1}) = `, nf(x.cLo, { round: 4 }))],
    `Bei n = ${s.n}: Welche Trefferzahlen werden bis ${pi.hi} zusammengezählt, welche bis ${pi.lo - 1}? Welche Rechnertaste summiert sie auf einmal?`, `${fmt(x.cHi, 4)} und ${fmt(x.cLo, 4)}`,
    [wl("Kumulierte Werte", "Mit der Taste für die kumulierte Binomialverteilung.", aligned([`P(X\\le ${pi.hi})&\\approx ${t4(x.cHi)}`, `P(X\\le ${pi.lo - 1})&\\approx ${t4(x.cLo)}`]))]);
  const s4 = percentStep(s, pi, whole ? 0 : 1, `Berechne die Wahrscheinlichkeit, dass X im Intervall liegt. Runde auf ${whole ? "ganze" : "Zehntel"} Prozent.`, `Bei n = ${s.n}: Welche der beiden kumulierten Wahrscheinlichkeiten gehört zu Werten außerhalb?`);
  return { intro, steps: [s1, s2, s3, s4], context: `umg2 ${s.id} z=${pi.z}` };
}

function umgStufe3(rng: Rng): Draft {
  const small = rng() < 0.4;
  const { s, pi, z } = retry(() => {
    if (small) {
      const ss = sitOf(rng, [20, 24, 25, 28, 30, 32, 36, 40], (n, p) => { const sg = binomSigma(n, p); return sg >= 1.6 && sg <= 2.95 && p >= 0.2; });
      const z1 = pick(rng, [1, 2]);
      const p = progInt(ss.n, ss.p, z1);
      return p && p.lo >= 2 && pctSafe(p, 1) ? { s: ss, pi: p, z: z1 } : null;
    }
    const ss = sitOf(rng, Array.from({ length: 21 }, (_, i) => 100 + 10 * i), (_n, p) => p >= 0.1 && p <= 0.5);
    const zz = pick(rng, [1, 2]);
    const p = progInt(ss.n, ss.p, zz);
    return p && p.lo >= 2 && pctSafe(p, 1) ? { s: ss, pi: p, z: zz } : null;
  });
  const beta = zOf(z === 1 ? 68.3 : 95.4).beta;
  const x = intervalP(pi);
  const diff = x.pct - beta;
  if (Math.abs(diff) < 0.2 || (Math.abs(Math.abs(diff) - 2) < 0.4)) return umgStufe3(rng);
  const intro = withWheel([text(`${s.lead} ${s.xDef} Gesucht ist die Wahrscheinlichkeit, dass X im ${z === 1 ? "1σ" : "2σ"}-Intervall um den Erwartungswert liegt.`)], s, s.lead);
  const s1 = sigmaStep(s, pi.sigma, true);
  const s2 = intervalStep(s, pi, `Bestimme das ${z === 1 ? "1σ" : "2σ"}-Intervall. ${RULE_SENTENCE}`, `Rohgrenzen zu n = ${s.n} und p = ${s.pText}: Welche ganzen Trefferzahlen gehören auf der sicheren Seite dazu?`, true);
  const s3 = percentStep(s, pi, 1, "Berechne die Wahrscheinlichkeit, dass X im Intervall liegt. Runde auf Zehntel Prozent.", `Bei n = ${s.n}: Welche Trefferzahlen liegen außerhalb des Intervalls?`);
  const big = Math.abs(diff) > 2;
  const cmp = (lt: boolean, deut: boolean) => `${deut ? "deutlich" : "etwas"} ${lt ? "kleiner" : "größer"}`;
  const optTexts = [cmp(true, false), cmp(false, false), cmp(true, true), cmp(false, true)];
  const right = cmp(diff < 0, big);
  const s4 = step(`Die Sigma-Regel sagt: ${betaText(beta)}. Der exakte Wert ist …`, [choiceFixed(optTexts.map((t) => `${t} (Unterschied ${t.startsWith("etwas") ? "weniger" : "mehr"} als 2 Prozentpunkte)`), [optTexts.indexOf(right)],
    Object.fromEntries(optTexts.map((_t, i) => [i, "Vergleiche den exakten Wert mit " + betaText(beta) + " und miss den Unterschied in Prozentpunkten."]).filter((_, i) => i !== optTexts.indexOf(right))))],
    `Liegt der exakte Wert über oder unter ${betaText(beta)}? Wie groß ist der Unterschied in Prozentpunkten?`, right,
    [wl("Vergleich", `Exakt ${fmt(x.pct, 1)} %, Sigma-Regel ${fmt(beta, 1)} %.`, `${ftex(x.pct, 1)}\\,\\%-${ftex(beta, 1)}\\,\\%=${ftex(diff, 1)}\\ \\text{Prozentpunkte}`)]);
  const faust = pi.sigma > 3;
  const s5 = step("Ist die Faustregel σ > 3 für die Sigma-Regel erfüllt?", [choiceFixed(["Ja, σ > 3.", "Nein, σ ≤ 3."], [faust ? 0 : 1], { [faust ? 1 : 0]: "Vergleiche σ mit 3." })], `Reicht σ bei n = ${s.n} über 3 hinaus, oder liegt es darunter?`, faust ? "Ja" : "Nein",
    [wl("Faustregel", "Die Sigma-Regel gilt gut für σ > 3.", `\\sigma\\approx ${ftex(pi.sigma, 2)}\\,\\text{${s.unit}}\\;${faust ? ">" : "\\le"}\\;3\\,\\text{${s.unit}}`)]);
  return { intro, steps: [s1, s2, s3, s4, s5], context: `umg3 ${s.id} ${small ? "klein" : "gross"} z=${z}` };
}
export const umgebungBlock: BlockDef = blk("binkenn-umgebung-wahrscheinlichkeit", (level, rng) => (level === 1 ? umgStufe1(rng) : level === 2 ? umgStufe2(rng) : umgStufe3(rng)));

// ===========================================================================
// sigmareg-regeln-zuordnen

const rowsOf = (...z: number[]): ZRow[] => z.map((v) => ZROWS.find((r) => r.z === v)!);
const sigmaWordInterval = (z: number): string => `${z}σ-Intervall`;

function regelnStufe1(rng: Rng): Draft {
  const rows = rowsOf(1, 2, 3);
  const dir = rng() < 0.5;
  const style = randInt(rng, 0, 2);
  const iv = (r: ZRow): string => (style === 0 ? sigmaWordInterval(r.z) : style === 1 ? `$\\mu\\pm ${r.z === 1 ? "" : r.z}\\sigma$` : `Intervall μ ± ${r.z === 1 ? "" : r.z + " "}σ`.replace("± σ", "± 1 σ"));
  const leftRows = shuffle(rng, rows);
  const rightRows = shuffle(rng, rows);
  const left = leftRows.map((r) => (dir ? iv(r) : betaText(r.beta)));
  const right = rightRows.map((r) => (dir ? betaText(r.beta) : iv(r)));
  const answer = leftRows.map((r) => rightRows.indexOf(r));
  const mistakes: { left: number; right: number; message: string; why?: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== answer[i]) mistakes.push({ left: i, right: j, message: "Je breiter das Intervall, desto größer die Sicherheit.", why: "Ein breiteres Intervall enthält mehr Trefferzahlen und ist daher häufiger richtig." });
  const intro = [text("Für binomialverteilte Zufallsgrößen mit σ > 3 gelten die Sigma-Regeln: Die Wahrscheinlichkeit, dass X im Intervall um μ liegt, ist ungefähr β.")];
  const s1 = step(dir ? "Ordne jedem Intervall seine Sicherheitswahrscheinlichkeit zu." : "Ordne jeder Sicherheitswahrscheinlichkeit das passende Intervall zu.", [{ t: "match", left, right, answer, mistakes }],
    "Ordne die Intervalle mit z = 1, 2 und 3 nach ihrer Breite. Welche Sicherheit gehört zum schmalsten?", rows.map((r) => `${sigmaWordInterval(r.z)} ↔ ${betaText(r.beta)}`).join(", "),
    [wl("Sigma-Regeln", "Je weiter das Intervall um μ reicht, desto größer ist die Sicherheit.", aligned(rows.map((r) => `${r.z}\\sigma\\text{-Intervall}&\\;\\Leftrightarrow\\;\\beta\\approx ${betaTex(r.beta)}`)))]);
  const ask = pick(rng, rows);
  const others = rows.filter((r) => r !== ask);
  const one = ask.z === 1 ? `[\\mu;\\ \\mu+\\sigma]` : `[\\mu;\\ \\mu+${ask.z}\\sigma]`;
  const formB = rng() < 0.5;
  let s2: ReturnType<typeof step>;
  if (!formB) {
    const opts: MOpt[] = [
      { text: `$${zIntervalTex(ask.z)}$`, ok: true },
      ...others.map((r) => ({ text: `$${zIntervalTex(r.z)}$`, ok: false, msg: "Dieses Intervall gehört zu einer anderen Sicherheit: Je größer z, desto größer β." })),
      { text: `$${one}$`, ok: false, msg: "Das Intervall reicht von μ − zσ bis μ + zσ: auf beiden Seiten von μ." },
    ];
    s2 = step(`Das Prognoseintervall mit β = ${betaText(ask.beta)} lautet …`, [choiceOpts(rng, opts)], `Zu β = ${betaText(ask.beta)}: Wie breit muss das Intervall im Vergleich zu den anderen sein?`, `μ ± ${ask.z === 1 ? "" : ask.z}σ`,
      [wl("Intervallform", "Das Prognoseintervall reicht z · σ nach links und rechts von μ.", `\\beta\\approx ${betaTex(ask.beta)}\\;\\Rightarrow\\;${zIntervalTex(ask.z)}`)]);
  } else {
    const wrongBeta = [...others.map((r) => r.beta), ask.z === 2 ? 99 : 90];
    const opts: MOpt[] = [
      { text: betaText(ask.beta), ok: true },
      ...wrongBeta.slice(0, 3).map((b) => ({ text: betaText(b), ok: false, msg: "Je größer der Faktor z, desto größer die Sicherheit β." })),
    ];
    s2 = step(`Für das Intervall $${zIntervalTex(ask.z)}$ gilt näherungsweise β = …`, [choiceOpts(rng, opts)], `Zum Intervall mit z = ${zText(ask.z)}: Wie groß ist die Sicherheit ungefähr?`, betaText(ask.beta),
      [wl("Sigma-Regel", "Zu diesem Faktor gehört diese Sicherheit.", `${zIntervalTex(ask.z)}\\;\\Rightarrow\\;\\beta\\approx ${betaTex(ask.beta)}`)]);
  }
  return { intro, steps: [s1, s2], context: `regeln1 ${dir ? "σ→β" : "β→σ"} ${ask.z}` };
}

function regelnStufe2(rng: Rng): Draft {
  const rows = sample(rng, rowsOf(1.64, 1.96, 2, 2.58, 3), 3);
  const dir1 = rng() < 0.5;
  const [r1, r2] = sample(rng, rows, 2);
  const tab = zTable(ZROWS);
  const askZ = (r: ZRow): ReturnType<typeof step> => {
    const mi: Mistake[] = [...ZROWS.filter((q) => q !== r).map((q) => mis(q.z, `Das ist der Faktor für ${betaText(q.beta)}.`, "Zu jeder Sicherheit gehört genau ein Faktor.", "Suche den Faktor zu dieser Sicherheit.")), mis(r.beta, "β ist die Wahrscheinlichkeit, gefragt ist der Faktor z.", "z steht vor σ.", "Suche z.")];
    return step(`Welcher Faktor z gehört zu β = ${betaText(r.beta)}?`, [text("z = ", nf(r.z, { mistakes: mi }))], `Suche β = ${betaText(r.beta)} in der Tabelle der Sigma-Regeln.`, `z = ${zText(r.z)}`,
      [wl("Sigma-Regel", "Zu dieser Sicherheit gehört dieser Faktor.", `\\beta=${betaTex(r.beta)}\\;\\Leftrightarrow\\;z=${zTex(r.z)}`)], [tab]);
  };
  const askB = (r: ZRow): ReturnType<typeof step> => {
    const mi: Mistake[] = [...ZROWS.filter((q) => q !== r).map((q) => mis(q.beta, `Das ist die Sicherheit für z = ${zText(q.z)}.`, "Zu jedem Faktor gehört genau eine Sicherheit.", "Suche die Sicherheit zu diesem Faktor.")), mis(r.z, "z ist der Faktor, gefragt ist die Sicherheit β in Prozent.", "β steht für die Wahrscheinlichkeit.", "Suche β.")];
    return step(`Welche Sicherheitswahrscheinlichkeit β gehört zu z = ${zText(r.z)}?`, [text("β = ", nf(r.beta, { unit: "%", mistakes: mi }))], `Suche z = ${zText(r.z)} in der Tabelle der Sigma-Regeln.`, `β = ${betaText(r.beta)}`,
      [wl("Sigma-Regel", "Zu diesem Faktor gehört diese Sicherheit.", `z=${zTex(r.z)}\\;\\Leftrightarrow\\;\\beta=${betaTex(r.beta)}`)], [tab]);
  };
  const s1 = dir1 ? askZ(r1) : askB(r1), s2 = dir1 ? askB(r2) : askZ(r2);
  const leftRows = shuffle(rng, rows), rightRows = shuffle(rng, rows);
  const answer = leftRows.map((r) => rightRows.indexOf(r));
  const mistakes: { left: number; right: number; message: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== answer[i]) mistakes.push({ left: i, right: j, message: "Je größer z, desto größer die Sicherheit β." });
  const s3 = step("Ordne jedem Faktor z die Sicherheitswahrscheinlichkeit zu.", [{ t: "match", left: leftRows.map((r) => `z = ${zText(r.z)}`), right: rightRows.map((r) => betaText(r.beta)), answer, mistakes }],
    `Ordne z = ${rows.map((r) => zText(r.z)).join(", ")}: Welche Sicherheit gehört zum größten Faktor?`, rows.map((r) => `${zText(r.z)} ↔ ${betaText(r.beta)}`).join(", "),
    [wl("Zuordnung", "Je größer der Faktor z, desto breiter das Intervall und desto sicherer.", aligned(rows.map((r) => `z=${zTex(r.z)}&\\;\\Leftrightarrow\\;\\beta=${betaTex(r.beta)}`)))]);
  return { steps: [s1, s2, s3], context: `regeln2 ${r1.z}/${r2.z} ${dir1 ? "zb" : "bz"}` };
}

function regelnStufe3(rng: Rng): Draft {
  const [ra, rb] = sample(rng, ZROWS, 2);
  const ask = ra;
  const optRows = shuffle(rng, [ask, ...sample(rng, ZROWS.filter((r) => r !== ask), 3)]);
  const msgs: Record<number, string> = {};
  optRows.forEach((r, i) => { if (r !== ask) msgs[i] = `Das ist der Faktor für ${betaText(r.beta)}.`; });
  const s1 = step(`Für ein Prognoseintervall mit β = ${betaText(ask.beta)} braucht man den Faktor …`, [choiceFixed(optRows.map((r) => zText(r.z)), [optRows.indexOf(ask)], msgs)], `Suche β = ${betaText(ask.beta)} in der Tabelle der Sigma-Regeln.`, `z = ${zText(ask.z)}`,
    [wl("Sigma-Regel", "Zu dieser Sicherheit gehört dieser Faktor.", `\\beta=${betaTex(ask.beta)}\\;\\Leftrightarrow\\;z=${zTex(ask.z)}`)], [zTable(ZROWS)]);
  const wider = ra.beta > rb.beta;
  const s2 = step(`Bei gleichem n und p: Das ${betaText(ra.beta)}-Intervall ist … als das ${betaText(rb.beta)}-Intervall.`, [choiceFixed(["deutlich breiter", "deutlich schmaler", "gleich breit", "nicht vergleichbar"], [wider ? 0 : 1], { [wider ? 1 : 0]: "Je größer β, desto breiter das Intervall.", 2: "Verschiedene Faktoren z ergeben verschieden breite Intervalle.", 3: "Bei gleichem n und p unterscheiden sich die Intervalle nur im Faktor z." })],
    `Vergleiche die Faktoren zu ${betaText(ra.beta)} und ${betaText(rb.beta)}.`, wider ? "breiter" : "schmaler",
    [wl("Vergleich", `Der Faktor z ist ${wider ? "größer" : "kleiner"}: ${zText(ra.z)} gegen ${zText(rb.z)}.`)], [zTable(ZROWS)]);
  const row = pick(rng, ZROWS);
  const sg = pick(rng, [3, 4, 5, 6, 8, 10]);
  const L = Math.round(2 * row.z * sg * 1000) / 1000;
  const half = Math.round(row.z * sg * 1000) / 1000;
  const s3 = step(`Wie lang ist das ${betaText(row.beta)}-Prognoseintervall bei σ = ${sg}?`, [text("Länge = ", nf(L, { mistakes: [mis(half, "Das Intervall reicht von μ − zσ bis μ + zσ: zwei Seiten.", "z · σ ist nur die halbe Länge.", "Rechne beide Seiten von μ.")] }))], `Bei β = ${betaText(row.beta)} und σ = ${sg}: Wie weit reichen beide Seiten zusammen?`, `L = ${dText(L)}`,
    [wl("Länge", "Rechts und links von μ je z · σ.", `L=2\\cdot z\\cdot\\sigma=2\\cdot ${zTex(row.z)}\\cdot ${sg}=${dTex(L)}`)], [zTable(ZROWS)]);
  return { steps: [s1, s2, s3], context: `regeln3 ${ask.z}` };
}
export const regelnBlock: BlockDef = blk("sigmareg-regeln-zuordnen", (level, rng) => (level === 1 ? regelnStufe1(rng) : level === 2 ? regelnStufe2(rng) : regelnStufe3(rng)));

// ===========================================================================
// sigmareg-intervall-berechnen

function intStufe1(rng: Rng): Draft {
  const { s, sigma, pi } = retry(() => {
    const { s: ss, sigma: sg } = nicePair(rng);
    const p = progInt(ss.n, ss.p, 1, true);
    return p && p.sigma === sg ? { s: ss, sigma: sg, pi: p } : null;
  });
  const intro = [text(`${s.lead} ${s.xDef} Gesucht ist das Prognoseintervall zur Sicherheit ${betaText(68.3)}.`)];
  const s1 = muStep(s, pi.mu);
  const s2 = sigmaStep(s, sigma, false);
  const s3 = intervalStep(s, pi, "Bestimme das Prognoseintervall [μ − σ; μ + σ].", `Von n = ${s.n} und p = ${s.pText} aus: Wie weit liegen die Grenzen links und rechts von μ?`, false);
  return { intro, steps: [s1, s2, s3], context: `int1 ${s.id}` };
}
function intStufe2(rng: Rng): Draft {
  const z = pick(rng, [1, 2, 2, 3]);
  const { s, pi } = retry(() => {
    const ss = sitOf(rng, Array.from({ length: 17 }, (_, i) => 100 + 50 * i), (n, p) => p >= 0.1 && p <= 0.9 && binomSigma(n, p) > 4);
    const p = progInt(ss.n, ss.p, z);
    return p ? { s: ss, pi: p } : null;
  });
  const beta = zOf(z === 1 ? 68.3 : z === 2 ? 95.4 : 99.7).beta;
  const intro = [text(`${s.lead} ${s.xDef} Gesucht ist das Prognoseintervall zur Sicherheit ${betaText(beta)} (${sigWord(z)}-Intervall).`)];
  const s1 = muStep(s, pi.mu);
  const s2 = sigmaStep(s, pi.sigma, true);
  const s3 = intervalStep(s, pi, `Bestimme das Prognoseintervall. ${RULE_SENTENCE}`, `Rohgrenzen zu n = ${s.n}, p = ${s.pText} und z = ${zText(z)}: Welche ganzen Trefferzahlen bleiben?`, true);
  return { intro, steps: [s1, s2, s3], context: `int2 ${s.id} z=${z}` };
}
function intStufe3(rng: Rng): Draft {
  const row = pick(rng, rowsOf(1.64, 1.96, 2.58));
  const { s, pi } = retry(() => {
    const ss = sitOf(rng, Array.from({ length: 13 }, (_, i) => 400 + 100 * i), (n, p) => p >= 0.1 && p <= 0.9 && binomSigma(n, p) > 5);
    const p = progInt(ss.n, ss.p, row.z);
    return p ? { s: ss, pi: p } : null;
  });
  const intro = [text(`${s.lead} ${s.xDef} Gesucht ist das Prognoseintervall zur Sicherheit ${betaText(row.beta)}.`)];
  const zs = ["1,64", "1,96", "2", "2,58"];
  const msgs: Record<number, string> = {};
  zs.forEach((t, i) => { if (t !== zText(row.z)) { const r = ZROWS.find((q) => zText(q.z) === t)!; msgs[i] = `Das ist der Faktor für ${betaText(r.beta)}.`; } });
  const s1 = step(`Welcher Faktor z gehört zu β = ${betaText(row.beta)}?`, [choiceFixed(zs, [zs.indexOf(zText(row.z))], msgs)], `Suche β = ${betaText(row.beta)} in der Tabelle. Welcher Faktor steht dort?`, `z = ${zText(row.z)}`,
    [wl("Sigma-Regel", "Zu dieser Sicherheit gehört dieser Faktor.", `\\beta=${betaTex(row.beta)}\\;\\Leftrightarrow\\;z=${zTex(row.z)}`)], [zTable(ZROWS)]);
  const s2 = sigmaStep(s, pi.sigma, true);
  const s3 = intervalStep(s, pi, `Bestimme das Prognoseintervall. ${RULE_SENTENCE}`, `Rohgrenzen zu n = ${s.n} und p = ${s.pText}: Welche ganzen Trefferzahlen liegen auf der sicheren Seite?`, true);
  const count = pi.hi - pi.lo + 1;
  const mi: Mistake[] = [mis(pi.hi - pi.lo, "Beide Grenzen gehören zum Intervall: Zähle sie mit.", "Zählt man von der unteren bis zur oberen Grenze, ist es eine Trefferzahl mehr als die Differenz.", "Zähle die Trefferzahlen von der unteren bis zur oberen Grenze."), mis(roundDec(pi.hiRaw - pi.loRaw, 2), "Gefragt ist die Anzahl der ganzen Trefferzahlen im Intervall.", "Die Länge der Rohgrenzen ist keine Anzahl von Trefferzahlen.", "Zähle die ganzen Trefferzahlen.")].filter((m) => m.value !== count);
  const s4 = { ...step("Wie viele Trefferzahlen gehören zum Intervall?", [text("Anzahl = ", nf(count, { mistakes: mi }))], `Bei n = ${s.n}: Zähle die Trefferzahlen von der unteren bis zur oberen Grenze. Wie viele sind es, wenn beide Grenzen dazugehören?`, `${count}`,
    [wl("Zählen", "Beide Grenzen gehören zum Intervall.", `${pi.hi}-${pi.lo}+1=${count}\\,\\text{Trefferzahlen}`)]),
    hintRetry: `Der Abstand der Grenzen ist ${pi.hi} − ${pi.lo} = ${pi.hi - pi.lo}. Beide Grenzen gehören zum Intervall: Wie viele Trefferzahlen sind es dann?` };
  return { intro, steps: [s1, s2, s3, s4], context: `int3 ${s.id} z=${row.z}` };
}
export const intervallBlock: BlockDef = blk("sigmareg-intervall-berechnen", (level, rng) => (level === 1 ? intStufe1(rng) : level === 2 ? intStufe2(rng) : intStufe3(rng)));
export type { Content };
export { randInt };
