// Beschreibung der 3D-Bausteine als Text: für den Text-Export (dump-tasks, MCP), für Bildschirmleser (aria-label) und
// für Gutachter. Nennt, was im Bild zu sehen ist – Körperart, Beschriftungen, Schnitte –, aber nur beschriftete Maße
// (ein nicht beschrifteter Wert bleibt auch im Text weg, damit nichts verraten wird, was das Bild nicht zeigt).
import type { Coord3Content, Solid3Content, Solid3Part, Vec3 } from "@app/src/content/types";

type Node = Solid3Content | Coord3Content;

const NAME: Record<string, string> = {
  cuboid: "Quader", cube: "Würfel", cubes: "Würfelbau", prism: "Prisma", pyramid: "Pyramide", cylinder: "Zylinder", cone: "Kegel",
  frustum: "Kegelstumpf", polyhedron: "Körper aus Ecken und Flächen", pyramidFrustum: "Pyramidenstumpf", sphere: "Kugel", hemisphere: "Halbkugel", revolve: "Rotationskörper", net: "Netz",
};
const POLY: Record<string, string> = { tetrahedron: "Tetraeder", octahedron: "Oktaeder", dodecahedron: "Dodekaeder", icosahedron: "Ikosaeder" };
const KEY: Record<string, string> = { a: "a", b: "b", c: "c", h: "Höhe", r: "Radius", r2: "oberer Radius", s: "Mantellinie", d: "Durchmesser", l: "Länge" };
const BODY: Record<string, string> = { cube: "Würfel", cuboid: "Quader", prism: "Prisma", pyramid: "Pyramide", cylinder: "Zylinder", cone: "Kegel", cutout: "Zuschnitt einer offenen Schachtel" };
const v3 = (p: readonly number[]) => `(${p.map((x) => String(Math.round(x * 100) / 100).replace(".", ",")).join("|")})`;

/** Körperart mit Zusätzen, z. B. „Quader“, „liegendes Dreiecksprisma“, „Kegelstumpf“ */
function partName(p: Solid3Part): string {
  let n = p.shape === "poly" ? POLY[p.kind] : NAME[p.shape];
  if (p.shape === "prism" || p.shape === "pyramid" || p.shape === "pyramidFrustum") {
    const base = Array.isArray(p.base) ? p.base.length : Math.round(p.base.n);
    const adj = base === 3 ? "dreieckige" : base === 4 ? "viereckige" : base === 5 ? "fünfeckige" : base === 6 ? "sechseckige" : `${base}-eckige`;
    n = p.shape === "prism" ? (base === 3 ? "Dreiecksprisma" : `Prisma mit ${adj} Grundfläche`) + (p.lying ? ", liegend" : "") : `${n} mit ${adj} Grundfläche`;
    if (p.shape === "pyramid" && p.apex) n += " (schief)";
  }
  if (p.shape === "revolve") n += p.axis === "z" || (!p.fn && p.axis !== "x") ? " (Gefäß)" : p.inner ? " (Hohlkörper)" : p.discs ? ` (mit ${p.discs.n} Zylinderscheiben, ${p.discs.mode === "under" ? "Untersumme" : "Obersumme"})` : " (Drehung um die x-Achse)";
  if (p.shape === "net") n = p.of ? `Netz ${p.of.body === "cutout" ? "(Zuschnitt)" : "eines Körpers"}: ${BODY[p.of.body]}` : "Netz aus Flächen";
  if (p.shape === "cubes") n += ` aus ${p.cells.length} Einheitswürfeln`;
  const extras: string[] = [];
  if (p.ghost) extras.push("durchsichtig");
  if ((p.shape === "cuboid" || p.shape === "cube") && p.hole) extras.push(`mit durchgehender Bohrung${p.hole.axis ? ` (Achse ${p.hole.axis})` : " von vorn nach hinten"}`);
  if (p.shape === "sphere" && p.globe) extras.push("mit Gradnetz");
  if (p.name) extras.push(`Name „${p.name}“`);
  const labels = Object.entries(p.labels ?? {}).filter(([, t]) => t).map(([k, t]) => `${KEY[k] ?? k} = ${t}`);
  if (labels.length) extras.push("beschriftet: " + labels.join(", "));
  const bl = (p.baseLabels ?? []).filter(Boolean);
  if (bl.length) extras.push("Grundfläche beschriftet: " + bl.join(", "));
  if (p.faceLabels?.length) extras.push("Flächen: " + p.faceLabels.join(", "));
  return n + (extras.length ? " (" + extras.join("; ") + ")" : "");
}

