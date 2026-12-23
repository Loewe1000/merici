/**
 * Speisen und Geschirr der Küche. Jeder Schritt und jedes Gericht der Rezepte bekommt ein Modell: Zutat in Schüssel, Topf, Pfanne oder auf
 * dem Blech, am Ende auf dem Teller. Jedes Modell ist EIN Netz, Mitte im Ursprung, Unterkante y = 0, Halbmesser etwa 0,3.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { KuecheSetup } from "../../../course/universes/kueche";
import { Bau, FARBE, Q, zufall } from "../welt";

const KUPFER = "#cf7d4c";
const KUPFER_DUNKEL = "#a35a34";
const PORZELLAN = "#fffaf0";
const PORZELLAN_RAND = "#7fb6c4";
const KRUSTE = "#b9763a";
const BROT = "#f0cf94";
const GRUEN = "#5da33f";

/** Schritte, die nur im Zusammenhang sagen, was entsteht („backen“, „anrichten“) */
const ALLGEMEIN = new Set(["backen", "anrichten", "belegen", "bestreuen", "mischen", "untermischen", "glasieren", "verzieren", "pressen", "schmieren"]);
const GLEICH: Record<string, string> = { anmachen: "salat", waschen: "salat", kochen: "eier", "rösten": "toast", schnippeln: "obst", "anrühren": "joghurt", schneiden: "brotlaib", buttern: "butterbrot" };

/** Gericht, in das ein Schritt am Ende eingeht */
function gerichtVon(schritt: string, setup: KuecheSetup): string | undefined {
  const gesehen = new Set<string>();
  const offen = [schritt];
  while (offen.length) {
    const s = offen.shift()!;
    if (gesehen.has(s)) continue;
    gesehen.add(s);
    const treffer = Object.entries(setup.gerichte).find(([, teile]) => teile.includes(s));
    if (treffer) return treffer[0];
    offen.push(...Object.keys(setup.schritte).filter((n) => setup.schritte[n].braucht?.includes(s)));
  }
  return undefined;
}
/** Was ein Schritt sichtbar herstellt */
export function motiv(schritt: string, setup: KuecheSetup): string {
  if (GLEICH[schritt]) return GLEICH[schritt];
  // „käse“, „ei“, „tomate“ auf Röstbrot
  if (setup.schritte[schritt]?.braucht?.includes("rösten")) return `toast-${schritt}`;
  if (!ALLGEMEIN.has(schritt)) return schritt;
  const g = gerichtVon(schritt, setup) ?? schritt;
  if (g === "kuchen" && schritt === "backen") return "kuchenboden";
  if (g === "waffel" && schritt === "backen") return "waffel-pur";
  return g;
}

/** Kleine Stücke auf einem Haufen; `art`: Kugeln, Würfel oder Scheiben */
function haufen(b: Bau, farben: string[], n: number, r: number, hoch: number, gross: number, art: "kugel" | "wuerfel" | "scheibe" = "kugel", y = 0): Bau {
  for (let i = 0; i < n; i++) {
    const w = i * 2.4;
    const q = Math.sqrt((i + 0.5) / n);
    const p: [number, number, number] = [Math.cos(w) * r * q, y + hoch * (1 - q * q) + gross * 0.5, Math.sin(w) * r * q];
    const d: [number, number, number] = [zufall(i) * 3, zufall(i + 9) * 3, zufall(i + 5) * 3];
    const farbe = farben[i % farben.length];
    if (art === "kugel") b.kugel(gross, farbe, { p, s: [1, 0.86, 1] }, 8);
    else if (art === "wuerfel") b.quader(gross * 1.7, gross * 1.5, gross * 1.7, farbe, { p, r: d }, 0.012);
    else b.rohr(gross, gross, gross * 0.5, farbe, { p, r: [d[0] * 0.25, 0, d[2] * 0.25] }, 9);
  }
  return b;
}
const huegel = (b: Bau, farbe: string, r = 0.19, h = 0.12, y = 0) => b.kugel(r, farbe, { p: [0, y, 0], s: [1, h / r, 1] }, 14);
const scheibe = (b: Bau, y: number, oben: string, gross = 0.34) => b.quader(gross, 0.07, gross * 0.94, KRUSTE, { p: [0, y + 0.035, 0] }, 0.035).quader(gross * 0.86, 0.02, gross * 0.8, oben, { p: [0, y + 0.072, 0] }, 0.01);

