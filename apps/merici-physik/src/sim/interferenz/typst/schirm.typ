// Winkel und Schirm: Doppelspalt, Schirm im Abstand a, Maximum im Abstand d_k von der Mitte, Strahl der Länge r unter dem Winkel α_k.
// Winkel stark vergrößert. Wert aus schirm.stufen.ts (sys.inputs): alpha in Grad.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let al = float(sys.inputs.at("alpha", default: "10"))
#let sa = calc.sin(al * 1deg)
#let ca = calc.cos(al * 1deg)
#let ta = calc.tan(al * 1deg)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-2.2, -2.2), (10.0, 4.9))

  let A = 7.0                      // gezeichneter Schirmabstand a
  let d = A * ta                   // gezeichneter Abstand d_k
  let O = (0, 0)
  let M0 = (A, 0)
  let Mk = (A, d)
  let hilfe = (paint: muted, thickness: duenn, dash: "dotted")

  // Blende mit zwei dicht liegenden Spalten
  let w = (paint: ink, thickness: 2.4pt, cap: "butt")
  line((0, 1.3), (0, 0.22), stroke: w)
  line((0, 0.08), (0, -0.08), stroke: w)
  line((0, -0.22), (0, -1.3), stroke: w)
  content((-0.25, 0.85), hinweis[Doppelspalt], anchor: "east")

  // Schirm
  line((A, -1.3), (A, 4.5), stroke: (paint: linie, thickness: 3pt, cap: "butt"))
  content((A + 0.2, -0.4), hinweis[Mitte des Schirms], anchor: "west")
  content((A + 0.2, -1.15), hinweis[Schirm], anchor: "west")

  // Achse (Mitte) und Strahl zum Maximum
  line(O, M0, stroke: (paint: muted, thickness: duenn, dash: "dashed"))
  line(O, Mk, stroke: strahl-breite + gebeugt, mark: spitze)
  circle(Mk, radius: 0.1, fill: gebeugt, stroke: none)
  // rechter Winkel am Schirm und Punkt für die Mitte des Schirms
  line((A - 0.2, 0), (A - 0.2, 0.2), (A, 0.2), stroke: duenn + ink)
  circle(M0, radius: 0.06, fill: ink, stroke: none)
  content((Mk.at(0) - 0.15, Mk.at(1) + 0.3), hinweis[k-tes Maximum], anchor: "south-east")

  // Winkel α_k am Spalt
  arc(O, start: 0deg, stop: al * 1deg, radius: 1.5, anchor: "origin", stroke: duenn + ink)
  if al >= 9 {
    content((1.95 * calc.cos(al * 0.5deg), 1.95 * calc.sin(al * 0.5deg)), beschriftung($alpha_k$))
  } else {
    // kleiner Winkel: Beschriftung über dem Strahl, Führungslinie an den Bogen
    let M = (1.5 * calc.cos(al * 0.5deg), 1.5 * calc.sin(al * 0.5deg))
    line((M.at(0), M.at(1) + 0.03), (M.at(0) + 0.15, 0.62), stroke: duenn + ink)
    content((M.at(0) + 0.2, 0.84), beschriftung($alpha_k$))
  }

  // Maße: a unter der Achse, d_k am Schirm, r am Strahl
  masspfeil((0, -0.95), (A, -0.95), beschriftung(text(fill: mass, $a$)), farbe: mass, seite: "south")
  line((0, -0.95 + 0.1), (0, -0.95 - 0.1), stroke: duenn + mass)
  if d >= 0.7 {
    masspfeil((A + 0.55, 0), (A + 0.55, d), beschriftung(text(fill: mass, $d_k$)), farbe: mass)
  } else {
    // sehr kleiner Abstand: Strich mit kurzen Querstrichen statt Pfeilen
    line((A + 0.55, 0), (A + 0.55, d), stroke: kraeftig + mass)
    content((A + 0.75, d / 2), beschriftung(text(fill: mass, $d_k$)), anchor: "west")
  }
  line((A, d), (A + 0.7, d), stroke: hilfe)
  // r: Beschriftung über der Mitte des Strahls, senkrecht versetzt
  let mr = (A * 0.5, d * 0.5)
  content((mr.at(0) - 0.45 * sa, mr.at(1) + 0.45 * ca), beschriftung(text(fill: gebeugt, $r$)))

  // Formeln oben links
  content((-0.1, 4.45), beschriftung[$tan(alpha_k) = display(d_k / a)$], anchor: "west")
  content((-0.1, 3.6), beschriftung[$sin(alpha_k) = display(d_k / r)$], anchor: "west")
  content((-2.0, -1.85), hinweis[Winkel und Abstand $d_k$ stark vergrößert, nicht maßstäblich], anchor: "west")
})
