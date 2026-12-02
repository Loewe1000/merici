// Jahrgang 12/13 · Kapitel 3.6 (Teil 3, eA): intfkt-bestand-sachkontext.
// Einheiten in jeder Zeile des Lösungswegs. Taschenrechner nur in den Näherungsschritten der Stufe 3 (Rundung auf zwei Nachkommastellen).

import type { BlockDef, Rng } from "../types";
import { blk, byLevel } from "./util-k12-k2c";
import { N, TG, W, cl, dec, dtex, pick, retry, step, type Keys } from "./util-k12-k3c";
import { pmT, tmT } from "./util-k12-k3";

export const intfktBlocks3: BlockDef[] = [];
const MINUS = (s: string) => s.replace(/-/g, "−");
const KEYS_B: Keys = { exp: true, trig: true, fraction: true, powers: true };
/** Dezimalzahl als TeX mit Komma */
const T = (v: number) => dtex(v);
/** Dezimalzahl als Term-Feld-Text */
const I = (v: number) => String(cl(v));
const cf1 = (v: number) => (v === 1 ? "" : I(v));
const unit = (u: string) => `\\,\\text{${u}}`;

// ---------------------------------------------------------------------------
// Stufe 1: Bremsvorgang v(t) = v0 − a·t

interface Brake { sub: string; verb: string; aPool: number[]; tPool: number[]; vMin: number; vMax: number }
const BRAKES: Brake[] = [
  { sub: "Ein Zug", verb: "bremst vor einem Bahnhof", aPool: [0.5, 0.25, 0.4, 0.2], tPool: [40, 50, 60, 70, 80, 90, 100, 120], vMin: 15, vMax: 40 },
  { sub: "Ein Auto", verb: "bremst vor einer Ampel", aPool: [2, 2.5, 4, 5, 3], tPool: [4, 5, 6, 7, 8, 9, 10], vMin: 8, vMax: 25 },
  { sub: "Eine Straßenbahn", verb: "bremst vor einer Haltestelle", aPool: [1, 1.5, 2, 0.8], tPool: [5, 6, 8, 10, 12, 14], vMin: 6, vMax: 16 },
  { sub: "Ein Skateboardfahrer", verb: "rollt aus", aPool: [0.5, 0.4, 0.25], tPool: [8, 10, 12, 16], vMin: 3, vMax: 7 },
  { sub: "Ein Radfahrer", verb: "rollt zum Stehen", aPool: [0.5, 1, 1.5, 0.4], tPool: [4, 5, 6, 8, 10, 12], vMin: 3, vMax: 8 },
];