/** Zutat ohne Gefäß */
function zutat(b: Bau, was: string): Bau {
  switch (was) {
    case "brotlaib":
      b.quader(0.36, 0.2, 0.22, KRUSTE, { p: [-0.04, 0.1, 0] }, 0.09);
      for (const [i, x] of [0.17, 0.24].entries()) b.quader(0.045, 0.19, 0.21, KRUSTE, { p: [x, 0.09, 0], r: [0, 0, -0.18 - i * 0.25] }, 0.02).quader(0.05, 0.15, 0.17, BROT, { p: [x + 0.004, 0.09, 0], r: [0, 0, -0.18 - i * 0.25] }, 0.02);
      return b;
    case "butterbrot": return scheibe(b, 0, "#fbe9a6").quader(0.1, 0.03, 0.08, "#ffe27a", { p: [0.03, 0.095, 0.02], r: [0, 0.4, 0] }, 0.01);
    case "brot": return scheibe(b, 0, "#fbe9a6").quader(0.27, 0.03, 0.25, "#f6b93b", { p: [0.01, 0.1, 0.005], r: [0, 0.35, 0] }, 0.012).kugel(0.045, FARBE.rot, { p: [-0.05, 0.13, 0.04], s: [1, 0.6, 1] }, 9).kugel(0.045, FARBE.rot, { p: [0.07, 0.13, -0.04], s: [1, 0.6, 1] }, 9).klumpen(0.045, GRUEN, { p: [0.03, 0.13, 0.08], s: [1.3, 0.5, 1] });
    case "toast": return scheibe(b, 0, "#e3a75c").quader(0.03, 0.012, 0.24, KRUSTE, { p: [-0.07, 0.085, 0] }, 0).quader(0.03, 0.012, 0.24, KRUSTE, { p: [0.07, 0.085, 0] }, 0);
    case "toast-käse": return scheibe(b, 0, "#e3a75c").quader(0.3, 0.035, 0.29, "#f8bd3a", { p: [0, 0.1, 0], r: [0, 0.2, 0] }, 0.015).kugel(0.03, "#d99a22", { p: [-0.06, 0.118, 0.04], s: [1, 0.2, 1] }, 8).kugel(0.024, "#d99a22", { p: [0.07, 0.118, -0.05], s: [1, 0.2, 1] }, 8).kugel(0.02, "#d99a22", { p: [0.05, 0.118, 0.08], s: [1, 0.2, 1] }, 8);
    case "toast-ei": return scheibe(b, 0, "#e3a75c").kugel(0.15, "#ffffff", { p: [0, 0.09, 0], s: [1.05, 0.18, 0.95] }, 14).kugel(0.06, "#ffb21f", { p: [0.01, 0.115, 0.01], s: [1, 0.7, 1] }, 12);
    case "toast-tomate": scheibe(b, 0, "#e3a75c"); for (const [x, z] of [[-0.07, -0.05], [0.07, -0.04], [0, 0.07]]) b.rohr(0.075, 0.075, 0.025, "#e04a31", { p: [x, 0.1, z] }, 12).rohr(0.05, 0.05, 0.01, "#f4775c", { p: [x, 0.115, z] }, 10); return b.klumpen(0.04, GRUEN, { p: [0.02, 0.14, 0], s: [1.4, 0.4, 1] });
    case "obst": case "obstsalat": case "obstteller": haufen(b, ["#e2412f", "#7fbf3f", "#f7a62b", "#7a4aa0", "#f6d84a", "#f08aa0"], 17, 0.19, 0.14, 0.055, was === "obst" ? "wuerfel" : "kugel"); if (was === "obstsalat") haufen(b, [FARBE.weiss], 9, 0.12, 0.05, 0.016, "kugel", 0.19); return b;
    case "joghurt": return huegel(b, "#fff6ea", 0.2, 0.1).kugel(0.09, "#ffffff", { p: [0.03, 0.1, 0], s: [1, 0.5, 1] }, 10);
    case "eier": case "ei": for (const [i, [x, z]] of [[-0.1, -0.03], [0.09, -0.06], [0, 0.11]].entries()) b.kugel(0.095, "#fffaf2", { p: [x, 0.05, z], s: [1.15, 0.75, 0.9], r: [0, i, 0] }, 12).kugel(0.047, "#ffb21f", { p: [x, 0.105, z], s: [1, 0.55, 1] }, 10); return b;
    case "wasser": b.rohr(0.2, 0.2, 0.02, "#7fd0e0", { p: [0, 0.02, 0] }, 18); return haufen(b, ["#e9fbff"], 8, 0.16, 0.01, 0.022, "kugel", 0.02);
    case "nudeln": case "pasta":
      for (let i = 0; i < 14; i++) b.ring(0.075 + zufall(i) * 0.045, 0.019, i % 2 ? "#f6cf63" : "#edbb4a", { p: [Math.cos(i * 2.4) * 0.1 * Math.sqrt(i / 14), 0.035 + 0.1 * (1 - i / 14), Math.sin(i * 2.4) * 0.1 * Math.sqrt(i / 14)], r: [Q + (zufall(i + 3) - 0.5) * 0.8, (zufall(i + 7) - 0.5) * 0.8, 0] });
      if (was === "pasta") { b.kugel(0.1, "#d8452e", { p: [0, 0.15, 0], s: [1, 0.45, 1] }, 12).klumpen(0.045, GRUEN, { p: [0.02, 0.2, 0], s: [1.4, 0.5, 1] }); }
      return b;
    case "pesto": return huegel(b, "#6aa637", 0.19, 0.09).kugel(0.03, "#a9d06c", { p: [0.06, 0.085, 0.03] }, 7).kugel(0.026, "#a9d06c", { p: [-0.06, 0.08, 0.05] }, 7).kugel(0.028, "#477d25", { p: [0, 0.09, -0.06] }, 7);
    case "gemüse": haufen(b, ["#f08a2c", "#f0a03c"], 9, 0.18, 0.09, 0.06, "scheibe"); for (const [x, z] of [[-0.09, 0.06], [0.1, 0.05], [0, -0.09]]) b.rohr(0.02, 0.025, 0.07, "#a8d17a", { p: [x, 0.13, z] }, 6).klumpen(0.065, "#3f8f3c", { p: [x, 0.19, z] }); return b;
    case "soße": return huegel(b, "#d9532e", 0.2, 0.08).kugel(0.035, "#f4935f", { p: [0.05, 0.075, 0.05] }, 7).klumpen(0.035, GRUEN, { p: [-0.05, 0.09, 0], s: [1.3, 0.5, 1] });
    case "reis": huegel(b, "#fffaf0", 0.17, 0.15); return haufen(b, ["#ffffff", "#f3ead6"], 12, 0.15, 0.13, 0.024);
    case "curry": huegel(b, "#e6a02c", 0.19, 0.09); return haufen(b, ["#e2573d", "#6db04a", "#fff6e6"], 9, 0.15, 0.07, 0.042, "wuerfel", 0.02);
    case "pfannkuchen": b.rohr(0.22, 0.225, 0.035, "#c98336", { p: [0, 0.018, 0] }, 20).rohr(0.19, 0.19, 0.01, "#edb861", { p: [0, 0.038, 0] }, 20); return b.kugel(0.03, "#c98336", { p: [0.06, 0.04, 0.04], s: [1, 0.2, 1] }, 8).kugel(0.024, "#c98336", { p: [-0.07, 0.04, -0.02], s: [1, 0.2, 1] }, 8);
    case "teig": return huegel(b, "#f7dda6", 0.19, 0.15).kugel(0.08, "#fde9bf", { p: [0.03, 0.12, 0.02], s: [1.1, 0.6, 1] }, 10);
    case "kuchenboden": case "kuchen": {
      b.profil([[0.055, 0], [0.24, 0], [0.25, 0.07], [0.2, 0.19], [0.13, 0.215], [0.07, 0.17], [0.055, 0]], "#b8743a", {}, 18);
      if (was === "kuchen") { b.profil([[0.062, 0.16], [0.235, 0.13], [0.206, 0.2], [0.13, 0.232], [0.065, 0.18]], "#f7a9ba", {}, 18); for (let i = 0; i < 6; i++) b.kugel(0.034, "#c9262f", { p: [Math.cos(i * 1.047) * 0.14, 0.25, Math.sin(i * 1.047) * 0.14] }, 9); }
      return b;
    }
    case "kekse": for (const [i, [x, z]] of [[-0.1, -0.08], [0.11, -0.07], [-0.09, 0.1], [0.1, 0.1]].entries()) { b.rohr(0.082, 0.09, 0.035, "#d69a4e", { p: [x, 0.02, z] }, 12); for (let k = 0; k < 4; k++) b.kugel(0.015, "#5a3420", { p: [x + Math.cos(k * 1.6 + i) * 0.045, 0.04, z + Math.sin(k * 1.6 + i) * 0.045] }, 6); } return b;
    case "blech": case "brötchen": for (const [x, z] of was === "blech" ? [[-0.12, -0.08], [0.12, -0.08], [-0.12, 0.1], [0.12, 0.1]] : [[0, 0]]) { const s = was === "blech" ? 1 : 1.75; b.kugel(0.095 * s, "#cf8a3f", { p: [x, 0.045 * s, z], s: [1.15, 0.72, 0.95] }, 12).quader(0.13 * s, 0.02 * s, 0.022 * s, "#f3cf94", { p: [x, 0.11 * s, z], r: [0, 0.3, 0] }, 0.008); } return b;
    case "salat": for (let i = 0; i < 12; i++) b.klumpen(0.085, ["#7cc04a", "#5da33f", "#a5d86c"][i % 3], { p: [Math.cos(i * 2.4) * 0.17 * Math.sqrt(i / 12), 0.05 + 0.09 * (1 - i / 12), Math.sin(i * 2.4) * 0.17 * Math.sqrt(i / 12)], s: [1.2, 0.55, 1], r: [zufall(i), i, 0] }); for (const [x, z] of [[-0.08, 0.07], [0.1, 0.03], [0, -0.08]]) b.kugel(0.045, "#e2412f", { p: [x, 0.16, z] }, 9); return b;
    case "pudding": return b.profil([[0, 0], [0.18, 0], [0.17, 0.05], [0.12, 0.17], [0.1, 0.19], [0, 0.19]], "#7a4527", {}, 14).kugel(0.06, "#fff6e6", { p: [0, 0.2, 0], s: [1.2, 0.6, 1.2] }, 9).kugel(0.034, "#c9262f", { p: [0, 0.25, 0] }, 9);
    case "suppe": huegel(b, "#ef8f35", 0.2, 0.05); for (const [i, [x, z]] of [[-0.08, 0.03], [0.08, 0.05], [0.02, -0.08]].entries()) b.kugel(0.04, ["#ffd76a", GRUEN, "#fff2d8"][i], { p: [x, 0.05, z], s: [1, 0.6, 1] }, 8); return b;
    case "ragout": huegel(b, "#8f3f26", 0.19, 0.08); return haufen(b, ["#6f3120", "#a85334", "#f0a03c"], 9, 0.14, 0.06, 0.045, "wuerfel", 0.02);
    case "braten": case "sonntagsessen": b.kugel(0.17, "#8f4a26", { p: [0, 0.11, 0], s: [1.35, 0.8, 0.95] }, 14); for (const x of [-0.11, 0, 0.11]) b.ring(0.142 - Math.abs(x) * 0.25, 0.01, "#f3deb0", { p: [x, 0.11, 0], r: [0, Q, 0], s: [0.95, 0.85, 1] }); return b.klumpen(0.05, GRUEN, { p: [0.16, 0.05, 0.12], s: [1.4, 0.6, 1] });
    case "kartoffeln": return haufen(b, ["#f3cd62", "#ecc04c"], 8, 0.17, 0.09, 0.075);
    case "auflauf": return b.quader(0.42, 0.07, 0.3, "#e8a63e", { p: [0, 0.035, 0] }, 0.03).kugel(0.05, "#c4702a", { p: [-0.1, 0.07, 0.04], s: [1.4, 0.3, 1] }, 8).kugel(0.05, "#c4702a", { p: [0.09, 0.07, -0.05], s: [1.4, 0.3, 1] }, 8).kugel(0.04, "#fff0b8", { p: [0.05, 0.07, 0.07], s: [1.4, 0.3, 1] }, 8);
    case "knödel": for (const [x, z] of [[-0.1, 0], [0.1, 0.03]]) b.kugel(0.115, "#f6e6bf", { p: [x, 0.09, z], s: [1, 0.9, 1] }, 12); return b.klumpen(0.03, GRUEN, { p: [-0.08, 0.2, 0.02], s: [1.4, 0.4, 1] });
    case "linsen": huegel(b, "#a5522c", 0.19, 0.1); return haufen(b, ["#c06a3a", "#8d4122"], 14, 0.16, 0.09, 0.028);
    case "waffel": case "waffel-pur": {
      b.rohr(0.22, 0.22, 0.05, "#d18f3c", { p: [0, 0.025, 0] }, 18);
      for (const d of [-0.12, -0.04, 0.04, 0.12]) { const l = 2 * Math.sqrt(0.21 ** 2 - d ** 2); b.quader(l, 0.022, 0.024, "#f0bd68", { p: [0, 0.055, d] }, 0.006).quader(0.024, 0.022, l, "#f0bd68", { p: [d, 0.055, 0] }, 0.006); }
      if (was === "waffel") b.kugel(0.085, "#ffffff", { p: [0, 0.1, 0], s: [1, 0.7, 1] }, 10).kugel(0.045, "#e2412f", { p: [0, 0.17, 0] }, 9).kugel(0.04, "#5a4ba0", { p: [0.1, 0.09, 0.06] }, 9);
      return b;
    }
    case "müsli": huegel(b, "#fffaf0", 0.2, 0.05); return haufen(b, ["#c98f45", "#e2b56a", "#7a4aa0", "#e2412f"], 14, 0.16, 0.06, 0.036, "kugel", 0.02);
    case "omelett": return b.teil(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 20, 1, false, 0, Math.PI), "#f7c948", { p: [-0.08, 0.045, 0], glatt: true }).kugel(0.04, "#e08f2a", { p: [0.02, 0.085, 0.03], s: [1.3, 0.25, 1] }, 8).klumpen(0.03, GRUEN, { p: [0.05, 0.095, -0.06], s: [1.2, 0.4, 1] }).klumpen(0.03, GRUEN, { p: [-0.02, 0.095, 0.1], s: [1.2, 0.4, 1] });
    default: {
      // Unbekannte Zutat (Rezepte aus der Werkstatt): bunter Haufen mit fester Farbe je Name
      const k = [...was].reduce((a, z) => a * 31 + z.charCodeAt(0), 7) % 997;
      const farben = ["#e2573d", "#f7bc43", "#5da33f", "#e98a3a", "#a98bc9", "#c98f55"];
      return haufen(b, [farben[k % 6], farben[(k + 2) % 6]], 11, 0.18, 0.12, 0.06);
    }
  }
}

