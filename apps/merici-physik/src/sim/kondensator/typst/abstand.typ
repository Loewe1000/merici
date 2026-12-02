// Plattenkondensator in der Seitenansicht mit Plattenabstand als Regler. Werte aus abstand.stufen.ts (sys.inputs):
// modus = "an" (Quelle angeschlossen) oder "ab" (getrennt), d = Abstand in mm, n = Zahl der Ladungen je Platte (gleich der Zahl der Feldlinien).
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#let modus = sys.inputs.at("modus", default: "an")
#let dmm = float(sys.inputs.at("d", default: "5"))
#let n = int(sys.inputs.at("n", default: "16"))
#let h = dmm * 0.2   // Abstand in cm im Bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-4.1, -3.4), (9.7, 2.85))

  let l = 8.0
  platten(h, l: l)

  // Ladungen und Feldlinien: je Ladung eine Linie von + nach −
  let r = 0.085
  let xs = range(n).map(i => (i + 0.5) * l / n)
  ladungen(xs.map(x => (x, h / 2 - r - 0.02)), true, r: r)
  ladungen(xs.map(x => (x, -h / 2 + r + 0.02)), false, r: r)
  linienpfeile(xs.map(x => ((x, h / 2 - 2 * r - 0.04), (x, -h / 2 + 2 * r + 0.04))), spitzen: h > 1.0)

  // Beschriftung der Platten
  content((l / 2, h / 2 + 0.14 + 0.4), beschriftung(text(fill: akzent)[$+Q$]))
  content((l / 2, -h / 2 - 0.14 - 0.4), beschriftung(text(fill: strahl)[$-Q$]))

  // Abstand d rechts neben den Platten
  line((l + 0.3, h / 2 + 0.14), (l + 0.9, h / 2 + 0.14), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((l + 0.3, -h / 2 - 0.14), (l + 0.9, -h / 2 - 0.14), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((l + 0.6, h / 2), (l + 0.6, -h / 2), stroke: duenn + mass, mark: beidseitig)
  content((l + 1.0, 0), beschriftung(text(fill: mass)[$d$]), anchor: "west")

  // Quelle links: angeschlossen oder getrennt
  let xb = -2.3
  let yo = h / 2 + 0.07
  let yu = -h / 2 - 0.07
  batterie(xb)
  line((xb, 0.17), (xb, yo), stroke: 1pt + ink)
  line((xb, -0.17), (xb, yu), stroke: 1pt + ink)
  if modus == "an" {
    line((xb, yo), (0, yo), stroke: 1pt + ink)
    line((xb, yu), (0, yu), stroke: 1pt + ink)
    content((xb - 0.55, 0), beschriftung[$200 thin "V"$], anchor: "east")
    content((-4.0, -3.05), hinweis[Quelle angeschlossen: $U$ bleibt, $Q$ ändert sich], anchor: "west")
  } else {
    line((xb, yo), (-1.2, yo), stroke: 1pt + ink)
    line((xb, yu), (-1.2, yu), stroke: 1pt + ink)
    line((-0.55, yo), (0, yo), stroke: 1pt + ink)
    line((-0.55, yu), (0, yu), stroke: 1pt + ink)
    // offene Stelle in der Leitung: schräger Schalterstrich
    line((-1.2, yo), (-0.7, yo + 0.38), stroke: 1pt + ink)
    line((-1.2, yu), (-0.7, yu - 0.38), stroke: 1pt + ink)
    content((-4.0, -3.05), hinweis[Quelle getrennt: $Q$ bleibt, $U$ ändert sich], anchor: "west")
  }
  content((9.7, -3.05), hinweis[schematisch: je Ladung eine Feldlinie], anchor: "east")
})
