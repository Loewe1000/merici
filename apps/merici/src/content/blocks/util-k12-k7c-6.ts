// Jahrgang 12/13 · Kapitel 7.4 (Datei k12-k7c): schnittw-konstruieren (Regel `angle` der Gruppe vec, exakt geprüft).
// Siehe scratchpad q/DESIGN-KAP7.md (7.4) und q/INFRA-K6.md (Abschnitt 3).

import type { BlockDef, Content, Rng, VecRule } from "../types";
import { W, step, tn, pick, dotV, n2V, quotTex, fm, mx, mt, texVec, angTex, DEG, randV, alignedRows, type V3, vn,
} from "./util-k12-k7c";
import { regIn, makeAnglePair } from "./util-k12-k7";
import { eqn } from "./util-k12-k7a";

export const sw6Blocks: BlockDef[] = [];
const reg = regIn(sw6Blocks);
const once = <T,>(f: () => T | null): T | null => f();

/** Sonderwinkel θ zwischen den Vektoren: cos² = p/q, Wert von cos θ als TeX */
const ANG: Record<number, { cos2: [number, number]; cosTex: string }> = {
  30: { cos2: [3, 4], cosTex: "\\frac{\\sqrt{3}}{2}" },
  45: { cos2: [1, 2], cosTex: "\\frac{\\sqrt{2}}{2}" },
  60: { cos2: [1, 4], cosTex: "\\frac{1}{2}" },
};
const pairFor = (rng: Rng, theta: number): { a: V3; v: V3 } | null => {
  try {
    if (theta === 90) {
      const a = randV(rng, -3, 3, { maxZeros: 1 });
      if (a.every((x) => x === 0)) return null;
      // einen zu a senkrechten Vektor suchen
      for (let i = 0; i < 400; i++) {
        const v = randV(rng, -3, 3, { maxZeros: 1 });
        if (dotV(a, v) === 0 && v.some((x) => x !== 0)) return { a, v };
      }
      return null;
    }
    return makeAnglePair(rng, { cos2: ANG[theta].cos2, maxA: 3, maxV: 4 });
  } catch {
    return null;
  }
};

/** Konstruktion zeigen: cos θ aus den Zahlen */
function workedFor(a: V3, v: V3, theta: number, an: string, vname: string, kind: "cos" | "sin", alpha?: number, showA = true) {
  const la = n2V(a), lv = n2V(v), dot = dotV(a, v);
  const fn = kind === "sin" ? "\\sin" : "\\cos";
  const who = kind === "sin" ? "Gerade und Ebene" : "den Winkel";
  void who;
  if (theta === 90) {
    return [
      W("Senkrecht", "Der Winkel 90° entsteht, wenn das Skalarprodukt 0 ist.", `${vn(an)}\\cdot${vn(vname)}=${a.map((x, i) => `${x < 0 ? `\\left(${tn(x)}\\right)` : tn(x)}\\cdot ${v[i] < 0 ? `\\left(${tn(v[i])}\\right)` : tn(v[i])}`).join("+")}=0`),
    ];
  }
  const q = quotTex(Math.abs(dot), la, lv);
  return [
    W("Beispiel", "Ein passender Vektor (jedes Vielfache und jeder andere Vektor mit demselben Winkel geht auch).", showA ? alignedRows([`${vn(an)}=${texVec(a)}`, `${vn(vname)}=${texVec(v)}`]) : `${vn(vname)}=${texVec(v)}`),
    W("Probe", `${kind === "sin" ? "Bei Gerade und Ebene: Der Winkel zwischen u und n ist 90° minus den Schnittwinkel." : "Der Winkel zwischen den Vektoren folgt aus dem Kosinus."}`, `\\cos(\\beta)=\\frac{\\left|${vn(an)}\\cdot${vn(vname)}\\right|}{\\left|${vn(an)}\\right|\\cdot\\left|${vn(vname)}\\right|}=\\frac{${tn(Math.abs(dot))}}{\\sqrt{${tn(la)}}\\cdot\\sqrt{${tn(lv)}}}=${q}${q === ANG[theta].cosTex ? "" : `=${ANG[theta].cosTex}`}\\ \\Rightarrow\\ \\beta=${angTex(theta)}${kind === "sin" && alpha !== undefined ? `\\ \\Rightarrow\\ ${fn}(\\alpha)=\\cos(\\beta),\\ \\alpha=${angTex(alpha)}` : ""}`),
  ];
}

