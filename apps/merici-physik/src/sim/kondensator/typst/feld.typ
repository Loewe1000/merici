// Probeladung am Faden zwischen senkrechten Platten (Seitenansicht): Feldlinien nach rechts, Ausschlag α, Kräfte im gleichen Maßstab.
// Werte aus feld.stufen.ts (sys.inputs): n = Zahl der Linien (proportional zu E), alpha = Ausschlagwinkel in Grad (Zahl).
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#let n = int(sys.inputs.at("n", default: "8"))
#let ausschlag = float(sys.inputs.at("alpha", default: "20"))

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-4.9, -3.6), (5.9, 3.7))

  let xp = 3.5          // Innenseite der rechten Platte (linke: −xp)
  let y0 = -2.6
  let y1 = 3.0
  rect((-xp - 0.14, y0), (-xp, y1), fill: material, stroke: none)
  rect((xp, y0), (xp + 0.14, y1), fill: material, stroke: none)
  let r = 0.085
  // Faden: Aufhängung, Länge, Ausschlag und Lage der Kugel (vorab, die Feldlinien weichen der Kraftpfeilen aus)
  let yh = 3.4
  let L = 3.6
  let a = ausschlag * 1deg
  let bx = L * calc.sin(a)
  let by = yh - L * calc.cos(a)
  // Feldlinien gleichmäßig verteilt, die ganze Schar um höchstens ein Viertel des Abstands so verschoben, dass keine Linie am Kraftpfeil der Kugel liegt
  let s = (y1 - y0 - 0.4) / n
  let grund = range(n).map(i => y0 + 0.2 + (i + 0.5) * s)
  let schritte = range(0, 9).map(k => (k * 0.03, -k * 0.03)).flatten().filter(d => calc.abs(d) <= s / 4 + 0.001)
  let dv = schritte.find(d => grund.all(yl => calc.abs(yl + d - by) >= 0.14))
  let ys = grund.map(yl => yl + if dv == none { 0.0 } else { dv })
  // Beschriftungen sollen zwischen den Feldlinien liegen: suche von der Wunschhöhe aus die nächste Höhe mit Abstand zu allen Linien
  let frei(y, nur-hoch: false, weit: 18) = {
    let versatz = range(0, weit).map(k => if nur-hoch { (k * 0.03,) } else { (k * 0.03, -k * 0.03) }).flatten()
    let o = none
    for abstand in (0.34, 0.28, 0.24) {
      if o == none { o = versatz.find(o => ys.all(yl => calc.abs(yl - (y + o)) >= abstand)) }
    }
    y + if o == none { 0.0 } else { o }
  }
  ladungen(ys.map(y => (-xp + r + 0.02, y)), true, r: r)
  ladungen(ys.map(y => (xp - r - 0.02, y)), false, r: r)
  linienpfeile(ys.map(y => ((-xp + 2 * r + 0.04, y), (xp - 2 * r - 0.04, y))))
  ladung((-xp - 0.07, y1 + 0.35), true, r: 0.13)
  ladung((xp + 0.07, y1 + 0.35), false, r: 0.13)

  // Faden mit Probeladung
  line((-0.6, yh), (0.6, yh), stroke: 1.6pt + ink)
  line((0, yh), (0, by + 0.3), stroke: (paint: muted, thickness: duenn, dash: "dashed"))
  line((0, yh), (bx, by), stroke: normal + ink)
  arc((0, yh), start: -90deg, stop: -90deg + a, radius: 1.3, anchor: "origin", stroke: duenn + ink)
  // Winkelbeschriftung: bei großem Ausschlag im Winkel (auf der Winkelhalbierenden), bei kleinem rechts neben dem fast senkrechten Faden
  let ya = frei(yh - 1.65 * calc.cos(a / 2))
  let dy = yh - ya
  let xa = if ausschlag >= 18 { dy * calc.tan(a / 2) } else { dy * calc.tan(a) + 0.3 }
  content((xa, ya), box(fill: papier, inset: (x: 2pt, y: 1pt), beschriftung($alpha$)))
  circle((bx, by), radius: 0.17, fill: akzent, stroke: none)
  line((bx - 0.09, by), (bx + 0.09, by), stroke: 0.9pt + papier)
  line((bx, by - 0.09), (bx, by + 0.09), stroke: 0.9pt + papier)

  // Kräfte: Gewicht nach unten, Kraft des Feldes nach rechts, im gleichen Maßstab (m·g = 1,9 cm)
  let g = 1.9
  let f = g * calc.tan(a)
  line((bx, by - 0.17), (bx, by - 0.17 - g), stroke: strahl-breite + mass, mark: spitze)
  content((bx - 0.12, frei(by - 0.17 - g / 2, weit: 24)), box(fill: papier, inset: (x: 2pt, y: 1pt), beschriftung(text(fill: mass)[$m dot g$])), anchor: "east")
  line((bx + 0.17, by), (bx + 0.17 + f, by), stroke: strahl-breite + mass, mark: spitze)
  content((bx + 0.17 + f / 2 + 0.1, frei(by + 0.5, nur-hoch: true)), box(fill: papier, inset: (x: 2pt, y: 1pt), beschriftung(text(fill: mass)[$F$])))

  content((-4.8, -3.25), hinweis[Kräfte im gleichen Maßstab, Platten nicht maßstäblich], anchor: "west")
})
