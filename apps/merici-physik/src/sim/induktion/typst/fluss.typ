// Magnetischer Fluss: Leiterschleife von der Seite im homogenen Feld (Erklär-Level „induktion-e-fluss“).
// Links Schleife, Feldlinien, Flächennormale n und der Schatten der Fläche senkrecht zum Feld (wirksame Fläche A · cos(α)),
// rechts Φ gegen α (Kosinuskurve) mit Punkt. Werte aus fluss.stufen.ts (sys.inputs): a = Winkel α in Grad, phitext = Fluss in mWb als Text mit Komma.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let al = float(sys.inputs.at("a", default: "40"))
#let phitext = sys.inputs.at("phitext", default: "0,92")
#let ca = calc.cos(al * 1deg)
#let sa = calc.sin(al * 1deg)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-3.2, -3.75), (10.4, 3.05))

  let l = 1.5            // halbe Länge der Schleife (von der Seite gesehen)
  let xs = 3.3           // Lage des Schattenschirms
  let hilfe = (paint: mass, thickness: duenn, dash: "dotted")

  // Feldlinien, B zeigt nach rechts
  for k in range(-3, 4) {
    line((-3.0, k * 0.6), (2.6, k * 0.6), stroke: normal + strahl, mark: spitze)
  }
  content((-3.0, 2.5), beschriftung(text(fill: strahl)[Magnetfeld $B$]), anchor: "west")

  // Schatten der Fläche auf einem Schirm senkrecht zum Feld
  let ys = l * calc.abs(ca)
  let ex = l * sa        // x-Anteil der Schleifenenden: ±(−sin α, cos α) · l
  line((xs, -l), (xs, l), stroke: duenn + muted)
  line((-ex, l * ca), (xs, l * ca), stroke: hilfe)
  line((ex, -l * ca), (xs, -l * ca), stroke: hilfe)
  line((xs, -ys), (xs, ys), stroke: 3pt + mass)

  // Schleife von der Seite (Kante), darüber die Flächennormale n
  line((ex, -l * ca), (-ex, l * ca), stroke: 3.4pt + material)
  circle((ex, -l * ca), radius: 0.07, fill: material, stroke: none)
  circle((-ex, l * ca), radius: 0.07, fill: material, stroke: none)
  line((0, 0), (1.3 * ca, 1.3 * sa), stroke: 1.4pt + akzent, mark: spitze)
  content((1.62 * ca, 1.62 * sa), beschriftung(text(fill: akzent, $n$)), frame: "rect", fill: papier, stroke: none, padding: 1.5pt)

  // Winkel α zwischen B und n
  if al >= 25 {
    arc((0, 0), start: 0deg, stop: al * 1deg, radius: 0.62, anchor: "origin", stroke: duenn + ink)
    content((0.95 * calc.cos(al / 2 * 1deg), 0.95 * calc.sin(al / 2 * 1deg)), beschriftung($alpha$), frame: "rect", fill: papier, stroke: none, padding: 1pt)
  }

  // Legende unter dem Bild
  line((-3.0, -2.55), (-2.55, -2.55), stroke: 3.4pt + material)
  content((-2.4, -2.55), beschriftung[Schleife von der Seite gesehen, Fläche $A$], anchor: "west")
  line((-3.0, -3.1), (-2.55, -3.1), stroke: 3pt + mass)
  content((-2.4, -3.1), beschriftung(text(fill: mass)[wirksame Fläche $A dot cos(alpha)$]), anchor: "west")
  content((xs - 0.2, 1.95), hinweis[Schatten], anchor: "south")

  // Diagramm Φ gegen α
  let x0 = 6.0
  let W = 3.7
  let H = 1.3
  let px(a) = x0 + a / 180 * W
  let py(c) = c * H
  line((x0, -H - 0.2), (x0, H + 0.25), stroke: duenn + ink, mark: spitze)
  line((x0 - 0.1, 0), (x0 + W + 0.3, 0), stroke: duenn + ink, mark: spitze)
  line(..range(0, 37).map(i => (px(i * 5), py(calc.cos(i * 5 * 1deg)))), stroke: kraeftig + muted)
  for t in (0, 90, 180) {
    line((px(t), -0.07), (px(t), 0.07), stroke: duenn + ink)
  }
  content((px(0) + 0.08, -0.12), hinweis[0°], anchor: "north-west")
  content((px(90), -1.55), hinweis[90°], anchor: "north")
  content((px(180), -0.25), hinweis[180°], anchor: "north")
  line((px(90), -0.07), (px(90), -1.45), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  content((x0 - 0.12, py(1)), hinweis[1,2], anchor: "east")
  content((x0 - 0.12, py(-1)), hinweis[−1,2], anchor: "east")
  content((x0 - 0.12, 0.0), hinweis[0], anchor: "east", padding: 0pt)
  content((x0 + 0.1, H + 0.55), beschriftung[$italic(Phi)$ in mWb], anchor: "west")
  content((x0 + W + 0.3, 0.3), beschriftung($alpha$), anchor: "west")

  // aktueller Punkt mit Hilfslinien
  line((px(al), 0), (px(al), py(ca)), stroke: hilfe)
  line((x0, py(ca)), (px(al), py(ca)), stroke: hilfe)
  circle((px(al), py(ca)), radius: 0.11, fill: akzent, stroke: none)
  content((x0 + 0.1, H + 1.0), beschriftung(text(fill: mass)[$italic(Phi) = #phitext "mWb"$]), anchor: "west")
})