/** Kurzbeschreibung des Bildes */
export function solid3Text(node: Node): string {
  const parts = node.parts ?? [];
  const out: string[] = [];
  if (node.t === "solid3d") out.push(parts.length > 1 ? "Körper im Raum, drehbar" : "Körper im Raum, drehbar");
  if (parts.length) out.push(parts.map(partName).join("; "));
  for (const p of parts) {
    if (p.shape === "sphere" && p.globe) {
      const g = p.globe;
      const bits: string[] = [];
      if (g.grid !== false) bits.push(`Gradnetz alle ${g.grid ?? 30}°`);
      if (g.poles) bits.push("Pole N und S");
      for (const c of g.circles ?? []) bits.push(c.lat !== undefined ? `Breitenkreis ${c.lat}°${c.label ? ` „${c.label}“` : ""}` : `Längenkreis ${c.lon}°${c.full ? " (ganzer Kreis)" : ""}`);
      for (const q of g.points ?? []) bits.push(`Ort ${q.label ?? "·"} (${q.lat}°, ${q.lon}°)`);
      for (const a of g.arcs ?? []) bits.push(`${a.kind === "great" ? "Großkreisbogen" : "Bogen auf dem Breitenkreis"} von (${a.from.join("°, ")}°) nach (${a.to.join("°, ")}°)`);
      if (bits.length) out.push("Kugel: " + bits.join("; "));
    }
    if (p.shape === "revolve") out.push(`Rotationskörper: ${p.fn ? `Profil ${p.fn} von ${p.from} bis ${p.to}${p.inner ? ", innen " + p.inner : ""}` : "Profil aus Punkten"}${p.unbounded ? ", nach rechts unbegrenzt" : ""}${p.sweep ? "; Schieber „Drehwinkel“" : ""}`);
    if (p.shape === "net" && p.of?.body === "cutout") out.push(`Blech ${p.of.w} × ${p.of.l}, Ecken ${p.of.x ? "mit Quadraten ausgeschnitten" : ""}`);
    if (p.shape === "net") out.push("Faltkanten: " + (p.folds ?? p.of?.body === "cutout" ? "gestrichelt" : "durchgezogen") + "; Schieber „Falten“ wenn faltbar");
  }
  for (const c of node.cuts ?? []) out.push(`Schnittebene durch ${v3(c.p)} mit Normale ${v3(c.n)}${c.label ? ` „${c.label}“` : ""}${c.fill ? ", getönt" : ", nur gestrichelter Rand"}`);
  if (node.t === "solid3d") {
    const s = node;
    if (s.axes) out.push(`Koordinatensystem x₁ x₂ x₃${s.axisNames ? " (" + s.axisNames.join(", ") + ")" : ""}`);
    if (s.points?.length) out.push("Punkte: " + s.points.map((p) => `${p.label ?? "·"}${v3(p.at)}`).join(" "));
    if (s.segments?.length) out.push("Strecken: " + s.segments.map((q) => `${q.label ?? ""}${v3(q.from)}–${v3(q.to)}${q.arrow ? " (Pfeil)" : ""}${q.dashed ? " (gestrichelt)" : ""}`).join("; "));
    if (s.vectors?.length) out.push("Vektoren: " + s.vectors.map((v) => `${v.label ?? ""} Fuß ${v3(v.at ?? [0, 0, 0])} Vektor ${v3(v.v)}ᵀ`).join("; "));
    if (s.lines?.length) out.push("Geraden: " + s.lines.map((l) => `${l.label ?? ""} x = ${v3(l.p)} + t·${v3(l.u)}ᵀ`).join("; "));
    if (s.planes?.length) out.push("Ebenenstücke: " + s.planes.map((pl) => `${pl.label ?? ""} ${pl.points ? pl.points.map(v3).join("–") : `${v3(pl.p)} + r·${v3(pl.u)}ᵀ + s·${v3(pl.v)}ᵀ`}`).join("; "));
  }
  if (node.rights?.length) out.push(`${node.rights.length} rechte(r) Winkel markiert bei ${node.rights.map((r) => v3(r.at)).join(", ")}`);
  if (node.angles?.length) out.push("Winkelbögen: " + node.angles.map((a) => `${a.label ?? "Winkel"} bei ${v3(a.at)}`).join("; "));
  if (node.spheres?.length) out.push("Kugelhüllen: " + node.spheres.map((q) => `${q.label ?? ""} um ${v3(q.c as Vec3)}, Radius ${q.r}`).join("; "));
  if (node.dims?.length) out.push("Maßlinien: " + node.dims.map((d) => `${d.text ?? ""} von ${v3(d.from)} nach ${v3(d.to)}`).join("; "));
  if (node.noLabels) out.push("ohne Beschriftungen");
  return out.join(". ");
}

/** Kurzer Titel für aria-label (ohne Zahlen) */
export function solid3Alt(node: Solid3Content): string {
  if (node.alt) return node.alt;
  const names = (node.parts ?? []).map((p) => (p.shape === "poly" ? POLY[p.kind] : NAME[p.shape]) + (p.name ? ` ${p.name}` : ""));
  const uniq = names.length ? names.join(", ") : "Räumliche Zeichnung";
  return `${uniq} im Raum` + (node.cuts?.length ? " mit Schnittebene" : "") + (node.axes ? " im Koordinatensystem" : "");
}
