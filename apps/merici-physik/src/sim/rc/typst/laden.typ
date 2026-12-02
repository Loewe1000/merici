// Laden des Kondensators: Schaltung mit Spannungen und Ladung auf den Platten, daneben die Kurven U_C und I (Erklär-Level „rc-e-laden“).
// Werte aus laden.stufen.ts (sys.inputs): t = Zeit in s (bei R = 10 kΩ und C = 100 µF ist τ = 1 s, also t = t/τ).
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#let x = float(sys.inputs.at("t", default: "1"))
#let f-uc = 1 - calc.exp(-x)
#let f-i = calc.exp(-x)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.4, -0.2), (11.9, 4.9))

  // ---- Schaltung ----
  let xl = 0.2
  let xr = 3.5
  let yo = 4.1
  let yu = 0.5
  let ym = 2.3
  let draht = normal + ink
  // Batterie links (lange Platte oben = Pluspol), Widerstand oben, Kondensator rechts
  line((xl, yu), (xl, ym - 0.15), stroke: draht)
  line((xl, ym + 0.2), (xl, yo), stroke: draht)
  line((xl - 0.4, ym + 0.2), (xl + 0.4, ym + 0.2), stroke: kraeftig + ink)
  line((xl - 0.22, ym - 0.15), (xl + 0.22, ym - 0.15), stroke: kraeftig + ink)
  content((xl - 0.5, ym + 0.2), t($+$), anchor: "east")
  content((xl + 0.55, ym + 0.02), t($U_0$), anchor: "west")
  content((xl - 0.3, ym - 0.15), t($-$), anchor: "east")

  line((xl, yo), (1.2, yo), stroke: draht)
  rect((1.2, yo - 0.2), (2.2, yo + 0.2), stroke: draht, fill: papier)
  line((2.2, yo), (xr, yo), stroke: draht)
  content((1.7, yo + 0.35), t($R$), anchor: "south")

  line((xr, yo), (xr, ym + 0.55), stroke: draht)
  line((xr, ym - 0.55), (xr, yu), stroke: draht)
  line((xr - 0.5, ym + 0.55), (xr + 0.5, ym + 0.55), stroke: kraeftig + material)
  line((xr - 0.5, ym - 0.55), (xr + 0.5, ym - 0.55), stroke: kraeftig + material)
  content((xr + 0.65, ym), t($C$), anchor: "west")
  line((xr, yu), (xl, yu), stroke: draht)

  // Ladung auf den Platten (0 bis 6 Zeichen je Platte)
  let n = int(calc.round(f-uc * 5))
  for k in range(n) {
    let px = xr - 0.4 + 0.8 * k / 4
    content((px, ym + 0.36), text(size: 9pt, fill: ink, $+$))
    content((px, ym - 0.36), text(size: 9pt, fill: ink, $-$))
  }

  // Spannung am Widerstand U_R (unter dem Widerstand) und am Kondensator U_C (links vom Kondensator)
  line((1.2, yo - 0.5), (2.2, yo - 0.5), stroke: duenn + akzent, mark: beidseitig)
  content((1.7, yo - 0.62), t($U_R$, fill: akzent), anchor: "north")
  line((xr - 0.85, ym - 0.55), (xr - 0.85, ym + 0.55), stroke: duenn + strahl, mark: beidseitig)
  content((xr - 1.0, ym), t($U_C$, fill: strahl), anchor: "east")

  // Strom (technische Richtung), nur solange er sichtbar fließt
  if f-i > 0.03 {
    line((2.45, yo + 0.35), (3.15, yo + 0.35), stroke: kraeftig + akzent, mark: spitze)
    content((2.8, yo + 0.5), t($I$, fill: akzent), anchor: "south")
  } else {
    content((2.8, yo + 0.5), t($I approx 0$, fill: akzent), anchor: "south")
  }

  // ---- Kurven ----
  let ox = 6.6
  let oy = 0.8
  let sx = 0.9
  let sy = 3.0
  achsen(ox, oy, 5.5 * sx, 3.5, ((0, "0"), (sx, "1"), (2 * sx, "2"), (3 * sx, "3"), (4 * sx, "4"), (5 * sx, "5")), ((0, "0"), (sy / 2, "0,5"), (sy, "1")), xtitel: [$t$ in s])
  line((ox, oy + sy), (ox + 5.3 * sx, oy + sy), stroke: hilfe)
  line(..kurve(v => 1 - calc.exp(-v), 0, 5, 60, ox, oy, sx, sy), stroke: strahl-breite + strahl)
  line(..kurve(v => calc.exp(-v), 0, 5, 60, ox, oy, sx, sy), stroke: strahl-breite + akzent)
  // Zeitmarke
  line((ox + x * sx, oy), (ox + x * sx, oy + 3.3), stroke: hilfe)
  circle((ox + x * sx, oy + f-uc * sy), radius: 0.09, fill: strahl, stroke: 1pt + papier)
  circle((ox + x * sx, oy + f-i * sy), radius: 0.09, fill: akzent, stroke: 1pt + papier)
  content((ox + 3.2 * sx, oy + sy + 0.12), t($U_C / U_0$, fill: strahl), anchor: "south")
  content((ox + 0.4 * sx, oy + 0.86 * sy), t($I / I_0$, fill: akzent), anchor: "west", frame: "rect", fill: papier, stroke: none, padding: 0.04)
})
