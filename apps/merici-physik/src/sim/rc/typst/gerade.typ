// Messreihe beim Entladen: links I gegen t (Kurve), rechts ln(I) gegen t (Gerade) mit Steigungsdreieck (Erklär-Level „rc-e-gerade“).
// Werte aus gerade.stufen.ts (sys.inputs): tau in s, i0 in µA, dln = Δln(I) für Δt = 3 s als Text mit Komma.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#let tw = float(sys.inputs.at("tau", default: "2"))
#let i0 = float(sys.inputs.at("i0", default: "300"))
#let dln = sys.inputs.at("dln", default: "−1,50")
#let ts = range(7)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.4, -1.0), (11.6, 4.7))

  let sx = 0.66
  let xt = ts.map(k => (k * sx, str(k)))

  // ---- links: I gegen t ----
  let ox = 1.2
  let oy = 0.0
  let sy = 3.2 / 600
  achsen(ox, oy, 6.5 * sx, 3.6, xt, ((0, "0"), (200 * sy, "200"), (400 * sy, "400"), (600 * sy, "600")), xtitel: [$t$ in s], ytitel: [$I$ in µA], xunten: true)
  line(..kurve(v => i0 * calc.exp(-v / tw), 0, 6, 80, ox, oy, sx, sy), stroke: duenn + muted)
  for k in ts {
    circle((ox + k * sx, oy + i0 * calc.exp(-k / tw) * sy), radius: 0.09, fill: strahl, stroke: 1pt + papier)
  }

  // ---- rechts: ln(I) gegen t ----
  let ox = 7.0
  let sy = 0.46
  let f(v) = calc.ln(i0) - v / tw
  achsen(ox, oy, 6.5 * sx, 3.6, xt, ((0, "0"), (2 * sy, "2"), (4 * sy, "4"), (6 * sy, "6")), xtitel: [$t$ in s], ytitel: [$ln(I / "µA")$], xunten: true)
  line(..kurve(f, 0, 6, 2, ox, oy, sx, sy), stroke: normal + muted)
  // Steigungsdreieck zwischen t = 1 s und t = 4 s
  let a = (ox + 1 * sx, oy + f(1) * sy)
  let b = (ox + 4 * sx, oy + f(4) * sy)
  let c = (b.at(0), a.at(1))
  line(a, c, b, stroke: normal + mass)
  content((a.at(0) + 1.5 * sx, a.at(1) + 0.1), t($Delta t = 3 thin "s"$, fill: mass), anchor: "south")
  content((c.at(0) + 0.15, a.at(1) + 0.22), t(align(left)[$Delta ln(I)$ \ $= #dln$], fill: mass), anchor: "west")
  for k in ts {
    circle((ox + k * sx, oy + f(k) * sy), radius: 0.09, fill: akzent, stroke: 1pt + papier)
  }
})