function kon1(rng: Rng) {
  return once(() => {
    const theta = pick(rng, [45, 45, 60, 60, 30, 90, 90]);
    const pr = pairFor(rng, theta);
    if (!pr) return null;
    const rule: VecRule = theta === 90 ? { is: "orthogonal", to: [pr.a] } : { is: "angle", to: pr.a, deg: theta, acute: true };
    const intro = [{ t: "text", parts: ["Die Gerade g hat den Richtungsvektor a."] } as Content, mt(`${vn("a")}=${texVec(pr.a)}`)];
    const f = mx().t("\\vec{v}=").col(pr.v, { rule, name: "Richtungsvektor" }).done("left");
    const s = step(`Gib einen Richtungsvektor v einer Geraden h an, die g unter ${theta}° schneidet.`, [f], theta === 90 ? "Senkrecht: Das Skalarprodukt von a und v muss 0 sein." : `Der Winkel zwischen a und v soll ${theta}° betragen: Wähle v so, dass |a·v| = cos(${theta}°) · |a| · |v| gilt (Probieren mit kleinen Zahlen, Rechnen mit Wurzeln).`, `v = (${pr.v.map(fm).join(" | ")})ᵀ`, workedFor(pr.a, pr.v, theta, "a", "v", "cos"));
    return { intro, steps: [s], context: `kon1-${theta}` };
  });
}

function kon2(rng: Rng) {
  return once(() => {
    const theta = pick(rng, [60, 60, 45, 30, 90]);
    const pr = pairFor(rng, theta);
    if (!pr) return null;
    const F = randV(rng, -3, 3);
    const E1 = { n: pr.a, d: dotV(pr.a, F) };
    const rule: VecRule = theta === 90 ? { is: "orthogonal", to: [pr.a] } : { is: "angle", to: pr.a, deg: theta, acute: true };
    const intro = [{ t: "text", parts: ["Die Ebene E₁ ist gegeben."] } as Content, mt(eqn(E1, "E_1"))];
    const f = mx().t("\\vec{n}_2=").col(pr.v, { rule, name: "Normalenvektor" }).done("left");
    const s = step(`Gib einen Normalenvektor n₂ einer Ebene E₂ an, die E₁ unter ${theta}° schneidet.`, [f], theta === 90 ? "Senkrechte Ebenen haben senkrechte Normalenvektoren." : `Der Schnittwinkel zweier Ebenen ist der Winkel ihrer Normalenvektoren: Gesucht ist n₂ mit ${theta}° zu n₁ (n₁ liest du aus E₁ ab).`, `n₂ = (${pr.v.map(fm).join(" | ")})ᵀ`, [W("Normalenvektor von E₁", "Die Zahlen vor x₁, x₂, x₃.", `\\vec{n}_1=${texVec(pr.a)}`), ...workedFor(pr.a, pr.v, theta, "n_1", "n_2", "cos", undefined, false)]);
    return { intro, steps: [s], context: `kon2-${theta}` };
  });
}

function kon3(rng: Rng) {
  return once(() => {
    const alpha = pick(rng, [30, 30, 45, 60]);
    const beta = 90 - alpha;
    const pr = pairFor(rng, beta);
    if (!pr) return null;
    const F = randV(rng, -3, 3);
    const E = { n: pr.a, d: dotV(pr.a, F) };
    const P = randV(rng, -3, 3);
    const intro = [{ t: "text", parts: ["Die Ebene E ist gegeben."] } as Content, mt(eqn(E, "E"))];
    const rule: VecRule = { is: "angle", to: pr.a, deg: beta, acute: true };
    const f = mx().t("\\vec{u}=").col(pr.v, { rule, name: "Richtungsvektor" }).done("left");
    const s = step(`Gib einen Richtungsvektor u einer Geraden g durch P(${P.map(fm).join(" | ")}) an, die E unter ${alpha}° schneidet.`, [f], `Bei Gerade und Ebene ist der Winkel zwischen u und n gleich 90° minus den Schnittwinkel: hier ${beta}°. Lies n aus E ab.`, `u = (${pr.v.map(fm).join(" | ")})ᵀ`, [W("Normalenvektor", "Die Zahlen vor x₁, x₂, x₃.", `\\vec{n}=${texVec(pr.a)}`), W("Winkel zwischen u und n", "Gerade und Ebene: Der Winkel zwischen u und n ergänzt den Schnittwinkel zu 90°.", `\\beta=90${DEG}-${angTex(alpha)}=${angTex(beta)}`), ...workedFor(pr.a, pr.v, beta, "n", "u", "cos", undefined, false)]);
    return { intro, steps: [s], context: `kon3-${alpha}` };
  });
}
reg("schnittw-konstruieren", kon1, kon2, kon3);
