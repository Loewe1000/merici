// Spannung am Kondensator und Strom über zwei Perioden mit Zeitmarke (Erklär-Level „schwingkreis-e-phase“)
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))

#let k = int(sys.inputs.at("k", default: "0"))   // Zeitmarke in Achteln der Periode, 0 bis 16
#let T = 5.0          // Länge einer Periode in cm
#let yu = 4.5         // Mittellinie der Spannung
#let yi = 1.7         // Mittellinie des Stroms
#let amp = 1.0
#let xm = k / 8 * T

#let u(x) = amp * calc.cos(2 * calc.pi * x / T)
#let i(x) = -amp * calc.sin(2 * calc.pi * x / T)
#let kurve(f, y0, farbe) = {
  import cetz.draw: *
  let n = 96
  line(..range(n + 1).map(j => { let x = 2 * T * j / n; (x, y0 + f(x)) }), stroke: strahl-breite + farbe)
}

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-1.1, 0.25), (10.9, 6.05))

  // Achsen
  for (y0, nm, farbe) in ((yu, $U$, strahl), (yi, $I$, akzent)) {
    line((0, y0), (2 * T + 0.35, y0), stroke: duenn + muted, mark: (end: "stealth", fill: muted, scale: 0.6))
    line((0, y0 - amp - 0.2), (0, y0 + amp + 0.2), stroke: duenn + muted)
    content((0.18, y0 + amp + 0.25), t(nm, fill: farbe), anchor: "south-west")
  }
  content((2 * T + 0.45, yi), t($t$), anchor: "west")
  // Werte
  for (y0, p, m) in ((yu, $U_0$, $-U_0$), (yi, $I_0$, $-I_0$)) {
    line((-0.08, y0 + amp), (0.08, y0 + amp), stroke: duenn + muted)
    line((-0.08, y0 - amp), (0.08, y0 - amp), stroke: duenn + muted)
    content((-0.2, y0 + amp), t(p), anchor: "east")
    content((-0.2, y0 - amp), t(m), anchor: "east")
  }
  // Zeitachse: Ticks bei 0, T, 2T am unteren Rand
  for (j, lab) in ((0, $0$), (1, $T$), (2, $2 T$)) {
    line((j * T, yi - 0.08), (j * T, yi + 0.08), stroke: duenn + muted)
    content((j * T - if j == 0 { 0.12 } else { 0.0 }, yi - 0.2), t(lab, fill: muted), anchor: if j == 0 { "north-east" } else { "north" })
  }
  line((0, yu - 0.08), (0, yu + 0.08), stroke: duenn + muted)

  // Kurven
  kurve(u, yu, strahl)
  kurve(i, yi, akzent)

  // Viertelperiode: Maximum von I bei 3T/4, nächstes Maximum von U bei T
  let xa = 0.75 * T
  let xb = T
  for x in (xa, xb) {
    line((x, yi + amp + 0.1), (x, yu + amp + 0.1), stroke: (paint: mass, thickness: duenn, dash: "dotted"))
  }
  masspfeil((xa, 3.1), (xb, 3.1), t($T / 4$, fill: mass), farbe: mass, seite: "north", abstand: 0.12)

  // Zeitmarke
  line((xm, yi - amp - 0.2), (xm, yu + amp + 0.35), stroke: (paint: ink, thickness: normal, dash: "dashed"))
  circle((xm, yu + u(xm)), radius: 0.12, fill: strahl, stroke: 1pt + papier)
  circle((xm, yi + i(xm)), radius: 0.12, fill: akzent, stroke: 1pt + papier)
})