type Gefaess = "schuessel" | "topf" | "pfanne" | "blech" | "form" | "teller" | "tief" | "brett" | "glas";
/** Halbmesser, für den die Zutat im Gefäß steht, und Höhe ihres Bodens */
const INNEN: Record<Gefaess, [number, number]> = { schuessel: [1.02, 0.12], topf: [1.02, 0.2], pfanne: [1.02, 0.05], blech: [1.08, 0.035], form: [1, 0.05], teller: [0.92, 0.04], tief: [0.86, 0.08], brett: [1, 0.04], glas: [1, 0] };

function gefaess(b: Bau, art: Gefaess): Bau {
  switch (art) {
    case "schuessel": return b.profil([[0, 0], [0.14, 0], [0.24, 0.11], [0.275, 0.2], [0.29, 0.2], [0.255, 0.09], [0.15, -0.0], [0, 0.03]], "#5aa7b3", {}, 22).ring(0.283, 0.016, PORZELLAN, { p: [0, 0.2, 0], r: [Q, 0, 0] });
    case "tief": return b.profil([[0, 0], [0.12, 0], [0.22, 0.08], [0.265, 0.14], [0.28, 0.14], [0.22, 0.05], [0, 0.03]], PORZELLAN, {}, 22).ring(0.27, 0.012, PORZELLAN_RAND, { p: [0, 0.142, 0], r: [Q, 0, 0] });
    case "topf":
      b.profil([[0, 0.01], [0.24, 0.01], [0.265, 0.05], [0.265, 0.3], [0.285, 0.31], [0.285, 0.325], [0.245, 0.325], [0.245, 0.06], [0, 0.06]], KUPFER, {}, 24).ring(0.272, 0.014, "#eba679", { p: [0, 0.318, 0], r: [Q, 0, 0] });
      for (const s of [-1, 1]) b.ring(0.07, 0.02, FARBE.messing, { p: [s * 0.29, 0.24, 0], r: [Q, 0, 0] });
      return b;
    case "pfanne": return b.profil([[0, 0], [0.23, 0], [0.285, 0.075], [0.295, 0.075], [0.24, 0.0], [0, 0.02]], KUPFER_DUNKEL, {}, 24).rohr(0.225, 0.225, 0.02, "#4d3a33", { p: [0, 0.03, 0] }, 22).ring(0.29, 0.012, KUPFER, { p: [0, 0.075, 0], r: [Q, 0, 0] }).quader(0.32, 0.035, 0.055, FARBE.holzDunkel, { p: [0.42, 0.1, 0.1], r: [0, -0.24, 0.12] }, 0.016);
    case "blech": return b.quader(0.62, 0.025, 0.46, "#59646c", { p: [0, 0.013, 0] }, 0.01).quader(0.62, 0.05, 0.02, "#7d8a94", { p: [0, 0.03, 0.23] }, 0.008).quader(0.62, 0.05, 0.02, "#7d8a94", { p: [0, 0.03, -0.23] }, 0.008).quader(0.02, 0.05, 0.46, "#7d8a94", { p: [0.31, 0.03, 0] }, 0.008).quader(0.02, 0.05, 0.46, "#7d8a94", { p: [-0.31, 0.03, 0] }, 0.008);
    case "form": return b.quader(0.54, 0.1, 0.4, "#c9573f", { p: [0, 0.05, 0] }, 0.045).quader(0.1, 0.03, 0.16, "#a84330", { p: [-0.31, 0.08, 0] }, 0.014).quader(0.1, 0.03, 0.16, "#a84330", { p: [0.31, 0.08, 0] }, 0.014);
    case "teller": return b.profil([[0, 0], [0.16, 0], [0.29, 0.045], [0.3, 0.055], [0.28, 0.055], [0.17, 0.028], [0, 0.028]], PORZELLAN, {}, 26).ring(0.255, 0.011, PORZELLAN_RAND, { p: [0, 0.05, 0], r: [Q, 0, 0] });
    case "brett": return b.quader(0.46, 0.04, 0.4, FARBE.holzHell, { p: [0, 0.02, 0] }, 0.02);
    case "glas": return b.profil([[0, 0], [0.09, 0], [0.115, 0.3], [0, 0.3]], "#f79a2b", {}, 16).profil([[0.112, 0.27], [0.122, 0.38], [0.112, 0.38], [0.104, 0.28]], "#dff3f5", {}, 16).rohr(0.012, 0.012, 0.34, FARBE.rot, { p: [0.05, 0.36, 0], r: [0, 0, -0.3] }, 7).rohr(0.085, 0.085, 0.02, "#ffc93c", { p: [-0.11, 0.34, 0.02], r: [Q, 0, 0.2] }, 14);
  }
}

