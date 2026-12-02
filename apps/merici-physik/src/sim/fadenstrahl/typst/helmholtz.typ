// Helmholtzspulen: zwei gleiche Spulen im Abstand ihres Radius R, dazwischen der Glaskolben im fast homogenen Magnetfeld (Seitenansicht, schematisch).
#import "/packages/kern/typst/bild.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-2.6, -5.0), (6.6, 4.4))

  let R = 3.4
  let x2 = R
  let xm = R / 2

  // Achse
  line((-1.0, 0), (x2 + 1.0, 0), stroke: (paint: muted, thickness: duenn, dash: "dotted"))

  // Kolben (Glas) zwischen den Spulen
  circle((xm, 0), radius: 1.75, fill: flaeche, stroke: (paint: linie, thickness: normal))
  content((xm, -1.95), hinweis(align(center)[Glaskolben \ Feld fast homogen]), anchor: "north")

  // Feldlinien: im Kolben parallel und gleich dicht
  for y in (-1.2, -0.6, 0.0, 0.6, 1.2) {
    line((-0.2, y), (x2 + 0.7, y), stroke: kraeftig + mass, mark: spitze)
  }

  // Spulen als Ringe in schräger Ansicht
  for x in (0, x2) {
    circle((x, 0), radius: (0.38, R), stroke: 2.4pt + material, fill: none)
  }
  content((0, R + 0.25), beschriftung[Spule 1], anchor: "south")
  content((x2, R + 0.25), beschriftung[Spule 2], anchor: "south")

  // Radius R der Spule 1 (links) und Abstand R der Spulen (unten)
  masspfeil((-1.35, 0), (-1.35, R), beschriftung($R$), seite: "west", abstand: 0.1)
  line((-1.35 + 0.0, R), (-0.55, R), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((0, -R - 0.1), (0, -R - 0.9), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((x2, -R - 0.1), (x2, -R - 0.9), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  masspfeil((0, -R - 0.75), (x2, -R - 0.75), beschriftung[Abstand $R$], seite: "south", abstand: 0.08)

  // Feldrichtung
  content((x2 + 0.95, 0), text(fill: mass, $arrow(B)$), anchor: "west")
})
