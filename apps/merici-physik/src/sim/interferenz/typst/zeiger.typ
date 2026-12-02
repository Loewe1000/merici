// Zeiger am Doppelspalt: links die Zeigerkette (Zeiger 2 ist um φ = 360° · Δs/λ gedreht, die Summe geht vom Anfang zum Ende),
// rechts die Intensität I/I_max = cos²(π · Δs/λ) mit Markierung. Wert aus zeiger.stufen.ts (sys.inputs): dsl = Δs/λ, dsltext, grad = φ in Grad.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let dsl = float(sys.inputs.at("dsl", default: "0.3"))
#let dsltext = sys.inputs.at("dsltext", default: "0,3")
#let grad = float(sys.inputs.at("grad", default: "108"))
#let gradtext = sys.inputs.at("grad", default: "108")

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.9, 0.0), (11.7, 5.4))

  let L = 1.7
  let O = (0.6, 2.45)
  let P1 = (O.at(0) + L, O.at(1))
  let P2 = (P1.at(0) + L * calc.cos(grad * 1deg), P1.at(1) + L * calc.sin(grad * 1deg))
  let hilfe = (paint: muted, thickness: duenn, dash: "dotted")
  let kleinSumme = calc.abs(calc.cos(calc.pi * dsl)) < 0.06

  // Bezugslinie für den Winkel und Zeiger
  line(O, (O.at(0) + 4.4, O.at(1)), stroke: hilfe)
  line(O, P1, stroke: strahl-breite + strahl, mark: spitze)
  // läuft der zweite Zeiger genau zurück (φ = 180°), liegt er neben dem ersten, damit beide zu sehen sind
  let zurueck = calc.abs(calc.sin(grad * 1deg)) < 0.01 and calc.cos(grad * 1deg) < 0
  if zurueck {
    line(P1, (P1.at(0), P1.at(1) - 0.3), stroke: hilfe)
    line((P1.at(0), P1.at(1) - 0.3), (P2.at(0), P2.at(1) - 0.3), stroke: strahl-breite + gebeugt, mark: spitze)
  } else {
    line(P1, P2, stroke: strahl-breite + gebeugt, mark: spitze)
  }
  // Summe (bei fast null nur ein Punkt)
  if not kleinSumme {
    let dx = P2.at(0) - O.at(0)
    let dy = P2.at(1) - O.at(1)
    let len = calc.sqrt(dx * dx + dy * dy)
    // Summenzeiger von O nach P2; liegen beide Zeiger in einer Linie, ist er leicht versetzt, damit er die Kette nicht verdeckt
    let sinus = calc.sin(grad * 1deg)
    let off = if calc.abs(sinus) < 0.3 { 0.36 } else { 0.0 }
    let ox = -dy / len * off
    let oy = dx / len * off
    line((O.at(0) + ox, O.at(1) + oy), (P2.at(0) + ox, P2.at(1) + oy), stroke: strahl-breite + akzent, mark: spitze)
  } else {
    circle(O, radius: 0.1, fill: akzent, stroke: none)
    content((O.at(0), O.at(1) - 0.75), beschriftung(text(fill: akzent)[Summe null]), anchor: "north")
  }
  // Phasenwinkel φ am Ende von Zeiger 1
  if grad > 0.5 and calc.rem(grad, 360) > 0.5 {
    let w = calc.rem(grad, 360)
    arc(P1, start: 0deg, stop: w * 1deg, radius: 0.55, anchor: "origin", stroke: duenn + ink)
    if w >= 40 and w <= 320 {
      content((P1.at(0) + 0.9 * calc.cos(w * 0.5deg), P1.at(1) + 0.9 * calc.sin(w * 0.5deg)), beschriftung($phi$))
    }
  }

  // Legende in den Farben der Zeiger
  content((-0.65, 0.45), beschriftung[#text(fill: strahl)[*Zeiger 1*]#h(1.4em)#text(fill: gebeugt)[*Zeiger 2*]#h(1.4em)#text(fill: akzent)[*Summe*]], anchor: "west")
  content((-0.65, 4.95), beschriftung[$phi = 360° dot display((Delta s) / lambda) = #gradtext °$], anchor: "west")

  if grad >= 360 {
    let u = int(calc.floor(grad / 360))
    content((-0.65, 4.5), hinweis[Schon #(if u == 1 { "eine volle Umdrehung" } else { "zwei volle Umdrehungen" }).], anchor: "west")
  }

  // ---- Intensität rechts ----
  let X0 = 6.4
  let sx = 2.4
  let Y0 = 1.0
  let sy = 2.7
  line((X0, Y0), (X0 + 2 * sx + 0.25, Y0), stroke: duenn + ink, mark: spitze)
  line((X0, Y0), (X0, Y0 + sy + 0.35), stroke: duenn + ink, mark: spitze)
  for t in range(5) {
    let xx = X0 + t * sx / 2
    line((xx, Y0), (xx, Y0 - 0.1), stroke: duenn + ink)
    let tx = if t == 0 { "0" } else if t == 1 { "0,5" } else if t == 2 { "1" } else if t == 3 { "1,5" } else { "2" }
    content((xx, Y0 - 0.25), hinweis[#tx], anchor: "north")
  }
  content((X0 + sx, Y0 - 0.75), beschriftung[Gangunterschied $Delta s$ in $lambda$], anchor: "north")
  line((X0, Y0 + sy), (X0 - 0.1, Y0 + sy), stroke: duenn + ink)
  content((X0 - 0.2, Y0 + sy), hinweis[1], anchor: "east")
  content((X0 + 0.1, Y0 + sy + 0.4), hinweis[Intensität, bezogen auf das Maximum], anchor: "south-west")
  line(..range(121).map(i => { let x = i / 60; (X0 + x * sx, Y0 + calc.pow(calc.cos(calc.pi * x), 2) * sy) }), stroke: kraeftig + gebeugt)
  // Marke
  let xm = X0 + dsl * sx
  let ym = Y0 + calc.pow(calc.cos(calc.pi * dsl), 2) * sy
  line((xm, Y0), (xm, ym), stroke: hilfe)
  circle((xm, ym), radius: 0.12, fill: akzent, stroke: none)
})