function bremsen(rng: Rng) {
  const b = pick(rng, BRAKES);
  const { a, T: tEnd, v0, s } = retry(() => {
    const a = pick(rng, b.aPool), tEnd = pick(rng, b.tPool);
    const v0 = cl(a * tEnd);
    const s = cl((v0 * tEnd) / 2);
    return v0 >= b.vMin && v0 <= b.vMax && Number.isInteger(s) ? { a, T: tEnd, v0, s } : null;
  });
  const half = cl(a / 2);
  const stopSubject = b.sub === "Ein Zug" ? "der Zug" : b.sub === "Ein Auto" ? "das Auto" : b.sub === "Eine Straßenbahn" ? "die Straßenbahn" : b.sub === "Ein Skateboardfahrer" ? "der Skateboardfahrer" : "der Radfahrer";
  const ans = `${I(v0)}x-${cf1(half)}x^2`;
  const m1 = [
    tmT(`${I(v0)}x-${cf1(a)}x^2`, "Beim Integrieren von −a·t entsteht −a/2·t².", "Der Faktor 1/2 beim Integrieren von t fehlt.", "Leite deine Antwort ab: Kommt v(t) heraus?", "Faktor 2 fehlt", 0, "Durch den neuen Exponenten teilen."),
    tmT(`${I(v0)}-${cf1(a)}x`, "Das ist die Geschwindigkeit v, nicht der Weg.", "Du hast v(x) angegeben statt eine Stammfunktion zu bilden.", "Der Weg s ist eine Stammfunktion von v.", "v statt s", 0, "s′ = v."),
  ];
  const sS1 = step(
    `Gib den Weg $s(x)$ in m an, den ${stopSubject} seit Beginn des Bremsens zurückgelegt hat.`,
    [{ t: "text", parts: ["$s(x)=$ ", TG(ans, ["x"], m1, KEYS_B), " (in m, x in s)"] }],
    `Welche Stammfunktion hat $v(t)=${T(v0)}-${T(a)}t$ als Ableitung, und was ergibt sie bei $x=0$?`,
    `s(x) = ${MINUS(ans)}`,
    [W("Weg als Integral", "Der Weg ist das Integral der Geschwindigkeit.", `s(x)=\\int_{0}^{x}\\left(${T(v0)}-${T(a)}\\,t\\right)\\mathrm{d}t=\\left[${T(v0)}\\,t-${T(half)}\\,t^{2}\\right]_{0}^{x}=${T(v0)}\\,x-${T(half)}\\,x^{2}\\quad\\left(\\text{in m}\\right)`)],
  );
  sS1.hintRetry = `Der Summand $${T(v0)}$ ergibt integriert $${T(v0)}x$. Behandle $-${T(a)}t$ genauso.`;
  const s2 = step(
    `Nach wie vielen Sekunden steht ${stopSubject} still?`,
    [{ t: "text", parts: ["Nach ", N(tEnd, [pmT(v0, "Das ist die Anfangsgeschwindigkeit in m/s, keine Zeit.", "Du hast v(0) abgelesen.", "Setze v(t) = 0 und löse nach t.", "Anfangsgeschwindigkeit statt Zeit", 0, "v(t) = 0 setzen.")]), " s"] }],
    `Stillstand heißt $v(t)=0$: Setze $${T(v0)}-${T(a)}t=0$.`,
    `t = ${tEnd} s`,
    [W("Stillstand", "v(t) = 0.", `${T(v0)}\\,\\tfrac{\\text{m}}{\\text{s}}-${T(a)}\\,\\tfrac{\\text{m}}{\\text{s}^{2}}\\cdot t=0\\ \\Rightarrow\\ t=\\frac{${T(v0)}\\,\\text{m/s}}{${T(a)}\\,\\text{m/s}^{2}}=${T(tEnd)}\\,\\text{s}`)],
  );
  s2.hintRetry = `Stelle $${T(v0)}-${T(a)}t=0$ um, dann bleibt $${T(a)}t=${T(v0)}$. Teile durch $${T(a)}$.`;
  const s3 = step(
    "Wie lang ist der Bremsweg?",
    [{ t: "text", parts: ["Bremsweg: ", N(s, [pmT(v0 * tEnd, "So weit käme das Fahrzeug bei gleichbleibender Anfangsgeschwindigkeit.", "Du hast v₀ · t gerechnet, aber die Geschwindigkeit nimmt ab.", "Setze die Stillstandszeit in s(x) ein.", "v₀ · t statt Integral", 0, "In s(x) einsetzen.")]), " m"] }],
    `In $s(x)$ steht $x$ für die Sekunden: Welches $x$ gehört zum Stillstand bei $v=${T(v0)}-${T(a)}t$?`,
    `s(${tEnd}) = ${dec(s)} m`,
    [W("Weg bis zum Stillstand", "Zeit in s(x) einsetzen.", `s(${T(tEnd)})=${T(v0)}\\,\\tfrac{\\text{m}}{\\text{s}}\\cdot ${T(tEnd)}\\,\\text{s}-${T(half)}\\,\\tfrac{\\text{m}}{\\text{s}^{2}}\\cdot\\left(${T(tEnd)}\\,\\text{s}\\right)^{2}=${T(v0 * tEnd)}\\,\\text{m}-${T(half * tEnd * tEnd)}\\,\\text{m}=${T(s)}\\,\\text{m}`)],
  );
  s3.hintRetry = `Bei $x=${T(tEnd)}$ ergibt der erste Summand $${T(v0)}\\cdot${T(tEnd)}=${T(v0 * tEnd)}$ m. Ziehe den zweiten Summanden davon ab.`;
  const intro = { t: "text" as const, parts: [`${b.sub} ${b.verb}. Für die Geschwindigkeit gilt $v(t)=${T(v0)}-${T(a)}\\,t$ ($t$ in s, $v$ in m/s). Beim Bremsbeginn ist $t=0$.`] };
  return { intro: [intro], steps: [sS1, s2, s3], context: "bremsen:" + b.sub };
}