const AUF_BRETT = new Set(["brotlaib", "butterbrot", "brot", "toast", "toast-käse", "toast-ei", "toast-tomate", "eier", "ei", "waffel", "waffel-pur", "kuchen", "omelett", "brötchen"]);
const IN_PFANNE = new Set(["pfannkuchen", "waffel-pur", "waffel", "toast", "omelett", "ragout"]);
const TIEF = new Set(["obstsalat", "müsli", "suppe", "curry", "pudding", "joghurt", "salat"]);

function setze(geo: THREE.BufferGeometry, gross: number, x: number, y: number, z: number): THREE.BufferGeometry {
  return geo.applyMatrix4(new THREE.Matrix4().makeScale(gross, gross, gross).setPosition(x, y, z));
}
function mitInhalt(art: Gefaess, inhalt: string[]): THREE.BufferGeometry {
  const teile = [gefaess(new Bau(), art).geometrie()];
  const [gross, y] = INNEN[art];
  const n = art === "glas" ? 0 : Math.min(4, inhalt.length);
  // Mehrere Beilagen teilen sich den Teller wie Tortenstücke
  for (let i = 0; i < n; i++) {
    const w = (i / n) * Math.PI * 2 - Q;
    const r = n === 1 ? 0 : 0.13;
    teile.push(setze(zutat(new Bau(), inhalt[i]).geometrie(), gross * [1, 1, 0.66, 0.58, 0.5][n], Math.cos(w) * r, y, Math.sin(w) * r * (n === 2 ? 0 : 1) + (n === 2 ? (i ? 0.02 : -0.02) : 0)));
    if (n === 2) teile[teile.length - 1].translate((i ? 1 : -1) * 0.13 - Math.cos(w) * r, 0, 0);
  }
  const g = mergeGeometries(teile)!;
  teile.forEach((t) => t.dispose());
  return g;
}

