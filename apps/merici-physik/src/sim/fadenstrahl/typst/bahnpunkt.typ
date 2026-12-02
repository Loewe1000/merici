// Elektron auf der Kreisbahn im homogenen Feld (B zeigt aus der Zeichenebene heraus): Ort auf der Bahn wählbar (Stufen, Winkel seit dem Start in Grad).
// An jedem Ort steht die Kraft senkrecht zur Geschwindigkeit und zeigt zum Mittelpunkt. Werte: phi (Grad seit dem Start, gegen den Uhrzeigersinn).
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let phi = float(sys.inputs.at("phi", default: "60"))

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-3.5, -5.0), (3.5, 3.5))

  let R = 2.2
  let bsym(p, r: 0.12) = {
    circle(p, radius: r, stroke: 0.8pt + mass, fill: none)
    circle(p, radius: r * 0.28, fill: mass, stroke: none)
  }
  let pol(w, rr) = (rr * calc.cos(w * 1deg), rr * calc.sin(w * 1deg))

  // Lage von Elektron, Pfeilen und Beschriftungen (die Feldpunkte weichen ihnen aus)
  let w0 = -90
  let w = w0 + phi
  let e = pol(w, R)
  let vd = (-calc.sin(w * 1deg), calc.cos(w * 1deg))
  let fd = (-calc.cos(w * 1deg), -calc.sin(w * 1deg))
  let am(p, d, s) = (p.at(0) + s * d.at(0), p.at(1) + s * d.at(1))
  let vlab = am(e, vd, 1.6)
  let flab = am(am(e, fd, 0.8), vd, -0.5)
  let abstand(p, q) = calc.sqrt(calc.pow(p.at(0) - q.at(0), 2) + calc.pow(p.at(1) - q.at(1), 2))
  // kleinster Abstand eines Punktes von der Strecke a-b
  let abstand-strecke(p, a, b) = {
    let dx = b.at(0) - a.at(0)
    let dy = b.at(1) - a.at(1)
    let t = calc.max(0, calc.min(1, ((p.at(0) - a.at(0)) * dx + (p.at(1) - a.at(1)) * dy) / (dx * dx + dy * dy)))
    abstand(p, (a.at(0) + t * dx, a.at(1) + t * dy))
  }
  let frei(p) = (
    abstand(p, vlab) > 0.5 and abstand(p, flab) > 0.5 and abstand(p, e) > 0.6 and abstand-strecke(p, am(e, vd, 0.22), am(e, vd, 1.25)) > 0.3 and abstand-strecke(p, am(e, fd, 0.22), am(e, fd, 1.25)) > 0.3
  )
  rect((-3.4, -3.4), (3.4, 3.4), fill: flaeche, stroke: (paint: linie, thickness: duenn), radius: 0.15)
  for i in range(-4, 4) {
    for j in range(-4, 4) {
      let p = ((i + 0.5) * 0.8, (j + 0.5) * 0.8)
      let dist = calc.sqrt(p.at(0) * p.at(0) + p.at(1) * p.at(1))
      if calc.abs(dist - R) > 0.3 and not (calc.abs(p.at(0)) < 0.7 and p.at(1) < -2.3) and frei(p) { bsym(p) }
    }
  }

  // Bahn: noch nicht durchlaufen gestrichelt, durchlaufen kräftig
  circle((0, 0), radius: R, stroke: (paint: muted, thickness: duenn, dash: "dashed"), fill: none)
  if phi > 0 {
    let n = 60
    let pts = range(n + 1).map(i => pol(w0 + phi * i / n, R))
    line(..pts, stroke: strahl-breite + strahl)
  }
  // Start
  circle(pol(w0, R), radius: 0.07, fill: ink, stroke: none)
  if phi >= 330 {
    content((0.2, -1.65), hinweis[Start], anchor: "west")
  } else {
    content((0, -R - 0.3), hinweis[Start], anchor: "north")
  }

  // Mittelpunkt
  line((-0.12, 0), (0.12, 0), stroke: duenn + ink)
  line((0, -0.12), (0, 0.12), stroke: duenn + ink)

  // Elektron mit Geschwindigkeit (tangential) und Kraft (zum Mittelpunkt)
  line(am(e, vd, 0.22), am(e, vd, 1.25), stroke: strahl-breite + strahl, mark: spitze)
  line(am(e, fd, 0.22), am(e, fd, 1.25), stroke: strahl-breite + akzent, mark: spitze)
  // rechter Winkel zwischen v und F
  let a = 0.28
  line(am(e, vd, a), am(am(e, vd, a), fd, a), am(e, fd, a), stroke: duenn + ink)
  circle(e, radius: 0.2, fill: papier, stroke: normal + ink)
  content(e, text(size: 9pt, fill: ink, $-$))
  // Beschriftung: v hinter der Pfeilspitze, F neben dem Pfeil auf der Außenseite der Spitze
  content(vlab, text(fill: strahl, $arrow(v)$))
  content(flab, text(fill: akzent, $arrow(F)$))

  // Legende
  bsym((-3.2, -3.85))
  content((-2.9, -3.85), beschriftung[$arrow(B)$ zeigt aus der Zeichenebene heraus], anchor: "west")
  content((-3.3, -4.45), hinweis[Winkel seit dem Start: #calc.round(phi)°], anchor: "west")
})
