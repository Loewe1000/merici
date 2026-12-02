// Laden und Entladen im Vergleich: Spannung am Kondensator und Strom, jeweils als Anteil von U_0 bzw. I_0, Zeit in Vielfachen von τ (Erklär-Level „rc-e-entladen“)
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.3, -0.7), (11.9, 4.6))

  let sx = 0.8
  let sy = 3.0
  let w = 5.5 * sx
  let xt = range(1, 6).map(k => (k * sx, if k == 1 { $tau$ } else { $#k tau$ }))
  let m = (paint: muted, thickness: duenn, dash: "dotted")

  // ---- Laden ----
  let ox = 1.3
  let oy = 0.0
  content((ox + 2.5 * sx, 4.25), text(weight: "bold", beschriftung[Laden]), anchor: "south")
  achsen(ox, oy, w, 3.5, xt, ((0, "0"), (0.37 * sy, [37 %]), (0.63 * sy, [63 %]), (sy, [100 %])), xtitel: [$t$])
  line((ox, oy + sy), (ox + 5.3 * sx, oy + sy), stroke: m)
  line(..kurve(v => 1 - calc.exp(-v), 0, 5, 60, ox, oy, sx, sy), stroke: strahl-breite + strahl)
  line(..kurve(v => calc.exp(-v), 0, 5, 60, ox, oy, sx, sy), stroke: strahl-breite + akzent)
  line((ox + sx, oy), (ox + sx, oy + 0.63 * sy), stroke: m)
  line((ox, oy + 0.63 * sy), (ox + sx, oy + 0.63 * sy), stroke: m)
  line((ox, oy + 0.37 * sy), (ox + sx, oy + 0.37 * sy), stroke: m)
  circle((ox + sx, oy + 0.63 * sy), radius: 0.09, fill: strahl, stroke: 1pt + papier)
  circle((ox + sx, oy + 0.37 * sy), radius: 0.09, fill: akzent, stroke: 1pt + papier)
  content((ox + 3.4 * sx, oy + sy + 0.1), t($U_C / U_0$, fill: strahl), anchor: "south")
  content((ox + 1.7 * sx, oy + 0.36 * sy), t($I / I_0$, fill: akzent), anchor: "west")

  // ---- Entladen ----
  let ox = 7.0
  content((ox + 2.5 * sx, 4.25), text(weight: "bold", beschriftung[Entladen]), anchor: "south")
  achsen(ox, oy, w, 3.5, xt, ((0, "0"), (0.37 * sy, [37 %]), (sy, [100 %])), xtitel: [$t$])
  line((ox, oy + sy), (ox + 5.3 * sx, oy + sy), stroke: m)
  line(..kurve(v => calc.exp(-v), 0, 5, 60, ox, oy, sx, sy), stroke: strahl-breite + strahl)
  line(..kurve(v => calc.exp(-v), 0, 5, 60, ox, oy, sx, sy), stroke: (paint: akzent, thickness: 1.2pt, dash: (3pt, 4pt)))
  line((ox + sx, oy), (ox + sx, oy + 0.37 * sy), stroke: m)
  line((ox, oy + 0.37 * sy), (ox + sx, oy + 0.37 * sy), stroke: m)
  circle((ox + sx, oy + 0.37 * sy), radius: 0.09, fill: strahl, stroke: 1pt + papier)
  content((ox + 1.5 * sx, oy + 0.62 * sy), t[$U_C / U_0$ und $I / I_0$], anchor: "west")
})
