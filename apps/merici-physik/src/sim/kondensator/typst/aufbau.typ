// Aufbau des Plattenkondensators: Seitenansicht mit Platten, Abstand d, Ladung ±Q, Spannung U und Feldlinien; rechts die Plattenfläche A von oben.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-3.6, -2.55), (11.6, 2.45))

  let h = 2.2
  let l = 6.0
  platten(h, l: l)
  let n = 12
  let r = 0.085
  let xs = range(n).map(i => (i + 0.5) * l / n)
  ladungen(xs.map(x => (x, h / 2 - r - 0.02)), true, r: r)
  ladungen(xs.map(x => (x, -h / 2 + r + 0.02)), false, r: r)
  linienpfeile(xs.map(x => ((x, h / 2 - 2 * r - 0.04), (x, -h / 2 + 2 * r + 0.04))))
  content((l / 2, h / 2 + 0.14 + 0.4), beschriftung(text(fill: akzent)[$+Q$]))
  content((l / 2, -h / 2 - 0.14 - 0.4), beschriftung(text(fill: strahl)[$-Q$]))
  content((l / 2, 0.0), box(fill: papier, inset: (x: 3pt, y: 1pt), beschriftung[$arrow(E)$]))

  // Abstand d
  line((l + 0.3, h / 2 + 0.14), (l + 0.9, h / 2 + 0.14), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((l + 0.3, -h / 2 - 0.14), (l + 0.9, -h / 2 - 0.14), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((l + 0.6, h / 2), (l + 0.6, -h / 2), stroke: duenn + mass, mark: beidseitig)
  content((l + 1.0, 0), beschriftung(text(fill: mass)[$d$]), anchor: "west")

  // Quelle mit Spannung U
  let xb = -2.3
  let yo = h / 2 + 0.07
  let yu = -h / 2 - 0.07
  batterie(xb)
  line((xb, 0.17), (xb, yo), stroke: 1pt + ink)
  line((xb, -0.17), (xb, yu), stroke: 1pt + ink)
  line((xb, yo), (0, yo), stroke: 1pt + ink)
  line((xb, yu), (0, yu), stroke: 1pt + ink)
  content((xb - 0.55, 0), beschriftung[$U$], anchor: "east")

  // Plattenfläche A von oben
  rect((9.4, -0.6), (10.9, 0.9), fill: flaeche, stroke: 1pt + material)
  content((10.15, 0.15), beschriftung(text(fill: mass)[$A$]))
  content((10.15, 1.35), hinweis[Platte von oben gesehen])
})
