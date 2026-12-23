// Einheit in Worten für Bildschirmleser, Bruch als „pro“: „m/s²“ → „Meter pro Sekunde zum Quadrat“

const VORSAETZE: Record<string, string> = { f: "Femto", p: "Piko", n: "Nano", "µ": "Mikro", m: "Milli", c: "Zenti", d: "Dezi", h: "Hekto", k: "Kilo", M: "Mega", G: "Giga" };
const NAMEN: Record<string, string> = {
  m: "Meter", g: "Gramm", t: "Tonne", s: "Sekunde", min: "Minute", h: "Stunde", d: "Tag", a: "Jahr", A: "Ampere", K: "Kelvin", "°C": "Grad Celsius",
  mol: "Mol", lx: "Lux", N: "Newton", J: "Joule", W: "Watt", Wh: "Wattstunde", Ah: "Amperestunde", Pa: "Pascal", bar: "Bar", C: "Coulomb", V: "Volt", "Ω": "Ohm",
  F: "Farad", H: "Henry", T: "Tesla", Wb: "Weber", Hz: "Hertz", Bq: "Becquerel", Gy: "Gray", Sv: "Sievert", eV: "Elektronenvolt",
  l: "Liter", L: "Liter", u: "atomare Masseneinheit", "%": "Prozent", "°": "Grad", rad: "Radiant", "1": "eins",
};

function faktorName(f: string): string {
  const [, basis = f, hoch = ""] = /^(.*?)([⁻]?[¹²³])?$/.exec(f) ?? [];
  const name = NAMEN[basis] ?? (VORSAETZE[basis[0]!] && NAMEN[basis.slice(1)] ? VORSAETZE[basis[0]!]! + NAMEN[basis.slice(1)]!.toLowerCase() : basis);
  if (!hoch) return name;
  if (basis.endsWith("m") && hoch === "²") return `Quadrat${name.toLowerCase()}`;
  if (basis.endsWith("m") && hoch === "³") return `Kubik${name.toLowerCase()}`;
  return name + (hoch === "²" ? " zum Quadrat" : hoch === "³" ? " hoch drei" : " hoch minus eins");
}

/** gesprochener Name: „m/s²“ → „Meter pro Sekunde zum Quadrat“ */
export function einheitName(unit: string): string {
  const [zaehler = "", ...nenner] = unit.replace(/[()]/g, "").split("/").map((teil) => teil.split(/[·*⋅\s]+/).filter(Boolean).map(faktorName).join(" mal "));
  // „1/s“ heißt „pro Sekunde“
  return nenner.length && zaehler === "eins" ? `pro ${nenner.join(" pro ")}` : [zaehler, ...nenner].join(" pro ");
}
