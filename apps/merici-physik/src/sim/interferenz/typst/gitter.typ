// Intensität hinter N sehr schmalen Spalten gegen den Gangunterschied Δs = g · sin(α) benachbarter Spalte (in Einheiten von λ):
// I(Δs) = I_max · (sin(N · π · Δs/λ) / (N · sin(π · Δs/λ)))², bezogen auf die Höhe des Hauptmaximums. Gestrichelt: der Doppelspalt zum Vergleich.
// Wert aus gitter.stufen.ts (sys.inputs): n = Spaltzahl.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let n = float(sys.inputs.at("n", default: "5"))
#let ni = int(n)

#let ints(x, nn) = {
  let sn = calc.sin(calc.pi * x)
  if calc.abs(sn) < 0.000001 { 1.0 } else { calc.pow(calc.sin(nn * calc.pi * x) / (nn * sn), 2) }
}

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.2, -3.45), (11.0, 5.25))

  let x0 = 5.6          // Mitte der Zeichnung (Δs = 0)
  let sx = 3.2          // cm je λ
  let sy = 3.3          // cm für die Höhe des Hauptmaximums
  let von = -1.5
  let bis = 1.5
  let kurve(nn) = {
    let m = if nn > 8 { nn * 7 } else { nn * 10 }
    let steps = int((bis - von) * m)
    range(steps + 1).map(i => { let x = von + i / m; (x0 + x * sx, ints(x, nn) * sy) })
  }

  // Achsen
  line((x0 + (von - 0.1) * sx, 0), (x0 + (bis + 0.12) * sx, 0), stroke: duenn + ink, mark: spitze)
  line((x0 + (von - 0.1) * sx, 0), (x0 + (von - 0.1) * sx, 1.18 * sy), stroke: duenn + ink, mark: spitze)
  for k in (-1, 0, 1) {
    let xx = x0 + k * sx
    line((xx, 0), (xx, -0.12), stroke: duenn + ink)
    let lab = if k == 0 { $0$ } else if k == 1 { $lambda$ } else { $-lambda$ }
    content((xx, -0.32), beschriftung(lab), anchor: "north")
    content((xx, -0.78), hinweis[k = #(if k < 0 { "−1" } else { str(k) })], anchor: "north")
  }
  content((x0, -1.45), beschriftung[$Delta s = g dot sin(alpha)$ zwischen Nachbarspalten], anchor: "north")
  content((x0 + (von - 0.1) * sx + 0.12, 1.2 * sy + 0.12), hinweis[Intensität, bezogen auf die Höhe des Hauptmaximums], anchor: "south-west")

  // Doppelspalt zum Vergleich
  if ni != 2 {
    line(..kurve(2.0), stroke: (paint: muted, thickness: normal, dash: "dashed"))
  }
  // gesuchte Kurve und Beschriftung der Hauptmaxima
  line(..kurve(n), stroke: kraeftig + gebeugt)
  for k in (-1, 0, 1) {
    content((x0 + k * sx, sy + 0.12), hinweis[Hauptmaximum], anchor: "south")
  }

  // Helligkeit eines Hauptmaximums: Balken proportional zu N², Höchstwert 400 (N = 20) entspricht 5,2 cm
  let yb = -2.75
  content((0.0, yb), hinweis[Helligkeit eines \ Hauptmaximums], anchor: "west")
  let bl = calc.max(0.06, n * n / 400 * 5.2)
  line((2.9, yb), (2.9 + bl, yb), stroke: (paint: akzent, thickness: 7pt, cap: "butt"))
  content((2.9 + bl + 0.2, yb), beschriftung(text(fill: akzent, $N^2 dot I_1 = #(ni * ni) dot I_1$)), anchor: "west")

  // Legende
  line((0.1, 4.85), (0.7, 4.85), stroke: kraeftig + gebeugt)
  content((0.8, 4.85), hinweis[$N = #ni$ Spalte], anchor: "west")
  if ni != 2 {
    line((4.2, 4.85), (4.8, 4.85), stroke: (paint: muted, thickness: normal, dash: "dashed"))
    content((4.9, 4.85), hinweis[Doppelspalt zum Vergleich], anchor: "west")
  }
})
