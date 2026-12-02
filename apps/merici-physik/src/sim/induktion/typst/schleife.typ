// Leiterschleife fährt durch ein Magnetfeld (Erklär-Level „induktion-e-gesetz“): Aufsicht mit Schleife und Feld, darunter Fluss Φ(t)
// und Induktionsspannung U(t) für eine Windung mit dem Punkt „jetzt“. Zahlen wie im Versuch „Leiterschleife im Feld“:
// B = 0,5 T, Feldlänge 12 cm, Schleife 6 cm × 4 cm, v = 5 cm/s. Werte aus schleife.stufen.ts (sys.inputs): t in s.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": fsym
#show: bild

#let t = float(sys.inputs.at("t", default: "1.1"))
// Phasen: Eintauchen 0,6 s bis 1,8 s, ganz im Feld bis 3,0 s, Austauchen bis 4,2 s; Fluss in Einheiten des Höchstwerts 1,2 mWb
#let phi(x) = if x < 0.6 { 0.0 } else if x < 1.8 { (x - 0.6) / 1.2 } else if x < 3.0 { 1.0 } else if x < 4.2 { (4.2 - x) / 1.2 } else { 0.0 }
#let uu(x) = if x > 0.6 and x < 1.8 { -1.0 } else if x > 3.0 and x < 4.2 { 1.0 } else { 0.0 }
#let TEND = 4.8

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.6, -5.85), (11.7, 1.95))

  let c = 0.33                 // gezeichnete cm je cm im Versuch
  let fl = 12 * c              // Länge des Feldes
  let a = 6 * c                // Länge der Schleife
  let b = 4 * c                // Breite der Schleife
  let hf = 3.4 * c * 2         // Höhe des Feldes
  let xf = (-3 + 5 * t) * c    // Vorderkante der Schleife
  let xr = xf - a
  let X0 = 2.3                 // Versatz der Aufsicht (Platz links für die Schleife vor dem Feld, damit das Bild in allen Stufen gleich breit bleibt)
  let hilfe = (paint: muted, thickness: duenn, dash: "dotted")

  // Feld: Kreuze (Feld zeigt in die Zeichenebene hinein)
  rect((X0, -hf / 2), (X0 + fl, hf / 2), fill: flaeche, stroke: normal + linie)
  for i in range(6) {
    for j in range(-1, 2) {
      let p = (X0 + (i + 0.5) * fl / 6, j * 0.62)
      fsym(p, true, strahl)
    }
  }
  content((X0, hf / 2 + 0.12), beschriftung(text(fill: strahl)[Aufsicht, Magnetfeld $B$ zeigt in die Zeichenebene hinein]), anchor: "south-west")

  // Teil der Schleife im Feld (wirksame Fläche) hervorgehoben
  let vx = calc.max(xr, 0.0)
  let hx = calc.min(xf, fl)
  if hx > vx {
    rect((X0 + vx, -b / 2), (X0 + hx, b / 2), fill: mass.transparentize(65%), stroke: none)
  }
  // Schleife
  rect((X0 + xr, -b / 2), (X0 + xf, b / 2), stroke: 2.4pt + material)
  // Geschwindigkeit
  let ya = -hf / 2 - 0.45
  line((X0 + xr + 0.15, ya), (X0 + xr + 1.05, ya), stroke: 1.4pt + akzent, mark: spitze)
  content((X0 + xr + 1.2, ya), beschriftung(text(fill: akzent, $v$)), anchor: "west")
  rect((X0, ya - 0.58), (X0 + 0.4, ya - 0.34), fill: mass.transparentize(65%), stroke: normal + material)
  content((X0 + 0.55, ya - 0.46), beschriftung(text(fill: mass)[Teil der Schleife im Feld: wirksame Fläche $A$]), anchor: "west")

  // Diagramme: Fluss und Spannung gegen die Zeit
  let W = 4.3
  let H = 1.7
  let xl = 0.95
  let xr2 = 6.45
  let yb = -5.1               // Grundlinie des Flusses
  let yu = yb + H / 2          // Nulllinie der Spannung
  let px(x0, tt) = x0 + tt / TEND * W
  let achse(x0, y0, hoch, runter, tpos) = {
    line((x0, y0 - runter), (x0, y0 + hoch + 0.2), stroke: duenn + ink, mark: spitze)
    line((x0 - 0.1, y0), (x0 + W + 0.3, y0), stroke: duenn + ink, mark: spitze)
    for k in range(5) {
      line((px(x0, k), y0 - 0.06), (px(x0, k), y0 + 0.06), stroke: duenn + ink)
      content((px(x0, k), yb - 0.17), hinweis[#k], anchor: "north")
    }
    content((x0 + W + 0.3, y0 + tpos), beschriftung($t$ + text(size: 9pt, fill: muted)[ in s]), anchor: "east")
  }
  let kurve(x0, y0, skala, f, ende, farbe) = {
    let ts = (0.0, 0.6, 1.8, 3.0, 4.2, 4.8).filter(x => x < ende) + (ende,)
    // Sprünge der Spannung brauchen zwei Punkte an derselben Stelle: Knickpunkte mit leichter Verschiebung
    line(..ts.map(x => (px(x0, x), y0 + skala * f(x))), stroke: kraeftig + farbe)
  }
  // Fluss
  achse(xl, yb, H, 0, 0.28)
  line(..((0.0, 0.6, 1.8, 3.0, 4.2, 4.8).map(x => (px(xl, x), yb + H * phi(x)))), stroke: (paint: muted, thickness: 0.9pt))
  let fe = calc.max(t, 0.0)
  line(..((0.0, 0.6, 1.8, 3.0, 4.2).filter(x => x < t).map(x => (px(xl, x), yb + H * phi(x))) + ((px(xl, t), yb + H * phi(t)),)), stroke: kraeftig + mass)
  content((xl - 0.12, yb + H), hinweis[1,2], anchor: "east")
  content((xl - 0.12, yb), hinweis[0], anchor: "east")
  content((xl, yb + H + 0.5), beschriftung(text(fill: mass)[Fluss $italic(Phi)$ in mWb]), anchor: "west")
  line((px(xl, t), yb), (px(xl, t), yb + H * phi(t)), stroke: hilfe)
  circle((px(xl, t), yb + H * phi(t)), radius: 0.1, fill: mass, stroke: none)

  // Spannung (eine Windung): −1,0 mV beim Eintauchen, 0 im Feld, +1,0 mV beim Austauchen
  achse(xr2, yu, H / 2, H / 2, -0.28)
  let sp = (0.0, 0.6, 0.6, 1.8, 1.8, 3.0, 3.0, 4.2, 4.2, 4.8)
  let sw = (0.0, 0.0, -1.0, -1.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0)
  line(..range(sp.len()).map(i => (px(xr2, sp.at(i)), yu + H / 2 * sw.at(i))), stroke: (paint: muted, thickness: 0.9pt))
  let spu = range(sp.len()).filter(i => sp.at(i) < t)
  line(..(spu.map(i => (px(xr2, sp.at(i)), yu + H / 2 * sw.at(i))) + ((px(xr2, t), yu + H / 2 * uu(t)),)), stroke: kraeftig + akzent)
  content((xr2 - 0.12, yu + H / 2), hinweis[1,0], anchor: "east")
  content((xr2 - 0.12, yu - H / 2), hinweis[−1,0], anchor: "east")
  content((xr2 - 0.12, yu + 0.02), hinweis[0], anchor: "east")
  content((xr2, yb + H + 0.5), beschriftung(text(fill: akzent)[Spannung $U_"ind"$ in mV, 1 Windung]), anchor: "west")
  line((px(xr2, t), yu), (px(xr2, t), yu + H / 2 * uu(t)), stroke: hilfe)
  circle((px(xr2, t), yu + H / 2 * uu(t)), radius: 0.1, fill: akzent, stroke: none)
})
