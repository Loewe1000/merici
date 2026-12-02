// Vom Winkel zum Ring (Seitenansicht): Folie, Kegel, Schirm, Abstand L, Ringdurchmesser D, Ablenkwinkel 2θ.
// Maßstab echt: R = L · tan(2θ). Nur die Folie ist größer gezeichnet. Alle Stufen haben denselben Rahmen.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))

#let th = float(sys.inputs.at("theta", default: "3.0"))
#let x0 = 1.4           // Folie
#let l = 6.5            // Abstand L
#let x1 = x0 + l        // Schirm
#let r = l * calc.tan(2 * th * 1deg)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.4, -3.45), (9.9, 2.65))

  // Strahl von links, eine ausgefüllte Spitze
  line((0, 0), (x0 - 0.07, 0), stroke: strahl-breite + strahl, mark: (..spitze, fill: strahl))
  content((0.6, 0.18), t("Strahl", fill: strahl), anchor: "south")

  // Kegel: gefüllt, Mantellinien durchgezogen; ungebeugter Strahl gestrichelt bis zum Schirm
  line((x0, 0), (x1, r), (x1, -r), close: true, fill: gebeugt.transparentize(82%), stroke: none)
  line((x0, 0), (x1, r), stroke: kraeftig + gebeugt)
  line((x0, 0), (x1, -r), stroke: kraeftig + gebeugt)
  line((x0, 0), (x1, 0), stroke: (paint: strahl, thickness: normal, dash: "dashed"))

  // Folie und Schirm wie in der Röhre; der Ring als schmale Ellipse
  rect((x0 - 0.05, -0.95), (x0 + 0.05, 0.95), fill: material, stroke: none)
  content((x0, 1.1), t("Folie", fill: material), anchor: "south")
  rect((x1 - 0.15, -1.85), (x1 + 0.15, 1.85), fill: muted, stroke: none)
  content((x1, 2.0), t("Schirm"), anchor: "south")
  circle((x1, 0), radius: (0.12, r), stroke: kraeftig + gebeugt)
  circle((x1, 0), radius: 0.07, fill: strahl, stroke: none)

  // Ablenkwinkel 2θ an der Folie: großer Bogen, Beschriftung an fester Stelle mit Führungslinie
  let ra = 3.5
  let w = 2 * th * 1deg
  arc((x0 + ra, 0), start: 0deg, stop: w, radius: ra, stroke: normal + mass)
  let pm = (x0 + ra * calc.cos(w / 2), ra * calc.sin(w / 2))
  line(pm, (x0 + ra + 0.3, 1.5), stroke: duenn + mass)
  content((x0 + ra + 0.35, 1.5), t($2 theta$, fill: mass), anchor: "west")

  // Ringdurchmesser D am Schirm; bei kleinem D zeigen die Pfeile von außen auf die Ränder
  let xd = x1 + 1.1
  line((x1 + 0.2, r), (xd + 0.15, r), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((x1 + 0.2, -r), (xd + 0.15, -r), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  if r > 0.5 {
    masspfeil((xd, -r), (xd, r), t($D$, fill: mass), farbe: mass, seite: "east", abstand: 0.2)
  } else {
    line((xd, r + 0.5), (xd, r), stroke: duenn + mass, mark: (..spitze, fill: mass, scale: 0.7))
    line((xd, -r - 0.5), (xd, -r), stroke: duenn + mass, mark: (..spitze, fill: mass, scale: 0.7))
    content((xd + 0.2, 0), t($D$, fill: mass), anchor: "west")
  }

  // Abstand L zwischen Folie und Schirm
  line((x0, -1.05), (x0, -3.0), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((x1, -1.95), (x1, -3.0), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  masspfeil((x0, -3.0), (x1, -3.0), t($L$, fill: mass), farbe: mass, seite: "north", abstand: 0.05)

  // Hinweis: Regler θ, Bild zeigt 2θ und 4θ
})
