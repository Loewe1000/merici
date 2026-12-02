// Stromverlauf beim Laden für wählbares R und C: Kurve I(t), Tangente bei t = 0, Marke bei t = τ (37 %) (Erklär-Level „rc-e-tau“).
// Werte aus tau.stufen.ts (sys.inputs): tau in s, i0 in µA, tautext = τ als Text mit Komma.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#let tw = float(sys.inputs.at("tau", default: "1"))
#let i0 = float(sys.inputs.at("i0", default: "600"))
#let tautext = sys.inputs.at("tautext", default: "1,0")

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.5, -1.45), (10.9, 4.65))

  let ox = 1.2
  let oy = 0.0
  let sx = 0.72
  let sy = 3.4 / 600
  achsen(ox, oy, 12.4 * sx, 3.8, range(7).map(k => (2 * k * sx, str(2 * k))), ((0, "0"), (200 * sy, "200"), (400 * sy, "400"), (600 * sy, "600")), xtitel: [$t$ in s], ytitel: [$I$ in µA])

  // Tangente bei t = 0 (schneidet die Zeitachse bei τ)
  line((ox, oy + i0 * sy), (ox + tw * sx, oy), stroke: (paint: mass, thickness: normal, dash: "dashed"))
  // Strom
  line(..kurve(v => i0 * calc.exp(-v / tw), 0, 12, 120, ox, oy, sx, sy), stroke: strahl-breite + akzent)
  // Marke bei τ: 37 % des Anfangsstroms
  let py = i0 / calc.e
  line((ox, oy + py * sy), (ox + tw * sx, oy + py * sy), stroke: hilfe)
  line((ox + tw * sx, oy), (ox + tw * sx, oy + py * sy), stroke: hilfe)
  circle((ox + tw * sx, oy + py * sy), radius: 0.09, fill: akzent, stroke: 1pt + papier)
  content((ox + tw * sx + 0.2, oy + py * sy + 0.08), t($37 thin %$ + [ von $I_0$], fill: akzent), anchor: "south-west", frame: "rect", fill: papier, stroke: none, padding: 0.03)
  circle((ox, oy + i0 * sy), radius: 0.09, fill: akzent, stroke: 1pt + papier)

  // τ auf der Zeitachse: kräftiger Strich und Wert in einer zweiten Zeile unter den Zahlen
  line((ox + tw * sx, oy + 0.12), (ox + tw * sx, oy - 0.12), stroke: kraeftig + mass)
  content((ox + tw * sx, oy - 0.78), t($tau = #tautext thin "s"$, fill: mass), anchor: "north")

  // Legende
  let lx = ox + 5.6
  line((lx, 3.75), (lx + 0.6, 3.75), stroke: strahl-breite + akzent)
  content((lx + 0.8, 3.75), t[Strom $I(t)$], anchor: "west")
  line((lx, 3.2), (lx + 0.6, 3.2), stroke: (paint: mass, thickness: normal, dash: "dashed"))
  content((lx + 0.8, 3.2), t[Tangente bei $t = 0$], anchor: "west")
})
