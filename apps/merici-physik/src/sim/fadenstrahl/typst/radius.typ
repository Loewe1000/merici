// Radius messen: Die Skala steht hinter dem Strahl, Null an der Kanone. Der Strahl berührt sie oben im Durchmesser d, der Radius ist r = d : 2.
// Links Überblick (Maßstab 1 cm = 0,5 cm im Bild), rechts die Lupe mit Millimeterteilung (Beispiel d = 6,8 cm).
#import "/packages/kern/typst/bild.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-1.9, -2.6), (10.8, 5.5))

  let s = 0.5
  let rr = 3.4                    // Radius in cm (Beispiel)
  let d = 2 * rr

  // Skala (0 bis 9 cm) hinter dem Strahl
  rect((-0.25, 0), (0.25, 9 * s), fill: papier, stroke: (paint: linie, thickness: duenn))
  for k in range(10) {
    line((-0.25, k * s), (-0.05, k * s), stroke: duenn + ink)
    content((0.07, k * s + 0.03), hinweis[#k], anchor: "south-west")
  }
  // Kanone
  rect((-1.4, -0.3), (-0.25, 0.3), fill: papier, stroke: duenn + ink, radius: 0.06)
  content((-0.8, -0.45), hinweis[Kanone], anchor: "north")
  // Kreisbahn
  circle((0, rr * s), radius: rr * s, stroke: strahl-breite + strahl, fill: none)
  // Durchmesser d außen mit Hilfslinien
  line((0.4, 0), (2.3, 0), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((0.4, d * s), (2.3, d * s), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  masspfeil((2.1, 0), (2.1, d * s), beschriftung(text(fill: mass)[$d$]), farbe: mass, abstand: 0.1)
  // Radius vom Mittelpunkt zur Seite
  line((-0.35, rr * s), (-rr * s, rr * s), stroke: duenn + mass, mark: spitze)
  content((-1.0, rr * s + 0.1), beschriftung(text(fill: mass)[$r$]), anchor: "south")
  content((0.0, 5.0), hinweis[Überblick], anchor: "south")

  // Lupe: Ausschnitt 5,5 bis 7,5 cm mit Teilung in mm
  let ox = 6.6
  let k = 0.24                    // cm im Bild je mm
  rect((ox, 0), (ox + 1.3, 20 * k), fill: papier, stroke: (paint: linie, thickness: duenn))
  for m in range(21) {
    let wert = 55 + m              // in mm
    let y = m * k
    let cm = calc.rem(wert, 10) == 0
    line((ox, y), (ox + if cm { 0.45 } else { 0.22 }, y), stroke: duenn + ink)
    if cm { content((ox - 0.1, y), hinweis[#(wert / 10)], anchor: "east") }
  }
  // Strahl berührt die Skala bei 6,8 cm
  let ys = (d * 10 - 55) * k
  line((ox - 0.15, ys), (ox + 1.45, ys), stroke: strahl-breite + strahl)
  line((ox + 2.4, ys), (ox + 1.55, ys), stroke: duenn + strahl, mark: spitze)
  content((ox + 2.5, ys), beschriftung(text(fill: strahl)[Strahl]), anchor: "west")
  content((ox + 0.65, 20 * k + 0.1), hinweis[Lupe, Angaben in cm], anchor: "south")
  content((ox - 0.6, -0.25), hinweis[1 Teilstrich = 1 mm], anchor: "north-west")

  // Rechnung
  content((-1.8, -1.9), beschriftung(text(fill: mass)[$d = 6","8 thin "cm"$, also $r = frac(d, 2) = 3","4 thin "cm"$]), anchor: "west")
})
