// Schema der Elektronenbeugungsröhre (Erklär-Level „beugung-roehre“), nicht maßstäblich: Heizkreis, Anodenspannung, Folie, Kegel, Schirm mit zwei Ringen
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))
#let u(x, ..a) = text(size: 11pt, ..a, x)

#let xf = 5.6    // Folie
#let xs = 7.9    // Schirm
#let r1 = 0.5    // innerer Ring am Schirm
#let r2 = 0.95   // äußerer Ring am Schirm
#let hals = 0.7  // halbe Höhe des Halses
#let rk = 2.7    // Radius der Kugel
#let cx = 6.2    // Mittelpunkt der Kugel

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.3, -4.1), (11.8, 3.05))

  // Glaskolben: Hals und Kugel
  let ax = cx - rk * calc.cos(calc.asin(hals / rk))
  let a0 = 180deg - calc.asin(hals / rk)
  merge-path(close: true, fill: flaeche, stroke: kraeftig + linie, {
    line((0, -hals), (0, hals), (ax, hals))
    arc((), start: a0, delta: -2 * a0, radius: rk)
    line((), (0, -hals))
  })
  content((5.2, -2.25), t("Vakuum", style: "italic", fill: muted))

  // Heizkreis: Glühwendel mit zwei Zuleitungen aus dem Kolben und kleiner Heizspannungsquelle
  line((0.5, 0), (0.62, 0.3), (0.76, -0.3), (0.9, 0.3), (1.04, -0.3), (1.18, 0.3), (1.3, 0), stroke: kraeftig + heiss)
  line((0.5, 0), (0.5, -1.6), (0.78, -1.6), stroke: normal + ink)
  line((1.3, 0), (1.3, -1.6), (0.93, -1.6), stroke: normal + ink)
  line((0.78, -1.78), (0.78, -1.42), stroke: kraeftig + ink)
  line((0.93, -1.88), (0.93, -1.32), stroke: kraeftig + ink)
  content((0.86, -2.12), u($U_"H"$), anchor: "north")

  // Anode mit Loch
  rect((2.15, 0.12), (2.3, hals), fill: ink, stroke: none)
  rect((2.15, -0.12), (2.3, -hals), fill: ink, stroke: none)

  // Anodenspannung: Minuspol (kurzer Strich) an der Kathode, Pluspol (langer Strich) an der Anode
  line((1.3, -1.1), (1.45, -1.1), (1.45, -2.5), (1.7, -2.5), stroke: normal + ink)
  circle((1.3, -1.1), radius: 0.045, fill: ink, stroke: none)
  line((1.95, -2.5), (2.225, -2.5), (2.225, -hals), stroke: normal + ink)
  line((1.7, -2.7), (1.7, -2.3), stroke: kraeftig + ink)
  line((1.95, -2.85), (1.95, -2.15), stroke: kraeftig + ink)
  content((1.55, -2.95), u(strong[−]), anchor: "north")
  content((2.1, -2.98), u(strong[+]), anchor: "north")
  content((2.6, -2.5), u($U_"A"$), anchor: "west")

  // Elektronenstrahl bis zur Folie, eine ausgefüllte Spitze
  line((1.45, 0), (xf - 0.02, 0), stroke: strahl-breite + strahl, mark: (..spitze, fill: strahl))
  content((3.95, 0.2), t("Elektronenstrahl", fill: strahl), anchor: "south")

  // Folie (höher als der Strahl breit ist)
  rect((xf - 0.05, -0.95), (xf + 0.05, 0.95), fill: material, stroke: none)
  content((xf, 1.1), t("Graphitfolie", fill: material), anchor: "south")

  // Kegel der gebeugten Elektronen (innen durchgezogen und gefüllt, außen gestrichelt)
  line((xf, 0), (xs, r1), (xs, -r1), close: true, fill: gebeugt.transparentize(82%), stroke: none)
  line((xf, 0), (xs, r1), stroke: kraeftig + gebeugt)
  line((xf, 0), (xs, -r1), stroke: kraeftig + gebeugt)
  line((xf, 0), (xs, r2), stroke: (paint: gebeugt, thickness: normal, dash: "dashed"))
  line((xf, 0), (xs, -r2), stroke: (paint: gebeugt, thickness: normal, dash: "dashed"))
  // ungebeugter Strahl hinter der Folie
  line((xf, 0), (xs, 0), stroke: (paint: strahl, thickness: normal, dash: "dashed"))

  // Leuchtschirm mit zwei Ringen (Seitenansicht: schmale Ellipsen)
  rect((xs - 0.06, -1.35), (xs + 0.06, 1.35), fill: muted, stroke: none)
  circle((xs, 0), radius: (0.17, r1), stroke: kraeftig + gebeugt)
  circle((xs, 0), radius: (0.17, r2), stroke: (paint: gebeugt, thickness: kraeftig, dash: (4pt, 3pt)))
  circle((xs, 0), radius: 0.07, fill: strahl, stroke: none)
  content((5.9, -1.3), t("gebeugte Elektronen", fill: gebeugt), anchor: "north")

  // Beschriftungen am Schirm (rechts außerhalb des Kolbens)
  content((9.55, 1.1), t("Leuchtschirm"), anchor: "west")
  line((9.5, 1.1), (xs + 0.12, 0.9), stroke: duenn + muted)
  content((9.55, 0.15), t("innerer Ring", fill: gebeugt), anchor: "west")
  line((9.5, 0.15), (xs + 0.1, r1 - 0.04), stroke: duenn + muted)
  content((9.55, -0.8), t("äußerer Ring", fill: gebeugt), anchor: "west")
  line((9.5, -0.8), (xs + 0.1, -r2 + 0.08), stroke: duenn + muted)

  // Beschriftungen Kathode und Anode
  content((0.9, 1.0), t("Glühkathode", fill: heiss), anchor: "south")
  line((0.9, 1.0), (0.9, 0.35), stroke: duenn + muted)
  content((2.6, 1.0), t("Anode"), anchor: "south")
  line((2.45, 1.0), (2.25, 0.8), stroke: duenn + muted)

  // Abstand L
  line((xf, -1.05), (xf, -3.5), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((xs, -1.45), (xs, -3.5), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  masspfeil((xf, -3.5), (xs, -3.5), t($L$, fill: mass), farbe: mass, seite: "north", abstand: 0.05)
})
