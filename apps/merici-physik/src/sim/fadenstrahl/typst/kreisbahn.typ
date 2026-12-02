// Kreisbahn der Elektronen im Kolben (Blick auf die Bahnebene, B zeigt aus der Zeichenebene heraus). Der Radius folgt aus U_B und I (Stufen).
// Maßstab: 1 cm in der Röhre = 0,55 cm im Bild. Gestrichelt: Vergleichsbahn bei 100 V und 1,5 A. Werte: r in cm (Zahl), rtext (mit Komma).
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let r = float(sys.inputs.at("r", default: "2.88"))
#let rtext = sys.inputs.at("rtext", default: "2,9")
#let r0 = 2.88
#let s = 0.55

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-4.4, -6.3), (4.4, 4.4))

  let bsym(p, rr: 0.1) = {
    circle(p, radius: rr, stroke: 0.7pt + mass, fill: none)
    circle(p, radius: rr * 0.28, fill: mass, stroke: none)
  }
  let P(x, y) = (x * s, y * s)
  let gy = -5.0                    // Ausgang der Kanone (in cm der Röhre)
  let dist(x, y, cy, rr) = calc.abs(calc.sqrt(x * x + (y - cy) * (y - cy)) - rr)

  // Glaskolben
  circle((0, 0), radius: 7.8 * s, fill: flaeche, stroke: (paint: linie, thickness: normal))
  content(P(0, 6.55), hinweis[Glaskolben], anchor: "center")

  // Feld
  for i in range(-4, 4) {
    for j in range(-4, 4) {
      let x = (i + 0.5) * 1.9
      let y = (j + 0.5) * 1.9
      if calc.sqrt(x * x + y * y) < 7.0 and dist(x, y, gy + r, r) > 0.9 and dist(x, y, gy + r0, r0) > 0.9 and not (y > 5.8 and calc.abs(x) < 2.5) and not (y < -4.5 and x < 1.5 and x > -4.5) { bsym(P(x, y)) }
    }
  }

  // Kanone links vom Ausgang
  rect(P(-2.6, gy - 0.4), P(0, gy + 0.4), fill: papier, stroke: duenn + ink, radius: 0.06)
  content(P(-1.3, gy - 0.55), hinweis[Kanone], anchor: "north")

  // Vergleichsbahn und Bahn
  circle(P(0, gy + r0), radius: r0 * s, stroke: (paint: muted, thickness: normal, dash: "dashed"), fill: none)
  circle(P(0, gy + r), radius: r * s, stroke: strahl-breite + strahl, fill: none)
  // Pfeilspitze auf der Bahn (rechter Punkt, Bewegung nach oben)
  let cy = gy + r
  let punktau(w) = P(r * calc.cos(w * 1deg), cy + r * calc.sin(w * 1deg))
  line(punktau(-14), punktau(2), stroke: strahl-breite + strahl, mark: (end: "stealth", fill: auto, scale: 0.9))

  // Radius zum Punkt oben links, mit Beschriftung
  let w = 135
  let q = (r * calc.cos(w * 1deg), cy + r * calc.sin(w * 1deg))
  line(P(0, cy), P(q.at(0), q.at(1)), stroke: normal + mass)
  circle(P(0, cy), radius: 0.04, fill: mass, stroke: none)

  // Legende unter dem Kolben
  let y0 = -5.0
  content((-4.3, y0), beschriftung(text(fill: mass)[$r = #rtext thin "cm"$]), anchor: "west")
  line((-4.3, y0 - 0.55), (-3.7, y0 - 0.55), stroke: (paint: muted, thickness: normal, dash: "dashed"))
  content((-3.5, y0 - 0.55), hinweis[Vergleich: $U_B = 100 thin "V"$, $I = 1","5 thin "A"$], anchor: "west")
  bsym((-4.0, y0 - 1.05))
  content((-3.5, y0 - 1.05), hinweis[$arrow(B)$ zeigt aus der Zeichenebene heraus], anchor: "west")
})
