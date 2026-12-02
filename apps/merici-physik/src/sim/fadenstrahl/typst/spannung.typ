// Radius und Quadrat des Radius gegen die Beschleunigungsspannung bei festem Spulenstrom (1,5 A): r ~ √U_B, r² ~ U_B.
// Stufen: U in V. Werte: U (Zahl), r (cm, Zahl), rtext, r2text (mit Komma).
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let U = float(sys.inputs.at("U", default: "100"))
#let r0 = 2.885                // Radius bei 100 V und 1,5 A in cm
#let rtext = sys.inputs.at("rtext", default: "2,9")
#let r2text = sys.inputs.at("r2text", default: "8,3")
#let ux = 4.2 / 300             // cm im Bild je V
#let ry = 0.7                   // cm im Bild je cm (Radius)
#let qy = 0.14                  // cm im Bild je cm² (Radius zum Quadrat)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-1.0, -1.9), (10.6, 4.8))

  let rf(u) = r0 * calc.sqrt(u / 100)

  let achsen(ox, ytitel, yticks, yskala, ymax) = {
    // Achsen mit Pfeil
    line((ox, 0), (ox + 4.6, 0), stroke: duenn + ink, mark: (end: "stealth", fill: auto, scale: 0.6))
    line((ox, 0), (ox, ymax), stroke: duenn + ink, mark: (end: "stealth", fill: auto, scale: 0.6))
    for u in (100, 200, 300) {
      line((ox + u * ux, -0.07), (ox + u * ux, 0.07), stroke: duenn + ink)
      content((ox + u * ux, -0.12), hinweis[#u], anchor: "north")
    }
    for t in yticks {
      line((ox - 0.07, t * yskala), (ox + 0.07, t * yskala), stroke: duenn + ink)
      content((ox - 0.12, t * yskala), hinweis[#t], anchor: "east")
    }
    content((ox + 4.6, -0.5), hinweis[$U_B$ in V], anchor: "north-east")
    content((ox - 0.05, ymax + 0.1), hinweis(ytitel), anchor: "south")
  }
  // Hilfslinien und Punkt
  let punkt(ox, yw) = {
    let px = ox + U * ux
    let py = yw
    line((px, 0), (px, py), stroke: (paint: mass, thickness: duenn, dash: "dashed"))
    line((ox, py), (px, py), stroke: (paint: mass, thickness: duenn, dash: "dashed"))
    circle((px, py), radius: 0.1, fill: mass, stroke: none)
  }

  // links: r gegen U_B
  achsen(0, [$r$ in cm], (1, 2, 3, 4, 5), ry, 3.9)
  let n = 60
  line(..range(n + 1).map(i => { let u = 300 * i / n; (u * ux, rf(u) * ry) }), stroke: kraeftig + strahl)
  punkt(0, rf(U) * ry)
  content((2.6, 4.2), hinweis[Wurzelkurve], anchor: "south")

  // rechts: r² gegen U_B
  let ox = 6.2
  achsen(ox, [$r^2$ in cm$""^2$], (5, 10, 15, 20, 25), qy, 3.9)
  line((ox, 0), (ox + 300 * ux, rf(300) * rf(300) * qy), stroke: kraeftig + strahl)
  punkt(ox, rf(U) * rf(U) * qy)
  content((ox + 2.6, 4.2), hinweis[Ursprungsgerade], anchor: "south")

  // Werte unter den Bildern
  content((2.1, -1.15), beschriftung(text(fill: mass)[$r = #rtext thin "cm"$]), anchor: "north")
  content((ox + 2.1, -1.15), beschriftung(text(fill: mass)[$r^2 = #r2text thin "cm"^2$]), anchor: "north")
})