// ---------------------------------------------------------------------------
// Stufe 2: Schwingung h′(t) = c·sin(k·t), Anfangswert h0

interface Wave { intro: (rate: string, h0: number) => string; unit: string; rateUnit: string; time: string; what: string; f: string; whatMin: string; whatMax: string; cPool: number[]; kPool: number[]; h0Pool: number[]; amp: [number, number]; mid: string }
const WAVES: Wave[] = [
  { intro: (r, h0) => `In einem Wellenbad hebt und senkt sich der Wasserspiegel. Die Änderungsrate der Wasserhöhe beträgt $h'(t)=${r}$ ($t$ in s, $h'$ in m/s). Zu Beginn steht das Wasser ${dec(h0)} m hoch.`, unit: "m", rateUnit: "m/s", time: "s", what: "Wasserhöhe", f: "h", whatMin: "Wie niedrig wird die Wasserhöhe mindestens?", whatMax: "Wie hoch steigt das Wasser höchstens?", cPool: [0.2, 0.4, 0.6, 0.8], kPool: [1, 2, 4], h0Pool: [1, 1.2, 1.5, 2], amp: [0.05, 0.4], mid: "Mittelwert" },
  { intro: (r, h0) => `Ein Kolben bewegt sich in einem Zylinder auf und ab. Für seine Geschwindigkeit gilt $s'(t)=${r}$ ($t$ in s, $s'$ in cm/s). Zu Beginn ist der Kolben ${dec(h0)} cm vom unteren Rand entfernt.`, unit: "cm", rateUnit: "cm/s", time: "s", what: "Lage", f: "s", whatMin: "Wie nah kommt der Kolben dem unteren Rand mindestens?", whatMax: "Wie weit entfernt vom unteren Rand ist der Kolben höchstens?", cPool: [2, 3, 4, 6], kPool: [1, 2, 4], h0Pool: [8, 10, 12, 15], amp: [0.4, 3], mid: "Mittelwert" },
  { intro: (r, h0) => `Der Wasserstand in einem Schleusenbecken schwankt. Für die Änderungsrate gilt $p'(t)=${r}$ ($t$ in min, $p'$ in cm/min). Zu Beginn beträgt der Wasserstand ${dec(h0)} cm.`, unit: "cm", rateUnit: "cm/min", time: "min", what: "Wasserstand", f: "p", whatMin: "Wie tief sinkt der Wasserstand mindestens?", whatMax: "Wie hoch steigt der Wasserstand höchstens?", cPool: [2, 3, 4, 6], kPool: [1, 2, 4], h0Pool: [80, 100, 120, 150], amp: [0.4, 3], mid: "Mittelwert" },
];

