// Gemeinsame Zeichenhilfen für die Abbildungen des RC-Kurses (Dateien mit _ übersetzt das Skript nicht)
#import "/packages/kern/typst/bild.typ": *

#let hilfe = (paint: muted, thickness: duenn, dash: "dotted")
#let t(x, ..a) = beschriftung(text(..a, x))

// Punkte einer Kurve y = f(x) von x0 bis x1 in Zeichenkoordinaten (Ursprung ox, oy; cm je Einheit sx, sy)
#let kurve(f, x0, x1, n, ox, oy, sx, sy) = range(n + 1).map(i => {
  let x = x0 + (x1 - x0) * i / n
  (ox + sx * x, oy + sy * f(x))
})

// Achsen mit Teilstrichen. xt und yt: Liste von (Position in cm vom Ursprung, Beschriftung)
#let achsen(ox, oy, w, h, xt, yt, xtitel: none, ytitel: none, xunten: false) = {
  import cetz.draw: *
  line((ox, oy), (ox + w + 0.1, oy), stroke: normal + ink, mark: spitze)
  line((ox, oy), (ox, oy + h + 0.1), stroke: normal + ink, mark: spitze)
  for (p, l) in xt {
    line((ox + p, oy), (ox + p, oy - 0.1), stroke: normal + ink)
    content((ox + p, oy - 0.16), t(l), anchor: "north")
  }
  for (p, l) in yt {
    line((ox, oy + p), (ox - 0.1, oy + p), stroke: normal + ink)
    content((ox - 0.16, oy + p), t(l), anchor: "east")
  }
  if xtitel != none and xunten { content((ox + w / 2, oy - 0.72), t(xtitel), anchor: "north") }
  if xtitel != none and not xunten { content((ox + w + 0.3, oy), t(xtitel), anchor: "west") }
  if ytitel != none { content((ox - 0.05, oy + h + 0.3), t(ytitel), anchor: "south") }
}
