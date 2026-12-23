// Vom Ring zur Wellenlänge (Erklär-Level „beugung-winkel“), nicht maßstäblich: Ablenkwinkel α, Abstand L, Ringdurchmesser D und ein Ausschnitt der Folie mit dem Abstand d
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))

#let xf = 3.6    // Folie
#let xs = 9.2    // Schirm
#let r = 1.7     // Radius des inneren Rings (stark vergrößerter Winkel)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.2, -5.0), (11.6, 2.9))

  // einfallender Strahl, Folie, Schirm
  line((0.6, 0), (xf - 0.06, 0), stroke: strahl-breite + strahl, mark: (..spitze, fill: strahl))
  content((1.9, 0.2), t("Elektronen", fill: strahl), anchor: "south")
  rect((xf - 0.05, -1.0), (xf + 0.05, 1.0), fill: material, stroke: none)
  content((xf, 1.15), t("Folie", fill: material), anchor: "south")
  rect((xs - 0.06, -2.3), (xs + 0.06, 2.3), fill: muted, stroke: none)
  content((xs, 2.4), t("Schirm"), anchor: "south")

  // gebeugte Strahlen und ungebeugter Strahl
  line((xf, 0), (xs, r), stroke: kraeftig + gebeugt)
  line((xf, 0), (xs, -r), stroke: kraeftig + gebeugt)
  line((xf, 0), (xs, 0), stroke: (paint: muted, thickness: normal, dash: "dashed"))

  // Winkel α
  let w = calc.atan(r / (xs - xf))
  arc((xf, 0), start: 0deg, delta: w, radius: 2.1, anchor: "origin", stroke: normal + mass)
  content((xf + 2.42 * calc.cos(w / 2), 2.42 * calc.sin(w / 2)), t($alpha$, fill: mass))

  // Ringpunkte auf dem Schirm, Durchmesser D
  for y in (r, -r) {
    circle((xs, y), radius: 0.1, fill: gebeugt, stroke: none)
    line((xs + 0.15, y), (xs + 1.0, y), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  }
  masspfeil((xs + 0.8, -r), (xs + 0.8, r), t($D$, fill: mass), farbe: mass)

  // Abstand L
  line((xf, -1.1), (xf, -2.75), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((xs, -2.35), (xs, -2.75), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  masspfeil((xf, -2.65), (xs, -2.65), t($L$, fill: mass), farbe: mass, seite: "north", abstand: 0.05)

  // Ausschnitt der Folie: Atomreihen im Abstand d
  circle((xf, -0.55), radius: 0.16, stroke: duenn + muted)
  line((xf - 0.16, -0.6), (2.4, -3.0), stroke: duenn + muted)
  rect((0.3, -4.9), (2.9, -3.0), stroke: normal + linie, fill: flaeche, radius: 0.12)
  for i in range(3) {
    let y = -3.45 - 0.55 * i
    line((0.55, y), (2.15, y), stroke: (paint: muted, thickness: duenn, dash: "dashed"))
    for k in range(4) { circle((0.7 + 0.43 * k, y), radius: 0.11, fill: material, stroke: none) }
  }
  masspfeil((2.4, -4.0), (2.4, -3.45), t($d$, fill: mass), farbe: mass, abstand: 0.1)
  content((3.1, -3.95), hinweis[Ausschnitt der Folie:\ Atomreihen im Abstand $d$], anchor: "west")
})