/** Typ der Änderungsrate: sin (Minimum am Start), msin = −sin (Maximum am Start), cos (beide Extremwerte ≠ Start) */
type WT = "sin" | "msin" | "cos";
function welle(rng: Rng) {
  const w = pick(rng, WAVES);
  const wt: WT = pick(rng, ["cos", "cos", "sin", "msin"] as WT[]);
  const { c, k, h0 } = retry(() => {
    const c = pick(rng, w.cPool), k = pick(rng, w.kPool), h0 = pick(rng, w.h0Pool);
    const q = cl(c / k);
    const ok = q >= w.amp[0] && q <= w.amp[1] * (w.unit === "m" ? 1 : 2) && Math.abs(q * 100 - Math.round(q * 100)) < 1e-9;
    return ok && h0 - 2 * q > 0 ? { c, k, h0 } : null;
  });
  const q = cl(c / k);
  const f = w.f;
  const kx = k === 1 ? "" : I(k);
  const kT = k === 1 ? "" : T(k);
  const cf = (v: number) => (v === 1 ? "" : I(v));
  const rateTex = wt === "cos" ? `${T(c)}\\,\\cos\\left(${kT}t\\right)` : `${wt === "msin" ? "-" : ""}${T(c)}\\,\\sin\\left(${kT}t\\right)`;
  // Bestand: sin → h0+q−q·cos(kx); msin → h0−q+q·cos(kx); cos → h0+q·sin(kx)
  const base = wt === "sin" ? cl(h0 + q) : wt === "msin" ? cl(h0 - q) : h0;
  const ans = wt === "cos" ? `${I(h0)}+${cf(q)}sin(${kx}x)` : wt === "sin" ? `${I(base)}-${cf(q)}cos(${kx}x)` : `${I(base)}+${cf(q)}cos(${kx}x)`;
  const lo = wt === "sin" ? h0 : wt === "msin" ? cl(h0 - 2 * q) : cl(h0 - q);
  const hi = wt === "sin" ? cl(h0 + 2 * q) : wt === "msin" ? h0 : cl(h0 + q);
  const m1 = [
    tmT(wt === "cos" ? `${I(h0)}-${cf(q)}sin(${kx}x)` : wt === "sin" ? `${I(h0)}+${cf(q)}cos(${kx}x)` : `${I(h0)}-${cf(q)}cos(${kx}x)`, "Prüfe das Vorzeichen: Leite deinen Term ab und vergleiche mit der Änderungsrate.", "Das Vorzeichen der Stammfunktion stimmt nicht.", "Ableitung von sin ist cos, Ableitung von cos ist −sin.", "Vorzeichen bei sin/cos", 0, "Vorzeichen bei sin und cos."),
    ...(wt !== "cos" ? [tmT(`${I(h0)}${wt === "sin" ? "-" : "+"}${cf(q)}cos(${kx}x)`, `Zu Beginn muss die ${w.what} ${dec(h0)} ${w.unit} betragen.`, "Der Anfangswert wurde nicht berücksichtigt.", "Setze x = 0 in deinen Term ein und vergleiche.", "Anfangswert fehlt", 0, "Anfangswert beachten.")] : []),
    ...(k !== 1 ? [tmT(wt === "cos" ? `${I(h0)}+${I(c)}sin(${kx}x)` : wt === "sin" ? `${I(base)}-${I(c)}cos(${kx}x)` : `${I(base)}+${I(c)}cos(${kx}x)`, "Beim Integrieren von sin(kt) bzw. cos(kt) wird durch k geteilt.", "Der Faktor 1/k aus der inneren Funktion fehlt.", "Leite deinen Term ab und achte auf die innere Ableitung.", "durch k teilen", 0, "Durch k teilen.")] : []),
  ];
  const s1 = step(
    `Gib die ${w.what} $${f}(x)$ in ${w.unit} an.`,
    [{ t: "text", parts: [`$${f}(x)=$ `, TG(ans, ["x"], m1, KEYS_B), ` (in ${w.unit}, x in ${w.time})`] }],
    `Bei $x=0$ muss $${f}(x)=${dec(h0)}$ ${w.unit} sein: Welche Stammfunktion der Rate erfüllt das?`,
    `${f}(x) = ${MINUS(ans)}`,
    [W("Bestand", "Stammfunktion bilden und die Konstante so wählen, dass der Anfangswert stimmt.", `${f}(x)=${T(h0)}${unit(w.unit)}+\\int_{0}^{x}${rateTex}\\,\\mathrm{d}t`), W("Zusammenfassen", `Bei x = 0 muss ${dec(h0)} ${w.unit} herauskommen.`, `${f}(x)=${wt === "cos" ? `${T(h0)}${unit(w.unit)}+${T(q)}${unit(w.unit)}\\cdot\\sin\\left(${kT}x\\right)` : `${T(base)}${unit(w.unit)}${wt === "sin" ? "-" : "+"}${T(q)}${unit(w.unit)}\\cdot\\cos\\left(${kT}x\\right)`}`)],
  );
  const qCoef = q === 1 ? "" : T(q);
  const intPart = wt === "cos" ? `${qCoef}\\,\\sin\\left(${kT}x\\right)` : `${wt === "sin" ? "-" : ""}${qCoef}\\,\\cos\\left(${kT}x\\right)`;
  s1.hintRetry = `Die Rate ergibt integriert $${intPart}$. Wähle die Konstante so, dass $${f}(0)=${dec(h0)}$ ${w.unit} gilt.`;
  const ext = (isMin: boolean) => (isMin ? lo : hi);
  const lowRule = wt === "cos" ? "sin(kx) ≥ −1: Der Term wird am kleinsten, wenn sin(kx) = −1 ist." : wt === "sin" ? "cos(kx) ≤ 1: Der Term wird am kleinsten, wenn cos(kx) = 1 ist." : "cos(kx) ≥ −1: Der Term wird am kleinsten, wenn cos(kx) = −1 ist.";
  const highRule = wt === "cos" ? "sin(kx) ≤ 1: Der Term wird am größten, wenn sin(kx) = 1 ist." : wt === "sin" ? "cos(kx) ≥ −1: Der Term wird am größten, wenn cos(kx) = −1 ist." : "cos(kx) ≤ 1: Der Term wird am größten, wenn cos(kx) = 1 ist.";
  const lowCalc = wt === "cos" ? `${T(h0)}${unit(w.unit)}-${T(q)}${unit(w.unit)}` : wt === "sin" ? `${T(base)}${unit(w.unit)}-${T(q)}${unit(w.unit)}` : `${T(base)}${unit(w.unit)}-${T(q)}${unit(w.unit)}`;
  const highCalc = wt === "cos" ? `${T(h0)}${unit(w.unit)}+${T(q)}${unit(w.unit)}` : `${T(base)}${unit(w.unit)}+${T(q)}${unit(w.unit)}`;
  const wrongMin = [cl(base), ext(false)].filter((v) => v !== lo);
  const s2 = step(
    w.whatMin,
    [{ t: "text", parts: ["Mindestens: ", N(lo, [...wrongMin.map((v) => pmT(v, v === base && base !== lo ? `Das ist der ${w.mid}, nicht der Tiefstwert.` : "Das ist der Höchstwert, nicht der Tiefstwert.", "Du hast den falschen Extremwert von sin bzw. cos eingesetzt.", "Wann wird der trigonometrische Term am kleinsten?", "falscher Extremwert", 0, "Extremwerte von sin und cos."))]), ` ${w.unit}`] }],
    `Der Term $${wt === "cos" ? `${T(q)}\\,\\sin\\left(${kT}x\\right)` : `${wt === "msin" ? "" : "-"}${T(q)}\\,\\cos\\left(${kT}x\\right)`}$ schwankt zwischen $-${T(q)}$ und $+${T(q)}$ ${w.unit}: Welchen Wert nimmst du für den Tiefstwert?`,
    `${dec(lo)} ${w.unit}`,
    [W("Kleinster Wert", lowRule, `${f}_{\\min}=${lowCalc}=${T(lo)}${unit(w.unit)}`)],
  );
  const wrongMax = [cl(base), ext(true)].filter((v) => v !== hi);
  const s3 = step(
    w.whatMax,
    [{ t: "text", parts: ["Höchstens: ", N(hi, [...wrongMax.map((v) => pmT(v, v === base && base !== hi ? `Das ist der ${w.mid}, nicht der Höchstwert.` : "Das ist der Tiefstwert, nicht der Höchstwert.", "Du hast den falschen Extremwert von sin bzw. cos eingesetzt.", "Wann wird der trigonometrische Term am größten?", "falscher Extremwert", 0, "Extremwerte von sin und cos."))]), ` ${w.unit}`] }],
    `Bei $x=0$ steht $${f}$ auf $${dec(h0)}$ ${w.unit}: Welchen Extremwert der trigonometrischen Funktion setzt du ein?`,
    `${dec(hi)} ${w.unit}`,
    [W("Größter Wert", highRule, `${f}_{\\max}=${highCalc}=${T(hi)}${unit(w.unit)}`)],
  );
  return { intro: [{ t: "text" as const, parts: [w.intro(rateTex, h0)] }], steps: [s1, s2, s3], context: "welle:" + w.what + wt };
}

