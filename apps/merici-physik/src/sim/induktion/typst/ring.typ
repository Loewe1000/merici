// Thomson-Ring beim Einschalten, Seitenansicht im Schnitt (Erklär-Level „induktion-e-lenz“), nicht maßstäblich:
// Spule mit Eisenkern, darüber der geschlossene Ring. Spulenstrom und Ringstrom fließen gegeneinander, das Gegenfeld zeigt nach unten, der Ring wird abgestoßen.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": feldsymbol
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-3.4, -2.75), (9.6, 3.6))

  let rk = 0.45        // halbe Breite des Kerns
  let xs = 0.95        // Abstand der Drähte von der Achse
  let yr = 0.9         // Höhe des Rings

  // Eisenkern
  rect((-rk, -2.5), (rk, 2.7), fill: flaeche, stroke: normal + linie)
  content((0, 2.8), beschriftung[Eisenkern], anchor: "south")

  // Spule im Schnitt: Strom kommt links aus der Zeichenebene heraus und geht rechts hinein (von oben gesehen gegen den Uhrzeigersinn, Feld nach oben)
  for k in range(5) {
    let y = -2.1 + k * 0.5
    feldsymbol((-xs, y), false, ink, r: 0.14, dicke: 0.9pt)
    feldsymbol((xs, y), true, ink, r: 0.14, dicke: 0.9pt)
  }
  line((-2.0, -1.1), (-xs - 0.25, -1.1), stroke: duenn + muted)
  content((-2.1, -1.1), beschriftung[Spule], anchor: "east")

  // Ring: Strom gegensinnig
  feldsymbol((-xs, yr), true, akzent, r: 0.14, dicke: 1.2pt)
  feldsymbol((xs, yr), false, akzent, r: 0.14, dicke: 1.2pt)
  line((-2.0, yr), (-xs - 0.25, yr), stroke: duenn + muted)
  content((-2.1, yr), beschriftung[Ring], anchor: "east")

  // Felder im Kern: B nach oben (Spule), Gegenfeld nach unten (Ring)
  line((-0.17, -1.9), (-0.17, 1.9), stroke: 1.6pt + strahl, mark: spitze)
  line((0.17, yr + 0.55), (0.17, yr - 0.55), stroke: 1.6pt + akzent, mark: spitze)
  content((-0.17, 2.15), beschriftung(text(fill: strahl, $B$)), anchor: "south", frame: "rect", fill: papier, stroke: none, padding: 1pt)

  content((rk + 0.12, yr - 0.45), beschriftung(text(fill: akzent, $B_"ind"$)), anchor: "west")

  // Kraft auf den Ring
  line((xs + 0.55, yr), (xs + 0.55, yr + 0.95), stroke: 2pt + mass, mark: spitze)
  content((xs + 0.75, yr + 0.55), beschriftung(text(fill: mass, $F$)), anchor: "west")

  // Schritte rechts
  let x = 2.9
  let z(y, farbe, nr, body) = {
    content((x, y), beschriftung(text(fill: farbe, weight: "bold")[#nr]), anchor: "north-west")
    content((x + 0.35, y), beschriftung(text(fill: farbe, body)), anchor: "north-west")
  }
  z(2.8, strahl, "1", [Spulenstrom steigt, \ das Feld $B$ im Kern wächst nach oben.])
  z(1.55, akzent, "2", [Der Fluss im Ring wächst, im Ring \ wird ein Strom induziert.])
  z(0.3, akzent, "3", [Er fließt gegen den Spulenstrom, sein \ Gegenfeld $B_"ind"$ zeigt nach unten.])
  z(-0.95, mass, "4", [Gegensinnige Ströme stoßen sich ab: \ Der Ring wird nach oben gestoßen.])
})
