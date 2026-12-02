// Feldlinien eines Plattenkondensators in der Seitenansicht: in der Mitte parallel und gleich dicht (homogenes Feld), am Rand nach außen gewölbt (Randfeld).
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-3.2, -2.3), (10.1, 1.95))

  let h = 2.0
  let l = 6.0
  platten(h, l: l)
  let pfeil = (end: "stealth", fill: ink, scale: 0.5)
  let strich = 0.8pt + ink

  // homogenes Feld: parallele Linien mit gleichem Abstand
  for i in range(9) {
    let x = 1.0 + i * 0.5
    line((x, h / 2), (x, -h / 2), stroke: strich, mark: pfeil)
  }
  // Randfeld rechts und links: nach außen gewölbte Linien
  for (x0, b) in ((5.5, 0.5), (5.95, 1.3)) {
    bezier((x0, h / 2), (x0, -h / 2), (x0 + b, h / 2 - 0.15), (x0 + b, -h / 2 + 0.15), stroke: strich, mark: pfeil)
    bezier((l - x0, h / 2), (l - x0, -h / 2), (l - x0 - b, h / 2 - 0.15), (l - x0 - b, -h / 2 + 0.15), stroke: strich, mark: pfeil)
  }

  // Vorzeichen der Platten (links über und unter dem Plattenende)
  ladung((-0.1, h / 2 + 0.5), true, r: 0.14)
  ladung((-0.1, -h / 2 - 0.5), false, r: 0.14)

  // Beschriftung: Klammer unter den parallelen Linien, Randfeld außen
  let yk = -h / 2 - 0.4
  line((1.0, yk + 0.12), (1.0, yk), (5.0, yk), (5.0, yk + 0.12), stroke: duenn + muted)
  content((3.0, yk - 0.1), beschriftung[homogenes Feld], anchor: "north")
  content((l + 1.2, 0), beschriftung[Randfeld], anchor: "west")
  content((-1.2, 0), beschriftung[Randfeld], anchor: "east")
  // Abstand d ganz rechts
  line((l + 0.3, h / 2 + 0.14), (l + 3.5, h / 2 + 0.14), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((l + 0.3, -h / 2 - 0.14), (l + 3.5, -h / 2 - 0.14), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((l + 3.2, h / 2), (l + 3.2, -h / 2), stroke: duenn + mass, mark: beidseitig)
  content((l + 3.4, 0), beschriftung(text(fill: mass)[$d$]), anchor: "west")
})