// ---------------------------------------------------------------------------
// Stufe 3: (A) Fallschirm, (B) Wirkstoff mit Taschenrechner (zwei Nachkommastellen)

function fallschirm(rng: Rng) {
  const V = pick(rng, [30, 40, 50, 60]);
  const { k, tEnd } = retry(() => {
    const k = pick(rng, [0.2, 0.25, 0.1, 0.5, 0.4]);
    const tEnd = pick(rng, [5, 8, 10, 12, 15, 20]);
    const kt = cl(k * tEnd);
    return kt === 2 || kt === 3 || kt === 4 ? { k, tEnd } : null;
  });
  const H0 = pick(rng, [1200, 1500, 2000, 2500, 3000]);
  const q = cl(V / k);
  const sVal = V * tEnd + q * (Math.exp(-k * tEnd) - 1);
  const rest = H0 - sVal;
  const ans = `${I(V)}x+${I(q)}e^(-${I(k)}x)-${I(q)}`;
  const m1 = [
    tmT(`${I(V)}x-${I(q)}e^(-${I(k)}x)`, "Der Weg beginnt bei 0: s(0) muss 0 sein.", "Die Konstante wurde nicht passend gewählt.", "Setze x = 0 in deinen Term ein.", "Konstante falsch", 0, "s(0) = 0."),
    tmT(`${I(V)}x-${I(V)}e^(-${I(k)}x)`, "Beim Integrieren von e^(−kt) wird durch −k geteilt.", "Der Faktor aus der inneren Ableitung fehlt.", "Leite e^(−kx) ab: Welcher Faktor kommt dazu?", "durch k teilen", 0, "Innere Ableitung beachten."),
    tmT(`${I(V)}x+${I(q)}e^(-${I(k)}x)`, "Der Weg beginnt bei 0: s(0) muss 0 sein.", "Die Konstante fehlt.", "Setze x = 0 in deinen Term ein.", "Konstante fehlt", 0, "s(0) = 0."),
  ];
  const s1 = step(
    "Gib den Fallweg $s(x)$ in m seit dem Absprung an.",
    [{ t: "text", parts: ["$s(x)=$ ", TG(ans, ["x"], m1, KEYS_B), " (in m, x in s)"] }],
    `Welche Stammfunktion hat $v(t)=${T(V)}-${T(V)}e^{-${T(k)}t}$ als Ableitung, und was ergibt sie bei $x=0$?`,
    `s(x) = ${MINUS(ans)}`,
    [W("Weg als Integral", "Weg = Integral der Geschwindigkeit.", `s(x)=\\int_{0}^{x}\\left(${T(V)}-${T(V)}\\,e^{-${T(k)}t}\\right)\\mathrm{d}t=\\left[${T(V)}\\,t+${T(q)}\\,e^{-${T(k)}t}\\right]_{0}^{x}\\quad\\left(\\text{in m}\\right)`), W("Grenzen einsetzen", "Einheiten: Zeit in s, Weg in m.", `s(x)=${T(V)}\\,x+${T(q)}\\,e^{-${T(k)}x}-${T(q)}\\quad\\left(\\text{in m}\\right)`)],
  );
  s1.hintRetry = `Der e-Teil $-${T(V)}e^{-${T(k)}t}$ ergibt integriert $${T(q)}e^{-${T(k)}x}$. Wähle die Konstante so, dass $s(0)=0$ gilt.`;
  const s2 = step(
    `Wie viele Meter ist der Springer nach ${tEnd} s gefallen? Runde auf zwei Nachkommastellen.`,
    [{ t: "text", parts: [`Nach ${tEnd} s: `, N(sVal, [pmT(V * tEnd, "So weit wäre der Springer bei konstanter Geschwindigkeit gefallen.", "Du hast nur den ersten Summanden berechnet.", "Setze x in den ganzen Term s(x) ein.", "nur erster Summand", 0, "Ganzen Term einsetzen.")], { round: 2 }), " m"] }],
    `Setze $x=${tEnd}$ in $s(x)$ ein: Welche Summanden werden dann zu null?`,
    `s(${tEnd}) ≈ ${dec(Math.round(sVal * 100) / 100)} m`,
    [W("Einsetzen", "Taschenrechner, auf zwei Nachkommastellen runden.", `s(${tEnd})=${T(V)}\\,\\tfrac{\\text{m}}{\\text{s}}\\cdot ${tEnd}\\,\\text{s}+${T(q)}\\,\\text{m}\\cdot e^{-${T(k * tEnd)}}-${T(q)}\\,\\text{m}\\approx ${T(Math.round(sVal * 100) / 100)}\\,\\text{m}`)],
  );
  s2.hintRetry = `Bei $x=${T(tEnd)}$ ergibt der erste Summand $${T(V)}\\cdot${T(tEnd)}=${T(V * tEnd)}$ m. Setze den e-Teil genauso ein.`;
  const s3 = step(
    `Der Absprung erfolgte aus ${H0} m Höhe. Wie hoch ist der Springer nach ${tEnd} s über dem Boden? Auf zwei Nachkommastellen runden.`,
    [{ t: "text", parts: ["Höhe: ", N(rest, [pmT(sVal, "Das ist der Fallweg, nicht die Höhe über dem Boden.", "Du hast die Höhe nicht von der Absprunghöhe abgezogen.", "Höhe = Absprunghöhe − Fallweg.", "Fallweg statt Höhe", 0, "Absprunghöhe abziehen.")], { round: 2 }), " m"] }],
    `Nach $x=${tEnd}$ s ist der Springer $s(${tEnd})$ m gefallen: Was ziehst du von ${H0} m ab?`,
    `${dec(Math.round(rest * 100) / 100)} m`,
    [W("Höhe", "Absprunghöhe minus Fallweg.", `h=${T(H0)}\\,\\text{m}-${T(Math.round(sVal * 100) / 100)}\\,\\text{m}=${T(Math.round(rest * 100) / 100)}\\,\\text{m}`)],
  );
  const intro = { t: "text" as const, parts: [`Ein Fallschirmspringer springt nach dem Absprung zunächst im freien Fall. Für seine Geschwindigkeit gilt $v(t)=${T(V)}-${T(V)}\\,e^{-${T(k)}t}$ ($t$ in s, $v$ in m/s).`] };
  return { intro: [intro], steps: [s1, s2, s3], context: "fallschirm" };
}

