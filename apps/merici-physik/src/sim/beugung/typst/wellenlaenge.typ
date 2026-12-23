// Wellenlänge der Elektronen und Abstand zweier Netzebenen im Graphit im gleichen Maßstab (Erklär-Level „beugung-wellenlaenge“)
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))

#let pm = float(sys.inputs.at("pm", default: "17.3"))
#let lam = sys.inputs.at("lam", default: "17,3")
#let d-pm = 213
#let breite = 9.5
#let s = breite / d-pm      // cm je pm, für Welle und Netzebenenabstand gleich
#let l = pm * s             // Wellenlänge in cm
#let amp = 0.38
#let y0 = 4.7

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.4, -0.55), (breite + 0.4, 6.4))

  // Welle (Bild der Wellenlänge, nicht der Flugbahn); Nulllinie dünn durchgezogen
  line((0, y0), (breite, y0), stroke: duenn + muted)
  let n = 480
  let pts = range(n + 1).map(i => {
    let x = breite * i / n
    (x, y0 + amp * calc.sin(2 * calc.pi * x / l))
  })
  line(..pts, stroke: strahl-breite + strahl)
  content((breite, y0 + amp + 0.7), t("Elektronenwelle", fill: strahl), anchor: "south-east")

  // Wellenlänge: Abstand zweier Wellenberge, Beschriftung rechts neben den Hilfslinien
  let x1 = l / 4
  let x2 = x1 + l
  let ym = y0 + amp
  line((x1, ym + 0.05), (x1, ym + 0.8), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((x2, ym + 0.05), (x2, ym + 0.8), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  line((x1, ym + 0.55), (x2, ym + 0.55), stroke: duenn + mass, mark: beidseitig)
  content((x2 + 0.15, ym + 0.55), t($lambda = #lam thin "pm"$, fill: mass), anchor: "west")

  // Netzebenen im Abstand d im gleichen Maßstab: zwei senkrechte Atomreihen
  content((0, 3.0), hinweis("Abstand zweier Atomreihen (Netzebenen) im Graphit, gleicher Maßstab"), anchor: "south-west")
  for x in (0, breite) {
    line((x, 0.15), (x, 2.8), stroke: (paint: muted, thickness: duenn, dash: "dashed"))
    for k in range(5) {
      circle((x, 0.7 + 0.45 * k), radius: 0.12, fill: material, stroke: none)
    }
  }
  masspfeil((0, 0.3), (breite, 0.3), t($d = 213 thin "pm"$, fill: mass), farbe: mass, seite: "south", abstand: 0.08)
})