/** Fertiges oder laufendes Stück eines Schritts, mit dem Gefäß, in dem es entsteht */
export function stueckGeometrie(schritt: string, setup: KuecheSetup): THREE.BufferGeometry {
  const was = motiv(schritt, setup);
  const art = setup.schritte[schritt].art;
  if (was === "saft") return mitInhalt("glas", []);
  if (art === "herd") return mitInhalt(IN_PFANNE.has(was) ? "pfanne" : "topf", [was]);
  if (art === "ofen") return mitInhalt(was === "braten" || was === "auflauf" ? "form" : "blech", [was]);
  return mitInhalt(AUF_BRETT.has(was) ? "brett" : "schuessel", [was]);
}
/** Serviertes Gericht: Teller, auf dem alle Teile zu sehen sind */
export function gerichtGeometrie(gericht: string, setup: KuecheSetup): THREE.BufferGeometry {
  const teile = setup.gerichte[gericht] ?? [];
  const inhalt = teile.map((s) => motiv(s, setup));
  if (gericht === "saft") return mitInhalt("glas", []);
  if (inhalt.length === 1) return mitInhalt(TIEF.has(inhalt[0]) ? "tief" : "teller", inhalt);
  return mitInhalt("teller", inhalt);
}
export const leererTeller = (): THREE.BufferGeometry => gefaess(new Bau(), "teller").geometrie();
export const deckelGeometrie = (): THREE.BufferGeometry =>
  new Bau().profil([[0.285, 0], [0.28, 0.025], [0.17, 0.08], [0, 0.1]], KUPFER, {}, 24).kugel(0.045, FARBE.messing, { p: [0, 0.13, 0] }, 12).geometrie();
/** Kocht mit Deckel (der klappert), alles andere bleibt offen */
export const mitDeckel = (schritt: string, setup: KuecheSetup): boolean => setup.schritte[schritt].art === "herd" && !IN_PFANNE.has(motiv(schritt, setup));

export type Handgriff = "schneiden" | "ruehren" | "legen" | "waschen";
const GRIFF: Record<string, Handgriff> = {
  schneiden: "schneiden", schnippeln: "schneiden", "gemüse": "schneiden", tomate: "schneiden", obstteller: "schneiden", salat: "schneiden", brot: "schneiden",
  teig: "ruehren", "anrühren": "ruehren", mischen: "ruehren", untermischen: "ruehren", pesto: "ruehren", anmachen: "ruehren", "müsli": "ruehren", omelett: "ruehren",
  waschen: "waschen",
};
/** Wie Nutrotto bei einer Handarbeit arbeitet */
export const handgriff = (schritt: string): Handgriff => GRIFF[schritt] ?? "legen";