function wirkstoff(rng: Rng) {
  const { R, k, tEnd, p } = retry(() => {
    const R = pick(rng, [4, 5, 6, 8, 10, 12]);
    const k = pick(rng, [0.5, 0.25, 0.2, 0.4, 0.1]);
    const tEnd = pick(rng, [2, 3, 4, 5, 6, 8]);
    const p = pick(rng, [0.5, 0.75, 0.9]);
    const tot = R / k;
    const target = tot * p;
    return Math.abs(target * 100 - Math.round(target * 100)) < 1e-9 && Number.isInteger(tot) && tot >= 10 && tot <= 60 && Number.isInteger(target) ? { R, k, tEnd, p } : null;
  });
  const tot = cl(R / k);
  const target = cl(tot * p);
  const mT = tot * (1 - Math.exp(-k * tEnd));
  const tx = -Math.log(1 - p) / k;
  const ans = `${I(tot)}-${I(tot)}e^(-${I(k)}x)`;
  const m1 = [
    tmT(`${I(tot)}e^(-${I(k)}x)`, "Zu Beginn ist noch kein Wirkstoff im Körper: M(0) muss 0 sein.", "Die Konstante fehlt.", "Setze x = 0 in deinen Term ein.", "Konstante fehlt", 0, "M(0) = 0."),
    tmT(`${I(R)}-${I(R)}e^(-${I(k)}x)`, "Beim Integrieren von e^(−kt) wird durch −k geteilt.", "Der Faktor 1/k fehlt.", "Leite e^(−kx) ab: Welcher Faktor kommt dazu?", "durch k teilen", 0, "Innere Ableitung beachten."),
  ];
  const s1 = step(
    "Gib die Wirkstoffmenge $M(x)$ in mg an, die bis zur Zeit $x$ zugeführt wurde.",
    [{ t: "text", parts: ["$M(x)=$ ", TG(ans, ["x"], m1, KEYS_B), " (in mg, x in h)"] }],
    `Welche Stammfunktion hat $r(t)=${T(R)}e^{-${T(k)}t}$ als Ableitung, und was ergibt sie bei $x=0$?`,
    `M(x) = ${MINUS(ans)}`,
    [W("Menge als Integral", "Menge = Integral der Zufuhrrate.", `M(x)=\\int_{0}^{x}${T(R)}\\,e^{-${T(k)}t}\\,\\mathrm{d}t=\\left[-${T(tot)}\\,e^{-${T(k)}t}\\right]_{0}^{x}\\quad\\left(\\text{in mg}\\right)`), W("Grenzen einsetzen", "Einheit: mg.", `M(x)=${T(tot)}\\,\\text{mg}-${T(tot)}\\,\\text{mg}\\cdot e^{-${T(k)}x}`)],
  );
  s1.hintRetry = `Der e-Teil $${T(R)}e^{-${T(k)}t}$ ergibt integriert $-${T(tot)}e^{-${T(k)}x}$. Wähle die Konstante so, dass $M(0)=0$ gilt.`;
  const s2 = step(
    `Wie viel Wirkstoff wurde nach ${tEnd} h zugeführt? Runde auf zwei Nachkommastellen.`,
    [{ t: "text", parts: [`Nach ${tEnd} h: `, N(mT, [pmT(R * tEnd, "So viel wäre es bei gleichbleibender Zufuhrrate.", "Du hast die abnehmende Rate nicht berücksichtigt.", "Setze x in M(x) ein.", "konstante Rate angenommen", 0, "In M(x) einsetzen.")], { round: 2 }), " mg"] }],
    `Setze $x=${tEnd}$ in beide Summanden von $M(x)$ ein und runde erst am Ende.`,
    `M(${tEnd}) ≈ ${dec(Math.round(mT * 100) / 100)} mg`,
    [W("Einsetzen", "Taschenrechner, auf zwei Nachkommastellen runden.", `M(${tEnd})=${T(tot)}\\,\\text{mg}-${T(tot)}\\,\\text{mg}\\cdot e^{-${T(k * tEnd)}}\\approx ${T(Math.round(mT * 100) / 100)}\\,\\text{mg}`)],
  );
  const expVal = Math.round(Math.exp(-k * tEnd) * 100) / 100;
  s2.hintRetry = `Bei $x=${T(tEnd)}$ ist $e^{-${T(k * tEnd)}}\\approx${T(expVal)}$. Setze beide Summanden ein.`;
  const s3 = step(
    `Nach welcher Zeit sind ${dec(target)} mg zugeführt? Auf zwei Nachkommastellen runden.`,
    [{ t: "text", parts: ["Nach ", N(tx, [pmT(target / R, "So lange dauert es bei gleichbleibender Zufuhrrate.", "Du hast die abnehmende Rate nicht berücksichtigt.", "Löse M(x) = Zielwert nach x.", "konstante Rate angenommen", 0, "M(x) gleichsetzen.")], { round: 2 }), " h"] }],
    `Setze $M(x)=${dec(target)}$ mg: Was bleibt vom e-Term übrig, wenn du die Gesamtmenge abziehst?`,
    `x ≈ ${dec(Math.round(tx * 100) / 100)} h`,
    [W("Gleichung", "M(x) gleich dem Zielwert setzen.", `${T(tot)}\\,\\text{mg}-${T(tot)}\\,\\text{mg}\\cdot e^{-${T(k)}x}=${T(target)}\\,\\text{mg}\\ \\Rightarrow\\ e^{-${T(k)}x}=${T(cl(1 - p))}`), W("Logarithmus", "Auf beiden Seiten ln anwenden; Taschenrechner, auf zwei Nachkommastellen runden.", `-${T(k)}\\,x=\\ln(${T(cl(1 - p))})\\ \\Rightarrow\\ x=\\frac{\\ln(${T(cl(1 - p))})}{-${T(k)}}\\approx ${T(Math.round(tx * 100) / 100)}\\,\\text{h}`)],
  );
  s3.hintRetry = `Ziehe $${T(target)}$ von $${T(tot)}$ ab, dann bleiben $${T(tot - target)}$. Teile das durch ${T(tot)}.`;
  const intro = { t: "text" as const, parts: [`Einem Patienten wird ein Medikament zugeführt. Die Zufuhrrate beträgt $r(t)=${T(R)}\\,e^{-${T(k)}t}$ ($t$ in h, $r$ in mg/h). Zu Beginn ist kein Wirkstoff im Körper.`] };
  return { intro: [intro], steps: [s1, s2, s3], context: "wirkstoff" };
}

intfktBlocks3.push(blk("intfkt-bestand-sachkontext", byLevel((_l, r) => bremsen(r), (_l, r) => welle(r), (_l, r) => (r() < 0.5 ? fallschirm(r) : wirkstoff(r)))));
