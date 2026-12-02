// Richtung der Lorentzkraft: dieselbe Geschwindigkeit v und dasselbe Feld B (zeigt aus der Zeichenebene heraus) für eine positive Ladung
// und für ein Elektron. Die Kraft kehrt sich um. Farben: v = strahl, B = mass, F = akzent.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-2.3, -5.0), (7.5, 3.3))

  // Feldsymbol: Kreis mit Punkt = Feld zeigt auf dich zu
  let bsym(p, r: 0.12) = {
    circle(p, radius: r, stroke: 0.8pt + mass, fill: none)
    circle(p, radius: r * 0.28, fill: mass, stroke: none)
  }

  let feld(cx, plus) = {
    rect((cx - 2.1, -2.2), (cx + 2.1, 2.2), fill: flaeche, stroke: (paint: linie, thickness: duenn), radius: 0.15)
    let r = if plus { 1 } else { -1 }
    // Beschriftungsplätze: v neben dem Pfeil, F unter dem Pfeil (dort bleibt das Feld frei)
    let lv = (cx - r * 0.38, 1.2)
    let lf = (cx + r * 1.1, -0.45)
    for i in range(-3, 3) {
      for j in range(-3, 3) {
        let p = (cx + (i + 0.5) * 0.7, (j + 0.5) * 0.7)
        let frei(l) = calc.abs(p.at(0) - l.at(0)) > 0.4 or calc.abs(p.at(1) - l.at(1)) > 0.35
        if frei(lv) and frei(lf) { bsym(p) }
      }
    }
    // Ladung
    circle((cx, 0), radius: 0.3, fill: papier, stroke: normal + ink)
    content((cx, 0), text(size: 12pt, fill: ink, if plus { [+] } else { $-$ }))
    // Geschwindigkeit nach oben
    line((cx, 0.3), (cx, 1.8), stroke: strahl-breite + strahl, mark: spitze)
    content(lv, text(fill: strahl, $arrow(v)$))
    // Kraft: bei +: nach rechts, beim Elektron nach links
    line((cx + r * 0.3, 0), (cx + r * 1.85, 0), stroke: strahl-breite + akzent, mark: spitze)
    content(lf, text(fill: akzent, $arrow(F)$))
  }
  feld(0, true)
  feld(5.2, false)

  content((0, 2.75), beschriftung[positive Ladung], anchor: "south")
  content((5.2, 2.75), beschriftung[Elektron], anchor: "south")
  content((0, -2.6), beschriftung[rechte Hand], anchor: "north")
  content((5.2, -2.6), beschriftung[linke Hand], anchor: "north")

  // Legende
  let y0 = -3.65
  line((-2.1, y0), (-1.5, y0), stroke: strahl-breite + strahl, mark: spitze)
  content((-1.3, y0), beschriftung[$arrow(v)$ Geschwindigkeit der Ladung], anchor: "west")
  bsym((-1.8, y0 - 0.5))
  content((-1.3, y0 - 0.5), beschriftung[$arrow(B)$ Magnetfeld, zeigt aus der Zeichenebene heraus], anchor: "west")
  line((-2.1, y0 - 1.0), (-1.5, y0 - 1.0), stroke: strahl-breite + akzent, mark: spitze)
  content((-1.3, y0 - 1.0), beschriftung[$arrow(F)$ Lorentzkraft], anchor: "west")
})
